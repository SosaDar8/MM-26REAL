import { ScoreSubEvent } from './neckScoreData';

// Exact 52-bar (832-step, 140 BPM, Concert G Minor) "Swag Surfin'" score
// F.L.Y. (Fast Life Youngsters), Arr. Corrinna Phillips
// 16th-note steps (16 steps per 4/4 measure):
//   m.1..4        (steps   0..63):  Intro brass pyramid & woodwind/trumpet pickup
//   m.5..12       (steps  64..191): Section [1] Pass 1 (with 1st ending m.12)
//   m.5..11, m.13 (steps 192..319): Section [1] Pass 2 (with 2nd ending m.13)
//   m.14..21      (steps 320..447): Section [2] Pass 1 (with 1st ending m.21)
//   m.14..20,m.22 (steps 448..575): Section [2] Pass 2 (with 2nd ending m.22 pickup)
//   m.23..30 x2   (steps 576..831): Section [3] Low Brass / Low Reed / Battery Breakdown (repeated)

export const SWAG_SURF_STEPS = 832;
export const SWAG_SURF_BPM = 140;

type TrackEventMap = Map<number, ScoreSubEvent[]>;

const createTrackMaps = (): Record<string, TrackEventMap> => ({
    kick: new Map(),
    snare: new Map(),
    hat: new Map(),
    tuba: new Map(),
    trumpet: new Map(),
    quints: new Map(),
    'tonal bass': new Map(),
    trombone: new Map(),
    baritone: new Map(),
    mellophone: new Map(),
    flute: new Map(),
    piccolo: new Map(),
    clarinet: new Map(),
    saxophone: new Map(),
});

const pushEv = (
    maps: Record<string, TrackEventMap>,
    inst: string,
    step: number,
    p: number,
    d: number,
    dyn?: string,
    art?: string[]
) => {
    if (step < 0 || step >= SWAG_SURF_STEPS || p <= 0) return;
    const map = maps[inst];
    if (!map) return;
    const ev: ScoreSubEvent = { p, d };
    if (dyn) ev.dyn = dyn;
    if (art && art.length > 0) ev.art = art;
    const list = map.get(step);
    if (list) {
        if (!list.some(existing => existing.p === p && existing.d === d)) {
            list.push(ev);
        }
    } else {
        map.set(step, [ev]);
    }
};

// Beat 2.5 five-eighth pickup pattern: Bb - C - C - Bb - G (m.4, m.6, m.8, m.10, m.22)
const addStandardPickup = (maps: Record<string, TrackEventMap>, barStart: number) => {
    const pickOffs = [6, 8, 10, 12, 14];
    const picc = [94, 96, 96, 94, 91];
    const fl = [82, 84, 84, 82, 79];
    const mid = [70, 72, 72, 70, 67];
    pickOffs.forEach((off, idx) => {
        const s = barStart + off;
        pushEv(maps, 'piccolo', s, picc[idx], 1.85, 'f');
        pushEv(maps, 'flute', s, fl[idx], 1.85, 'f');
        pushEv(maps, 'clarinet', s, mid[idx], 1.85, 'f'); // Cl 1 & Cl 2 unison
        pushEv(maps, 'saxophone', s, mid[idx], 1.85, 'f'); // Tenor Sax
        pushEv(maps, 'trumpet', s, mid[idx], 1.85, 'f'); // Trumpet 1
    });
};

// m.12 beat 3 turnaround: Bb - Bb - A - G
const addEnding1Turnaround = (maps: Record<string, TrackEventMap>, barStart: number) => {
    const offs = [8, 10, 12, 14];
    const picc = [94, 94, 93, 91];
    const fl = [82, 82, 81, 79];
    const mid = [70, 70, 69, 67];
    offs.forEach((off, idx) => {
        const s = barStart + off;
        pushEv(maps, 'piccolo', s, picc[idx], 1.85, 'f');
        pushEv(maps, 'flute', s, fl[idx], 1.85, 'f');
        pushEv(maps, 'clarinet', s, mid[idx], 1.85, 'f');
        pushEv(maps, 'saxophone', s, mid[idx], 1.85, 'f');
        pushEv(maps, 'trumpet', s, mid[idx], 1.85, 'f');
    });
};

