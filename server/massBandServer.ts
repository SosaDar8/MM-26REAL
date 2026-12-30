import type { Server as HttpServer } from 'http';
import type express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { randomUUID } from 'crypto';
import {
  MASS_BAND_SECTIONS,
  MassBandClientMessage,
  MassBandDifficulty,
  MassBandPlayer,
  MassBandRoomState,
  MassBandRoomSummary,
  MassBandSectionId,
  MassBandServerMessage,
  SectionGateState,
} from '../services/massBandTypes';

const VALID_SECTIONS = new Set<MassBandSectionId>(MASS_BAND_SECTIONS.map((s) => s.id));
const VALID_GATES = new Set<SectionGateState>(['LOCKED', 'GLITCH', 'DROPPED']);
const VALID_DIFFICULTIES = new Set<MassBandDifficulty>(['easy', 'medium', 'hard']);
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface ConnectedClient {
  socket: WebSocket;
  clientId: string;
  roomCode: string | null;
  playerId: string | null;
  isAlive: boolean;
}

interface ServerRoom {
  state: MassBandRoomState;
  sockets: Map<string, WebSocket>; // playerId -> WebSocket
  cleanupTimer: ReturnType<typeof setTimeout> | null;
  phaseTimer: ReturnType<typeof setTimeout> | null;
  endTimer: ReturnType<typeof setTimeout> | null;
  lastBroadcastAt: number;
  pendingTelemetryTimer: ReturnType<typeof setTimeout> | null;
}

const cleanText = (val: unknown, maxLen: number, fallback: string): string => {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
};

