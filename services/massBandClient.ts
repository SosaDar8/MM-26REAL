import {
  MassBandClientMessage,
  MassBandRoomState,
  MassBandRoomSummary,
  MassBandServerMessage,
} from './massBandTypes';

export interface MassBandClientSnapshot {
  connected: boolean;
  connecting: boolean;
  playerId: string | null;
  room: MassBandRoomState | null;
  openRooms: MassBandRoomSummary[];
  lastError: string | null;
  clockOffsetMs: number;
}

type Listener = (snapshot: MassBandClientSnapshot) => void;

export class MassBandClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private bestRttMs = Infinity;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private intentionallyClosed = false;
  private pendingMessages: MassBandClientMessage[] = [];
  private lastJoinCredentials: {
    code: string;
    playerName: string;
    appearance?: any;
    accentColor?: string;
  } | null = null;

  private state: MassBandClientSnapshot = {
    connected: false,
    connecting: false,
    playerId: null,
    room: null,
    openRooms: [],
    lastError: null,
    clockOffsetMs: 0,
  };

  public getSnapshot(): MassBandClientSnapshot {
    return this.state;
  }

  public getServerNowMs(): number {
    return Date.now() + this.state.clockOffsetMs;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(partial: Partial<MassBandClientSnapshot>) {
    this.state = { ...this.state, ...partial };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  public clearError() {
    if (this.state.lastError) {
      this.emit({ lastError: null });
    }
  }

  public connect() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.intentionallyClosed = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws/mass-band`;
    this.emit({ connecting: true });

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.ws !== ws) return;
        this.emit({ connected: true, connecting: false, lastError: null });
        this.syncClock();
        this.send({ type: 'rooms:list' });

        // Rejoin active room idempotently if reconnecting after a drop
        if (this.lastJoinCredentials && this.state.room && this.state.playerId) {
          this.send({
            type: 'room:join',
            code: this.lastJoinCredentials.code,
            playerId: this.state.playerId,
            playerName: this.lastJoinCredentials.playerName,
            appearance: this.lastJoinCredentials.appearance,
            accentColor: this.lastJoinCredentials.accentColor,
          });
        }

        while (this.pendingMessages.length > 0 && ws.readyState === WebSocket.OPEN) {
          const next = this.pendingMessages.shift();
          if (next) ws.send(JSON.stringify(next));
        }
      };

      ws.onmessage = (evt) => {
        if (this.ws !== ws) return;
        let msg: MassBandServerMessage;
        try {
          msg = JSON.parse(evt.data);
        } catch {
          return;
        }
        this.handleServerMessage(msg);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this.ws = null;
        this.emit({ connected: false, connecting: false });
        if (!this.intentionallyClosed && this.state.room) {
          this.reconnectTimer = setTimeout(() => {
            this.connect();
          }, 1500);
        }
      };

      ws.onerror = () => {
        if (this.ws !== ws) return;
        this.emit({ connecting: false });
      };
    } catch {
      this.emit({ connected: false, connecting: false, lastError: 'Unable to open Mass Band connection.' });
    }
  }

  public disconnect() {
    this.intentionallyClosed = true;
    this.pendingMessages = [];
    this.lastJoinCredentials = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'room:leave' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.bestRttMs = Infinity;
    this.emit({
      connected: false,
      connecting: false,
      playerId: null,
      room: null,
      lastError: null,
      clockOffsetMs: 0,
    });
  }

  private syncClock() {
    this.bestRttMs = Infinity;
    [0, 200, 450].forEach((delay) => {
      setTimeout(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.send({ type: 'clock:ping', clientTime: Date.now() });
        }
      }, delay);
    });
  }

  private handleServerMessage(msg: MassBandServerMessage) {
    switch (msg.type) {
      case 'clock:pong': {
        const now = Date.now();
        const rtt = Math.max(0, now - msg.clientTime);
        if (rtt <= this.bestRttMs) {
          this.bestRttMs = rtt;
          const estimatedServerNow = msg.serverTime + rtt / 2;
          this.emit({ clockOffsetMs: Math.round(estimatedServerNow - now) });
        }
        break;
      }
      case 'rooms:list': {
        this.emit({ openRooms: msg.rooms || [] });
        break;
      }
      case 'room:state': {
        this.lastJoinCredentials = this.lastJoinCredentials
          ? { ...this.lastJoinCredentials, code: msg.room.code }
          : { code: msg.room.code, playerName: msg.room.players.find((p) => p.id === msg.playerId)?.name || 'Member' };
        this.emit({
          room: msg.room,
          playerId: msg.playerId,
          lastError: null,
        });
        break;
      }
      case 'room:error': {
        this.emit({ lastError: msg.message || 'Action rejected by party host.' });
        break;
      }
      case 'room:left': {
        this.lastJoinCredentials = null;
        this.emit({ room: null, playerId: null });
        this.send({ type: 'rooms:list' });
        break;
      }
    }
  }

  public send(msg: MassBandClientMessage) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.pendingMessages.push(msg);
      this.connect();
      return;
    }
    try {
      this.ws.send(JSON.stringify(msg));
    } catch {
      this.pendingMessages.push(msg);
    }
  }

  public rememberJoinInfo(info: {
    code: string;
    playerName: string;
    appearance?: any;
    accentColor?: string;
  }) {
    this.lastJoinCredentials = info;
  }
}

export const massBandClient = new MassBandClient();