// m.5, m.7, m.9, m.11, m.14, m.16, m.18, m.20 syncopated Alto Sax / Tpt 2 / Mello counter-riff
const addCounterRiffPair = (maps: Record<string, TrackEventMap>, barAStart: number, doubleOctaveAlto: boolean) => {
    const barBStart = barAStart + 16;
    const motif = [
        { off: 6, d: 1, lo: 55, hi: 67 },
        { off: 7, d: 1, lo: 57, hi: 69 },
        { off: 8, d: 5.8, lo: 58, hi: 70 },
        { off: 14, d: 1, lo: 58, hi: 70 },
        { off: 15, d: 1, lo: 60, hi: 72 },
    ];
    motif.forEach(n => {
        const s = barAStart + n.off;
        // Alto Sax
        pushEv(maps, 'saxophone', s, n.hi, n.d, 'mf');
        if (doubleOctaveAlto) {
            pushEv(maps, 'saxophone', s, n.lo, n.d, 'mf');
        }
        // Mellophone (2-part octave)
        pushEv(maps, 'mellophone', s, n.lo, n.d, 'mf');
        pushEv(maps, 'mellophone', s, n.hi, n.d, 'mf');
        // Trumpet 2 only in Section [1] (not when Tpt 2 doubles main groove in [2])
        if (!doubleOctaveAlto) {
            pushEv(maps, 'trumpet', s, n.lo, n.d, 'mf');
            pushEv(maps, 'trumpet', s, n.hi, n.d, 'mf');
        }
    });

    // Bar B whole-note resolution: D4 (62) + D5 (74)
    pushEv(maps, 'saxophone', barBStart, 74, 15.5, 'mf');
    if (doubleOctaveAlto) {
        pushEv(maps, 'saxophone', barBStart, 62, 15.5, 'mf');
    }
    pushEv(maps, 'mellophone', barBStart, 62, 15.5, 'mf');
    pushEv(maps, 'mellophone', barBStart, 74, 15.5, 'mf');
    if (!doubleOctaveAlto) {
        pushEv(maps, 'trumpet', barBStart, 62, 15.5, 'mf');
        pushEv(maps, 'trumpet', barBStart, 74, 15.5, 'mf');
    }
};

// Section [1] low reeds & low brass bar (m.5, m.7, m.9, m.11)
const addSection1LowGroove = (
    maps: Record<string, TrackEventMap>,
    barStart: number,
    bassNote: number,
    bclNote: number,
    tbnNote: number,
    barHnNotes: [number, number]
) => {
    [0, 6, 12].forEach(off => {
        const s = barStart + off;
        pushEv(maps, 'tuba', s, bassNote, 3.5, 'f');
        pushEv(maps, 'saxophone', s, bassNote, 3.5, 'f'); // Baritone Sax
        pushEv(maps, 'clarinet', s, bclNote, 3.5, 'f'); // Bass Clarinet
        pushEv(maps, 'trombone', s, tbnNote, 3.5, 'f');
        pushEv(maps, 'baritone', s, barHnNotes[0], 3.5, 'f');
        pushEv(maps, 'baritone', s, barHnNotes[1], 3.5, 'f');
    });
};

// Section [1] percussion bar (m.5..12)
const addSection1PercBar = (maps: Record<string, TrackEventMap>, barStart: number) => {
    // Snare Drum stick/rim clicks on beats 1 and 3
    pushEv(maps, 'snare', barStart + 0, 3, 1, 'f');
    pushEv(maps, 'snare', barStart + 8, 3, 1, 'f');
    // Crash Cymbal on beat 3
    pushEv(maps, 'hat', barStart + 8, 1, 8, 'f');
};

// Section [2] & [3] Snare + Tenor + Bass Drum battery groove bar
const addBatteryGrooveBar = (maps: Record<string, TrackEventMap>, barStart: number, isOddSlot: boolean) => {
    // S.D.: 0, 2, 3 | 4, 5, 6, 7 | 8(rimshot), 10, 11 | 12, 13, 14, 15
    [0, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15].forEach(off => {
        pushEv(maps, 'snare', barStart + off, 1, 1, 'ff');
    });
    pushEv(maps, 'snare', barStart + 8, 2, 1, 'ff', ['accent']);

    // T.D. (Quints): same rhythm, x spock accent on beat 3 (step 8)
    [0, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15].forEach(off => {
        pushEv(maps, 'quints', barStart + off, 2, 1, 'ff');
    });
    pushEv(maps, 'quints', barStart + 8, 5, 1, 'ff', ['accent']);

    // B.D.: Bar A (0, 6, 12) alternating with Bar B (4, 10)
    const bdSteps = isOddSlot ? [0, 6, 12] : [4, 10];
    bdSteps.forEach((off, idx) => {
        pushEv(maps, 'kick', barStart + off, 1, 1, 'ff', ['accent']);
        pushEv(maps, 'tonal bass', barStart + off, idx === 0 && isOddSlot ? 5 : 3, 1, 'ff');
    });
};

