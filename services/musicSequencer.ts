import { SequencerTrack, SongCategory } from '../types';
import { JSU_NECK_STEPS, JSU_NECK_TRACKS, ScoreSubEvent } from './neckScoreData';
import { SWAG_SURF_STEPS, SWAG_SURF_TRACKS } from './swagSurfScoreData';
import { BIG_BALLIN_STEPS, BIG_BALLIN_TRACKS } from './bigBallinScoreData';
import { JSU_STEPS, JSU_TRACKS } from './jsuScoreData';
import { DANGER_STEPS, DANGER_TRACKS } from './dangerScoreData';
import { GET_READY_STEPS, GET_READY_TRACKS } from './getReadyScoreData';
import { SANGRIA_WINE_STEPS, SANGRIA_WINE_TRACKS } from './sangriaWineScoreData';
import { STACKS_STEPS, STACKS_TRACKS } from './stacksScoreData';
import { IM_SO_GLAD_STEPS, IM_SO_GLAD_TRACKS } from './imSoGladScoreData';
import { FOUR_HUNDRED_DEGREES_STEPS, FOUR_HUNDRED_DEGREES_TRACKS } from './fourHundredDegreesScoreData';
import { BEFORE_I_LET_GO_STEPS, BEFORE_I_LET_GO_TRACKS } from './beforeILetGoScoreData';
import { ESPN_THEME_STEPS, ESPN_THEME_TRACKS } from './espnThemeScoreData';
import { COLD_HEARTED_SNAKE_STEPS, COLD_HEARTED_SNAKE_TRACKS } from './coldHeartedSnakeScoreData';
import { MR_ICE_CREAM_MAN_STEPS, MR_ICE_CREAM_MAN_TRACKS } from './mrIceCreamManScoreData';
import { BLACK_AND_BLUES_STEPS, BLACK_AND_BLUES_TRACKS } from './blackAndBluesScoreData';
import { TRIBUTE_BOB_MARLEY_STEPS, TRIBUTE_BOB_MARLEY_TRACKS } from './tributeBobMarleyScoreData';
import { NO_HANDS_STEPS, NO_HANDS_TRACKS } from './noHandsScoreData';
import { SET_IT_OFF_STEPS, SET_IT_OFF_TRACKS } from './setItOffScoreData';
import { WIPE_ME_DOWN_STEPS, WIPE_ME_DOWN_TRACKS } from './wipeMeDownScoreData';
import { KNUCK_IF_YOU_BUCK_STEPS, KNUCK_IF_YOU_BUCK_TRACKS } from './knuckIfYouBuckScoreData';
import { RIGHT_ABOVE_IT_STEPS, RIGHT_ABOVE_IT_TRACKS } from './rightAboveItScoreData';
import { DROWNING_STEPS, DROWNING_TRACKS } from './drowningScoreData';
import { LIL_DEMON_STEPS, LIL_DEMON_TRACKS } from './lilDemonScoreData';
import { TWO_THOUSAND_EXCURSION_STEPS, TWO_THOUSAND_EXCURSION_TRACKS } from './twoThousandExcursionScoreData';
import { MONEY_ON_MONEY_STEPS, MONEY_ON_MONEY_TRACKS } from './moneyOnMoneyScoreData';

// Full Marching Band Track Indices
const KICK = 0;
const SNARE = 1;
const CYMBAL = 2; // 'hat' channel: 1 = crash, 2 = choke, 3 = ride, 4 = sizzle/hat
const TUBA = 3;
const TRUMPET = 4;
const QUINTS = 5;
const TONBASS = 6;
const TROMBONE = 7;
const BARITONE = 8; // Baritone / Euphonium
const MELLOPHONE = 9;
const FLUTE = 10;
const PICCOLO = 11;
const CLARINET = 12;
const SAX = 13;

// Helper to create blank full-band tracks
const createBlankTracks = (steps: number): SequencerTrack[] => [
    { instrument: 'kick', notes: Array(steps).fill(0) },
    { instrument: 'snare', notes: Array(steps).fill(0) },
    { instrument: 'hat', notes: Array(steps).fill(0) },
    { instrument: 'tuba', notes: Array(steps).fill(0) },         // Sousaphone / Tuba
    { instrument: 'trumpet', notes: Array(steps).fill(0) },      // Lead & Soprano Trumpets
    { instrument: 'quints', notes: Array(steps).fill(0) },       // Tenors / Quads (1..6)
    { instrument: 'tonal bass', notes: Array(steps).fill(0) },   // Marching Bass splits (1..5)
    { instrument: 'trombone', notes: Array(steps).fill(0) },     // Marching Trombones
    { instrument: 'baritone', notes: Array(steps).fill(0) },     // Baritones / Euphoniums
    { instrument: 'mellophone', notes: Array(steps).fill(0) },   // Mellophones / Horns
    { instrument: 'flute', notes: Array(steps).fill(0) },        // Concert Flutes
    { instrument: 'piccolo', notes: Array(steps).fill(0) },      // Screaming Piccolos
    { instrument: 'clarinet', notes: Array(steps).fill(0) },     // Clarinets
    { instrument: 'saxophone', notes: Array(steps).fill(0) }     // Alto / Tenor Saxophones
];

interface NoteSpec {
    s: number;
    p: number;
    d?: number;
    dyn?: string;
    art?: string[];
}

const putNote = (
    t: SequencerTrack[],
    trackIdx: number,
    step: number,
    pitch: number,
    duration: number = 1,
    dynamics?: string,
    articulations?: string[]
) => {
    if (!t[trackIdx] || step < 0 || step >= t[trackIdx].notes.length || pitch <= 0) return;
    if (duration === 1 && !dynamics && (!articulations || articulations.length === 0)) {
        t[trackIdx].notes[step] = pitch;
    } else {
        const obj: any = { pitch, duration };
        if (dynamics) obj.dynamics = dynamics;
        if (articulations && articulations.length > 0) obj.articulations = articulations;
        t[trackIdx].notes[step] = obj;
    }
};

const putList = (
    t: SequencerTrack[],
    trackIdx: number,
    list: NoteSpec[],
    stepOffset: number = 0,
    transpose: number = 0,
    dynamics?: string,
    articulations?: string[]
) => {
    list.forEach(n => {
        putNote(
            t,
            trackIdx,
            stepOffset + n.s,
            n.p + transpose,
            n.d || 1,
            n.dyn || dynamics,
            n.art || articulations
        );
    });
};

// Orchestrates a full-band melody statement (Part 1 0..31 or Part 4 96..127 LOUD!)
// Keeps entire melody contour intact when boosting screamer octaves on the out-chorus.
const orchestrateFullBandStatement = (
    t: SequencerTrack[],
    melody: NoteSpec[],
    bassRootByMeasure: number[], // MIDI roots for [barA (first 16 steps), barB (second 16 steps)]
    offset: number,
    isLoudFinale: boolean
) => {
    const dyn = isLoudFinale ? 'fff' : 'mf';
    const art = isLoudFinale ? ['accent'] : undefined;
    const maxPitch = melody.length > 0 ? Math.max(...melody.map(m => m.p)) : 72;
    const loudOctaveLift = (isLoudFinale && maxPitch <= 77) ? 12 : 0;

    melody.forEach(n => {
        const s = offset + n.s;
        const dur = n.d || 2;
        const tptPitch = n.p + loudOctaveLift;
        const flutePitch = n.p + (n.p < 72 ? 12 : (isLoudFinale && maxPitch <= 77 ? 12 : 0));
        const picPitch = flutePitch + 12;
        const clarPitch = n.p >= 70 ? n.p : n.p + 12;
        const melloPitch = n.p - 5; // Warm horn harmony below lead
        const saxPitch = n.p - 12;  // Reedy mid-range double

        putNote(t, TRUMPET, s, tptPitch, dur, dyn, art);
        putNote(t, FLUTE, s, flutePitch, dur, dyn, art);
        putNote(t, PICCOLO, s, picPitch, dur, isLoudFinale ? 'fff' : 'f', art);
        putNote(t, CLARINET, s, clarPitch, dur, dyn, art);
        putNote(t, MELLOPHONE, s, melloPitch, dur, dyn, art);
        putNote(t, SAX, s, saxPitch, dur, dyn, art);
    });

    // Trombones & Euphoniums/Baritones lay thick low-mid brass harmony & offbeat punches
    const barOffsets = [0, 16];
    barOffsets.forEach((bOff, bIdx) => {
        const root = bassRootByMeasure[bIdx] || bassRootByMeasure[0];
        const midRoot = root < 48 ? root + 24 : root + 12;
        const fifth = midRoot + 7;
        const octave = midRoot + 12;

        putNote(t, TROMBONE, offset + bOff + 0, fifth, 4, dyn, art);
        putNote(t, TROMBONE, offset + bOff + 6, octave, 2, dyn, art);
        putNote(t, TROMBONE, offset + bOff + 8, fifth, 4, dyn, art);
        putNote(t, TROMBONE, offset + bOff + 14, midRoot, 2, dyn, art);

        putNote(t, BARITONE, offset + bOff + 0, midRoot, 6, dyn, art);
        putNote(t, BARITONE, offset + bOff + 8, fifth, 4, dyn, art);
        putNote(t, BARITONE, offset + bOff + 12, midRoot, 4, dyn, art);

        if (isLoudFinale) {
            putNote(t, TROMBONE, offset + bOff + 4, octave, 2, 'fff', ['accent']);
            putNote(t, BARITONE, offset + bOff + 10, octave, 2, 'fff', ['accent']);
        }
    });
};

