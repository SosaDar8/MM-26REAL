import { Appearance, InstrumentType } from '../types';

export type MassBandSectionId =
  | 'SNARE'
  | 'TENORS'
  | 'BASS_DRUM'
  | 'CYMBALS'
  | 'TRUMPET'
  | 'MELLOPHONE'
  | 'TROMBONE'
  | 'TUBA'
  | 'WOODWINDS';

export type SectionGateState = 'LOCKED' | 'GLITCH' | 'DROPPED';

export type MassBandDifficulty = 'easy' | 'medium' | 'hard';

export type MassBandRoomStatus = 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'RESULTS';

export interface MassBandSectionMeta {
  id: MassBandSectionId;
  label: string;
  shortLabel: string;
  family: 'PERCUSSION' | 'BRASS' | 'WOODWIND';
  icon: string;
  accentHex: string;
  instrumentType: InstrumentType;
  roleHint: string;
}

export const MASS_BAND_SECTIONS: MassBandSectionMeta[] = [
  {
    id: 'SNARE',
    label: 'Snareline',
    shortLabel: 'Snares',
    family: 'PERCUSSION',
    icon: '🥁',
    accentHex: '#f59e0b',
    instrumentType: InstrumentType.SNARE,
    roleHint: 'Crisp rimshots & driving battery chops',
  },
  {
    id: 'TENORS',
    label: 'Tenors / Quints',
    shortLabel: 'Tenors',
    family: 'PERCUSSION',
    icon: '🪘',
    accentHex: '#fb923c',
    instrumentType: InstrumentType.TENOR_QUADS,
    roleHint: 'Melodic tom runs & quad sweeps',
  },
  {
    id: 'BASS_DRUM',
    label: 'Bass Drums',
    shortLabel: 'Bass Drum',
    family: 'PERCUSSION',
    icon: '💥',
    accentHex: '#ef4444',
    instrumentType: InstrumentType.BASS,
    roleHint: 'Tonal splits & stadium chest thump',
  },
  {
    id: 'CYMBALS',
    label: 'Cymbal Line',
    shortLabel: 'Cymbals',
    family: 'PERCUSSION',
    icon: '✨',
    accentHex: '#eab308',
    instrumentType: InstrumentType.CYMBAL,
    roleHint: 'Sizzles, chokes & hi-hat shimmer',
  },
  {
    id: 'TRUMPET',
    label: 'Trumpets',
    shortLabel: 'Trumpets',
    family: 'BRASS',
    icon: '🎺',
    accentHex: '#38bdf8',
    instrumentType: InstrumentType.TRUMPET,
    roleHint: 'Lead melody & screaming upper brass',
  },
  {
    id: 'MELLOPHONE',
    label: 'Mellophones',
    shortLabel: 'Mellos',
    family: 'BRASS',
    icon: '📯',
    accentHex: '#818cf8',
    instrumentType: InstrumentType.MELLOPHONE,
    roleHint: 'Mid-voice counter-melodies & sustains',
  },
  {
    id: 'TROMBONE',
    label: 'Trombones & Bari',
    shortLabel: 'Bones',
    family: 'BRASS',
    icon: '🎶',
    accentHex: '#c084fc',
    instrumentType: InstrumentType.TROMBONE,
    roleHint: 'Gritty brass punches & chord pads',
  },
  {
    id: 'TUBA',
    label: 'Tubas / Sousas',
    shortLabel: 'Tubas',
    family: 'BRASS',
    icon: '🔊',
    accentHex: '#34d399',
    instrumentType: InstrumentType.TUBA,
    roleHint: 'Heavy basslines & stadium-shaking crank',
  },
  {
    id: 'WOODWINDS',
    label: 'Woodwinds',
    shortLabel: 'Winds',
    family: 'WOODWIND',
    icon: '🎷',
    accentHex: '#2dd4bf',
    instrumentType: InstrumentType.SAX,
    roleHint: 'Piccolo runs, clarinet & sax textures',
  },
];

export interface MassBandSectionMix {
  activeCount: number;
  glitchCount: number;
  totalCount: number;
}