// Upper winds/Tpt pattern A (m.14, 16, 18, 20): G - r - D | G - r - D
const addGrooveUpperEven = (maps: Record<string, TrackEventMap>, barStart: number, includeTpt1AndTSaxDownbeat: boolean) => {
    const stepsAndBeats = [
        { off: 0, d: 3.5, isHigh: true },
        { off: 6, d: 1.85, isHigh: false },
        { off: 8, d: 3.5, isHigh: true },
        { off: 14, d: 1.85, isHigh: false },
    ];
    stepsAndBeats.forEach(({ off, d, isHigh }) => {
        const s = barStart + off;
        pushEv(maps, 'piccolo', s, isHigh ? 91 : 86, d, 'f');
        pushEv(maps, 'flute', s, isHigh ? 79 : 74, d, 'f');
        // Cl 1 (high octave) & Cl 2 (mid octave)
        pushEv(maps, 'clarinet', s, isHigh ? 79 : 74, d, 'f');
        pushEv(maps, 'clarinet', s, isHigh ? 67 : 62, d, 'f');
        // Tpt 2 plays full m.14..21 groove
        pushEv(maps, 'trumpet', s, isHigh ? 67 : 62, d, 'f');

        // Tpt 1 rests beats 1-2 on m.14 and enters beat 3 (off 8) or beat 4.5 (off 14);
        // Tenor Sax enters beat 3 on m.14, full groove m.16/18/20
        if (includeTpt1AndTSaxDownbeat) {
            pushEv(maps, 'saxophone', s, isHigh ? 55 : 50, d, 'f'); // Tenor Sax
            pushEv(maps, 'trumpet', s, isHigh ? 67 : 62, d, 'f');   // Tpt 1
        } else {
            if (off === 8) pushEv(maps, 'saxophone', s, 55, d, 'f');
            if (off === 14) {
                pushEv(maps, 'saxophone', s, 50, d, 'f');
                pushEv(maps, 'trumpet', s, 62, d, 'f');
            }
        }
    });
};

// Upper winds/Tpt pattern B with 4-eighth start (m.15, 17): G G D D | G - r - D
const addGrooveUpperFourEighths = (maps: Record<string, TrackEventMap>, barStart: number) => {
    const seq = [
        { off: 0, d: 1.85, isHigh: true },
        { off: 2, d: 1.85, isHigh: true },
        { off: 4, d: 1.85, isHigh: false },
        { off: 6, d: 1.85, isHigh: false },
        { off: 8, d: 3.5, isHigh: true },
        { off: 14, d: 1.85, isHigh: false },
    ];
    seq.forEach(({ off, d, isHigh }) => {
        const s = barStart + off;
        pushEv(maps, 'piccolo', s, isHigh ? 91 : 86, d, 'f');
        pushEv(maps, 'flute', s, isHigh ? 79 : 74, d, 'f');
        pushEv(maps, 'clarinet', s, isHigh ? 79 : 74, d, 'f');
        pushEv(maps, 'clarinet', s, isHigh ? 67 : 62, d, 'f');
        pushEv(maps, 'saxophone', s, isHigh ? 55 : 50, d, 'f');
        pushEv(maps, 'trumpet', s, isHigh ? 67 : 62, d, 'f');
    });
};