// Standard full-band battery groove helper for 32-step blocks
const addBatteryGroove = (
    t: SequencerTrack[],
    startStep: number,
    length: number,
    style: 'HYPE' | 'TRAP' | 'MARCH' | 'SECONDLINE' | 'BREAK',
    isLoud: boolean
) => {
    const dyn = isLoud ? 'fff' : (style === 'BREAK' ? 'ff' : 'f');
    const art = isLoud ? ['accent'] : undefined;

    for (let i = 0; i < length; i++) {
        const s = startStep + i;
        const b = i % 16;

        if (style === 'TRAP') {
            if (b === 0 || b === 6 || b === 10) putNote(t, KICK, s, 1, 1, dyn, art);
            if (b === 8) putNote(t, SNARE, s, 2, 1, dyn, art);
            if (b === 14 && (i >= 16 || isLoud)) putNote(t, SNARE, s, 1, 1, dyn);
            if (b === 0 && (isLoud || i % 32 === 0)) putNote(t, CYMBAL, s, 1, 1, dyn, art);
            else if (isLoud || b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, dyn);
            if (isLoud && b === 15) putNote(t, QUINTS, s, 2, 1, dyn);
            if (b === 0 || b === 10) putNote(t, TONBASS, s, 5, 1, dyn);
        } else if (style === 'MARCH') {
            if (b % 4 === 0) putNote(t, KICK, s, 1, 1, dyn, art);
            if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
            else if (b === 0 || b === 8 || (isLoud && b % 2 === 1)) putNote(t, SNARE, s, 1, 1, dyn);
            if (b === 0 && (isLoud || i % 16 === 0)) putNote(t, CYMBAL, s, 1, 1, dyn, art);
            else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, dyn);
            if (b === 2 || b === 10) putNote(t, QUINTS, s, (b % 4) + 1, 1, dyn);
            if (b === 0 || b === 8) putNote(t, TONBASS, s, b === 0 ? 5 : 3, 1, dyn);
        } else if (style === 'SECONDLINE') {
            if (b === 0 || b === 6 || b === 10 || b === 12) putNote(t, KICK, s, 1, 1, dyn, art);
            if (b === 4 || b === 9 || b === 14) putNote(t, SNARE, s, 2, 1, dyn, art);
            else if (b === 2 || b === 7 || b === 11) putNote(t, SNARE, s, 1, 1, dyn);
            if (b === 0 && (isLoud || i % 16 === 0)) putNote(t, CYMBAL, s, 1, 1, dyn, art);
            else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, dyn);
            if (b === 3 || b === 11) putNote(t, QUINTS, s, b === 3 ? 2 : 4, 1, dyn);
            if (b === 0 || b === 6) putNote(t, TONBASS, s, b === 0 ? 5 : 3, 1, dyn);
        } else if (style === 'BREAK') {
            // Dirty half-time tuba/drumline breakdown with sticks, rimshots, quint arounds & bass cascades
            if (b === 0 || b === 6 || b === 10) putNote(t, KICK, s, 1, 1, 'ff', ['accent']);
            if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, 'ff', ['accent']);
            else if (b === 2 || b === 14) putNote(t, SNARE, s, 3, 1, 'f'); // Stick clicks
            else if (b === 7 || b === 15) putNote(t, SNARE, s, 1, 1, 'f'); // Drag
            if (i === 0) putNote(t, CYMBAL, s, 1, 1, 'ff', ['accent']);
            else if (i === length - 2) putNote(t, CYMBAL, s, 2, 1, 'ff', ['accent']); // Choke into verse
            else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, 'f');
            if (i >= 16) {
                if (b === 8) putNote(t, QUINTS, s, 1, 1, 'ff');
                if (b === 10) putNote(t, QUINTS, s, 2, 1, 'ff');
                if (b === 12) putNote(t, QUINTS, s, 3, 1, 'ff');
                if (b === 14) putNote(t, QUINTS, s, 5, 1, 'ff');
            } else {
                if (b === 2 || b === 10) putNote(t, QUINTS, s, 2, 1, 'f');
            }
            if (b === 0) putNote(t, TONBASS, s, 5, 1, 'ff');
            if (b === 6) putNote(t, TONBASS, s, 3, 1, 'ff');
            if (b === 10) putNote(t, TONBASS, s, 1, 1, 'ff');
            if (b === 12) putNote(t, TONBASS, s, 2, 1, 'ff');
            if (b === 14) putNote(t, TONBASS, s, 4, 1, 'ff');
        } else {
            // HYPE
            if (b === 0 || b === 6 || b === 8 || b === 14) putNote(t, KICK, s, 1, 1, dyn, art);
            if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
            else if (isLoud && (b === 2 || b === 10 || b === 15)) putNote(t, SNARE, s, 1, 1, dyn);
            if (b === 0 && (isLoud || i % 16 === 0)) putNote(t, CYMBAL, s, 1, 1, dyn, art);
            else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, dyn);
            if (isLoud && b % 4 === 2) putNote(t, QUINTS, s, ((b / 2) % 5) + 1, 1, dyn);
            if (b === 0 || b === 8) putNote(t, TONBASS, s, b === 0 ? 5 : 4, 1, dyn);
        }
    }
};

// =========================================================================
// 1. REAL HBCU / STADIUM SONGS (4-Part 128-Step Full-Band Arrangements)
// Layout:
//   Steps 0..31:   Part 1 - Recognizable Song Melody (Full Band)
//   Steps 32..63:  Part 2 - Tuba & Percussion Break (Upper horns/woodwinds drop out)
//   Steps 64..95:  Part 3 - Song-Specific Verse (Trombones, Baritones, Mellos, Saxes, Clarinets lead)
//   Steps 96..127: Part 4 - Way Louder Melody Shout Finale (fff + accents + octave screamers)
// =========================================================================

// Shared converter for exact multi-bar full-score arrangements (with subEvents polyphony & articulations)
const buildFullScoreSequence = (
    totalSteps: number,
    scoreTracks: Record<string, Array<[number, ScoreSubEvent[]]>>
): SequencerTrack[] => {
    const t = createBlankTracks(totalSteps);

    t.forEach(track => {
        const entries = scoreTracks[track.instrument];
        if (!entries) return;
        entries.forEach(([step, events]: [number, ScoreSubEvent[]]) => {
            if (step < 0 || step >= totalSteps || events.length === 0) return;
            const first = events[0];
            if (events.length === 1 && !first.o) {
                const obj: any = { pitch: first.p, duration: first.d };
                if (first.dyn) obj.dynamics = first.dyn;
                if (first.art && first.art.length > 0) obj.articulations = first.art;
                track.notes[step] = obj;
            } else {
                const obj: any = {
                    pitch: first.p,
                    duration: first.d,
                    subEvents: events
                };
                if (first.dyn) obj.dynamics = first.dyn;
                if (first.art && first.art.length > 0) obj.articulations = first.art;
                track.notes[step] = obj;
            }
        });
    });

    return t;
};

// 1.1 NECK (TRIBUTE) - Exact JSU Marching Band Arrangement (Arr. Alan Guerra, Concert F Minor / Ab Major, 100 BPM)
// 33-bar full conductor's score (528 steps):
//   Bars 1-4 (0..63):     Intro Brass Fanfare Stabs & Unison Pickup
//   Bars 5-12 (64..191):  Main JSU Horn Hook & Screamer Vamp (16th-triplets + Ab-G-F-Eb-F licks)
//   Bars 13-24 (192..383): Tuba & Drumline Break (Upper winds drop out; Sousaphone + Snare + Quints + Tenors + Bass)
//   Bars 25-33 (384..527): Way Louder fff Shout Finale (Screamer Trumpets/Piccolos, Sousaphone 8va, Crash Cymbals)
export const generateNeckSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(JSU_NECK_STEPS, JSU_NECK_TRACKS);

// 1.2 SWAG SURF - Exact F.L.Y. "Swag Surfin'" Arrangement (Arr. Corrinna Phillips, Concert G Minor, 140 BPM)
// 52-bar full conductor's score (832 steps):
//   Intro (m.1-4, steps 0..63):        Trombone/Baritone/Mello pyramid & upper-wind Bb-C-C-Bb-G pickup
//   [1]   (m.5-12 + 5-11,13, 64..319): Upper G->A holds + Alto Sax/Tpt2/Mello syncopated stabs + Cymbal/Stick clicks
//   [2]   (m.14-21 + 14-20,22, 320..575): Full-band G-D hook + ff Snare/Tenor/Bass Drumline groove
//   [3]   (m.23-30 x2, 576..831):      Upper winds accent m.23 downbeat & drop out; Low Brass/Low Reeds/Battery breakdown
export const generateSwagSurfSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(SWAG_SURF_STEPS, SWAG_SURF_TRACKS);

// 1.2b BIG BALLIN' - Exact JSU Arrangement (Arr. Alan Guerra, Concert D Minor, 107 BPM, 45 bars / 720 steps)
export const generateBigBallinSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(BIG_BALLIN_STEPS, BIG_BALLIN_TRACKS);

// 1.2c JSU - JSU - Exact JSU Arrangement (G Major -> G Minor, 70 BPM, 24 bars / 384 steps)
export const generateJsuSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(JSU_STEPS, JSU_TRACKS);

// 1.2d DANGER - Exact JSU Arrangement (Arr. Alan Guerra, Concert G Minor, 98 BPM, 34 bars / 544 steps)
export const generateDangerSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(DANGER_STEPS, DANGER_TRACKS);

// 1.2e GET READY - Exact JSU Arrangement (Arr. J. Jones / D. Taylor, Concert F Minor, 130 BPM, 61 bars / 976 steps)
export const generateGetReadySequence = (): SequencerTrack[] =>
    buildFullScoreSequence(GET_READY_STEPS, GET_READY_TRACKS);

// 1.2f SANGRIA WINE - Exact JSU Arrangement (Arr. WrongNoteTMPT / Leonardo A., Concert Bb Minor, 63 BPM, 34 bars / 544 steps)
export const generateSangriaWineSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(SANGRIA_WINE_STEPS, SANGRIA_WINE_TRACKS);

// 1.2g STACKS FROM ALL SIDES - Exact GAMB Arrangement (Arr. WrongNoteTMPT / Leonardo A., Concert Bb Minor, 124 BPM, 76 bars / 1216 steps)
export const generateStacksSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(STACKS_STEPS, STACKS_TRACKS);

// 1.2h Sheet-Music Score Transcriptions (exact notes, rhythms, key signatures, and forms)
export const generateImSoGladSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(IM_SO_GLAD_STEPS, IM_SO_GLAD_TRACKS);
export const generateFourHundredDegreesSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(FOUR_HUNDRED_DEGREES_STEPS, FOUR_HUNDRED_DEGREES_TRACKS);
export const generateBeforeILetGoSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(BEFORE_I_LET_GO_STEPS, BEFORE_I_LET_GO_TRACKS);
export const generateEspnThemeSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(ESPN_THEME_STEPS, ESPN_THEME_TRACKS);
export const generateColdHeartedSnakeSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(COLD_HEARTED_SNAKE_STEPS, COLD_HEARTED_SNAKE_TRACKS);
export const generateMrIceCreamManSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(MR_ICE_CREAM_MAN_STEPS, MR_ICE_CREAM_MAN_TRACKS);
export const generateBlackAndBluesSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(BLACK_AND_BLUES_STEPS, BLACK_AND_BLUES_TRACKS);
export const generateTributeBobMarleySequence = (): SequencerTrack[] =>
    buildFullScoreSequence(TRIBUTE_BOB_MARLEY_STEPS, TRIBUTE_BOB_MARLEY_TRACKS);