export function createEmptyMassBandMix(): Record<MassBandSectionId, MassBandSectionMix> {
  return {
    SNARE: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    TENORS: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    BASS_DRUM: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    CYMBALS: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    TRUMPET: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    MELLOPHONE: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    TROMBONE: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    TUBA: { activeCount: 0, glitchCount: 0, totalCount: 0 },
    WOODWINDS: { activeCount: 0, glitchCount: 0, totalCount: 0 },
  };
}

export function mapTrackInstrumentToMassBandSection(instName: string): MassBandSectionId | null {
  const i = (instName || '').toLowerCase().trim();
  if (!i) return null;

  // Check drumline Bass Drum before Tuba/bass brass
  if (
    i === 'kick' ||
    i.includes('bass drum') ||
    i.includes('concert bass') ||
    i.includes('drop bass') ||
    i.includes('tonal bass') ||
    i.includes('tonbass') ||
    i.includes('marching bass')
  ) {
    return 'BASS_DRUM';
  }
  if (i.includes('snare') || i.includes('whistle') || i.includes('mace')) {
    return 'SNARE';
  }
  if (i.includes('tenor') || i.includes('quad') || i.includes('quint') || i.includes('spock')) {
    return 'TENORS';
  }
  if (i.includes('cymbal') || i.includes('hat') || i.includes('crash')) {
    return 'CYMBALS';
  }
  if (
    i.includes('piccolo') ||
    i.includes('flute') ||
    i.includes('clarinet') ||
    i.includes('sax') ||
    i.includes('woodwind')
  ) {
    return 'WOODWINDS';
  }
  if (i.includes('trombone') || i.includes('bone') || i.includes('baritone') || i.includes('euph')) {
    return 'TROMBONE';
  }
  if (i.includes('mello') || i.includes('horn')) {
    return 'MELLOPHONE';
  }
  if (i === 'bass' || i.includes('tuba') || i.includes('sousa') || i.includes('bass line')) {
    return 'TUBA';
  }
  if (i === 'melody' || i.includes('trumpet') || i.includes('cornet')) {
    return 'TRUMPET';
  }
  return null;
}

/**
 * Noticeable headcount loudness curve for live roster playback.
 * 0 members -> 0 (strict silence, no ghost audio)
 * 1 -> 1.00x, 2 -> 1.24x, 4 -> 1.48x, 8 -> 1.72x, cap 1.85x
 */
export function getEnsembleSectionGain(memberCount: number): number {
  if (!Number.isFinite(memberCount) || memberCount <= 0) return 0;
  if (memberCount === 1) return 1.0;
  return Math.min(1.85, 1.0 + Math.log2(memberCount) * 0.24);
}

/**
 * Mass Band multiplayer loudness & glitch attenuation curve.
 * Larger sections cut noticeably louder in the mix:
 * 0 active -> 0 (strict silence / dropped out)
 * 1 -> 1.00x, 2 -> 1.28x, 3 -> 1.44x, 4 -> 1.56x, 6 -> 1.72x, 8+ -> 1.84x..1.95x
 */
export function getMassBandSectionGain(activeCount: number, glitchCount: number = 0): number {
  if (!Number.isFinite(activeCount) || activeCount <= 0) return 0;
  const cleanScale = activeCount === 1 ? 1.0 : Math.min(1.95, 1.0 + Math.log2(activeCount) * 0.28);
  if (glitchCount <= 0) return cleanScale;
  const glitchRatio = Math.min(1, glitchCount / activeCount);
  // If everyone in the section is missing cues, duck & fracture; if some are locked in, subtle dip
  const penalty = glitchRatio >= 1 ? 0.62 : 1 - glitchRatio * 0.28;
  return cleanScale * penalty;
}

export interface MassBandPlayer {
  id: string;
  name: string;
  section: MassBandSectionId;
  ready: boolean;
  connected: boolean;
  gateState: SectionGateState;
  score: number;
  accuracy: number; // 0..100
  combo: number;
  maxCombo: number;
  hits: number;
  misses: number;
  finished: boolean;
  appearance?: Appearance;
  accentColor?: string;
}

export interface MassBandRoomState {
  code: string;
  name: string;
  hostId: string;
  status: MassBandRoomStatus;
  trackId: string;
  trackTitle: string;
  bpm: number;
  difficulty: MassBandDifficulty;
  durationSec: number;
  sectionLimits: Partial<Record<MassBandSectionId, number | null>>;
  players: MassBandPlayer[];
  songStartServerMs: number | null;
  updatedAt: number;
}

