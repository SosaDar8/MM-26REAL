import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Appearance,
  GameState,
  MusicTrack,
  SequencerTrack,
} from '../types';
import { DEFAULT_APPEARANCE, DEFAULT_UNIFORMS, INITIAL_TRACKS } from '../constants';
import { BandMemberVisual } from './BandMemberVisual';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { massBandClient, MassBandClientSnapshot } from '../services/massBandClient';
import {
  MASS_BAND_SECTIONS,
  MassBandDifficulty,
  MassBandSectionId,
  SectionGateState,
  computeMassBandMixFromPlayers,
  getMassBandSectionGain,
} from '../services/massBandTypes';

interface MassBandModeProps {
  gameState: GameState;
  onBack: () => void;
}

interface HighwayNote {
  id: number;
  lane: number;
  targetMs: number;
  hit: boolean;
  missed: boolean;
}

const LANE_KEYS = ['D', 'F', 'J', 'K'];
const LANE_HEX = ['#22c55e', '#ef4444', '#eab308', '#3b82f6'];
const SECTION_LIMIT_OPTIONS: (number | null)[] = [null, 1, 2, 3, 4, 6, 8];
const TRAVEL_MS = 1450;

export const MassBandMode: React.FC<MassBandModeProps> = ({ gameState, onBack }) => {
  const defaultPlayerName = useMemo(() => {
    try {
      const saved = localStorage.getItem('MF_MASS_BAND_NAME');
      if (saved && saved.trim()) return saved.trim().slice(0, 24);
    } catch {
      // ignore storage errors
    }
    return (
      gameState.career?.playerName ||
      gameState.director?.name ||
      'Band Captain'
    ).slice(0, 24);
  }, [gameState.career?.playerName, gameState.director?.name]);

  const playerAppearance: Appearance = useMemo(() => {
    return gameState.career?.playerAppearance || gameState.director?.appearance || DEFAULT_APPEARANCE;
  }, [gameState.career?.playerAppearance, gameState.director?.appearance]);

  const playerUniform = useMemo(() => {
    return (
      gameState.uniforms?.find((u) => u.id === gameState.currentUniformId) ||
      gameState.uniforms?.[0] ||
      DEFAULT_UNIFORMS[0]
    );
  }, [gameState.uniforms, gameState.currentUniformId]);

  const playableTracks = useMemo(() => {
    const merged = [...(gameState.musicLibrary || []), ...INITIAL_TRACKS];
    const seen = new Set<string>();
    const list: MusicTrack[] = [];
    for (const tr of merged) {
      if (!tr || !tr.id || seen.has(tr.id)) continue;
      if (tr.category === 'CHANT' && (!tr.sequence || tr.sequence.length === 0)) continue;
      seen.add(tr.id);
      list.push(tr);
    }
    return list;
  }, [gameState.musicLibrary]);

  const [snapshot, setSnapshot] = useState<MassBandClientSnapshot>(() => massBandClient.getSnapshot());
  const [playerName, setPlayerName] = useState<string>(defaultPlayerName);
  const [preferredSection, setPreferredSection] = useState<MassBandSectionId>('SNARE');
  const [roomNameInput, setRoomNameInput] = useState<string>('');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [selectedTrackId, setSelectedTrackId] = useState<string>(() => {
    const neck = playableTracks.find((t) => t.id === 't_hype_1');
    return neck?.id || playableTracks[0]?.id || 't_hype_1';
  });
  const [selectedDifficulty, setSelectedDifficulty] = useState<MassBandDifficulty>('medium');
  const [selectedDuration, setSelectedDuration] = useState<number>(60);
  const [copiedCode, setCopiedCode] = useState(false);

  // Live performance refs & UI state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const notesRef = useRef<HighwayNote[]>([]);
  const nextNoteIdRef = useRef(1);
  const audioStartedRef = useRef(false);
  const finishedSentRef = useRef(false);
  const consecutiveMissesRef = useRef(0);
  const lastHitAtRef = useRef(0);
  const glitchUntilRef = useRef(0);
  const gateStateRef = useRef<SectionGateState>('DROPPED');
  const statsRef = useRef({ score: 0, hits: 0, misses: 0, combo: 0, maxCombo: 0 });
  const lastTelemetrySentRef = useRef(0);

  const [localGate, setLocalGate] = useState<SectionGateState>('DROPPED');
  const [countdownLabel, setCountdownLabel] = useState<string | null>(null);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(60);
  const [hudStats, setHudStats] = useState({ score: 0, accuracy: 100, combo: 0, maxCombo: 0, hits: 0, misses: 0 });
  const [laneFlash, setLaneFlash] = useState<boolean[]>([false, false, false, false]);
  const [feedbackBanner, setFeedbackBanner] = useState<{ text: string; tone: 'good' | 'glitch' | 'drop' } | null>(null);

  const room = snapshot.room;
  const selfPlayer = useMemo(
    () => room?.players.find((p) => p.id === snapshot.playerId) || null,
    [room, snapshot.playerId]
  );
  const isHost = Boolean(room && snapshot.playerId && room.hostId === snapshot.playerId);

  // Connect WebSocket client on mount and clean up audio/socket on unmount
  useEffect(() => {
    const unsub = massBandClient.subscribe(setSnapshot);
    massBandClient.connect();
    const refreshList = setInterval(() => {
      if (!massBandClient.getSnapshot().room) {
        massBandClient.send({ type: 'rooms:list' });
      }
    }, 4500);

    return () => {
      clearInterval(refreshList);
      unsub();
      soundManager.disableMassBandMix();
      soundManager.stopSequence(false);
      soundManager.resumeBGMAfterPlayback();
      massBandClient.disconnect();
    };
  }, []);

  useEffect(() => {
    try {
      if (playerName.trim()) {
        localStorage.setItem('MF_MASS_BAND_NAME', playerName.trim());
      }
    } catch {
      // ignore
    }
  }, [playerName]);

  const resolveTrackSequence = useCallback(
    (trackId: string, bpm: number): { track: MusicTrack | undefined; sequence: SequencerTrack[] } => {
      const tr = playableTracks.find((t) => t.id === trackId) || playableTracks[0];
      const seq =
        tr?.sequence && tr.sequence.length > 0
          ? tr.sequence
          : getCustomTrackSequence(tr?.category || 'HYPE', bpm || tr?.bpm || 120, tr?.id || trackId);
      return { track: tr, sequence: seq };
    },
    [playableTracks]
  );

  // Compute live section mix (overlaying local optimistic gate for 0ms local audio latency)
  const liveSectionMix = useMemo(() => {
    if (!room) return computeMassBandMixFromPlayers([]);
    const isLive = room.status === 'COUNTDOWN' || room.status === 'PLAYING';
    const effectivePlayers = room.players.map((p) =>
      isLive && p.id === snapshot.playerId ? { ...p, gateState: localGate } : p
    );
    return computeMassBandMixFromPlayers(effectivePlayers);
  }, [room, snapshot.playerId, localGate]);

  // Keep SoundManager's live Mass Band mix synchronized continuously during gameplay
  useEffect(() => {
    if (room && (room.status === 'COUNTDOWN' || room.status === 'PLAYING')) {
      soundManager.enableMassBandMix(liveSectionMix);
    } else {
      soundManager.disableMassBandMix();
    }
  }, [room?.status, liveSectionMix]);

  const showFeedback = useCallback((text: string, tone: 'good' | 'glitch' | 'drop') => {
    setFeedbackBanner({ text, tone });
    setTimeout(() => {
      setFeedbackBanner((prev) => (prev?.text === text ? null : prev));
    }, 650);
  }, []);

  const pushTelemetry = useCallback(
    (force: boolean = false, finished: boolean = false) => {
      const now = Date.now();
      if (!force && !finished && now - lastTelemetrySentRef.current < 220) return;
      lastTelemetrySentRef.current = now;

      const s = statsRef.current;
      const total = s.hits + s.misses;
      const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 100;
      setHudStats({ ...s, accuracy });

      massBandClient.send({
        type: finished ? 'player:finish' : 'player:telemetry',
        gateState: gateStateRef.current,
        score: s.score,
        accuracy,
        combo: s.combo,
        maxCombo: s.maxCombo,
        hits: s.hits,
        misses: s.misses,
      });
    },
    []
  );

  // Stop stage audio cleanly when transitioning back to LOBBY or RESULTS
  useEffect(() => {
    if (!room || room.status === 'LOBBY' || room.status === 'RESULTS') {
      audioStartedRef.current = false;
      finishedSentRef.current = false;
      soundManager.disableMassBandMix();
      soundManager.stopSequence(false);
      if (room?.status === 'RESULTS') {
        soundManager.resumeBGMAfterPlayback();
      }
    }
  }, [room?.status]);

  // Synchronized Stage Performance Loop (COUNTDOWN -> PLAYING -> RESULTS)
  useEffect(() => {
    if (!room || (room.status !== 'COUNTDOWN' && room.status !== 'PLAYING')) return;
    if (!room.songStartServerMs) return;

    soundManager.init();
    soundManager.pauseBGMForPlayback();

    const startMs = room.songStartServerMs;
    const durationMs = (room.durationSec || 60) * 1000;
    const bpm = room.bpm || 120;
    const beatMs = 60000 / bpm;
    const stepMs =
      room.difficulty === 'hard'
        ? Math.max(260, beatMs / 2)
        : room.difficulty === 'medium'
          ? Math.max(360, beatMs)
          : Math.max(540, beatMs * 1.5);

    // Build deterministic shared note schedule so everyone in the same party plays locked to the exact beat!
    const generatedNotes: HighwayNote[] = [];
    let seed = room.code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 17);
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };

    let t = 0; // First note lands right on Beat 1 (GO!)
    let idSeq = 1;
    while (t < durationMs - 1400) {
      const lane = Math.floor(nextRand() * 4);
      generatedNotes.push({
        id: idSeq++,
        lane,
        targetMs: t,
        hit: false,
        missed: false,
      });
      if (room.difficulty === 'hard' && t > 1500 && nextRand() > 0.78) {
        const chordLane = (lane + 1 + Math.floor(nextRand() * 3)) % 4;
        generatedNotes.push({
          id: idSeq++,
          lane: chordLane,
          targetMs: t,
          hit: false,
          missed: false,
        });
      }
      t += stepMs;
    }

    notesRef.current = generatedNotes;
    nextNoteIdRef.current = idSeq;
    audioStartedRef.current = false;
    finishedSentRef.current = false;
    consecutiveMissesRef.current = 0;
    lastHitAtRef.current = 0;
    glitchUntilRef.current = 0;
    gateStateRef.current = 'DROPPED';
    statsRef.current = { score: 0, hits: 0, misses: 0, combo: 0, maxCombo: 0 };
    setLocalGate('DROPPED');
    setHudStats({ score: 0, accuracy: 100, combo: 0, maxCombo: 0, hits: 0, misses: 0 });
    setTimeLeftSec(room.durationSec);

    const { sequence } = resolveTrackSequence(room.trackId, bpm);
    let rafId = 0;

    const tick = () => {
      const serverNow = massBandClient.getServerNowMs();
      const songElapsed = serverNow - startMs;

      if (songElapsed < 0) {
        const secLeft = Math.ceil(Math.abs(songElapsed) / 1000);
        setCountdownLabel(secLeft > 0 ? String(secLeft) : 'GO!');
      } else {
        setCountdownLabel(songElapsed < 600 ? 'PLAY!' : null);
        if (!audioStartedRef.current) {
          audioStartedRef.current = true;
          soundManager.enableMassBandMix(computeMassBandMixFromPlayers(room.players));
          soundManager.startSequence(sequence, bpm, true, undefined, false);
        }
      }

      const remaining = Math.max(0, Math.ceil((durationMs - Math.max(0, songElapsed)) / 1000));
      setTimeLeftSec(remaining);

      // Process missed notes
      let newlyMissed = 0;
      const notes = notesRef.current;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (!n.hit && !n.missed && songElapsed - n.targetMs > 185) {
          n.missed = true;
          newlyMissed++;
        }
      }

      if (newlyMissed > 0) {
        statsRef.current.misses += newlyMissed;
        statsRef.current.combo = 0;
        consecutiveMissesRef.current += newlyMissed;

        if (consecutiveMissesRef.current === 1 && gateStateRef.current !== 'DROPPED') {
          gateStateRef.current = 'GLITCH';
          glitchUntilRef.current = Date.now() + 950;
          setLocalGate('GLITCH');
          showFeedback('CUE SLIP — SECTION CRACKING!', 'glitch');
        } else {
          gateStateRef.current = 'DROPPED';
          glitchUntilRef.current = 0;
          setLocalGate('DROPPED');
          showFeedback('SECTION DROPPED OUT!', 'drop');
        }
        pushTelemetry(true, false);
      } else {
        // Recover timeout from GLITCH -> DROPPED if no hit landed before glitch window ends
        if (gateStateRef.current === 'GLITCH' && Date.now() > glitchUntilRef.current) {
          gateStateRef.current = 'DROPPED';
          setLocalGate('DROPPED');
          pushTelemetry(true, false);
        }
        // Inactivity guard: if player stops hitting notes for > 1.65s while song is active, drop section out (no auto-play)
        if (
          gateStateRef.current === 'LOCKED' &&
          songElapsed > 1650 &&
          lastHitAtRef.current > 0 &&
          Date.now() - lastHitAtRef.current > 1650
        ) {
          gateStateRef.current = 'DROPPED';
          setLocalGate('DROPPED');
          showFeedback('IDLE — SECTION MUTED', 'drop');
          pushTelemetry(true, false);
        }
      }

      // Periodic score/telemetry heartbeat
      pushTelemetry(false, false);

      // Draw highway canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const strikeY = h * 0.86;
          const laneW = w / 4;

          // Subtle lane dividers
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 2;
          for (let l = 1; l < 4; l++) {
            ctx.beginPath();
            ctx.moveTo(l * laneW, 0);
            ctx.lineTo(l * laneW, h);
            ctx.stroke();
          }

          // Strike zone bar
          ctx.fillStyle =
            gateStateRef.current === 'LOCKED'
              ? 'rgba(34, 197, 94, 0.2)'
              : gateStateRef.current === 'GLITCH'
                ? 'rgba(245, 158, 11, 0.24)'
                : 'rgba(239, 68, 68, 0.2)';
          ctx.fillRect(0, strikeY - 14, w, 28);
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, strikeY);
          ctx.lineTo(w, strikeY);
          ctx.stroke();

          // Target receptors
          for (let l = 0; l < 4; l++) {
            const cx = l * laneW + laneW / 2;
            ctx.beginPath();
            ctx.arc(cx, strikeY, 18, 0, Math.PI * 2);
            ctx.strokeStyle = LANE_HEX[l];
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          // Render falling notes
          for (let i = 0; i < notes.length; i++) {
            const note = notes[i];
            if (note.hit || note.missed) continue;
            const timeUntil = note.targetMs - songElapsed;
            if (timeUntil > TRAVEL_MS || timeUntil < -220) continue;

            const progress = 1 - timeUntil / TRAVEL_MS;
            const cx = note.lane * laneW + laneW / 2;
            const cy = progress * strikeY;
            const radius = 13 + progress * 6;

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fillStyle = LANE_HEX[note.lane];
            ctx.shadowColor = LANE_HEX[note.lane];
            ctx.shadowBlur = 12;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      if (songElapsed >= durationMs && !finishedSentRef.current) {
        finishedSentRef.current = true;
        soundManager.stopSequence(false);
        pushTelemetry(true, true);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [room?.code, room?.status, room?.songStartServerMs, room?.trackId, room?.bpm, room?.difficulty, room?.durationSec, resolveTrackSequence, pushTelemetry, showFeedback]);

  const triggerLaneHit = useCallback(
    (laneIdx: number) => {
      if (!room || (room.status !== 'COUNTDOWN' && room.status !== 'PLAYING')) return;
      if (!room.songStartServerMs) return;

      soundManager.init();
      setLaneFlash((prev) => prev.map((v, i) => (i === laneIdx ? true : v)));
      setTimeout(() => {
        setLaneFlash((prev) => prev.map((v, i) => (i === laneIdx ? false : v)));
      }, 110);

      const songElapsed = massBandClient.getServerNowMs() - room.songStartServerMs;
      const notes = notesRef.current;

      // Find closest unhit, unmissed note in lane within ±185ms window
      let bestNote: HighwayNote | null = null;
      let bestDelta = Infinity;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.hit || n.missed || n.lane !== laneIdx) continue;
        const delta = Math.abs(n.targetMs - songElapsed);
        if (delta <= 185 && delta < bestDelta) {
          bestDelta = delta;
          bestNote = n;
        }
      }

      if (bestNote) {
        bestNote.hit = true;
        const isPerfect = bestDelta <= 75;
        statsRef.current.hits += 1;
        statsRef.current.combo += 1;
        statsRef.current.maxCombo = Math.max(statsRef.current.maxCombo, statsRef.current.combo);
        statsRef.current.score += (isPerfect ? 150 : 100) + Math.min(200, statsRef.current.combo * 8);

        consecutiveMissesRef.current = 0;
        lastHitAtRef.current = Date.now();
        const prevGate = gateStateRef.current;
        gateStateRef.current = 'LOCKED';
        setLocalGate('LOCKED');

        if (prevGate !== 'LOCKED') {
          showFeedback('LOCKED IN!', 'good');
        } else if (isPerfect && statsRef.current.combo % 5 === 0) {
          showFeedback(`${statsRef.current.combo}x IN THE POCKET!`, 'good');
        }
        pushTelemetry(prevGate !== 'LOCKED', false);
      } else {
        // Early/empty strike -> brief miss crack
        statsRef.current.misses += 1;
        statsRef.current.combo = 0;
        consecutiveMissesRef.current += 1;

        if (consecutiveMissesRef.current === 1 && gateStateRef.current !== 'DROPPED') {
          gateStateRef.current = 'GLITCH';
          glitchUntilRef.current = Date.now() + 900;
          setLocalGate('GLITCH');
          showFeedback('OFF-BEAT CRACK!', 'glitch');
        } else {
          gateStateRef.current = 'DROPPED';
          glitchUntilRef.current = 0;
          setLocalGate('DROPPED');
          showFeedback('SECTION DROPPED!', 'drop');
        }
        pushTelemetry(true, false);
      }
    },
    [room, pushTelemetry, showFeedback]
  );

  // Keyboard bindings (D, F, J, K + arrow keys)
  useEffect(() => {
    if (!room || (room.status !== 'COUNTDOWN' && room.status !== 'PLAYING')) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'd' || k === 'arrowleft') triggerLaneHit(0);
      else if (k === 'f' || k === 'arrowdown') triggerLaneHit(1);
      else if (k === 'j' || k === 'arrowup') triggerLaneHit(2);
      else if (k === 'k' || k === 'arrowright') triggerLaneHit(3);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room?.status, triggerLaneHit]);

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.init();
    const chosenTrack = playableTracks.find((t) => t.id === selectedTrackId) || playableTracks[0];
    const cleanName = playerName.trim() || 'Band Captain';
    massBandClient.rememberJoinInfo({
      code: '',
      playerName: cleanName,
      appearance: playerAppearance,
      accentColor: gameState.identity?.primaryColor,
    });
    massBandClient.send({
      type: 'room:create',
      roomName: roomNameInput.trim() || `${cleanName}'s Mass Band`,
      playerName: cleanName,
      section: preferredSection,
      trackId: chosenTrack?.id || 't_hype_1',
      trackTitle: chosenTrack?.title || 'Neck (Tribute)',
      bpm: chosenTrack?.bpm || 100,
      difficulty: selectedDifficulty,
      durationSec: selectedDuration,
      appearance: playerAppearance,
      accentColor: gameState.identity?.primaryColor,
    });
  };

  const handleJoinRoom = (codeOverride?: string) => {
    const code = (codeOverride ?? joinCodeInput).trim().toUpperCase();
    if (!code) return;
    soundManager.init();
    const cleanName = playerName.trim() || 'Section Player';
    massBandClient.rememberJoinInfo({
      code,
      playerName: cleanName,
      appearance: playerAppearance,
      accentColor: gameState.identity?.primaryColor,
    });
    massBandClient.send({
      type: 'room:join',
      code,
      playerName: cleanName,
      section: preferredSection,
      appearance: playerAppearance,
      accentColor: gameState.identity?.primaryColor,
    });
  };

  const handleCopyCode = () => {
    if (!room) return;
    try {
      navigator.clipboard?.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleExitToTitle = () => {
    soundManager.disableMassBandMix();
    soundManager.stopSequence(false);
    soundManager.resumeBGMAfterPlayback();
    massBandClient.disconnect();
    onBack();
  };

  const mySectionMeta = MASS_BAND_SECTIONS.find((s) => s.id === (selfPlayer?.section || preferredSection)) || MASS_BAND_SECTIONS[0];

  return (
    <div className="w-full h-full bg-slate-950 text-white flex flex-col overflow-hidden relative">
      {/* Stadium Floodlight Ambient Backdrop */}
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          background:
            'radial-gradient(circle at 20% 10%, rgba(245,158,11,0.28), transparent 45%), radial-gradient(circle at 80% 10%, rgba(16,185,129,0.24), transparent 45%), linear-gradient(180deg, #090d16 0%, #030712 100%)',
        }}
      />

      {/* Top Navigation Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-900/90 border-b border-amber-500/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={handleExitToTitle}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            ← Back
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg">🏟️</span>
              <h1 className="text-base sm:text-lg font-black tracking-wider uppercase text-amber-400">
                Mass Band Multiplayer
              </h1>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                  snapshot.connected
                    ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
                    : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                }`}
              >
                {snapshot.connected ? 'LIVE SYNC' : snapshot.connecting ? 'CONNECTING...' : 'OFFLINE'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Play together by section. Empty sections stay silent; missing cues glitches then drops your stem.
            </p>
          </div>
        </div>

        {room && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 rounded text-xs font-mono font-black text-amber-300 cursor-pointer"
              title="Copy Room Code"
            >
              CODE: {room.code} {copiedCode ? '✓ COPIED' : '📋'}
            </button>
            <button
              onClick={() => massBandClient.send({ type: 'room:leave' })}
              className="px-2.5 py-1 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 rounded text-xs font-bold text-rose-200 cursor-pointer"
            >
              Leave Party
            </button>
          </div>
        )}
      </header>

      {/* Error Toast */}
      {snapshot.lastError && (
        <div className="relative z-30 mx-4 mt-2 px-3 py-2 bg-rose-950/90 border border-rose-500 rounded flex items-center justify-between text-xs text-rose-100">
          <span>⚠️ {snapshot.lastError}</span>
          <button onClick={() => massBandClient.clearError()} className="font-bold text-rose-300 hover:text-white ml-4 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* VIEW 1: PARTY BROWSER & CREATE/JOIN */}
      {!room && (
        <main className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-6xl mx-auto space-y-5">
            {/* Player Identity & Preferred Section */}
            <section className="bg-slate-900/85 border border-slate-700/80 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                  <BandMemberVisual
                    instrument={mySectionMeta.instrumentType}
                    uniform={playerUniform}
                    appearance={playerAppearance}
                    scale={0.42}
                    noBounce={true}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Your Band Member Name
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter player name"
                    className="bg-slate-950 border border-slate-600 focus:border-amber-400 rounded px-3 py-1.5 text-sm font-bold text-white outline-none w-56"
                  />
                </div>
              </div>

              <div className="flex-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                  Preferred Section ({mySectionMeta.label})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MASS_BAND_SECTIONS.map((sec) => {
                    const active = preferredSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setPreferredSection(sec.id)}
                        className={`px-2.5 py-1 rounded text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                          active
                            ? 'bg-amber-500 text-black border-amber-300 shadow'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <span>{sec.icon}</span>
                        <span>{sec.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Create vs Join Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Create Party */}
              <form
                onSubmit={handleCreateRoom}
                className="bg-slate-900/90 border-2 border-amber-500/40 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-black uppercase tracking-wider text-amber-300">
                      Host a Mass Band Party
                    </h2>
                    <span className="text-[11px] font-mono text-amber-200/70">Set song &amp; section caps</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Party Name (Optional)
                    </label>
                    <input
                      type="text"
                      maxLength={36}
                      value={roomNameInput}
                      onChange={(e) => setRoomNameInput(e.target.value)}
                      placeholder={`${playerName || 'Captain'}'s Fifth Quarter`}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded px-3 py-2 text-sm text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Arrangement Track
                    </label>
                    <select
                      value={selectedTrackId}
                      onChange={(e) => setSelectedTrackId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded px-3 py-2 text-sm font-semibold text-white outline-none"
                    >
                      {playableTracks.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.title} — {tr.bpm} BPM ({tr.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                        Cue Difficulty
                      </label>
                      <div className="flex gap-1">
                        {(['easy', 'medium', 'hard'] as MassBandDifficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedDifficulty(d)}
                            className={`flex-1 py-1.5 rounded text-xs font-bold uppercase border cursor-pointer ${
                              selectedDifficulty === d
                                ? 'bg-amber-500 text-black border-amber-300'
                                : 'bg-slate-950 text-slate-300 border-slate-700'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                        Performance Length
                      </label>
                      <div className="flex gap-1">
                        {[45, 60, 90].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setSelectedDuration(sec)}
                            className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${
                              selectedDuration === sec
                                ? 'bg-cyan-500 text-black border-cyan-300'
                                : 'bg-slate-950 text-slate-300 border-slate-700'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black uppercase tracking-widest rounded-lg shadow-lg cursor-pointer transition-transform active:scale-[0.99]"
                >
                  Create Mass Band Party ▶
                </button>
              </form>

              {/* Join by Code & Open Parties */}
              <div className="bg-slate-900/90 border-2 border-emerald-500/40 rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black uppercase tracking-wider text-emerald-300">
                    Join a Party
                  </h2>
                  <button
                    type="button"
                    onClick={() => massBandClient.send({ type: 'rooms:list' })}
                    className="text-xs font-mono text-emerald-300 hover:text-emerald-200 underline cursor-pointer"
                  >
                    Refresh List
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="ENTER ROOM CODE (E.G. K7M2P)"
                    className="flex-1 bg-slate-950 border border-slate-700 focus:border-emerald-400 rounded px-3 py-2 text-sm font-mono uppercase tracking-widest text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleJoinRoom()}
                    disabled={!joinCodeInput.trim()}
                    className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-black uppercase text-xs tracking-wider rounded cursor-pointer"
                  >
                    Join
                  </button>
                </div>

                <div className="flex-1 flex flex-col min-h-[200px]">
                  <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
                    Open Parties ({snapshot.openRooms.length})
                  </div>
                  {snapshot.openRooms.length === 0 ? (
                    <div className="flex-1 border border-dashed border-slate-700 rounded-lg flex flex-col items-center justify-center p-6 text-center text-slate-400 text-xs">
                      <span className="text-2xl mb-2">🥁</span>
                      <p>No active parties yet. Host one on the left or enter a friend&apos;s room code!</p>
                    </div>
                  ) : (
                    <div className="space-y-2 overflow-y-auto max-h-60 pr-1">
                      {snapshot.openRooms.map((r) => (
                        <div
                          key={r.code}
                          className="bg-slate-950/90 border border-slate-700 hover:border-emerald-500/70 rounded-lg p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white truncate">{r.name}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">
                                {r.code}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 truncate mt-0.5">
                              Host: {r.hostName} • {r.trackTitle} ({r.bpm} BPM) • {r.playerCount} online
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleJoinRoom(r.code)}
                            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase rounded shrink-0 cursor-pointer"
                          >
                            {r.status === 'LOBBY' ? 'Join' : 'Drop In'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* VIEW 2: STAGING LOBBY */}
      {room && room.status === 'LOBBY' && (
        <main className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-4">
          {/* Song & Host Configuration Strip */}
          <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                Staging Lobby • Pick Your Section
              </div>
              <h2 className="text-xl font-black text-white">{room.name}</h2>
              <div className="text-xs text-slate-400 mt-0.5">
                {room.players.filter((p) => p.connected).length} band members connected • Sections with 0 players will not sound.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isHost ? (
                <>
                  <select
                    aria-label="Party Song"
                    value={room.trackId}
                    onChange={(e) => {
                      const tr = playableTracks.find((t) => t.id === e.target.value);
                      if (!tr) return;
                      massBandClient.send({
                        type: 'room:config',
                        trackId: tr.id,
                        trackTitle: tr.title,
                        bpm: tr.bpm,
                      });
                    }}
                    className="bg-slate-950 border border-amber-500/50 rounded px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {playableTracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title} ({tr.bpm} BPM)
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Party Difficulty"
                    value={room.difficulty}
                    onChange={(e) =>
                      massBandClient.send({
                        type: 'room:config',
                        difficulty: e.target.value as MassBandDifficulty,
                      })
                    }
                    className="bg-slate-950 border border-slate-600 rounded px-2.5 py-1.5 text-xs font-bold uppercase text-white"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>

                  <select
                    aria-label="Performance Duration"
                    value={room.durationSec}
                    onChange={(e) =>
                      massBandClient.send({
                        type: 'room:config',
                        durationSec: Number(e.target.value),
                      })
                    }
                    className="bg-slate-950 border border-slate-600 rounded px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <option value={45}>45s</option>
                    <option value={60}>60s</option>
                    <option value={90}>90s</option>
                  </select>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-amber-300 font-bold">
                    🎵 {room.trackTitle} ({room.bpm} BPM)
                  </span>
                  <span className="px-2 py-1 bg-slate-950 border border-slate-700 rounded uppercase text-cyan-300">
                    {room.difficulty} • {room.durationSec}s
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 9 Interactive Section Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 flex-1">
            {MASS_BAND_SECTIONS.map((sec) => {
              const secPlayers = room.players.filter((p) => p.connected && p.section === sec.id);
              const cap = room.sectionLimits[sec.id] ?? null;
              const isMine = selfPlayer?.section === sec.id;
              const isFull = cap !== null && secPlayers.length >= cap && !isMine;
              const projectedGain = getMassBandSectionGain(secPlayers.length, 0);

              return (
                <div
                  key={sec.id}
                  onClick={() => {
                    if (!isFull && !isMine) {
                      massBandClient.send({ type: 'player:select_section', section: sec.id });
                    }
                  }}
                  className={`rounded-xl border-2 p-3.5 transition-all flex flex-col justify-between gap-2.5 ${
                    isMine
                      ? 'bg-slate-900 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.22)]'
                      : isFull
                        ? 'bg-slate-900/50 border-slate-800 opacity-70 cursor-not-allowed'
                        : 'bg-slate-900/80 border-slate-700 hover:border-cyan-400/70 cursor-pointer'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{sec.icon}</span>
                        <div>
                          <div className="font-black text-sm uppercase tracking-wide text-white flex items-center gap-1.5">
                            <span>{sec.label}</span>
                            {isMine && (
                              <span className="text-[9px] px-1.5 py-0.5 bg-amber-400 text-black rounded font-black">
                                YOUR SECTION
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400">{sec.roleHint}</div>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-xs font-mono font-black px-2 py-0.5 rounded border ${
                          secPlayers.length === 0
                            ? 'bg-slate-950 border-slate-700 text-slate-500'
                            : isFull
                              ? 'bg-rose-950 border-rose-500/60 text-rose-300'
                              : 'bg-emerald-950 border-emerald-500/60 text-emerald-300'
                        }`}
                      >
                        {secPlayers.length} / {cap ?? '∞'}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 mt-1">
                        {secPlayers.length === 0 ? 'SILENT (0)' : `MIX ${projectedGain.toFixed(2)}x`}
                      </div>
                    </div>
                  </div>

                  {/* Assigned Players List */}
                  <div className="flex flex-wrap gap-1.5 min-h-[30px] items-center">
                    {secPlayers.length === 0 ? (
                      <span className="text-[11px] font-mono text-slate-500 italic">
                        Empty — section will stay silent
                      </span>
                    ) : (
                      secPlayers.map((p) => (
                        <span
                          key={p.id}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${
                            p.id === snapshot.playerId
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-slate-950 border-slate-700 text-slate-200'
                          }`}
                        >
                          {p.id === room.hostId && <span title="Party Host">👑</span>}
                          <span>{p.name}</span>
                          {p.ready ? (
                            <span className="text-emerald-400">✓</span>
                          ) : (
                            <span className="text-slate-500">•</span>
                          )}
                        </span>
                      ))
                    )}
                  </div>

                  {/* Host Section Cap Selector */}
                  {isHost && (
                    <div
                      className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="text-[10px] font-mono uppercase text-slate-400">Host Cap:</span>
                      <div className="flex gap-1">
                        {SECTION_LIMIT_OPTIONS.map((opt) => {
                          const selected = cap === opt;
                          return (
                            <button
                              key={String(opt)}
                              type="button"
                              onClick={() =>
                                massBandClient.send({
                                  type: 'room:config',
                                  sectionLimits: { [sec.id]: opt },
                                })
                              }
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border cursor-pointer ${
                                selected
                                  ? 'bg-cyan-500 text-black border-cyan-300'
                                  : 'bg-slate-950 text-slate-400 border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              {opt === null ? '∞' : opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Ready & Start Footer */}
          <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs font-mono text-slate-300">
              <span>
                Ready:{' '}
                <strong className="text-emerald-400">
                  {room.players.filter((p) => p.connected && p.ready).length}
                </strong>{' '}
                / {room.players.filter((p) => p.connected).length}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">
                Active Sections:{' '}
                <strong className="text-amber-300">
                  {MASS_BAND_SECTIONS.filter((s) => liveSectionMix[s.id].totalCount > 0).length} / 9
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  massBandClient.send({ type: 'player:ready', ready: !(selfPlayer?.ready ?? false) })
                }
                className={`px-5 py-2.5 rounded-lg font-black uppercase text-xs tracking-wider border cursor-pointer ${
                  selfPlayer?.ready
                    ? 'bg-emerald-500 text-black border-emerald-300'
                    : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                }`}
              >
                {selfPlayer?.ready ? '✓ Ready' : 'Ready Up'}
              </button>

              {isHost && (
                <button
                  type="button"
                  onClick={() => massBandClient.send({ type: 'room:start' })}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black uppercase text-xs tracking-widest rounded-lg shadow-lg cursor-pointer"
                >
                  Start Mass Band Show ▶
                </button>
              )}
            </div>
          </div>
        </main>
      )}

      {/* VIEW 3: LIVE STAGE & RHYTHM PERFORMANCE */}
      {room && (room.status === 'COUNTDOWN' || room.status === 'PLAYING') && (
        <main className="relative z-10 flex-1 overflow-hidden p-3 sm:p-4 flex flex-col lg:flex-row gap-4">
          {/* Left: Live Section Stem Mixer & Visualizer */}
          <section className="lg:w-[44%] bg-slate-900/90 border border-slate-700 rounded-xl p-3.5 flex flex-col gap-3 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <div className="text-[10px] font-mono uppercase text-amber-400">
                  Live Section Mixer (Option A: Gated Stems)
                </div>
                <div className="text-sm font-black text-white">
                  {room.trackTitle} • {room.bpm} BPM
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-lg font-black text-cyan-300">{timeLeftSec}s</div>
                <div className="text-[10px] text-slate-400 uppercase">Remaining</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
              {MASS_BAND_SECTIONS.map((sec) => {
                const secPlayers = room.players
                  .filter((p) => p.connected && p.section === sec.id)
                  .map((p) => (p.id === snapshot.playerId ? { ...p, gateState: localGate } : p));
                const mix = liveSectionMix[sec.id];
                const gain = getMassBandSectionGain(mix.activeCount, mix.glitchCount);
                const isGlitch = mix.activeCount > 0 && mix.glitchCount >= mix.activeCount;
                const isEmpty = mix.totalCount === 0;
                const isDropped = !isEmpty && mix.activeCount === 0;
                const isMySection = selfPlayer?.section === sec.id;

                return (
                  <div
                    key={sec.id}
                    className={`rounded-lg border p-2.5 transition-all ${
                      isEmpty
                        ? 'bg-slate-950/50 border-slate-800/70 opacity-45'
                        : isDropped
                          ? 'bg-rose-950/40 border-rose-500/60'
                          : isGlitch
                            ? 'bg-amber-950/50 border-amber-400 animate-pulse'
                            : 'bg-emerald-950/35 border-emerald-500/60'
                    } ${isMySection ? 'ring-2 ring-amber-400/70' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span>{sec.icon}</span>
                        <span className="font-black text-xs uppercase truncate text-white">{sec.shortLabel}</span>
                        {isMySection && (
                          <span className="text-[9px] px-1 bg-amber-400 text-black font-black rounded">YOU</span>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded ${
                          isEmpty
                            ? 'bg-slate-800 text-slate-500'
                            : isDropped
                              ? 'bg-rose-900 text-rose-200'
                              : isGlitch
                                ? 'bg-amber-500 text-black'
                                : 'bg-emerald-500 text-black'
                        }`}
                      >
                        {isEmpty
                          ? 'EMPTY'
                          : isDropped
                            ? 'DROPPED'
                            : isGlitch
                              ? `GLITCH ${gain.toFixed(1)}x`
                              : `${mix.activeCount} ON • ${gain.toFixed(2)}x`}
                      </span>
                    </div>

                    {/* Loudness Meter Bar */}
                    <div className="mt-2 h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-150 ${
                          isDropped || isEmpty
                            ? 'bg-slate-700'
                            : isGlitch
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                        }`}
                        style={{
                          width: `${isEmpty || isDropped ? 0 : Math.min(100, Math.round((gain / 1.95) * 100))}%`,
                        }}
                      />
                    </div>

                    {secPlayers.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {secPlayers.map((p) => (
                          <span
                            key={p.id}
                            className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                              p.gateState === 'LOCKED'
                                ? 'bg-emerald-900/70 text-emerald-200'
                                : p.gateState === 'GLITCH'
                                  ? 'bg-amber-900/80 text-amber-200'
                                  : 'bg-rose-950 text-rose-300'
                            }`}
                          >
                            {p.name}: {p.score}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right: Player Note Highway & Stem Gate Controls */}
          <section className="flex-1 bg-slate-900/95 border-2 border-amber-500/40 rounded-xl p-3 sm:p-4 flex flex-col gap-3 relative overflow-hidden">
            {/* Local Section Stem Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 rounded-lg px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">{mySectionMeta.icon}</span>
                <div>
                  <div className="text-xs font-black uppercase text-white">
                    Controlling: {mySectionMeta.label}
                  </div>
                  <div
                    className={`text-[11px] font-mono font-bold ${
                      localGate === 'LOCKED'
                        ? 'text-emerald-400'
                        : localGate === 'GLITCH'
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {localGate === 'LOCKED'
                      ? '● STEM LOCKED IN (PLAYING)'
                      : localGate === 'GLITCH'
                        ? '▲ GLITCHING! HIT NEXT CUE TO RECOVER'
                        : '■ DROPPED TO SILENCE — HIT CUES TO PLAY'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 font-mono text-xs">
                <div>
                  <span className="text-slate-400">SCORE </span>
                  <strong className="text-amber-300 text-sm">{hudStats.score}</strong>
                </div>
                <div>
                  <span className="text-slate-400">COMBO </span>
                  <strong className="text-cyan-300 text-sm">{hudStats.combo}x</strong>
                </div>
                <div>
                  <span className="text-slate-400">ACC </span>
                  <strong className="text-emerald-300 text-sm">{hudStats.accuracy}%</strong>
                </div>
              </div>
            </div>

            {/* Rhythm Canvas Highway */}
            <div className="relative flex-1 bg-slate-950 rounded-xl border border-slate-800 overflow-hidden flex items-center justify-center min-h-[260px]">
              <canvas
                ref={canvasRef}
                width={520}
                height={380}
                className="w-full h-full object-contain"
              />

              {countdownLabel && (
                <div className="absolute inset-0 bg-black/55 flex items-center justify-center pointer-events-none">
                  <div className="text-6xl font-black tracking-widest text-amber-400 drop-shadow-[0_0_25px_rgba(245,158,11,0.85)] animate-bounce">
                    {countdownLabel}
                  </div>
                </div>
              )}

              {feedbackBanner && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none">
                  <div
                    className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-lg border ${
                      feedbackBanner.tone === 'good'
                        ? 'bg-emerald-500 text-black border-emerald-200'
                        : feedbackBanner.tone === 'glitch'
                          ? 'bg-amber-400 text-black border-amber-100'
                          : 'bg-rose-600 text-white border-rose-300'
                    }`}
                  >
                    {feedbackBanner.text}
                  </div>
                </div>
              )}
            </div>

            {/* Touch / Keyboard Trigger Pads */}
            <div className="grid grid-cols-4 gap-2">
              {LANE_KEYS.map((keyLabel, idx) => (
                <button
                  key={keyLabel}
                  type="button"
                  onMouseDown={() => triggerLaneHit(idx)}
                  onTouchStart={(e) => {
                    e.preventDefault();
                    triggerLaneHit(idx);
                  }}
                  className={`py-3.5 rounded-lg font-black text-base tracking-widest border-2 transition-transform cursor-pointer select-none ${
                    laneFlash[idx] ? 'scale-95 brightness-125' : ''
                  }`}
                  style={{
                    backgroundColor: laneFlash[idx] ? LANE_HEX[idx] : 'rgba(15,23,42,0.95)',
                    borderColor: LANE_HEX[idx],
                    color: laneFlash[idx] ? '#000' : '#fff',
                  }}
                >
                  {keyLabel}
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* VIEW 4: ENCORE RESULTS */}
      {room && room.status === 'RESULTS' && (
        <main className="relative z-10 flex-1 overflow-y-auto p-6 flex items-center justify-center">
          <div className="w-full max-w-3xl bg-slate-900/95 border-2 border-amber-500/60 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="text-center space-y-1">
              <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
                Mass Band Performance Complete
              </div>
              <h2 className="text-3xl font-black uppercase text-white">{room.trackTitle}</h2>
              <p className="text-sm text-slate-300">
                Combined Band Score:{' '}
                <strong className="text-amber-300 font-mono text-lg">
                  {room.players.reduce((sum, p) => sum + p.score, 0).toLocaleString()}
                </strong>
              </p>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {[...room.players]
                .sort((a, b) => b.score - a.score)
                .map((p, idx) => {
                  const sec = MASS_BAND_SECTIONS.find((s) => s.id === p.section);
                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        p.id === snapshot.playerId
                          ? 'bg-amber-950/30 border-amber-400'
                          : 'bg-slate-950/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-lg font-black font-mono text-amber-400 w-6">#{idx + 1}</span>
                        <div>
                          <div className="font-bold text-sm text-white truncate">
                            {p.name} {p.id === snapshot.playerId ? '(You)' : ''}
                          </div>
                          <div className="text-xs text-slate-400">
                            {sec?.icon} {sec?.label} • Max Combo {p.maxCombo}x • {p.hits} hits / {p.misses} misses
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-base font-black text-amber-300">{p.score.toLocaleString()}</div>
                        <div className="text-xs text-emerald-400">{p.accuracy}% ACC</div>
                      </div>
                    </div>
                  );
                })}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {isHost ? (
                <button
                  type="button"
                  onClick={() => massBandClient.send({ type: 'room:rematch' })}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black uppercase text-xs tracking-widest rounded-lg cursor-pointer"
                >
                  Back to Party Lobby
                </button>
              ) : (
                <div className="px-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-slate-300">
                  Waiting for Host to start next song...
                </div>
              )}
              <button
                type="button"
                onClick={handleExitToTitle}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold uppercase text-xs tracking-wider rounded-lg cursor-pointer"
              >
                Return to Title
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
};