export const generateNoHandsSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(NO_HANDS_STEPS, NO_HANDS_TRACKS);
export const generateSetItOffSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(SET_IT_OFF_STEPS, SET_IT_OFF_TRACKS);
export const generateWipeMeDownSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(WIPE_ME_DOWN_STEPS, WIPE_ME_DOWN_TRACKS);
export const generateKnuckIfYouBuckSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(KNUCK_IF_YOU_BUCK_STEPS, KNUCK_IF_YOU_BUCK_TRACKS);
export const generateRightAboveItSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(RIGHT_ABOVE_IT_STEPS, RIGHT_ABOVE_IT_TRACKS);
export const generateDrowningSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(DROWNING_STEPS, DROWNING_TRACKS);
export const generateLilDemonSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(LIL_DEMON_STEPS, LIL_DEMON_TRACKS);
export const generateTwoThousandExcursionSequence = (): SequencerTrack[] =>
    buildFullScoreSequence(TWO_THOUSAND_EXCURSION_STEPS, TWO_THOUSAND_EXCURSION_TRACKS);
export const generateMoneyOnMoneySequence = (): SequencerTrack[] =>
    buildFullScoreSequence(MONEY_ON_MONEY_STEPS, MONEY_ON_MONEY_TRACKS);

// 1.3 GET CRUNK - Southern Crunk / "Knuck If You Buck" Style (F Minor, 145 BPM)
export const generateGetCrunkSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: F Minor (F1=29, Db1=25, C1=24, Bb1=34, Ab1=32, F2=41)

    const crunkHook: NoteSpec[] = [
        { s: 0, p: 77, d: 2 }, { s: 4, p: 77, d: 2 }, { s: 6, p: 78, d: 2 },
        { s: 8, p: 77, d: 3 }, { s: 12, p: 75, d: 2 }, { s: 14, p: 73, d: 2 },
        { s: 16, p: 72, d: 2 }, { s: 20, p: 72, d: 2 }, { s: 22, p: 73, d: 2 },
        { s: 24, p: 72, d: 3 }, { s: 28, p: 70, d: 2 }, { s: 30, p: 68, d: 2 }
    ];

    const crunkTuba: NoteSpec[] = [
        { s: 0, p: 29, d: 2 }, { s: 4, p: 29, d: 2 }, { s: 6, p: 41, d: 2 },
        { s: 8, p: 29, d: 4 }, { s: 14, p: 37, d: 2 },
        { s: 16, p: 25, d: 2 }, { s: 20, p: 25, d: 2 }, { s: 22, p: 36, d: 2 },
        { s: 24, p: 24, d: 4 }, { s: 28, p: 34, d: 2 }, { s: 30, p: 32, d: 2 }
    ];

    // PART 1 (0..31): Crunk Hook
    orchestrateFullBandStatement(t, crunkHook, [29, 25], 0, false);
    putList(t, TUBA, crunkTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'TRAP', false);

    // PART 2 (32..63): Crunk Triple-Tongued Tuba & Snare Roll Break
    const crunkTubaBreak: NoteSpec[] = [
        { s: 32, p: 29, d: 1 }, { s: 33, p: 29, d: 1 }, { s: 34, p: 29, d: 2 },
        { s: 36, p: 41, d: 1 }, { s: 37, p: 41, d: 1 }, { s: 38, p: 41, d: 2 },
        { s: 40, p: 37, d: 2 }, { s: 42, p: 36, d: 2 }, { s: 44, p: 34, d: 2 }, { s: 46, p: 32, d: 2 },
        { s: 48, p: 29, d: 1 }, { s: 49, p: 29, d: 1 }, { s: 50, p: 29, d: 2 },
        { s: 52, p: 41, d: 2 }, { s: 54, p: 39, d: 2 }, { s: 56, p: 37, d: 2 },
        { s: 58, p: 36, d: 2 }, { s: 60, p: 34, d: 2 }, { s: 62, p: 32, d: 2 }
    ];
    putList(t, TUBA, crunkTubaBreak, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);
    for (let s = 48; s < 64; s++) {
        if (s % 2 === 1) putNote(t, SNARE, s, 1, 1, 'ff');
    }

    // PART 3 (64..95): Crunk Verse ("We Crunk! Tear it up!" Low Brass & Sax Chant)
    const crunkVerse: NoteSpec[] = [
        { s: 64, p: 53, d: 2 }, { s: 66, p: 53, d: 2 }, { s: 68, p: 56, d: 4 },
        { s: 72, p: 53, d: 2 }, { s: 74, p: 56, d: 2 }, { s: 76, p: 58, d: 2 }, { s: 78, p: 56, d: 2 },
        { s: 80, p: 53, d: 2 }, { s: 82, p: 53, d: 2 }, { s: 84, p: 60, d: 4 },
        { s: 88, p: 58, d: 2 }, { s: 90, p: 56, d: 2 }, { s: 92, p: 55, d: 2 }, { s: 94, p: 53, d: 2 }
    ];
    putList(t, TROMBONE, crunkVerse, 0, 0, 'f', ['accent']);
    putList(t, BARITONE, crunkVerse, 0, 0, 'f');
    putList(t, SAX, crunkVerse, 0, 12, 'f');
    [68, 76, 84, 92].forEach(s => {
        putNote(t, MELLOPHONE, s, 68, 2, 'f');
        putNote(t, CLARINET, s, 77, 2, 'f');
        putNote(t, FLUTE, s, 84, 2, 'f');
    });
    putList(t, TUBA, crunkTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'HYPE', false);

    // PART 4 (96..127): WAY LOUDER CRUNK SHOUT FINALE (fff + accents!)
    orchestrateFullBandStatement(t, crunkHook, [29, 25], 96, true);
    putList(t, TUBA, crunkTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'TRAP', true);

    return t;
};

// 1.4 SONIC BOOM - Jackson State "Get Ready" / Sonic Boom Fanfare (Eb Minor, 135 BPM)
export const generateSonicBoomSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: Eb Minor (Eb1=27, Gb1=30, Ab1=32, Bb1=34, Db2=37, Eb2=39)

    const sonicHook: NoteSpec[] = [
        { s: 0, p: 75, d: 3 }, { s: 4, p: 82, d: 3 }, { s: 8, p: 80, d: 2 },
        { s: 10, p: 78, d: 2 }, { s: 12, p: 77, d: 2 }, { s: 14, p: 75, d: 2 },
        { s: 16, p: 73, d: 3 }, { s: 20, p: 70, d: 2 }, { s: 22, p: 73, d: 2 },
        { s: 24, p: 75, d: 4 }, { s: 28, p: 70, d: 2 }, { s: 30, p: 73, d: 2 }
    ];

    const sonicTuba: NoteSpec[] = [
        { s: 0, p: 27, d: 3 }, { s: 4, p: 34, d: 3 }, { s: 8, p: 27, d: 3 }, { s: 12, p: 34, d: 3 },
        { s: 16, p: 37, d: 3 }, { s: 20, p: 34, d: 2 }, { s: 22, p: 32, d: 2 },
        { s: 24, p: 27, d: 4 }, { s: 28, p: 32, d: 2 }, { s: 30, p: 34, d: 2 }
    ];

    // PART 1 (0..31): Majestic Sonic Boom Fanfare Melody
    orchestrateFullBandStatement(t, sonicHook, [27, 37], 0, false);
    putList(t, TUBA, sonicTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'MARCH', false);

    // PART 2 (32..63): Iconic JSU Chromatic Walking Sousa & Battery Break
    const sonicBreak: NoteSpec[] = [
        { s: 32, p: 27, d: 2 }, { s: 34, p: 28, d: 2 }, { s: 36, p: 29, d: 2 }, { s: 38, p: 30, d: 2 },
        { s: 40, p: 31, d: 2 }, { s: 42, p: 32, d: 2 }, { s: 44, p: 33, d: 2 }, { s: 46, p: 34, d: 2 },
        { s: 48, p: 39, d: 2 }, { s: 50, p: 38, d: 2 }, { s: 52, p: 37, d: 2 }, { s: 54, p: 36, d: 2 },
        { s: 56, p: 34, d: 2 }, { s: 58, p: 32, d: 2 }, { s: 60, p: 30, d: 2 }, { s: 62, p: 27, d: 2 }
    ];
    putList(t, TUBA, sonicBreak, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): Mississippi Blues-Brass Verse (Trombone, Baritone, Saxophone Showcase)
    const sonicVerse: NoteSpec[] = [
        { s: 64, p: 51, d: 2 }, { s: 66, p: 54, d: 2 }, { s: 68, p: 56, d: 2 }, { s: 70, p: 57, d: 2 },
        { s: 72, p: 58, d: 4 }, { s: 76, p: 56, d: 2 }, { s: 78, p: 54, d: 2 },
        { s: 80, p: 51, d: 2 }, { s: 82, p: 54, d: 2 }, { s: 84, p: 58, d: 2 }, { s: 86, p: 61, d: 2 },
        { s: 88, p: 58, d: 2 }, { s: 90, p: 56, d: 2 }, { s: 92, p: 54, d: 2 }, { s: 94, p: 51, d: 2 }
    ];
    putList(t, TROMBONE, sonicVerse, 0, 0, 'f');
    putList(t, BARITONE, sonicVerse, 0, 0, 'f');
    putList(t, SAX, sonicVerse, 0, 12, 'f');
    putList(t, MELLOPHONE, sonicVerse, 0, 12, 'mf');
    putList(t, CLARINET, [{ s: 68, p: 75, d: 4 }, { s: 76, p: 73, d: 4 }, { s: 84, p: 78, d: 4 }, { s: 92, p: 75, d: 4 }], 0, 0, 'mf');
    putList(t, TUBA, sonicTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'MARCH', false);

    // PART 4 (96..127): WAY LOUDER SONIC BOOM SHOUT FINALE (fff + accents!)
    orchestrateFullBandStatement(t, sonicHook, [27, 37], 96, true);
    putList(t, TUBA, sonicTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'MARCH', true);

    return t;
};