// Shared 8-bar Low Brass / Low Reed Cycle used in [2] (m.14..21 / m.14..20,22) and [3] (m.23..30)
const addEightBarLowCycle = (maps: Record<string, TrackEventMap>, sectionStart: number) => {
    // Pair 1: m.14-15 / m.23-24 (Gm -> D turnaround)
    [0, 6].forEach(off => {
        const s = sectionStart + off;
        pushEv(maps, 'tuba', s, 43, 3.5, 'f');
        pushEv(maps, 'saxophone', s, 43, 3.5, 'f'); // Bar. Sax
        pushEv(maps, 'clarinet', s, 55, 3.5, 'f');  // B. Cl
        pushEv(maps, 'trombone', s, 55, 3.5, 'f');
        pushEv(maps, 'trombone', s, 58, 3.5, 'f');
        pushEv(maps, 'baritone', s, 50, 3.5, 'f');
        pushEv(maps, 'baritone', s, 55, 3.5, 'f');
    });
    // Tied across barline (step 12 of bar 0 -> beat 3 of bar 1)
    pushEv(maps, 'tuba', sectionStart + 12, 43, 15.5, 'f');
    pushEv(maps, 'saxophone', sectionStart + 12, 43, 15.5, 'f');
    pushEv(maps, 'clarinet', sectionStart + 12, 55, 15.5, 'f');
    pushEv(maps, 'trombone', sectionStart + 12, 55, 15.5, 'f');
    pushEv(maps, 'trombone', sectionStart + 12, 58, 15.5, 'f');
    pushEv(maps, 'baritone', sectionStart + 12, 50, 15.5, 'f');
    pushEv(maps, 'baritone', sectionStart + 12, 55, 15.5, 'f');
    // Bar 1 beat 4 (step 16+12 = 28): D turnaround
    pushEv(maps, 'tuba', sectionStart + 28, 38, 3.5, 'f');
    pushEv(maps, 'saxophone', sectionStart + 28, 38, 3.5, 'f');
    pushEv(maps, 'clarinet', sectionStart + 28, 50, 3.5, 'f');
    pushEv(maps, 'trombone', sectionStart + 28, 50, 3.5, 'f');
    pushEv(maps, 'baritone', sectionStart + 28, 50, 3.5, 'f');

    // Pair 2: m.16-17 / m.25-26 (Gm -> D chord turnaround)
    const p2 = sectionStart + 32;
    [0, 6].forEach(off => {
        const s = p2 + off;
        pushEv(maps, 'tuba', s, 43, 3.5, 'f');
        pushEv(maps, 'saxophone', s, 43, 3.5, 'f');
        pushEv(maps, 'clarinet', s, 55, 3.5, 'f');
        pushEv(maps, 'trombone', s, 55, 3.5, 'f');
        pushEv(maps, 'trombone', s, 58, 3.5, 'f');
        pushEv(maps, 'baritone', s, 50, 3.5, 'f');
        pushEv(maps, 'baritone', s, 55, 3.5, 'f');
    });
    pushEv(maps, 'tuba', p2 + 12, 43, 15.5, 'f');
    pushEv(maps, 'saxophone', p2 + 12, 43, 15.5, 'f');
    pushEv(maps, 'clarinet', p2 + 12, 55, 15.5, 'f');
    pushEv(maps, 'trombone', p2 + 12, 55, 15.5, 'f');
    pushEv(maps, 'trombone', p2 + 12, 58, 15.5, 'f');
    pushEv(maps, 'baritone', p2 + 12, 50, 15.5, 'f');
    pushEv(maps, 'baritone', p2 + 12, 55, 15.5, 'f');
    // Bar 3 beat 4 (p2+28): D5 triad (D2 + D3/A3)
    pushEv(maps, 'tuba', p2 + 28, 38, 3.5, 'f');
    pushEv(maps, 'saxophone', p2 + 28, 38, 3.5, 'f');
    pushEv(maps, 'clarinet', p2 + 28, 50, 3.5, 'f');
    pushEv(maps, 'trombone', p2 + 28, 50, 3.5, 'f');
    pushEv(maps, 'trombone', p2 + 28, 57, 3.5, 'f');
    pushEv(maps, 'baritone', p2 + 28, 45, 3.5, 'f');
    pushEv(maps, 'baritone', p2 + 28, 50, 3.5, 'f');

    // Pair 3: m.18-19 / m.27-28 (Ebmaj7 -> Bb turnaround)
    const p3 = sectionStart + 64;
    [0, 6].forEach(off => {
        const s = p3 + off;
        pushEv(maps, 'tuba', s, 39, 3.5, 'f');
        pushEv(maps, 'saxophone', s, 39, 3.5, 'f');
        pushEv(maps, 'clarinet', s, 51, 3.5, 'f');
        pushEv(maps, 'trombone', s, 55, 3.5, 'f');
        pushEv(maps, 'trombone', s, 58, 3.5, 'f');
        pushEv(maps, 'baritone', s, 51, 3.5, 'f');
        pushEv(maps, 'baritone', s, 55, 3.5, 'f');
    });
    pushEv(maps, 'tuba', p3 + 12, 39, 15.5, 'f');
    pushEv(maps, 'saxophone', p3 + 12, 39, 15.5, 'f');
    pushEv(maps, 'clarinet', p3 + 12, 51, 15.5, 'f');
    pushEv(maps, 'trombone', p3 + 12, 55, 15.5, 'f');
    pushEv(maps, 'trombone', p3 + 12, 58, 15.5, 'f');
    pushEv(maps, 'baritone', p3 + 12, 55, 15.5, 'f');
    pushEv(maps, 'baritone', p3 + 12, 58, 15.5, 'f');
    // Bar 5 beat 4 (p3+28): Bb octaves + F
    pushEv(maps, 'tuba', p3 + 28, 34, 3.5, 'f');
    pushEv(maps, 'tuba', p3 + 28, 46, 3.5, 'f');
    pushEv(maps, 'saxophone', p3 + 28, 46, 3.5, 'f');
    pushEv(maps, 'clarinet', p3 + 28, 58, 3.5, 'f');
    pushEv(maps, 'trombone', p3 + 28, 53, 3.5, 'f');
    pushEv(maps, 'baritone', p3 + 28, 53, 3.5, 'f');

    // Pair 4: m.20-21(22) / m.29-30 (Ebmaj7 -> F major)
    const p4 = sectionStart + 96;
    [0, 6].forEach(off => {
        const s = p4 + off;
        pushEv(maps, 'tuba', s, 39, 3.5, 'f');
        pushEv(maps, 'saxophone', s, 39, 3.5, 'f');
        pushEv(maps, 'clarinet', s, 51, 3.5, 'f');
        pushEv(maps, 'trombone', s, 55, 3.5, 'f');
        pushEv(maps, 'trombone', s, 58, 3.5, 'f');
        pushEv(maps, 'baritone', s, 55, 3.5, 'f');
        pushEv(maps, 'baritone', s, 58, 3.5, 'f');
    });
    pushEv(maps, 'tuba', p4 + 12, 41, 15.5, 'f');
    pushEv(maps, 'saxophone', p4 + 12, 41, 15.5, 'f');
    pushEv(maps, 'clarinet', p4 + 12, 53, 15.5, 'f');
    pushEv(maps, 'trombone', p4 + 12, 57, 15.5, 'f');
    pushEv(maps, 'trombone', p4 + 12, 60, 15.5, 'f');
    pushEv(maps, 'baritone', p4 + 12, 57, 15.5, 'f');
    pushEv(maps, 'baritone', p4 + 12, 60, 15.5, 'f');
    // Bar 7 beat 4 (p4+28): F major turnaround
    pushEv(maps, 'tuba', p4 + 28, 41, 3.5, 'f');
    pushEv(maps, 'saxophone', p4 + 28, 41, 3.5, 'f');
    pushEv(maps, 'clarinet', p4 + 28, 53, 3.5, 'f');
    pushEv(maps, 'trombone', p4 + 28, 57, 3.5, 'f');
    pushEv(maps, 'trombone', p4 + 28, 60, 3.5, 'f');
    pushEv(maps, 'baritone', p4 + 28, 57, 3.5, 'f');
    pushEv(maps, 'baritone', p4 + 28, 60, 3.5, 'f');
};