const clampNum = (val: unknown, fallback: number, min: number, max: number): number => {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

export class MassBandCoordinator {
  private rooms = new Map<string, ServerRoom>();
  private clients = new Map<WebSocket, ConnectedClient>();

  private generateCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `${Date.now().toString(36).toUpperCase().slice(-5)}`;
  }

  private send(ws: WebSocket | undefined, msg: MassBandServerMessage) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    try {
      ws.send(JSON.stringify(msg));
    } catch {
      // ignore send race on closing socket
    }
  }

  private sendError(ws: WebSocket, message: string, code?: string) {
    this.send(ws, { type: 'room:error', message, code });
  }

  private broadcastRoom(room: ServerRoom) {
    room.state.updatedAt = Date.now();
    room.lastBroadcastAt = room.state.updatedAt;
    const now = Date.now();
    for (const player of room.state.players) {
      const ws = room.sockets.get(player.id);
      if (ws && ws.readyState === WebSocket.OPEN) {
        this.send(ws, {
          type: 'room:state',
          room: room.state,
          playerId: player.id,
          serverTime: now,
        });
      }
    }
  }

  private scheduleTelemetryBroadcast(room: ServerRoom, immediate: boolean) {
    const now = Date.now();
    if (immediate || now - room.lastBroadcastAt >= 120) {
      if (room.pendingTelemetryTimer) {
        clearTimeout(room.pendingTelemetryTimer);
        room.pendingTelemetryTimer = null;
      }
      this.broadcastRoom(room);
      return;
    }
    if (!room.pendingTelemetryTimer) {
      room.pendingTelemetryTimer = setTimeout(() => {
        room.pendingTelemetryTimer = null;
        this.broadcastRoom(room);
      }, 120);
    }
  }

  public getRoomSummaries(): MassBandRoomSummary[] {
    const summaries: MassBandRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      const connectedCount = room.state.players.filter((p) => p.connected).length;
      if (connectedCount === 0) continue;
      const host = room.state.players.find((p) => p.id === room.state.hostId);
      summaries.push({
        code: room.state.code,
        name: room.state.name,
        hostName: host?.name || 'Host',
        status: room.state.status,
        trackTitle: room.state.trackTitle,
        bpm: room.state.bpm,
        difficulty: room.state.difficulty,
        playerCount: connectedCount,
      });
    }
    return summaries.sort((a, b) => b.playerCount - a.playerCount);
  }

  public getRoomSnapshot(code: string): MassBandRoomState | null {
    return this.rooms.get(code.toUpperCase())?.state || null;
  }

  private findAvailableSection(
    room: ServerRoom,
    preferred?: MassBandSectionId,
    excludePlayerId?: string
  ): MassBandSectionId | null {
    const order: MassBandSectionId[] = preferred && VALID_SECTIONS.has(preferred)
      ? [preferred, ...MASS_BAND_SECTIONS.map((s) => s.id).filter((id) => id !== preferred)]
      : MASS_BAND_SECTIONS.map((s) => s.id);

    for (const sec of order) {
      const limit = room.state.sectionLimits[sec];
      if (limit === undefined || limit === null) return sec;
      const count = room.state.players.filter(
        (p) => p.id !== excludePlayerId && p.connected && p.section === sec
      ).length;
      if (count < limit) return sec;
    }
    return null;
  }

  private clearRoomTimers(room: ServerRoom) {
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = null;
    }
    if (room.endTimer) {
      clearTimeout(room.endTimer);
      room.endTimer = null;
    }
    if (room.pendingTelemetryTimer) {
      clearTimeout(room.pendingTelemetryTimer);
      room.pendingTelemetryTimer = null;
    }
  }

  private detachClientFromRoom(client: ConnectedClient, explicitLeave: boolean) {
    if (!client.roomCode || !client.playerId) return;
    const room = this.rooms.get(client.roomCode);
    const oldCode = client.roomCode;
    const oldPlayerId = client.playerId;
    client.roomCode = null;
    client.playerId = null;
    if (!room) return;

    const currentSocket = room.sockets.get(oldPlayerId);
    if (currentSocket === client.socket) {
      room.sockets.delete(oldPlayerId);
    }

    if (explicitLeave) {
      room.state.players = room.state.players.filter((p) => p.id !== oldPlayerId);
    } else {
      const p = room.state.players.find((pl) => pl.id === oldPlayerId);
      if (p) {
        p.connected = false;
        p.gateState = 'DROPPED';
      }
    }

    // Reassign host if needed
    const connectedPlayers = room.state.players.filter((p) => p.connected);
    if (connectedPlayers.length > 0 && !connectedPlayers.some((p) => p.id === room.state.hostId)) {
      room.state.hostId = connectedPlayers[0].id;
    }

    if (connectedPlayers.length === 0) {
      if (explicitLeave || room.state.players.length === 0) {
        this.clearRoomTimers(room);
        this.rooms.delete(oldCode);
      } else if (!room.cleanupTimer) {
        room.cleanupTimer = setTimeout(() => {
          const check = this.rooms.get(oldCode);
          if (check && check.state.players.every((p) => !p.connected)) {
            this.clearRoomTimers(check);
            this.rooms.delete(oldCode);
          }
        }, 45_000);
      }
      return;
    }

    this.broadcastRoom(room);
  }

  public handleConnection(ws: WebSocket) {
    const client: ConnectedClient = {
      socket: ws,
      clientId: randomUUID(),
      roomCode: null,
      playerId: null,
      isAlive: true,
    };
    this.clients.set(ws, client);

    ws.on('pong', () => {
      client.isAlive = true;
    });

    ws.on('message', (raw) => {
      let msg: MassBandClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as MassBandClientMessage;
      } catch {
        this.sendError(ws, 'Malformed message payload');
        return;
      }
      if (!msg || typeof msg !== 'object' || typeof (msg as any).type !== 'string') return;
      this.handleMessage(client, msg);
    });

    ws.on('close', () => {
      this.detachClientFromRoom(client, false);
      this.clients.delete(ws);
    });

    ws.on('error', () => {
      this.detachClientFromRoom(client, false);
      this.clients.delete(ws);
    });
  }

  public sweepDeadSockets() {
    for (const [ws, client] of this.clients.entries()) {
      if (!client.isAlive) {
        this.detachClientFromRoom(client, false);
        this.clients.delete(ws);
        try {
          ws.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      client.isAlive = false;
      try {
        ws.ping();
      } catch {
        // ignore
      }
    }
  }

  public handleMessage(client: ConnectedClient, msg: MassBandClientMessage) {
    const ws = client.socket;

    switch (msg.type) {
      case 'clock:ping': {
        this.send(ws, {
          type: 'clock:pong',
          clientTime: Number.isFinite(msg.clientTime) ? msg.clientTime : Date.now(),
          serverTime: Date.now(),
        });
        return;
      }

      case 'rooms:list': {
        this.send(ws, {
          type: 'rooms:list',
          rooms: this.getRoomSummaries(),
          serverTime: Date.now(),
        });
        return;
      }

      case 'room:create': {
        this.detachClientFromRoom(client, true);
        const code = this.generateCode();
        const playerId = randomUUID();
        const playerName = cleanText(msg.playerName, 24, 'Band Member');
        const section: MassBandSectionId =
          msg.section && VALID_SECTIONS.has(msg.section) ? msg.section : 'SNARE';
        const difficulty: MassBandDifficulty = VALID_DIFFICULTIES.has(msg.difficulty)
          ? msg.difficulty
          : 'medium';

        const player: MassBandPlayer = {
          id: playerId,
          name: playerName,
          section,
          ready: true,
          connected: true,
          gateState: 'DROPPED',
          score: 0,
          accuracy: 100,
          combo: 0,
          maxCombo: 0,
          hits: 0,
          misses: 0,
          finished: false,
          appearance: msg.appearance,
          accentColor: typeof msg.accentColor === 'string' ? msg.accentColor.slice(0, 24) : undefined,
        };

        const room: ServerRoom = {
          state: {
            code,
            name: cleanText(msg.roomName, 36, `${playerName}'s Mass Band`),
            hostId: playerId,
            status: 'LOBBY',
            trackId: cleanText(msg.trackId, 64, 'track_neck'),
            trackTitle: cleanText(msg.trackTitle, 64, 'Neck (HBCU Anthem)'),
            bpm: clampNum(msg.bpm, 100, 60, 220),
            difficulty,
            durationSec: clampNum(msg.durationSec, 55, 25, 180),
            sectionLimits: {},
            players: [player],
            songStartServerMs: null,
            updatedAt: Date.now(),
          },
          sockets: new Map([[playerId, ws]]),
          cleanupTimer: null,
          phaseTimer: null,
          endTimer: null,
          lastBroadcastAt: 0,
          pendingTelemetryTimer: null,
        };

        this.rooms.set(code, room);
        client.roomCode = code;
        client.playerId = playerId;
        this.broadcastRoom(room);
        return;
      }

      case 'room:join': {
        const code = cleanText(msg.code, 10, '').toUpperCase();
        const room = this.rooms.get(code);
        if (!room) {
          this.sendError(ws, `Party "${code || '?'}" not found or expired.`, 'ROOM_NOT_FOUND');
          return;
        }
        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = null;
        }

        // Reconnect existing player if matching playerId sent
        const existing = msg.playerId
          ? room.state.players.find((p) => p.id === msg.playerId)
          : undefined;

        if (existing) {
          this.detachClientFromRoom(client, false);
          existing.connected = true;
          existing.name = cleanText(msg.playerName, 24, existing.name);
          if (msg.appearance) existing.appearance = msg.appearance;
          if (typeof msg.accentColor === 'string') existing.accentColor = msg.accentColor.slice(0, 24);
          room.sockets.set(existing.id, ws);
          client.roomCode = code;
          client.playerId = existing.id;
          this.broadcastRoom(room);
          return;
        }

        const assignedSection = this.findAvailableSection(room, msg.section);
        if (!assignedSection) {
          this.sendError(ws, 'All band sections in this party have reached the host cap.', 'ROOM_FULL');
          return;
        }

        this.detachClientFromRoom(client, true);
        const playerId = randomUUID();
        const playerName = cleanText(msg.playerName, 24, 'Section Player');
        const newPlayer: MassBandPlayer = {
          id: playerId,
          name: playerName,
          section: assignedSection,
          ready: false,
          connected: true,
          gateState: 'DROPPED',
          score: 0,
          accuracy: 100,
          combo: 0,
          maxCombo: 0,
          hits: 0,
          misses: 0,
          finished: false,
          appearance: msg.appearance,
          accentColor: typeof msg.accentColor === 'string' ? msg.accentColor.slice(0, 24) : undefined,
        };

        room.state.players.push(newPlayer);
        room.sockets.set(playerId, ws);
        client.roomCode = code;
        client.playerId = playerId;
        this.broadcastRoom(room);
        return;
      }

      case 'room:leave': {
        this.detachClientFromRoom(client, true);
        this.send(ws, { type: 'room:left' });
        return;
      }

      default:
        break;
    }

    if (!client.roomCode || !client.playerId) {
      this.sendError(ws, 'Not currently in a Mass Band party.', 'NOT_IN_ROOM');
      return;
    }
    const room = this.rooms.get(client.roomCode);
    if (!room) {
      client.roomCode = null;
      client.playerId = null;
      this.sendError(ws, 'Room no longer exists.', 'ROOM_NOT_FOUND');
      return;
    }

    const player = room.state.players.find((p) => p.id === client.playerId);
    if (!player) return;

    switch (msg.type) {
      case 'room:config': {
        if (room.state.hostId !== player.id) {
          this.sendError(ws, 'Only the host can change party settings.', 'NOT_HOST');
          return;
        }
        if (room.state.status !== 'LOBBY') {
          this.sendError(ws, 'Cannot change song or caps while performing.', 'INVALID_PHASE');
          return;
        }
        if (msg.trackId !== undefined) room.state.trackId = cleanText(msg.trackId, 64, room.state.trackId);
        if (msg.trackTitle !== undefined) room.state.trackTitle = cleanText(msg.trackTitle, 64, room.state.trackTitle);
        if (msg.bpm !== undefined) room.state.bpm = clampNum(msg.bpm, room.state.bpm, 60, 220);
        if (msg.durationSec !== undefined) room.state.durationSec = clampNum(msg.durationSec, room.state.durationSec, 25, 180);
        if (msg.difficulty && VALID_DIFFICULTIES.has(msg.difficulty)) {
          room.state.difficulty = msg.difficulty;
        }
        if (msg.sectionLimits && typeof msg.sectionLimits === 'object') {
          const nextLimits: Partial<Record<MassBandSectionId, number | null>> = {
            ...room.state.sectionLimits,
          };
          for (const sec of VALID_SECTIONS) {
            if (Object.prototype.hasOwnProperty.call(msg.sectionLimits, sec)) {
              const rawVal = msg.sectionLimits[sec];
              if (rawVal === null || rawVal === undefined) {
                delete nextLimits[sec];
              } else {
                nextLimits[sec] = clampNum(rawVal, 4, 1, 24);
              }
            }
          }
          room.state.sectionLimits = nextLimits;
        }
        this.broadcastRoom(room);
        return;
      }

      case 'player:select_section': {
        if (!VALID_SECTIONS.has(msg.section)) return;
        if (room.state.status !== 'LOBBY') {
          this.sendError(ws, 'Sections are locked while performing.', 'INVALID_PHASE');
          return;
        }
        if (player.section === msg.section) return;
        const cap = room.state.sectionLimits[msg.section];
        if (typeof cap === 'number' && cap > 0) {
          const currentCount = room.state.players.filter(
            (p) => p.connected && p.section === msg.section
          ).length;
          if (currentCount >= cap) {
            const label = MASS_BAND_SECTIONS.find((s) => s.id === msg.section)?.label || msg.section;
            this.sendError(ws, `${label} section is full (${currentCount}/${cap}).`, 'SECTION_FULL');
            return;
          }
        }
        player.section = msg.section;
        this.broadcastRoom(room);
        return;
      }

      case 'player:ready': {
        if (room.state.status !== 'LOBBY') return;
        player.ready = Boolean(msg.ready);
        this.broadcastRoom(room);
        return;
      }

      case 'room:start': {
        if (room.state.hostId !== player.id) {
          this.sendError(ws, 'Only the host can start the performance.', 'NOT_HOST');
          return;
        }
        if (room.state.status !== 'LOBBY') return;

        if (room.phaseTimer) clearTimeout(room.phaseTimer);
        if (room.endTimer) clearTimeout(room.endTimer);

        const startAt = Date.now() + 3200;
        room.state.status = 'COUNTDOWN';
        room.state.songStartServerMs = startAt;
        room.state.players = room.state.players
          .filter((p) => p.connected)
          .map((p) => ({
            ...p,
            gateState: 'DROPPED',
            score: 0,
            accuracy: 100,
            combo: 0,
            maxCombo: 0,
            hits: 0,
            misses: 0,
            finished: false,
          }));

        this.broadcastRoom(room);

        room.phaseTimer = setTimeout(() => {
          if (room.state.status === 'COUNTDOWN') {
            room.state.status = 'PLAYING';
            this.broadcastRoom(room);
          }
        }, 3200);

        room.endTimer = setTimeout(() => {
          if (room.state.status === 'COUNTDOWN' || room.state.status === 'PLAYING') {
            room.state.status = 'RESULTS';
            for (const p of room.state.players) p.finished = true;
            this.broadcastRoom(room);
          }
        }, (room.state.durationSec + 10) * 1000);
        return;
      }

      case 'player:telemetry': {
        if (room.state.status !== 'PLAYING' && room.state.status !== 'COUNTDOWN') return;
        const prevGate = player.gateState;
        const nextGate: SectionGateState = VALID_GATES.has(msg.gateState) ? msg.gateState : 'DROPPED';
        player.gateState = nextGate;
        player.score = clampNum(msg.score, player.score, 0, 50_000_000);
        player.accuracy = clampNum(msg.accuracy, player.accuracy, 0, 100);
        player.combo = clampNum(msg.combo, player.combo, 0, 10_000);
        player.maxCombo = clampNum(msg.maxCombo, player.maxCombo, 0, 10_000);
        player.hits = clampNum(msg.hits, player.hits, 0, 50_000);
        player.misses = clampNum(msg.misses, player.misses, 0, 50_000);
        this.scheduleTelemetryBroadcast(room, prevGate !== nextGate);
        return;
      }

      case 'player:finish': {
        player.gateState = VALID_GATES.has(msg.gateState) ? msg.gateState : player.gateState;
        player.score = clampNum(msg.score, player.score, 0, 50_000_000);
        player.accuracy = clampNum(msg.accuracy, player.accuracy, 0, 100);
        player.combo = clampNum(msg.combo, player.combo, 0, 10_000);
        player.maxCombo = clampNum(msg.maxCombo, player.maxCombo, 0, 10_000);
        player.hits = clampNum(msg.hits, player.hits, 0, 50_000);
        player.misses = clampNum(msg.misses, player.misses, 0, 50_000);
        player.finished = true;

        const connected = room.state.players.filter((p) => p.connected);
        if (connected.length > 0 && connected.every((p) => p.finished)) {
          if (room.phaseTimer) clearTimeout(room.phaseTimer);
          if (room.endTimer) clearTimeout(room.endTimer);
          room.state.status = 'RESULTS';
        }
        this.broadcastRoom(room);
        return;
      }

      case 'room:rematch': {
        if (room.state.hostId !== player.id) {
          this.sendError(ws, 'Only the host can return the party to the lobby.', 'NOT_HOST');
          return;
        }
        if (room.phaseTimer) clearTimeout(room.phaseTimer);
        if (room.endTimer) clearTimeout(room.endTimer);
        room.state.status = 'LOBBY';
        room.state.songStartServerMs = null;
        room.state.players = room.state.players
          .filter((p) => p.connected)
          .map((p) => ({
            ...p,
            ready: p.id === room.state.hostId,
            gateState: 'DROPPED',
            score: 0,
            accuracy: 100,
            combo: 0,
            maxCombo: 0,
            hits: 0,
            misses: 0,
            finished: false,
          }));
        this.broadcastRoom(room);
        return;
      }
    }
  }

  public dispose() {
    for (const room of this.rooms.values()) {
      this.clearRoomTimers(room);
    }
    this.rooms.clear();
    this.clients.clear();
  }
}

export function setupMassBandServer(httpServer: HttpServer, app: express.Express) {
  const coordinator = new MassBandCoordinator();
  const wss = new WebSocketServer({ server: httpServer, path: '/ws/mass-band' });

  wss.on('connection', (ws) => {
    coordinator.handleConnection(ws);
  });

  const heartbeat = setInterval(() => {
    coordinator.sweepDeadSockets();
  }, 20_000);

  wss.on('close', () => {
    clearInterval(heartbeat);
    coordinator.dispose();
  });

  app.get('/api/mass-band/rooms', (_req, res) => {
    res.json({ rooms: coordinator.getRoomSummaries(), serverTime: Date.now() });
  });

  return { wss, coordinator };
}