// 1.5 BIG BAD TUBA BREAK (C Minor, 136 BPM)
export const generateBigBadTubaBreakSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: C Minor (C1=24, Eb1=27, F1=29, G1=31, Bb1=34, C2=36)

    const hook: NoteSpec[] = [
        { s: 0, p: 72, d: 2 }, { s: 2, p: 75, d: 2 }, { s: 4, p: 79, d: 2 }, { s: 6, p: 82, d: 4 },
        { s: 12, p: 79, d: 2 }, { s: 14, p: 75, d: 2 },
        { s: 16, p: 77, d: 2 }, { s: 18, p: 75, d: 2 }, { s: 20, p: 74, d: 2 }, { s: 22, p: 72, d: 2 },
        { s: 24, p: 70, d: 4 }, { s: 28, p: 74, d: 2 }, { s: 30, p: 75, d: 2 }
    ];

    const tubaGroove: NoteSpec[] = [
        { s: 0, p: 24, d: 2 }, { s: 2, p: 36, d: 2 }, { s: 4, p: 24, d: 2 }, { s: 6, p: 36, d: 2 },
        { s: 8, p: 34, d: 2 }, { s: 10, p: 31, d: 2 }, { s: 12, p: 29, d: 2 }, { s: 14, p: 27, d: 2 },
        { s: 16, p: 24, d: 2 }, { s: 18, p: 27, d: 2 }, { s: 20, p: 29, d: 2 }, { s: 22, p: 31, d: 2 },
        { s: 24, p: 36, d: 2 }, { s: 26, p: 34, d: 2 }, { s: 28, p: 31, d: 2 }, { s: 30, p: 27, d: 2 }
    ];

    // PART 1 (0..31): Full Band Melody
    orchestrateFullBandStatement(t, hook, [24, 29], 0, false);
    putList(t, TUBA, tubaGroove, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'HYPE', false);

    // PART 2 (32..63): MASSIVE SOUSAPHONE SOLO BREAK (Horns drop out!)
    const tubaSoloBreak: NoteSpec[] = [
        { s: 32, p: 36, d: 2 }, { s: 34, p: 35, d: 2 }, { s: 36, p: 34, d: 2 }, { s: 38, p: 33, d: 2 },
        { s: 40, p: 31, d: 2 }, { s: 42, p: 29, d: 2 }, { s: 44, p: 27, d: 2 }, { s: 46, p: 24, d: 2 },
        { s: 48, p: 24, d: 2 }, { s: 50, p: 24, d: 2 }, { s: 52, p: 36, d: 2 }, { s: 54, p: 36, d: 2 },
        { s: 56, p: 31, d: 2 }, { s: 58, p: 27, d: 2 }, { s: 60, p: 24, d: 2 }, { s: 62, p: 31, d: 2 }
    ];
    putList(t, TUBA, tubaSoloBreak, 0, 0, 'fff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): Heavy Low-Brass & Woodwind Counter-Verse
    const verseBone: NoteSpec[] = [
        { s: 64, p: 48, d: 2 }, { s: 66, p: 51, d: 2 }, { s: 68, p: 53, d: 2 }, { s: 70, p: 54, d: 2 },
        { s: 72, p: 55, d: 4 }, { s: 76, p: 53, d: 2 }, { s: 78, p: 51, d: 2 },
        { s: 80, p: 48, d: 2 }, { s: 82, p: 51, d: 2 }, { s: 84, p: 55, d: 2 }, { s: 86, p: 58, d: 2 },
        { s: 88, p: 60, d: 4 }, { s: 92, p: 58, d: 2 }, { s: 94, p: 55, d: 2 }
    ];
    putList(t, TROMBONE, verseBone, 0, 0, 'f');
    putList(t, BARITONE, verseBone, 0, 0, 'f');
    putList(t, SAX, verseBone, 0, 12, 'f');
    putList(t, MELLOPHONE, verseBone, 0, 12, 'mf');
    putList(t, CLARINET, [{ s: 68, p: 72, d: 2 }, { s: 72, p: 75, d: 2 }, { s: 84, p: 79, d: 2 }, { s: 88, p: 84, d: 4 }], 0, 0, 'mf');
    putList(t, TUBA, tubaGroove, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'HYPE', false);

    // PART 4 (96..127): WAY LOUDER OUT-CHORUS (fff + accents!)
    orchestrateFullBandStatement(t, hook, [24, 29], 96, true);
    putList(t, TUBA, tubaGroove, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'HYPE', true);

    return t;
};

// 1.6 DOWN SOUTH TUBA GROOVE - New Orleans Second-Line Brass Groove (G Minor, 126 BPM)
export const generateDownSouthTubaSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: G Minor (G1=31, Bb1=34, C2=36, D2=38, F2=41, G2=43)

    const secondLineMelody: NoteSpec[] = [
        { s: 0, p: 79, d: 3 }, { s: 4, p: 79, d: 2 }, { s: 6, p: 77, d: 2 }, { s: 8, p: 74, d: 3 },
        { s: 12, p: 72, d: 2 }, { s: 14, p: 70, d: 2 },
        { s: 16, p: 72, d: 3 }, { s: 20, p: 74, d: 2 }, { s: 22, p: 77, d: 2 }, { s: 24, p: 79, d: 4 },
        { s: 28, p: 74, d: 2 }, { s: 30, p: 70, d: 2 }
    ];

    const secondLineTuba: NoteSpec[] = [
        { s: 0, p: 31, d: 2 }, { s: 3, p: 43, d: 2 }, { s: 6, p: 38, d: 2 },
        { s: 8, p: 36, d: 2 }, { s: 11, p: 34, d: 2 }, { s: 14, p: 38, d: 2 },
        { s: 16, p: 31, d: 2 }, { s: 19, p: 43, d: 2 }, { s: 22, p: 38, d: 2 },
        { s: 24, p: 36, d: 2 }, { s: 27, p: 34, d: 2 }, { s: 30, p: 38, d: 2 }
    ];

    // PART 1 (0..31): Melody
    orchestrateFullBandStatement(t, secondLineMelody, [31, 36], 0, false);
    putList(t, TUBA, secondLineTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'SECONDLINE', false);

    // PART 2 (32..63): Second-Line Tuba & Street-Beat Drum Break
    const breakTuba: NoteSpec[] = [
        { s: 32, p: 31, d: 2 }, { s: 34, p: 34, d: 2 }, { s: 36, p: 36, d: 2 }, { s: 38, p: 37, d: 2 },
        { s: 40, p: 38, d: 2 }, { s: 42, p: 41, d: 2 }, { s: 44, p: 43, d: 4 },
        { s: 48, p: 43, d: 2 }, { s: 50, p: 41, d: 2 }, { s: 52, p: 38, d: 2 }, { s: 54, p: 36, d: 2 },
        { s: 56, p: 34, d: 2 }, { s: 58, p: 33, d: 2 }, { s: 60, p: 31, d: 4 }
    ];
    putList(t, TUBA, breakTuba, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): New Orleans Brass Band Sax & Clarinet & Trombone Trade Verse
    const verseJazz: NoteSpec[] = [
        { s: 64, p: 67, d: 2 }, { s: 67, p: 70, d: 2 }, { s: 70, p: 72, d: 2 }, { s: 72, p: 73, d: 2 },
        { s: 74, p: 72, d: 2 }, { s: 76, p: 70, d: 2 }, { s: 78, p: 67, d: 2 },
        { s: 80, p: 62, d: 2 }, { s: 83, p: 65, d: 2 }, { s: 86, p: 67, d: 2 }, { s: 88, p: 70, d: 4 },
        { s: 92, p: 67, d: 2 }, { s: 94, p: 65, d: 2 }
    ];
    putList(t, CLARINET, verseJazz, 0, 12, 'f');
    putList(t, SAX, verseJazz, 0, 0, 'f');
    putList(t, TROMBONE, verseJazz, 0, -12, 'f');
    putList(t, BARITONE, verseJazz, 0, -12, 'f');
    putList(t, MELLOPHONE, verseJazz, 0, 0, 'mf');
    putList(t, TUBA, secondLineTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'SECONDLINE', false);

    // PART 4 (96..127): WAY LOUDER SECOND-LINE FINALE (fff + accents!)
    orchestrateFullBandStatement(t, secondLineMelody, [31, 36], 96, true);
    putList(t, TUBA, secondLineTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'SECONDLINE', true);

    return t;
};

// 1.7 VICTORY MARCH - Collegiate Fight Song (Bb Major, 120 BPM)
export const generateVictoryMarchSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: Bb Major (Bb1=34, F1=29, Eb1=27)

    const victoryHook: NoteSpec[] = [
        { s: 0, p: 70, d: 3 }, { s: 4, p: 74, d: 3 }, { s: 8, p: 77, d: 3 }, { s: 12, p: 82, d: 4 },
        { s: 16, p: 82, d: 2 }, { s: 18, p: 81, d: 2 }, { s: 20, p: 79, d: 2 }, { s: 22, p: 77, d: 2 },
        { s: 24, p: 75, d: 3 }, { s: 28, p: 74, d: 2 }, { s: 30, p: 70, d: 2 }
    ];

    const marchTuba: NoteSpec[] = [
        { s: 0, p: 34, d: 3 }, { s: 4, p: 29, d: 3 }, { s: 8, p: 34, d: 3 }, { s: 12, p: 29, d: 3 },
        { s: 16, p: 27, d: 3 }, { s: 20, p: 34, d: 3 }, { s: 24, p: 29, d: 3 }, { s: 28, p: 34, d: 3 }
    ];

    // PART 1 (0..31): Melody
    orchestrateFullBandStatement(t, victoryHook, [34, 27], 0, false);
    putList(t, TUBA, marchTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'MARCH', false);

    // PART 2 (32..63): Tuba & Battery Fight Break
    const tubaBreak: NoteSpec[] = [
        { s: 32, p: 34, d: 2 }, { s: 34, p: 36, d: 2 }, { s: 36, p: 38, d: 2 }, { s: 38, p: 41, d: 2 },
        { s: 40, p: 46, d: 4 }, { s: 44, p: 43, d: 2 }, { s: 46, p: 41, d: 2 },
        { s: 48, p: 39, d: 2 }, { s: 50, p: 38, d: 2 }, { s: 52, p: 36, d: 2 }, { s: 54, p: 34, d: 2 },
        { s: 56, p: 31, d: 2 }, { s: 58, p: 29, d: 2 }, { s: 60, p: 34, d: 4 }
    ];
    putList(t, TUBA, tubaBreak, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): Collegiate Trio Verse (Euphoniums, Trombones, Clarinets & Saxes singing)
    const trioVerse: NoteSpec[] = [
        { s: 64, p: 58, d: 4 }, { s: 68, p: 62, d: 4 }, { s: 72, p: 63, d: 4 }, { s: 76, p: 65, d: 4 },
        { s: 80, p: 67, d: 4 }, { s: 84, p: 65, d: 4 }, { s: 88, p: 63, d: 4 }, { s: 92, p: 60, d: 4 }
    ];
    putList(t, BARITONE, trioVerse, 0, 0, 'f');
    putList(t, TROMBONE, trioVerse, 0, 0, 'f');
    putList(t, SAX, trioVerse, 0, 12, 'f');
    putList(t, CLARINET, trioVerse, 0, 12, 'mf');
    putList(t, MELLOPHONE, trioVerse, 0, 5, 'mf');
    putList(t, TUBA, marchTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'MARCH', false);

    // PART 4 (96..127): WAY LOUDER VICTORY FINALE (fff + accents!)
    orchestrateFullBandStatement(t, victoryHook, [34, 27], 96, true);
    putList(t, TUBA, marchTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'MARCH', true);

    return t;
};