const buildSwagSurfTracks = (): Record<string, Array<[number, ScoreSubEvent[]]>> => {
    const maps = createTrackMaps();

    // =========================================================================
    // 1. INTRO: m.1..4 (steps 0..63)
    // =========================================================================
    // m.1-4 sustained brass swell
    pushEv(maps, 'trombone', 0, 55, 55.5, 'f');   // G3 m.1..m.4 b2
    pushEv(maps, 'trombone', 16, 58, 39.5, 'f');  // Bb3 m.2..m.4 b2
    pushEv(maps, 'baritone', 0, 55, 55.5, 'f');   // G3 m.1..m.4 b2
    pushEv(maps, 'baritone', 16, 58, 39.5, 'f');  // Bb3 m.2..m.4 b2
    pushEv(maps, 'mellophone', 32, 58, 23.5, 'f'); // Bb3 m.3..m.4 b2
    pushEv(maps, 'mellophone', 48, 62, 7.5, 'f');  // D4 m.4 b1-2
    pushEv(maps, 'trumpet', 48, 65, 7.5, 'f');     // Tpt 2: F4 m.4 b1-2
    // m.4 beat 2.5 pickup into [1]
    addStandardPickup(maps, 48);

    // =========================================================================
    // 2. SECTION [1]: Pass 1 (m.5..12, steps 64..191) & Pass 2 (m.5..11,13, steps 192..319)
    // =========================================================================
    [64, 192].forEach((secStart, passIdx) => {
        const isFirstPass = passIdx === 0;

        // Upper sustained G ties (m.5-6 and m.7-8) + A ties (m.9-10 and m.11-12/13)
        [0, 32].forEach(pairOff => {
            const s = secStart + pairOff;
            pushEv(maps, 'piccolo', s, 91, 21.5, 'f');
            pushEv(maps, 'flute', s, 79, 21.5, 'f');
            pushEv(maps, 'clarinet', s, 67, 21.5, 'f');
            pushEv(maps, 'saxophone', s, 67, 21.5, 'f'); // T.Sax
            pushEv(maps, 'trumpet', s, 67, 21.5, 'f');   // Tpt 1
            addStandardPickup(maps, s + 16);
        });

        // m.9-10: sustained A -> pickup into m.11
        const s9 = secStart + 64;
        pushEv(maps, 'piccolo', s9, 93, 21.5, 'f');
        pushEv(maps, 'flute', s9, 81, 21.5, 'f');
        pushEv(maps, 'clarinet', s9, 69, 21.5, 'f');
        pushEv(maps, 'saxophone', s9, 69, 21.5, 'f');
        pushEv(maps, 'trumpet', s9, 69, 21.5, 'f');
        addStandardPickup(maps, s9 + 16);

        // m.11 -> ending 1 (m.12) or ending 2 (m.13)
        const s11 = secStart + 96;
        const holdDur = isFirstPass ? 23.5 : 31.5;
        pushEv(maps, 'piccolo', s11, 93, holdDur, 'f');
        pushEv(maps, 'flute', s11, 81, holdDur, 'f');
        pushEv(maps, 'clarinet', s11, 69, holdDur, 'f');
        pushEv(maps, 'saxophone', s11, 69, holdDur, 'f');
        pushEv(maps, 'trumpet', s11, 69, holdDur, 'f');
        if (isFirstPass) {
            addEnding1Turnaround(maps, s11 + 16);
        }

        // Alto Sax / Tpt 2 / Mello counter-riff in m.5-6, 7-8, 9-10, 11-12/13
        [0, 32, 64, 96].forEach(pairOff => {
            addCounterRiffPair(maps, secStart + pairOff, false);
        });

        // Low Brass / Low Reeds groove in m.5, m.7, m.9, m.11
        addSection1LowGroove(maps, secStart + 0, 43, 55, 55, [50, 55]);  // m.5 Gm
        addSection1LowGroove(maps, secStart + 32, 43, 55, 55, [50, 55]); // m.7 Gm
        addSection1LowGroove(maps, secStart + 64, 45, 57, 57, [50, 57]); // m.9 Dm/A
        addSection1LowGroove(maps, secStart + 96, 45, 57, 57, [50, 57]); // m.11 Dm/A

        // Snare click + Crash cymbal on m.5..12 (resting on 2nd ending m.13)
        const numPercBars = isFirstPass ? 8 : 7;
        for (let b = 0; b < numPercBars; b++) {
            addSection1PercBar(maps, secStart + b * 16);
        }
    });

    // =========================================================================
    // 3. SECTION [2]: Pass 1 (m.14..21, steps 320..447) & Pass 2 (m.14..20,22, steps 448..575)
    // =========================================================================
    [320, 448].forEach((secStart, passIdx) => {
        const isSecondPass = passIdx === 1;

        // Upper Winds & Trumpets
        addGrooveUpperEven(maps, secStart + 0, false);        // m.14 (Tpt1 & T.Sax delayed entrance)
        addGrooveUpperFourEighths(maps, secStart + 16);       // m.15
        addGrooveUpperEven(maps, secStart + 32, true);       // m.16
        addGrooveUpperFourEighths(maps, secStart + 48);       // m.17
        addGrooveUpperEven(maps, secStart + 64, true);       // m.18
        addGrooveUpperEven(maps, secStart + 80, true);       // m.19
        addGrooveUpperEven(maps, secStart + 96, true);       // m.20
        if (!isSecondPass) {
            addGrooveUpperEven(maps, secStart + 112, true);  // m.21 (1st ending)
        } else {
            // m.22 (2nd ending): beat 1 G hit + pickup into [3]
            const m22 = secStart + 112;
            pushEv(maps, 'piccolo', m22, 91, 3.5, 'f');
            pushEv(maps, 'flute', m22, 79, 3.5, 'f');
            pushEv(maps, 'clarinet', m22, 79, 3.5, 'f');
            pushEv(maps, 'clarinet', m22, 67, 3.5, 'f');
            pushEv(maps, 'saxophone', m22, 55, 3.5, 'f');
            pushEv(maps, 'trumpet', m22, 67, 3.5, 'f');
            addStandardPickup(maps, m22);
        }

        // Alto Sax (octave divisi) & Mellophone counter-riff on m.14-15, 16-17, 18-19, 20-21
        addCounterRiffPair(maps, secStart + 0, true);
        addCounterRiffPair(maps, secStart + 32, true);
        addCounterRiffPair(maps, secStart + 64, true);
        if (!isSecondPass) {
            addCounterRiffPair(maps, secStart + 96, true);
        } else {
            // m.20 A.Sax / Mello riff + m.21 skip -> m.22 whole rest (already no note on m.22!)
            // Emit bar A (m.20) only:
            const bar20 = secStart + 96;
            const motif = [
                { off: 6, d: 1, lo: 55, hi: 67 },
                { off: 7, d: 1, lo: 57, hi: 69 },
                { off: 8, d: 5.8, lo: 58, hi: 70 },
                { off: 14, d: 1, lo: 58, hi: 70 },
                { off: 15, d: 1, lo: 60, hi: 72 },
            ];
            motif.forEach(n => {
                pushEv(maps, 'saxophone', bar20 + n.off, n.hi, n.d, 'mf');
                pushEv(maps, 'saxophone', bar20 + n.off, n.lo, n.d, 'mf');
                pushEv(maps, 'mellophone', bar20 + n.off, n.lo, n.d, 'mf');
                pushEv(maps, 'mellophone', bar20 + n.off, n.hi, n.d, 'mf');
            });
        }

        // Low Brass & Low Reeds + Full Battery ff
        addEightBarLowCycle(maps, secStart);
        for (let b = 0; b < 8; b++) {
            addBatteryGrooveBar(maps, secStart + b * 16, b % 2 === 0);
        }
    });

    // =========================================================================
    // 4. SECTION [3]: m.23..30 repeated x2 (steps 576..703 and 704..831)
    // =========================================================================
    [576, 704].forEach(secStart => {
        // Upper winds + Tpt 1/2 + Mello accented beat 1 hit on m.23, then DROP OUT!
        pushEv(maps, 'piccolo', secStart, 91, 2.2, 'ff', ['accent', 'marcato']);
        pushEv(maps, 'flute', secStart, 79, 2.2, 'ff', ['accent', 'marcato']);
        pushEv(maps, 'clarinet', secStart, 79, 2.2, 'ff', ['accent', 'marcato']);
        pushEv(maps, 'clarinet', secStart, 67, 2.2, 'ff', ['accent', 'marcato']);
        pushEv(maps, 'saxophone', secStart, 67, 2.2, 'ff', ['accent', 'marcato']); // A.Sax & T.Sax
        pushEv(maps, 'saxophone', secStart, 55, 2.2, 'ff', ['accent', 'marcato']); // T.Sax low
        pushEv(maps, 'trumpet', secStart, 67, 2.2, 'ff', ['accent', 'marcato']);   // Tpt 1 & 2
        pushEv(maps, 'mellophone', secStart, 67, 2.2, 'ff', ['accent', 'marcato']);
        pushEv(maps, 'mellophone', secStart, 55, 2.2, 'ff', ['accent', 'marcato']);

        // Low Brass + Low Reeds + Battery Breakdown
        addEightBarLowCycle(maps, secStart);
        for (let b = 0; b < 8; b++) {
            addBatteryGrooveBar(maps, secStart + b * 16, b % 2 === 0);
        }
    });

    // Convert Maps to sorted Tuple Arrays matching JSU_NECK_TRACKS format
    const out: Record<string, Array<[number, ScoreSubEvent[]]>> = {};
    Object.entries(maps).forEach(([inst, map]) => {
        out[inst] = Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    });
    return out;
};

export const SWAG_SURF_TRACKS: Record<string, Array<[number, ScoreSubEvent[]]>> = buildSwagSurfTracks();
