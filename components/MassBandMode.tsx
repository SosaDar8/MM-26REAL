import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Appearance,
  BandMember,
  GameState,
  MusicTrack,
  SequencerTrack,
} from '../types';
import { DEFAULT_APPEARANCE, DEFAULT_UNIFORMS, INITIAL_TRACKS } from '../constants';
import { BandMemberVisual } from './BandMemberVisual';
import { RhythmGame, MassBandStageConfig, RhythmPerformanceStats } from './RhythmGame';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { massBandClient, MassBandClientSnapshot } from '../services/massBandClient';
import { sizzlbrickAccount } from '../services/sizzlbrickAccount';
import { SizzlBrickBadge } from './SizzlBrickBadge';
import {
  MASS_BAND_SECTIONS,
  MassBandDifficulty,
  MassBandSectionId,
  SectionGateState,
  computeMassBandMixFromPlayers,
  formatDurationClock,
  getMassBandSectionGain,
  getTrackFullDurationSec,
} from '../services/massBandTypes';

interface MassBandModeProps {
  gameState: GameState;
  onBack: () => void;
}

const SECTION_LIMIT_OPTIONS: (number | null)[] = [null, 1, 2, 3, 4, 6, 8];

export const MassBandMode: React.FC<MassBandModeProps> = ({ gameState, onBack }) => {
  const accountSnap = sizzlbrickAccount.getSnapshot();
  const defaultPlayerName = useMemo(() => {
    try {
      const saved = localStorage.getItem('MF_MASS_BAND_NAME');
      if (saved && saved.trim()) return saved.trim().slice(0, 24);
    } catch {
      // ignore storage errors
    }
    return (
      accountSnap.displayName ||
      gameState.career?.playerName ||
      gameState.director?.name ||
      'Band Captain'
    ).slice(0, 24);
  }, [accountSnap.displayName, gameState.career?.playerName, gameState.director?.name]);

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
      if (tr.isSecret) continue;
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
  const [copiedCode, setCopiedCode] = useState(false);

  // Live stem-gating & sync state
  const finishedSentRef = useRef(false);
  const consecutiveMissesRef = useRef(0);
  const lastHitAtRef = useRef(0);
  const glitchUntilRef = useRef(0);
  const gateStateRef = useRef<SectionGateState>('DROPPED');
  const liveComboRef = useRef(0);
  const statsRef = useRef({ score: 0, hits: 0, misses: 0, combo: 0, maxCombo: 0 });
  const lastTelemetrySentRef = useRef(0);

  const [localGate, setLocalGate] = useState<SectionGateState>('DROPPED');
  const [waitForStart, setWaitForStart] = useState<boolean>(false);
  const [countdownLabel, setCountdownLabel] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{ text: string; tone: 'good' | 'glitch' | 'drop' } | null>(null);

  const room = snapshot.room;
  const selfPlayer = useMemo(
    () => room?.players.find((p) => p.id === snapshot.playerId) || null,
    [room, snapshot.playerId]
  );
  const isHost = Boolean(room && snapshot.playerId && room.hostId === snapshot.playerId);

  const resolveTrackSequence = useCallback(
    (trackId: string, bpm?: number): { track: MusicTrack | undefined; sequence: SequencerTrack[]; fullDurationSec: number } => {
      const tr = playableTracks.find((t) => t.id === trackId) || playableTracks[0];
      const targetBpm = bpm || tr?.bpm || 120;
      const seq =
        tr?.sequence && tr.sequence.length > 0
          ? tr.sequence
          : getCustomTrackSequence(tr?.category || 'HYPE', targetBpm, tr?.id || trackId, tr?.schoolMusicKey);
      const fullDurationSec = getTrackFullDurationSec(tr ? { ...tr, bpm: targetBpm } : { bpm: targetBpm }, seq);
      return { track: tr, sequence: seq, fullDurationSec };
    },
    [playableTracks]
  );

  const selectedTrackFullDuration = useMemo(
    () => resolveTrackSequence(selectedTrackId).fullDurationSec,
    [resolveTrackSequence, selectedTrackId]
  );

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

  const pushTelemetry = useCallback((force: boolean = false, finished: boolean = false) => {
    const now = Date.now();
    if (!force && !finished && now - lastTelemetrySentRef.current < 220) return;
    lastTelemetrySentRef.current = now;

    const s = statsRef.current;
    const total = s.hits + s.misses;
    const accuracy = total > 0 ? Math.round((s.hits / total) * 100) : 100;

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
  }, []);

  // Stop stage audio cleanly when returning to LOBBY or RESULTS
  useEffect(() => {
    if (!room || room.status === 'LOBBY' || room.status === 'RESULTS') {
      finishedSentRef.current = false;
      setWaitForStart(false);
      setCountdownLabel(null);
      soundManager.disableMassBandMix();
      soundManager.stopSequence(false);
      if (room?.status === 'RESULTS') {
        soundManager.resumeBGMAfterPlayback();
      }
    }
  }, [room?.status]);

  // Synchronize countdown & enforce Option A glitch timeout / idle silence while performing
  useEffect(() => {
    if (!room || (room.status !== 'COUNTDOWN' && room.status !== 'PLAYING')) return;
    if (!room.songStartServerMs) return;

    soundManager.init();
    soundManager.pauseBGMForPlayback();

    finishedSentRef.current = false;
    consecutiveMissesRef.current = 0;
    lastHitAtRef.current = 0;
    glitchUntilRef.current = 0;
    liveComboRef.current = 0;
    gateStateRef.current = 'DROPPED';
    statsRef.current = { score: 0, hits: 0, misses: 0, combo: 0, maxCombo: 0 };
    setLocalGate('DROPPED');

    const startMs = room.songStartServerMs;
    let startedBannerShown = false;
    const syncCountdown = () => {
      const serverNow = massBandClient.getServerNowMs();
      const elapsed = serverNow - startMs;
      if (elapsed < 0) {
        const sec = Math.ceil(Math.abs(elapsed) / 1000);
        setWaitForStart(true);
        setCountdownLabel(sec > 0 ? String(sec) : 'GO!');
      } else {
        setWaitForStart(false);
        setCountdownLabel(null);
        if (!startedBannerShown && elapsed < 1000) {
          startedBannerShown = true;
          showFeedback('GO! HIT YOUR CUES TO LOCK IN', 'good');
        }
      }
    };

    syncCountdown();
    const timer = setInterval(() => {
      syncCountdown();
      const serverNow = massBandClient.getServerNowMs();
      const elapsed = serverNow - startMs;
      if (elapsed < 0) return;

      if (gateStateRef.current === 'GLITCH' && glitchUntilRef.current > 0 && Date.now() > glitchUntilRef.current) {
        gateStateRef.current = 'DROPPED';
        glitchUntilRef.current = 0;
        setLocalGate('DROPPED');
        showFeedback('SECTION DROPPED OUT!', 'drop');
        pushTelemetry(true, false);
      } else if (
        gateStateRef.current === 'LOCKED' &&
        elapsed > 1800 &&
        lastHitAtRef.current > 0 &&
        Date.now() - lastHitAtRef.current > 1800
      ) {
        gateStateRef.current = 'DROPPED';
        setLocalGate('DROPPED');
        showFeedback('IDLE — SECTION MUTED', 'drop');
        pushTelemetry(true, false);
      } else {
        pushTelemetry(false, false);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [room?.code, room?.status === 'COUNTDOWN' || room?.status === 'PLAYING', room?.songStartServerMs, pushTelemetry, showFeedback]);

  const handleGateHit = useCallback(
    (stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number; isPerfect: boolean }) => {
      liveComboRef.current += 1;
      statsRef.current = {
        score: stats.score,
        hits: stats.hitNotes,
        misses: stats.missCount,
        combo: liveComboRef.current,
        maxCombo: Math.max(stats.maxCombo, liveComboRef.current),
      };
      consecutiveMissesRef.current = 0;
      lastHitAtRef.current = Date.now();
      glitchUntilRef.current = 0;

      const prevGate = gateStateRef.current;
      gateStateRef.current = 'LOCKED';
      setLocalGate('LOCKED');

      if (prevGate !== 'LOCKED') {
        showFeedback('LOCKED IN!', 'good');
      } else if (stats.isPerfect && liveComboRef.current % 10 === 0) {
        showFeedback(`${liveComboRef.current}x IN THE POCKET!`, 'good');
      }
      pushTelemetry(prevGate !== 'LOCKED', false);
    },
    [pushTelemetry, showFeedback]
  );

  const triggerSlipOrDrop = useCallback(
    (missDelta: number, stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number }, slipLabel: string) => {
      liveComboRef.current = 0;
      statsRef.current = {
        score: stats.score,
        hits: stats.hitNotes,
        misses: stats.missCount,
        combo: 0,
        maxCombo: stats.maxCombo,
      };
      consecutiveMissesRef.current += Math.max(1, missDelta);

      if (consecutiveMissesRef.current === 1 && gateStateRef.current !== 'DROPPED') {
        gateStateRef.current = 'GLITCH';
        glitchUntilRef.current = Date.now() + 950;
        setLocalGate('GLITCH');
        showFeedback(slipLabel, 'glitch');
      } else {
        gateStateRef.current = 'DROPPED';
        glitchUntilRef.current = 0;
        setLocalGate('DROPPED');
        showFeedback('SECTION DROPPED OUT!', 'drop');
      }
      pushTelemetry(true, false);
    },
    [pushTelemetry, showFeedback]
  );

  const handleGateMiss = useCallback(
    (missDelta: number, stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number }) => {
      triggerSlipOrDrop(missDelta, stats, 'CUE SLIP — SECTION CRACKING!');
    },
    [triggerSlipOrDrop]
  );

  const handleGateBadTap = useCallback(
    (stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number }) => {
      triggerSlipOrDrop(1, stats, 'OFF-BEAT CRACK!');
    },
    [triggerSlipOrDrop]
  );

  // Build real BandMember[] representing all connected players in this Mass Band party on stage
  const partyMembers: BandMember[] = useMemo(() => {
    if (!room) return [];
    return room.players
      .filter((p) => p.connected)
      .map((p) => {
        const meta = MASS_BAND_SECTIONS.find((s) => s.id === p.section) || MASS_BAND_SECTIONS[0];
        return {
          id: p.id,
          name: p.id === snapshot.playerId ? `${p.name} (You)` : p.name,
          instrument: meta.instrumentType,
          marchSkill: 85,
          playSkill: 85,
          showmanship: 85,
          salary: 0,
          appearance: p.appearance || DEFAULT_APPEARANCE,
        };
      });
  }, [room?.players, snapshot.playerId]);

  const activeRoomTrack: MusicTrack = useMemo(() => {
    const resolved = room
      ? resolveTrackSequence(room.trackId, room.bpm)
      : resolveTrackSequence(selectedTrackId);
    if (resolved.track) {
      return {
        ...resolved.track,
        bpm: room?.bpm || resolved.track.bpm,
        duration: formatDurationClock(room?.durationSec || resolved.fullDurationSec),
        sequence: resolved.sequence,
      };
    }
    return {
      id: room?.trackId || 't_hype_1',
      title: room?.trackTitle || 'Neck (Tribute)',
      artist: 'Mass Band',
      bpm: room?.bpm || 100,
      isCustom: false,
      duration: formatDurationClock(room?.durationSec || 80),
      category: 'HYPE',
      sequence: resolved.sequence,
    };
  }, [room?.trackId, room?.trackTitle, room?.bpm, room?.durationSec, resolveTrackSequence, selectedTrackId]);

  const mySectionMeta = MASS_BAND_SECTIONS.find((s) => s.id === (selfPlayer?.section || preferredSection)) || MASS_BAND_SECTIONS[0];

  const massBandStageConfig: MassBandStageConfig | undefined = useMemo(() => {
    if (!room || (room.status !== 'COUNTDOWN' && room.status !== 'PLAYING')) return undefined;
    const isLive = room.status === 'COUNTDOWN' || room.status === 'PLAYING';
    const memberGates: Record<string, SectionGateState> = {};
    for (const p of room.players) {
      if (!p.connected) continue;
      memberGates[p.id] = isLive && p.id === snapshot.playerId ? localGate : p.gateState;
    }

    const sectionsSummary = MASS_BAND_SECTIONS.map((sec) => {
      const mix = liveSectionMix[sec.id];
      const secPlayers = room.players
        .filter((p) => p.connected && p.section === sec.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          score: p.id === snapshot.playerId ? statsRef.current.score : p.score,
          gateState: p.id === snapshot.playerId ? localGate : p.gateState,
        }));
      return {
        id: sec.id,
        shortLabel: sec.shortLabel,
        icon: sec.icon,
        activeCount: mix.activeCount,
        glitchCount: mix.glitchCount,
        totalCount: mix.totalCount,
        gain: getMassBandSectionGain(mix.activeCount, mix.glitchCount),
        isMine: selfPlayer?.section === sec.id,
        players: secPlayers,
      };
    });

    const elapsedSec = room.songStartServerMs
      ? Math.max(0, Math.floor((massBandClient.getServerNowMs() - room.songStartServerMs) / 1000))
      : 0;
    const remaining = Math.max(10, (room.durationSec || activeRoomTrack.bpm) - elapsedSec);

    return {
      waitForStart,
      countdownLabel,
      roomSeed: `${room.code}_${room.trackId}_${room.songStartServerMs || 0}`,
      initialTimeLeftSec: room.durationSec ? Math.max(1, room.durationSec - elapsedSec) : remaining,
      localGate,
      sectionLabel: mySectionMeta.label,
      sectionIcon: mySectionMeta.icon,
      myPlayerId: snapshot.playerId || '',
      feedbackBanner,
      sectionsSummary,
      memberGates,
      onGateHit: handleGateHit,
      onGateMiss: handleGateMiss,
      onGateBadTap: handleGateBadTap,
    };
  }, [
    room,
    snapshot.playerId,
    localGate,
    liveSectionMix,
    selfPlayer?.section,
    waitForStart,
    countdownLabel,
    mySectionMeta.label,
    mySectionMeta.icon,
    feedbackBanner,
    handleGateHit,
    handleGateMiss,
    handleGateBadTap,
    activeRoomTrack.bpm,
  ]);

  const handleRhythmComplete = useCallback(
    (finalScore: number, _crowdEnergy: number, accuracy?: number, _playedTrack?: MusicTrack, stats?: RhythmPerformanceStats) => {
      if (finishedSentRef.current) return;
      finishedSentRef.current = true;
      const hits = stats?.hitNotes ?? statsRef.current.hits;
      const misses = stats?.missCount ?? statsRef.current.misses;
      const maxCombo = stats?.maxCombo ?? statsRef.current.maxCombo;
      const total = hits + misses;
      const accPct = accuracy !== undefined
        ? Math.round(accuracy * 100)
        : total > 0
          ? Math.round((hits / total) * 100)
          : 100;

      statsRef.current = {
        score: finalScore,
        hits,
        misses,
        combo: 0,
        maxCombo,
      };

      massBandClient.send({
        type: 'player:finish',
        gateState: gateStateRef.current,
        score: finalScore,
        accuracy: accPct,
        combo: 0,
        maxCombo,
        hits,
        misses,
      });
    },
    []
  );

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.init();
    const { track: chosenTrack, fullDurationSec } = resolveTrackSequence(selectedTrackId);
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
      durationSec: fullDurationSec,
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
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-2 bg-slate-900/90 border-b border-amber-500/30 backdrop-blur-md shrink-0">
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
              Perform the full song live with your party. Empty sections stay silent; missing cues glitches then drops your stem.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SizzlBrickBadge compact={false} className="!py-1 hidden md:flex" />
          <SizzlBrickBadge compact={true} className="!py-1 md:hidden" />
          {room && (
            <>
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
            </>
          )}
        </div>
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
                    <span className="text-[11px] font-mono text-amber-200/70">Full-song stage show</span>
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
                      Arrangement Track (Plays Full Song: {formatDurationClock(selectedTrackFullDuration)})
                    </label>
                    <select
                      value={selectedTrackId}
                      onChange={(e) => setSelectedTrackId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded px-3 py-2 text-sm font-semibold text-white outline-none"
                    >
                      {playableTracks.map((tr) => {
                        const dur = getTrackFullDurationSec(tr);
                        return (
                          <option key={tr.id} value={tr.id}>
                            {tr.title} — {formatDurationClock(dur)} • {tr.bpm} BPM ({tr.category})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Cue Difficulty
                    </label>
                    <div className="flex gap-2">
                      {(['easy', 'medium', 'hard'] as MassBandDifficulty[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDifficulty(d)}
                          className={`flex-1 py-2 rounded text-xs font-bold uppercase border cursor-pointer ${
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
                      const { fullDurationSec } = resolveTrackSequence(tr.id, tr.bpm);
                      massBandClient.send({
                        type: 'room:config',
                        trackId: tr.id,
                        trackTitle: tr.title,
                        bpm: tr.bpm,
                        durationSec: fullDurationSec,
                      });
                    }}
                    className="bg-slate-950 border border-amber-500/50 rounded px-3 py-1.5 text-xs font-bold text-white"
                  >
                    {playableTracks.map((tr) => {
                      const dur = getTrackFullDurationSec(tr);
                      return (
                        <option key={tr.id} value={tr.id}>
                          {tr.title} — {formatDurationClock(dur)} ({tr.bpm} BPM)
                        </option>
                      );
                    })}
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

                  <span className="px-2.5 py-1.5 bg-slate-950 border border-cyan-500/40 rounded text-xs font-mono font-bold text-cyan-300">
                    FULL SONG · {formatDurationClock(room.durationSec)}
                  </span>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 bg-slate-950 border border-slate-700 rounded text-amber-300 font-bold">
                    🎵 {room.trackTitle} ({room.bpm} BPM)
                  </span>
                  <span className="px-2 py-1 bg-slate-950 border border-slate-700 rounded uppercase text-cyan-300">
                    {room.difficulty} • FULL SONG {formatDurationClock(room.durationSec)}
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

      {/* VIEW 3: LIVE STAGE USING REAL RHYTHM GAME + PARTY MEMBERS */}
      {room && (room.status === 'COUNTDOWN' || room.status === 'PLAYING') && massBandStageConfig && (
        <main className="relative z-10 flex-1 overflow-hidden flex">
          <RhythmGame
            key={`${room.code}-${room.songStartServerMs || 0}`}
            difficulty={room.difficulty}
            forceTrack={activeRoomTrack}
            musicLibrary={playableTracks}
            members={partyMembers}
            uniform={playerUniform}
            dmUniform={playerUniform}
            majoretteUniform={playerUniform}
            guardUniform={playerUniform}
            environment="STADIUM"
            tuneType="STAND"
            inputMode={gameState.settings?.inputMode || 'PC'}
            instrumentDesigns={gameState.instrumentDesigns}
            logoGrid={gameState.identity?.bandLogo}
            gameState={gameState}
            director={gameState.director}
            massBandConfig={massBandStageConfig}
            onComplete={handleRhythmComplete}
          />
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