// 1.8 FIGHT FOR GLORY - High-Stepping HBCU Show Fight Song (Ab Major, 128 BPM)
export const generateFightForGlorySequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: Ab Major (Ab1=32, Eb1=27, Db1=25, C2=36, Eb2=39)

    const gloryHook: NoteSpec[] = [
        { s: 0, p: 68, d: 2 }, { s: 2, p: 72, d: 2 }, { s: 4, p: 75, d: 2 }, { s: 6, p: 80, d: 4 },
        { s: 10, p: 77, d: 2 }, { s: 12, p: 75, d: 2 }, { s: 14, p: 72, d: 2 },
        { s: 16, p: 68, d: 2 }, { s: 18, p: 70, d: 2 }, { s: 20, p: 73, d: 2 }, { s: 22, p: 77, d: 2 },
        { s: 24, p: 79, d: 3 }, { s: 28, p: 75, d: 2 }, { s: 30, p: 80, d: 2 }
    ];

    const gloryTuba: NoteSpec[] = [
        { s: 0, p: 32, d: 3 }, { s: 4, p: 39, d: 3 }, { s: 8, p: 36, d: 3 }, { s: 12, p: 32, d: 3 },
        { s: 16, p: 25, d: 3 }, { s: 20, p: 32, d: 3 }, { s: 24, p: 27, d: 3 }, { s: 28, p: 32, d: 3 }
    ];

    // PART 1 (0..31): Melody
    orchestrateFullBandStatement(t, gloryHook, [32, 25], 0, false);
    putList(t, TUBA, gloryTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'MARCH', false);

    // PART 2 (32..63): High-Stepping Tuba & Drumline Break
    const tubaBreak: NoteSpec[] = [
        { s: 32, p: 32, d: 2 }, { s: 34, p: 34, d: 2 }, { s: 36, p: 36, d: 2 }, { s: 38, p: 37, d: 2 },
        { s: 40, p: 39, d: 2 }, { s: 42, p: 41, d: 2 }, { s: 44, p: 44, d: 4 },
        { s: 48, p: 44, d: 2 }, { s: 50, p: 41, d: 2 }, { s: 52, p: 39, d: 2 }, { s: 54, p: 37, d: 2 },
        { s: 56, p: 36, d: 2 }, { s: 58, p: 34, d: 2 }, { s: 60, p: 32, d: 4 }
    ];
    putList(t, TUBA, tubaBreak, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): Mid/Low-Brass Glory Verse
    const gloryVerse: NoteSpec[] = [
        { s: 64, p: 56, d: 2 }, { s: 66, p: 60, d: 2 }, { s: 68, p: 61, d: 4 },
        { s: 72, p: 60, d: 2 }, { s: 74, p: 58, d: 2 }, { s: 76, p: 56, d: 4 },
        { s: 80, p: 56, d: 2 }, { s: 82, p: 58, d: 2 }, { s: 84, p: 61, d: 4 },
        { s: 88, p: 63, d: 2 }, { s: 90, p: 61, d: 2 }, { s: 92, p: 60, d: 2 }, { s: 94, p: 56, d: 2 }
    ];
    putList(t, TROMBONE, gloryVerse, 0, 0, 'f');
    putList(t, BARITONE, gloryVerse, 0, 0, 'f');
    putList(t, SAX, gloryVerse, 0, 12, 'f');
    putList(t, MELLOPHONE, gloryVerse, 0, 12, 'f');
    putList(t, CLARINET, gloryVerse, 0, 12, 'mf');
    putList(t, TUBA, gloryTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'MARCH', false);

    // PART 4 (96..127): WAY LOUDER FIGHT FOR GLORY FINALE (fff + accents!)
    orchestrateFullBandStatement(t, gloryHook, [32, 25], 96, true);
    putList(t, TUBA, gloryTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'MARCH', true);

    return t;
};

// 1.9 SCHOOL FIGHT SONG (F Major, 135 BPM)
export const generateSchoolFightSongSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);
    // Key: F Major (F1=29, C2=36, Bb1=34)

    const fightHook: NoteSpec[] = [
        { s: 0, p: 65, d: 3 }, { s: 4, p: 69, d: 3 }, { s: 8, p: 72, d: 3 }, { s: 12, p: 77, d: 4 },
        { s: 16, p: 77, d: 2 }, { s: 18, p: 76, d: 2 }, { s: 20, p: 74, d: 2 }, { s: 22, p: 72, d: 2 },
        { s: 24, p: 70, d: 3 }, { s: 28, p: 69, d: 2 }, { s: 30, p: 65, d: 2 }
    ];

    const fightTuba: NoteSpec[] = [
        { s: 0, p: 29, d: 3 }, { s: 4, p: 36, d: 3 }, { s: 8, p: 29, d: 3 }, { s: 12, p: 36, d: 3 },
        { s: 16, p: 34, d: 3 }, { s: 20, p: 29, d: 3 }, { s: 24, p: 36, d: 3 }, { s: 28, p: 29, d: 3 }
    ];

    // PART 1 (0..31): Melody
    orchestrateFullBandStatement(t, fightHook, [29, 34], 0, false);
    putList(t, TUBA, fightTuba, 0, 0, 'f');
    addBatteryGroove(t, 0, 32, 'MARCH', false);

    // PART 2 (32..63): Tuba & Battery Drum Break
    const tubaBreak: NoteSpec[] = [
        { s: 32, p: 29, d: 2 }, { s: 34, p: 31, d: 2 }, { s: 36, p: 33, d: 2 }, { s: 38, p: 34, d: 2 },
        { s: 40, p: 36, d: 2 }, { s: 42, p: 38, d: 2 }, { s: 44, p: 41, d: 4 },
        { s: 48, p: 41, d: 2 }, { s: 50, p: 38, d: 2 }, { s: 52, p: 36, d: 2 }, { s: 54, p: 34, d: 2 },
        { s: 56, p: 33, d: 2 }, { s: 58, p: 31, d: 2 }, { s: 60, p: 29, d: 4 }
    ];
    putList(t, TUBA, tubaBreak, 0, 0, 'ff', ['accent']);
    addBatteryGroove(t, 32, 32, 'BREAK', false);

    // PART 3 (64..95): Fight Song Verse ("Stand up and cheer!")
    const fightVerse: NoteSpec[] = [
        { s: 64, p: 53, d: 4 }, { s: 68, p: 57, d: 4 }, { s: 72, p: 58, d: 4 }, { s: 76, p: 60, d: 4 },
        { s: 80, p: 62, d: 2 }, { s: 82, p: 60, d: 2 }, { s: 84, p: 58, d: 4 },
        { s: 88, p: 57, d: 2 }, { s: 90, p: 55, d: 2 }, { s: 92, p: 53, d: 4 }
    ];
    putList(t, TROMBONE, fightVerse, 0, 0, 'f');
    putList(t, BARITONE, fightVerse, 0, 0, 'f');
    putList(t, SAX, fightVerse, 0, 12, 'f');
    putList(t, MELLOPHONE, fightVerse, 0, 12, 'mf');
    putList(t, CLARINET, fightVerse, 0, 12, 'mf');
    putList(t, FLUTE, fightVerse, 0, 24, 'mf');
    putList(t, TUBA, fightTuba, 64, 0, 'f');
    addBatteryGroove(t, 64, 32, 'MARCH', false);

    // PART 4 (96..127): WAY LOUDER FIGHT SONG FINALE (fff + accents!)
    orchestrateFullBandStatement(t, fightHook, [29, 34], 96, true);
    putList(t, TUBA, fightTuba, 96, 0, 'fff', ['accent']);
    addBatteryGroove(t, 96, 32, 'MARCH', true);

    return t;
};

// =========================================================================
// 2. SPECIFIC GROOVY DRUMLINE CADENCES (Authentic Battery + Crank Dat Hook!)
// =========================================================================

// 2.1 JIG 2 (120 BPM)
export const generateJig2Sequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const b = i % 16;
        const m = Math.floor(i / 16);

        // Iconic Jig 2 Snare Roll & Rimshot Backbeat
        if (b === 0 || b === 2 || b === 4 || b === 6 || b === 8 || b === 10 || b === 11 || b === 12 || b === 14) {
            putNote(t, SNARE, i, (b === 12 || b === 14) ? 2 : 1, 1, b === 12 || b === 14 ? 'ff' : 'f');
        }

        // Iconic Jig 2 Quint Sweeps across Drums 1-5
        if (b === 0) putNote(t, QUINTS, i, 1, 1, 'f');
        if (b === 2) putNote(t, QUINTS, i, 2, 1, 'f');
        if (b === 4) putNote(t, QUINTS, i, 3, 1, 'f');
        if (b === 6) putNote(t, QUINTS, i, 4, 1, 'f');
        if (b === 8) putNote(t, QUINTS, i, 5, 1, 'f');
        if (b === 12 || b === 14) putNote(t, QUINTS, i, 1, 1, 'ff', ['accent']);

        // Cascading 5-Bass Splits
        if (m === 0 || m === 2) {
            if (b === 0) putNote(t, TONBASS, i, 5, 1, 'ff');
            if (b === 4) putNote(t, TONBASS, i, 1, 1, 'f');
            if (b === 6) putNote(t, TONBASS, i, 2, 1, 'f');
            if (b === 8) putNote(t, TONBASS, i, 3, 1, 'f');
            if (b === 10) putNote(t, TONBASS, i, 4, 1, 'f');
            if (b === 12) putNote(t, TONBASS, i, 5, 1, 'ff');
        } else {
            if (b === 0 || b === 8) putNote(t, TONBASS, i, 5, 1, 'ff');
            if (b === 4 || b === 12) putNote(t, TONBASS, i, 3, 1, 'f');
        }

        if (b === 0) putNote(t, CYMBAL, i, 1, 1, 'f');
        else if (b === 14) putNote(t, CYMBAL, i, 2, 1, 'ff');
        else if (i % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');

        if (b === 0 || b === 8) putNote(t, KICK, i, 1, 1, 'f');
    }

    return t;
};

// 2.2 SPIDER WEB (110 BPM)
export const generateSpiderWebSequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const b = i % 16;
        if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        if (b === 2 || b === 7 || b === 10 || b === 14) putNote(t, SNARE, i, 1, 1, 'mf');
        if (b === 8 || b === 9) putNote(t, SNARE, i, 3, 1, 'f');

        if (b === 3) putNote(t, QUINTS, i, 1, 1, 'f');
        if (b === 6) putNote(t, QUINTS, i, 2, 1, 'f');
        if (b === 11) putNote(t, QUINTS, i, 3, 1, 'f');
        if (b === 14) putNote(t, QUINTS, i, 1, 1, 'f');

        if (b === 0 || b === 10) putNote(t, TONBASS, i, 5, 1, 'ff');
        if (b === 4) putNote(t, TONBASS, i, 2, 1, 'f');
        if (b === 8) putNote(t, TONBASS, i, 4, 1, 'f');

        if (i % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');
        if (b === 0) putNote(t, KICK, i, 1, 1, 'f');
    }

    return t;
};