export interface MassBandRoomSummary {
  code: string;
  name: string;
  hostName: string;
  status: MassBandRoomStatus;
  trackTitle: string;
  bpm: number;
  difficulty: MassBandDifficulty;
  playerCount: number;
}

export function computeMassBandMixFromPlayers(
  players: MassBandPlayer[]
): Record<MassBandSectionId, MassBandSectionMix> {
  const mix = createEmptyMassBandMix();
  for (const p of players) {
    const bucket = mix[p.section];
    if (!bucket) continue;
    bucket.totalCount += 1;
    if (!p.connected) continue;
    if (p.gateState === 'LOCKED') {
      bucket.activeCount += 1;
    } else if (p.gateState === 'GLITCH') {
      bucket.activeCount += 1;
      bucket.glitchCount += 1;
    }
  }
  return mix;
}

export function parseTrackDurationSec(duration?: string): number {
  if (!duration || typeof duration !== 'string') return 0;
  const parts = duration.trim().split(':').map(Number);
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return Math.max(0, parts[0] * 60 + parts[1]);
  }
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  }
  return 0;
}

/**
 * Computes the full song duration in seconds using both the track's declared duration ("M:SS")
 * and the full note sequence length (steps * 15 / bpm), whichever captures the complete arrangement.
 */
export function getTrackFullDurationSec(
  track?: { duration?: string; bpm?: number; sequence?: { notes?: unknown[] }[] } | null,
  sequence?: { notes?: unknown[] }[]
): number {
  const declaredSec = parseTrackDurationSec(track?.duration);
  const seqTracks = (sequence && sequence.length > 0 ? sequence : track?.sequence) || [];
  const bpm = track?.bpm && Number.isFinite(track.bpm) && track.bpm > 0 ? track.bpm : 120;
  const maxSteps = seqTracks.reduce((max, t) => Math.max(max, t?.notes?.length || 0), 0);
  const seqSec = maxSteps > 0 ? Math.round((maxSteps * 15) / bpm) : 0;
  const raw = Math.max(declaredSec, seqSec);
  if (raw <= 0) return 60;
  return Math.min(900, Math.max(10, raw));
}

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export type MassBandClientMessage =
  | { type: 'clock:ping'; clientTime: number }
  | { type: 'rooms:list' }
  | {
      type: 'room:create';
      roomName?: string;
      playerName: string;
      section?: MassBandSectionId;
      trackId: string;
      trackTitle: string;
      bpm: number;
      difficulty: MassBandDifficulty;
      durationSec?: number;
      appearance?: Appearance;
      accentColor?: string;
    }
  | {
      type: 'room:join';
      code: string;
      playerId?: string;
      playerName: string;
      section?: MassBandSectionId;
      appearance?: Appearance;
      accentColor?: string;
    }
  | { type: 'room:leave' }
  | {
      type: 'room:config';
      trackId?: string;
      trackTitle?: string;
      bpm?: number;
      difficulty?: MassBandDifficulty;
      durationSec?: number;
      sectionLimits?: Partial<Record<MassBandSectionId, number | null>>;
    }
  | { type: 'player:select_section'; section: MassBandSectionId }
  | { type: 'player:ready'; ready: boolean }
  | { type: 'room:start' }
  | {
      type: 'player:telemetry';
      gateState: SectionGateState;
      score: number;
      accuracy: number;
      combo: number;
      maxCombo: number;
      hits: number;
      misses: number;
    }
  | {
      type: 'player:finish';
      gateState: SectionGateState;
      score: number;
      accuracy: number;
      combo: number;
      maxCombo: number;
      hits: number;
      misses: number;
    }
  | { type: 'room:rematch' };

export type MassBandServerMessage =
  | { type: 'clock:pong'; clientTime: number; serverTime: number }
  | { type: 'rooms:list'; rooms: MassBandRoomSummary[]; serverTime: number }
  | { type: 'room:state'; room: MassBandRoomState; playerId: string; serverTime: number }
  | { type: 'room:error'; message: string; code?: string }
  | { type: 'room:left' };