// 2.3 BUCK WILD (130 BPM)
export const generateBuckWildSequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const b = i % 16;
        if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        if (b >= 8 && b % 2 === 1) putNote(t, SNARE, i, 1, 1, 'f');

        if (b === 0) putNote(t, QUINTS, i, 1, 1, 'f');
        if (b === 2) putNote(t, QUINTS, i, 2, 1, 'f');
        if (b === 4) putNote(t, QUINTS, i, 3, 1, 'f');
        if (b === 6) putNote(t, QUINTS, i, 4, 1, 'f');

        if (b === 0 || b === 10) putNote(t, TONBASS, i, 5, 1, 'ff');
        if (b === 14) putNote(t, TONBASS, i, 1, 1, 'f');

        if (i % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');
        if (b === 0 || b === 10) putNote(t, KICK, i, 1, 1, 'f');
    }

    return t;
};

// 2.4 CRANK DAT BATTERY - Soulja Boy "Crank That" Cadence + Full Band Breakdown! (122 BPM)
// Iconic "B4 - C5 - D5 - B4 - G4 | B4 - C5 - D5 - B4 - G4 | G4 - A4 - B4 - G4 - E4" Crank That hook!
export const generateCrankDatBatterySequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);

    const crankHook: NoteSpec[] = [
        { s: 0, p: 71, d: 2 }, { s: 3, p: 72, d: 2 }, { s: 6, p: 74, d: 2 }, { s: 8, p: 71, d: 2 }, { s: 11, p: 67, d: 3 },
        { s: 16, p: 71, d: 2 }, { s: 19, p: 72, d: 2 }, { s: 22, p: 74, d: 2 }, { s: 24, p: 71, d: 2 }, { s: 27, p: 67, d: 3 }
    ];
    const crankHookVar: NoteSpec[] = [
        { s: 0, p: 67, d: 2 }, { s: 3, p: 69, d: 2 }, { s: 6, p: 71, d: 2 }, { s: 8, p: 67, d: 2 }, { s: 11, p: 64, d: 3 },
        { s: 16, p: 71, d: 2 }, { s: 19, p: 72, d: 2 }, { s: 22, p: 74, d: 2 }, { s: 24, p: 71, d: 2 }, { s: 27, p: 67, d: 3 }
    ];

    const addCrankBattery = (startStep: number, len: number, isLoud: boolean) => {
        const dyn = isLoud ? 'fff' : 'ff';
        for (let i = 0; i < len; i++) {
            const s = startStep + i;
            const b = i % 16;
            if (b === 0 || b === 6 || b === 11) putNote(t, KICK, s, 1, 1, dyn);
            if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, ['accent']);
            else if (b === 2 || b === 10 || b === 14) putNote(t, SNARE, s, 1, 1, 'f');

            if (b === 0) putNote(t, QUINTS, s, 3, 1, dyn);
            if (b === 3) putNote(t, QUINTS, s, 2, 1, dyn);
            if (b === 6) putNote(t, QUINTS, s, 1, 1, dyn);
            if (b === 8) putNote(t, QUINTS, s, 3, 1, dyn);
            if (b === 11) putNote(t, QUINTS, s, 5, 1, dyn);

            if (b === 0) putNote(t, TONBASS, s, 5, 1, dyn);
            if (b === 6) putNote(t, TONBASS, s, 2, 1, dyn);
            if (b === 11) putNote(t, TONBASS, s, 4, 1, dyn);

            if (b === 14) putNote(t, CYMBAL, s, 2, 1, dyn);
            else if (b === 0 && (isLoud || i % 32 === 0)) putNote(t, CYMBAL, s, 1, 1, dyn);
            else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, 'mf');
        }
    };

    const crankTuba: NoteSpec[] = [
        { s: 0, p: 31, d: 4 }, { s: 6, p: 36, d: 4 }, { s: 11, p: 33, d: 3 },
        { s: 16, p: 31, d: 4 }, { s: 22, p: 36, d: 4 }, { s: 27, p: 28, d: 3 }
    ];

    // PART 1 (0..31): Crank Dat Melody
    orchestrateFullBandStatement(t, crankHook, [31, 28], 0, false);
    putList(t, TUBA, crankTuba, 0, 0, 'f');
    addCrankBattery(0, 32, false);

    // PART 2 (32..63): Pure Battery & Tuba Crank Break
    const crankBreakTuba: NoteSpec[] = [
        { s: 32, p: 31, d: 2 }, { s: 35, p: 35, d: 2 }, { s: 38, p: 36, d: 2 }, { s: 40, p: 38, d: 2 },
        { s: 43, p: 31, d: 3 }, { s: 48, p: 28, d: 2 }, { s: 51, p: 31, d: 2 },
        { s: 54, p: 33, d: 2 }, { s: 56, p: 35, d: 2 }, { s: 59, p: 28, d: 3 }
    ];
    putList(t, TUBA, crankBreakTuba, 0, 0, 'ff', ['accent']);
    addCrankBattery(32, 32, false);

    // PART 3 (64..95): "YOUUUUU!" Sustained Trombone/Baritone Swells + Verse
    const crankVerse: NoteSpec[] = [
        { s: 64, p: 67, d: 8 }, { s: 72, p: 62, d: 6 },
        { s: 80, p: 67, d: 8 }, { s: 88, p: 64, d: 6 }
    ];
    putList(t, TROMBONE, crankVerse, 0, -12, 'ff');
    putList(t, BARITONE, crankVerse, 0, -12, 'f');
    putList(t, SAX, crankHookVar, 64, 0, 'f');
    putList(t, MELLOPHONE, crankHookVar, 64, 0, 'mf');
    putList(t, CLARINET, crankHookVar, 64, 0, 'mf');
    putList(t, TUBA, crankTuba, 64, 0, 'f');
    addCrankBattery(64, 32, false);

    // PART 4 (96..127): WAY LOUDER CRANK DAT SHOUT FINALE (fff + accents!)
    orchestrateFullBandStatement(t, crankHook, [31, 28], 96, true);
    putList(t, TUBA, crankTuba, 96, 0, 'fff', ['accent']);
    addCrankBattery(96, 32, true);

    return t;
};

// 2.5 CADENCE SERIES: SECTION A (115 BPM)
export const generateCadenceSeriesASequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < 16; i++) {
        putNote(t, SNARE, i, (i === 12 || i === 14) ? 2 : 1, 1, 'f');
        if (i % 4 === 0) putNote(t, KICK, i, 1, 1, 'f');
    }
    for (let i = 16; i < 64; i++) {
        const b = i % 16;
        if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        if (b % 4 === 0) putNote(t, KICK, i, 1, 1, 'f');
        if (b % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');
        if (b === 2 || b === 6) putNote(t, QUINTS, i, 2, 1, 'f');
        if (b === 8 || b === 10) putNote(t, TONBASS, i, 3, 1, 'f');
    }

    return t;
};

// 2.6 CADENCE SERIES: SECTION B (125 BPM)
export const generateCadenceSeriesBSequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const b = i % 16;
        putNote(t, QUINTS, i, (b % 5) + 1, 1, 'f');
        if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        if (b === 8 || b === 14) putNote(t, SNARE, i, 1, 1, 'f');
        if (b === 0 || b === 8) putNote(t, KICK, i, 1, 1, 'f');
        if (b % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');
    }

    return t;
};

// 2.7 CADENCE SERIES: SECTION C (135 BPM)
export const generateCadenceSeriesCSequence = (): SequencerTrack[] => {
    const steps = 64;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const b = i % 16;
        putNote(t, TONBASS, i, (b % 5) + 1, 1, 'ff');
        if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        if (b === 0) putNote(t, KICK, i, 1, 1, 'f');
        if (b % 2 === 0) putNote(t, CYMBAL, i, 4, 1, 'mf');
    }

    return t;
};

// 2.8 SERIES (FULL) (125 BPM)
export const generateSeriesFullSequence = (): SequencerTrack[] => {
    const steps = 128;
    const t = createBlankTracks(steps);

    for (let i = 0; i < steps; i++) {
        const section = Math.floor(i / 32);
        const b = i % 16;

        if (section === 0) {
            putNote(t, SNARE, i, (b === 12 || b === 14) ? 2 : 1, 1, 'f');
            if (b % 4 === 0) putNote(t, KICK, i, 1, 1, 'f');
        } else if (section === 1) {
            if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
            if (b % 2 === 1) putNote(t, SNARE, i, 1, 1, 'f');
            if (b === 0) putNote(t, KICK, i, 1, 1, 'f');
        } else if (section === 2) {
            putNote(t, QUINTS, i, (b % 5) + 1, 1, 'ff');
            if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'ff');
        } else {
            putNote(t, TONBASS, i, (b % 5) + 1, 1, 'fff');
            if (b === 4 || b === 12) putNote(t, SNARE, i, 2, 1, 'fff');
            if (b === 14) {
                putNote(t, SNARE, i, 2, 1, 'fff', ['accent']);
                putNote(t, CYMBAL, i, 2, 1, 'fff', ['accent']);
                putNote(t, KICK, i, 1, 1, 'fff');
            }
        }
        if (i % 2 === 0 && !t[CYMBAL].notes[i]) putNote(t, CYMBAL, i, 4, 1, 'mf');
    }

    return t;
};

// =========================================================================
// 3. SPECIFIC CALLOUT GENERATORS (Full Multi-Section Orchestration)
// =========================================================================

// 3.1 TRUMPET SOLO CALLOUT
export const generateTrumpetCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    const lick: NoteSpec[] = [
        { s: 0, p: 70, d: 2 }, { s: 2, p: 74, d: 2 }, { s: 4, p: 77, d: 2 }, { s: 6, p: 79, d: 2 },
        { s: 8, p: 82, d: 2 }, { s: 10, p: 84, d: 2 }, { s: 12, p: 86, d: 2 }, { s: 14, p: 89, d: 2 },
        { s: 16, p: 89, d: 4 }, { s: 20, p: 86, d: 2 }, { s: 22, p: 84, d: 2 }, { s: 24, p: 82, d: 6 }
    ];
    putList(t, TRUMPET, lick, 0, 0, 'fff', ['accent']);
    putNote(t, SNARE, 16, 2, 1, 'ff');
    putNote(t, CYMBAL, 16, 1, 1, 'ff');
    putNote(t, KICK, 16, 1, 1, 'ff');
    putNote(t, SNARE, 24, 2, 1, 'ff');
    putNote(t, KICK, 24, 1, 1, 'ff');
    return t;
};

// 3.2 TUBA / SOUSAPHONE CALLOUT
export const generateTubaCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    const riff: NoteSpec[] = [
        { s: 0, p: 34, d: 2 }, { s: 2, p: 37, d: 2 }, { s: 4, p: 39, d: 2 }, { s: 6, p: 42, d: 2 },
        { s: 8, p: 46, d: 2 }, { s: 10, p: 46, d: 2 }, { s: 12, p: 44, d: 2 }, { s: 14, p: 42, d: 2 },
        { s: 16, p: 39, d: 2 }, { s: 18, p: 37, d: 2 }, { s: 20, p: 34, d: 2 }, { s: 22, p: 46, d: 2 },
        { s: 24, p: 34, d: 2 }, { s: 26, p: 34, d: 2 }, { s: 28, p: 29, d: 2 }, { s: 30, p: 34, d: 2 }
    ];
    putList(t, TUBA, riff, 0, 0, 'fff', ['accent']);
    [2, 6, 10, 14, 18, 22, 26, 30].forEach(s => putNote(t, SNARE, s, 3, 1, 'f'));
    [0, 16, 24].forEach(s => putNote(t, KICK, s, 1, 1, 'ff'));
    return t;
};

// 3.3 FULL BAND STADIUM CALLOUT (All 14 Sections Stacked!)
export const generateFullBandCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    [0, 2, 4, 6].forEach(s => putNote(t, SNARE, s, 1, 1, 'f'));
    [8, 12, 16, 20, 24].forEach(s => {
        const dur = s === 24 ? 6 : 3;
        putNote(t, KICK, s, 1, 1, 'fff', ['accent']);
        putNote(t, SNARE, s, 2, 1, 'fff', ['accent']);
        putNote(t, CYMBAL, s, s === 24 ? 2 : 1, 1, 'fff', ['accent']);
        putNote(t, TUBA, s, 34, dur, 'fff', ['accent']);      // Bb1
        putNote(t, BARITONE, s, 53, dur, 'fff', ['accent']);  // F3
        putNote(t, TROMBONE, s, 58, dur, 'fff', ['accent']);  // Bb3
        putNote(t, MELLOPHONE, s, 65, dur, 'fff', ['accent']);// F4
        putNote(t, SAX, s, 62, dur, 'fff', ['accent']);       // D4
        putNote(t, CLARINET, s, 74, dur, 'fff', ['accent']);  // D5
        putNote(t, TRUMPET, s, 82, dur, 'fff', ['accent']);   // Bb5
        putNote(t, FLUTE, s, 86, dur, 'fff', ['accent']);     // D6
        putNote(t, PICCOLO, s, 94, dur, 'fff', ['accent']);   // Bb6
        putNote(t, QUINTS, s, 1, 1, 'fff');
        putNote(t, TONBASS, s, 5, 1, 'fff');
    });
    return t;
};

// 3.4 FULL DRUMLINE CALLOUT
export const generateDrumlineCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    [0, 1, 2, 3, 4, 5, 6].forEach(s => putNote(t, SNARE, s, 1, 1, 'f'));
    putNote(t, SNARE, 7, 2, 1, 'ff');
    [1, 2, 3, 4, 5, 4, 3, 2].forEach((d, idx) => putNote(t, QUINTS, 8 + idx, d, 1, 'ff'));
    [1, 2, 3, 4, 5, 4, 3, 2].forEach((b, idx) => putNote(t, TONBASS, 16 + idx, b, 1, 'ff'));
    [24, 26, 28, 30].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'ff');
        putNote(t, SNARE, s, 2, 1, 'ff');
        putNote(t, CYMBAL, s, s === 30 ? 2 : 1, 1, 'ff');
        putNote(t, QUINTS, s, 1, 1, 'ff');
        putNote(t, TONBASS, s, 5, 1, 'ff');
    });
    return t;
};

// 3.5 SNARE SOLO CALLOUT
export const generateSnareCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    [0, 1, 2, 3, 4, 5, 6, 7].forEach(s => putNote(t, SNARE, s, 1, 1, 'f'));
    putNote(t, SNARE, 8, 3, 1, 'f');
    putNote(t, SNARE, 10, 3, 1, 'f');
    [12, 13, 14, 15].forEach(s => putNote(t, SNARE, s, 1, 1, 'f'));
    putNote(t, SNARE, 16, 2, 1, 'ff', ['accent']);
    putNote(t, SNARE, 18, 1, 1, 'f');
    putNote(t, SNARE, 20, 2, 1, 'ff');
    [22, 23, 24, 25, 26, 27].forEach(s => putNote(t, SNARE, s, 1, 1, 'ff'));
    putNote(t, SNARE, 28, 2, 1, 'fff', ['accent']);
    putNote(t, SNARE, 30, 2, 1, 'fff', ['accent']);
    putNote(t, CYMBAL, 28, 2, 1, 'ff');
    return t;
};

// 3.6 BRASS SECTION CALLOUT (Trumpets + Mellophones + Trombones + Baritones + Tubas)
export const generateBrassSectionCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    // Upper Brass Call (0-15)
    putNote(t, TRUMPET, 0, 74, 2, 'ff'); putNote(t, TRUMPET, 2, 77, 2, 'ff');
    putNote(t, TRUMPET, 4, 81, 2, 'ff'); putNote(t, TRUMPET, 6, 84, 2, 'ff');
    putNote(t, TRUMPET, 8, 86, 4, 'fff', ['accent']); putNote(t, TRUMPET, 12, 84, 3, 'ff');

    putNote(t, MELLOPHONE, 0, 69, 2, 'f'); putNote(t, MELLOPHONE, 2, 72, 2, 'f');
    putNote(t, MELLOPHONE, 4, 74, 2, 'f'); putNote(t, MELLOPHONE, 6, 77, 2, 'f');
    putNote(t, MELLOPHONE, 8, 79, 4, 'ff');

    // Low Brass Answer (16-31)
    const answerNotes = [
        { s: 16, tuba: 46, bone: 58, bari: 53 },
        { s: 18, tuba: 44, bone: 56, bari: 51 },
        { s: 20, tuba: 42, bone: 54, bari: 49 },
        { s: 22, tuba: 39, bone: 51, bari: 46 },
        { s: 24, tuba: 34, bone: 58, bari: 53 },
        { s: 28, tuba: 46, bone: 62, bari: 58 }
    ];
    answerNotes.forEach(a => {
        putNote(t, TUBA, a.s, a.tuba, 2, 'fff', ['accent']);
        putNote(t, TROMBONE, a.s, a.bone, 2, 'fff', ['accent']);
        putNote(t, BARITONE, a.s, a.bari, 2, 'fff', ['accent']);
    });
    [16, 20, 24, 28].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'ff');
        putNote(t, SNARE, s, 2, 1, 'ff');
    });
    return t;
};

// 3.7 DRUM SOLO CALLOUT
export const generateDrumSoloCalloutSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(32);
    [0, 2, 4, 6].forEach((s, idx) => putNote(t, QUINTS, s, idx + 1, 1, 'ff'));
    [8, 9, 10, 11].forEach(s => putNote(t, QUINTS, s, 1, 1, 'ff'));
    [12, 14, 16, 18, 20].forEach((s, idx) => putNote(t, TONBASS, s, idx + 1, 1, 'ff'));
    [24, 28].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'ff');
        putNote(t, SNARE, s, 2, 1, 'fff', ['accent']);
        putNote(t, CYMBAL, s, s === 28 ? 2 : 1, 1, 'ff');
        putNote(t, QUINTS, s, 1, 1, 'ff');
        putNote(t, TONBASS, s, 5, 1, 'ff');
    });
    return t;
};

// =========================================================================
// 3.8 CAMPUS WAVE SEQUENCES: HIP-HOP, R&B & PODCAST LO-FI TALK BEDS
// (Pure Non-Marching Commercial Hip-Hop/R&B Beats & Talk Show Beds)
// =========================================================================

export const generateTrapBounceSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(64);
    // 808 Trap Kick
    [0, 6, 10, 16, 22, 26, 30, 32, 38, 42, 48, 54, 58, 62].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'ff');
    });
    // Trap Snare (Rimshot crack on 4 & 12 of each 16-step bar)
    [4, 12, 20, 28, 36, 44, 52, 60].forEach(s => {
        putNote(t, SNARE, s, 2, 1, 'fff', ['accent']);
    });
    // Ghost snare taps
    [11, 27, 43, 59].forEach(s => {
        putNote(t, SNARE, s, 1, 1, 'p');
    });
    // Trap Closed Hi-Hats & 32nd rolls
    for (let s = 0; s < 64; s += 2) {
        putNote(t, CYMBAL, s, 4, 1, 'mf');
    }
    [14, 15, 30, 31, 46, 47, 62, 63].forEach(s => {
        putNote(t, CYMBAL, s, 4, 1, 'f');
    });
    // Sub-Bass 808 Foundation (deep, continuous C minor groove)
    putNote(t, TUBA, 0, 36, 4, 'ff');
    putNote(t, TUBA, 6, 36, 3, 'ff');
    putNote(t, TUBA, 10, 39, 4, 'ff');
    putNote(t, TUBA, 16, 39, 4, 'ff');
    putNote(t, TUBA, 22, 41, 3, 'ff');
    putNote(t, TUBA, 26, 43, 2, 'ff');
    putNote(t, TUBA, 28, 34, 3, 'ff');
    putNote(t, TUBA, 32, 36, 4, 'ff');
    putNote(t, TUBA, 38, 36, 3, 'ff');
    putNote(t, TUBA, 42, 39, 4, 'ff');
    putNote(t, TUBA, 48, 41, 4, 'ff');
    putNote(t, TUBA, 54, 39, 3, 'ff');
    putNote(t, TUBA, 58, 34, 4, 'ff');
    // Synth / Melodic Bell Hook
    const bellPitches = [60, 63, 65, 67, 72, 70, 67, 63];
    const bellSteps = [0, 6, 12, 16, 22, 28, 32, 38, 44, 48, 54, 60];
    bellSteps.forEach((s, idx) => {
        putNote(t, TRUMPET, s, bellPitches[idx % bellPitches.length], 2, 'mp');
        putNote(t, MELLOPHONE, s, bellPitches[idx % bellPitches.length] - 12, 2, 'p');
    });
    return t;
};

export const generateTrap808Sequence = (): SequencerTrack[] => {
    const t = createBlankTracks(64);
    // Hard Atlanta 808 kicks
    [0, 4, 7, 10, 16, 20, 23, 26, 32, 36, 39, 42, 48, 52, 55, 58].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'fff');
    });
    // Snare / Clap on beats 2 & 4
    [4, 12, 20, 28, 36, 44, 52, 60].forEach(s => {
        putNote(t, SNARE, s, 2, 1, 'fff');
    });
    // Hi-hats with roll flurries
    for (let s = 0; s < 64; s += 2) {
        putNote(t, CYMBAL, s, 4, 1, 'mf');
    }
    [6, 7, 22, 23, 38, 39, 54, 55].forEach(s => {
        putNote(t, CYMBAL, s, 4, 1, 'f');
    });
    // Heavy 808 bass glides
    putNote(t, TUBA, 0, 34, 4, 'fff');
    putNote(t, TUBA, 7, 36, 3, 'fff');
    putNote(t, TUBA, 16, 39, 4, 'fff');
    putNote(t, TUBA, 23, 41, 3, 'fff');
    putNote(t, TUBA, 32, 34, 4, 'fff');
    putNote(t, TUBA, 39, 36, 3, 'fff');
    putNote(t, TUBA, 48, 41, 4, 'fff');
    putNote(t, TUBA, 55, 44, 3, 'fff');
    // Dark trap bell lead
    [0, 3, 8, 11, 16, 19, 24, 27, 32, 35, 40, 43, 48, 51, 56, 59].forEach((s, i) => {
        putNote(t, FLUTE, s, 70 + (i % 4) * 2, 2, 'p');
    });
    return t;
};

export const generateSmoothRnbSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(64);
    // Smooth, laid-back R&B kick
    [0, 10, 16, 26, 32, 42, 48, 58].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'f');
    });
    // Gentle cross-stick / rimshot on 4 & 12
    [4, 12, 20, 28, 36, 44, 52, 60].forEach(s => {
        putNote(t, SNARE, s, 1, 1, 'mf');
    });
    // Warm shaker/hat
    for (let s = 0; s < 64; s += 2) {
        putNote(t, CYMBAL, s, 4, 1, 'p');
    }
    // Deep warm R&B bassline
    putNote(t, TUBA, 0, 39, 6, 'mf');
    putNote(t, TUBA, 10, 38, 4, 'mf');
    putNote(t, TUBA, 16, 36, 6, 'mf');
    putNote(t, TUBA, 26, 44, 4, 'mf');
    putNote(t, TUBA, 32, 41, 6, 'mf');
    putNote(t, TUBA, 42, 39, 4, 'mf');
    putNote(t, TUBA, 48, 46, 6, 'mf');
    putNote(t, TUBA, 58, 39, 4, 'mf');
    // Warm R&B 7th chords (Rhodes style electric piano voicings)
    [0, 16, 32, 48].forEach((s, idx) => {
        const chordRoots = [51, 48, 53, 46]; // Eb, C, F, Bb
        const root = chordRoots[idx % 4];
        putNote(t, BARITONE, s, root, 8, 'p');
        putNote(t, MELLOPHONE, s, root + 4, 8, 'p');
        putNote(t, TRUMPET, s, root + 7, 8, 'p');
        putNote(t, FLUTE, s, root + 11, 8, 'pp');
    });
    return t;
};

export const generatePodcastLoFiBedSequence = (): SequencerTrack[] => {
    const t = createBlankTracks(64);
    // Mellow talk-radio bed: subtle, unobtrusive background groove so voice dialogue sits crystal clear
    [0, 8, 16, 24, 32, 40, 48, 56].forEach(s => {
        putNote(t, KICK, s, 1, 1, 'p');
    });
    [8, 24, 40, 56].forEach(s => {
        putNote(t, SNARE, s, 1, 1, 'p');
    });
    for (let s = 0; s < 64; s += 2) {
        putNote(t, CYMBAL, s, 4, 1, 'pp');
    }
    // Upright jazz walking bass at soft dynamic
    [0, 8, 16, 24, 32, 40, 48, 56].forEach((s, idx) => {
        const walkingPitches = [36, 40, 41, 43, 45, 43, 40, 38];
        putNote(t, TUBA, s, walkingPitches[idx], 4, 'p');
    });
    // Quiet lo-fi Rhodes chords
    [0, 16, 32, 48].forEach((s, idx) => {
        const chords = [
            [48, 52, 55, 59], // Cmaj7
            [45, 48, 52, 55], // Am7
            [41, 45, 48, 52], // Fmaj7
            [43, 47, 50, 53]  // G7
        ];
        const c = chords[idx];
        putNote(t, BARITONE, s, c[0], 12, 'pp');
        putNote(t, MELLOPHONE, s, c[1], 12, 'pp');
        putNote(t, FLUTE, s, c[2], 12, 'pp');
    });
    return t;
};

// =========================================================================
// 4. MASTER ROUTER: Dispatches every song & cadence to its dedicated sequence!
// =========================================================================
export const getCustomTrackSequence = (category: SongCategory, bpm: number, trackId?: string): SequencerTrack[] => {
    const id = (trackId || '').toLowerCase();

    // --- CAMPUS WAVE: R&B / HIP-HOP & PODCASTS (NO MARCHING BAND SONGS!) ---
    if (id.includes('southern_bounce') || id.includes('bounce') || id.includes('tailgate_heat') || id.includes('tailgate_anthem')) {
        return generateTrapBounceSequence();
    }
    if (id.includes('atlanta_808') || id.includes('808') || id.includes('trap')) {
        return generateTrap808Sequence();
    }
    if (id.includes('rnb') || id.includes('midnight') || id.includes('serenade')) {
        return generateSmoothRnbSequence();
    }
    if (id.includes('pod') || id.includes('podcast') || id.includes('roundtable') || id.includes('sports_flash') || id.includes('campus_update')) {
        return generatePodcastLoFiBedSequence();
    }

    // --- CALLOUTS ---
    if (category === 'CALLOUT' || id.includes('callout')) {
        if (id.includes('trumpet')) return generateTrumpetCalloutSequence();
        if (id.includes('tuba') || id.includes('sousa')) return generateTubaCalloutSequence();
        if (id.includes('snare')) return generateSnareCalloutSequence();
        if (id.includes('drum_solo') || id === 't_callout_drum') return generateDrumSoloCalloutSequence();
        if (id.includes('drumline') || id.includes('drum')) return generateDrumlineCalloutSequence();
        if (id.includes('brass')) return generateBrassSectionCalloutSequence();
        return generateFullBandCalloutSequence();
    }

    // --- CADENCES ---
    if (category === 'CADENCE' || id.includes('cad')) {
        if (id === 't_cad_2' || id.includes('jig')) return generateJig2Sequence();
        if (id === 't_cad_1' || id.includes('spider')) return generateSpiderWebSequence();
        if (id === 't_cad_3' || id.includes('buck')) return generateBuckWildSequence();
        if (id === 't_cad_crank' || id.includes('crank')) return generateCrankDatBatterySequence();
        if (id === 't_cad_series_1' || id.includes('section a')) return generateCadenceSeriesASequence();
        if (id === 't_cad_series_2' || id.includes('section b')) return generateCadenceSeriesBSequence();
        if (id === 't_cad_series_3' || id.includes('section c')) return generateCadenceSeriesCSequence();
        if (id === 't_cad_series_full' || id.includes('series')) return generateSeriesFullSequence();
        return generateJig2Sequence();
    }

    // --- SONGS (SHOW & HYPE) ---
    if (id === 't_hype_1' || id.includes('neck')) return generateNeckSequence();
    if (id === 't_hype_2' || id.includes('swag')) return generateSwagSurfSequence();
    if (id === 't_hype_big_ballin' || id.includes('big ballin') || id.includes('big_ballin')) return generateBigBallinSequence();
    if (id === 't_hype_jsu' || id.includes('jsu')) return generateJsuSequence();
    if (id === 't_hype_danger' || id.includes('danger')) return generateDangerSequence();
    if (id === 't_hype_get_ready' || id.includes('get ready') || id.includes('get_ready')) return generateGetReadySequence();
    if (id === 't_hype_sangria_wine' || id.includes('sangria')) return generateSangriaWineSequence();
    if (id === 't_hype_stacks' || id.includes('stacks')) return generateStacksSequence();
    if (id === 't_hype_400_degrees' || id.includes('400 degrees') || id.includes('400_degrees')) return generateFourHundredDegreesSequence();
    if (id === 't_show_espn_theme' || id.includes('espn')) return generateEspnThemeSequence();
    if (id === 't_show_im_so_glad' || id.includes('im_so_glad') || id.includes("i'm so glad")) return generateImSoGladSequence();
    if (id === 't_hype_cold_hearted_snake' || id.includes('cold_hearted') || id.includes('cold hearted')) return generateColdHeartedSnakeSequence();
    if (id === 't_hype_mr_ice_cream_man' || id.includes('ice_cream') || id.includes('ice cream')) return generateMrIceCreamManSequence();
    if (id === 't_show_black_and_blues' || id.includes('black_and_blues') || id.includes('black and blues')) return generateBlackAndBluesSequence();
    if (id === 't_hype_set_it_off' || id.includes('set_it_off') || id.includes('set it off')) return generateSetItOffSequence();
    if (id === 't_hype_wipe_me_down' || id.includes('wipe_me_down') || id.includes('wipe me down')) return generateWipeMeDownSequence();
    if (id === 't_hype_knuck_if_you_buck' || id.includes('knuck')) return generateKnuckIfYouBuckSequence();
    if (id === 't_hype_right_above_it' || id.includes('right_above') || id.includes('right above')) return generateRightAboveItSequence();
    if (id === 't_hype_no_hands' || id.includes('no_hands') || id.includes('no hands')) return generateNoHandsSequence();
    if (id === 't_show_before_i_let_go' || id.includes('before_i_let_go') || id.includes('before i let go')) return generateBeforeILetGoSequence();
    if (id === 't_show_tribute_bob_marley' || id.includes('bob_marley') || id.includes('bob marley')) return generateTributeBobMarleySequence();
    if (id === 't_hype_drowning' || id.includes('drowning')) return generateDrowningSequence();
    if (id === 't_hype_lil_demon' || id.includes('lil_demon') || id.includes("lil' demon") || id.includes('lil demon')) return generateLilDemonSequence();
    if (id === 't_hype_2000_excursion' || id.includes('2000_excursion') || id.includes('2000 excursion')) return generateTwoThousandExcursionSequence();
    if (id === 't_hype_money_on_money' || id.includes('money_on_money') || id.includes('money on money')) return generateMoneyOnMoneySequence();
    if (id === 't_hype_3' || id.includes('crunk')) return generateGetCrunkSequence();
    if (id === 't_hype_4' || id.includes('sonic')) return generateSonicBoomSequence();
    if (id === 't_tuba_break_1' || (id.includes('tuba') && id.includes('break'))) return generateBigBadTubaBreakSequence();
    if (id === 't_tuba_break_2' || (id.includes('tuba') && id.includes('groove'))) return generateDownSouthTubaSequence();
    if (id === 't_fight_1' || id.includes('victory')) return generateVictoryMarchSequence();
    if (id === 't_fight_2' || id.includes('glory')) return generateFightForGlorySequence();
    if (id === 't_fight_song' || id.includes('fight song')) return generateSchoolFightSongSequence();

    // Fallbacks based on category if custom ID didn't match
    if (category === 'HYPE') return generateNeckSequence();
    if (category === 'SHOW') return generateVictoryMarchSequence();

    return generateNeckSequence();
};
