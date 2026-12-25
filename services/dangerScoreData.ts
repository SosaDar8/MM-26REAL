import { ScoreSubEvent } from './neckScoreData';

// Exact 34-bar (544-step, 98 BPM, Concert G Minor) "Danger" JSU Score
// Arranged by Alan Guerra (Jackson State University Sonic Boom of the South)
// Transcribed note-for-note from danger-jsu.pdf (Pages 1-8, m.1..34) & verified against danger-jsu.custom_score.mp3:
//   m.1       (steps   0..15):   ff Snare pickup (beats 1-2 rest, beat 2+ four 32nds -> beats 3-4+ 8ths)
//   m.2..5    (steps  16..79):   Main Theme Cycle 1 (f winds, ff/mp/f battery, low Sphn)
//   m.6..9    (steps  80..143):  Main Theme Cycle 2 (fff high-octave Sphn, matching winds)
//   m.10..17  (steps 144..271):  Winds m.10 beat 1 G cutoff -> Sousaphone + Battery + Drumset Break (2 cycles)
//   m.18..19  (steps 272..303):  Stop-time Cymbal chokes (beats 2 & 4) + m.18 BD beat 1
//   m.20..25  (steps 304..399):  m.20 BD/DSet buildup -> m.21 SD pickup -> m.22..25 Sphn/SD/DSet/BD/Cym Break
//   m.26..29  (steps 400..463):  ff Winds Shout over flammed SD quarters (+ m.26 BD b1, m.27 mf DSet fill) -> m.29 fff SD roll
//   m.30..34  (steps 464..543):  fff Full Band Shout Finale (high-octave Sphn) -> m.34 Beat 1 Cutoff + Beat 2 Cym Choke

export const DANGER_STEPS = 544;
export const DANGER_BPM = 98;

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
    art?: string[],
    o?: number
) => {
    if (step < 0 || step >= DANGER_STEPS || p <= 0) return;
    const map = maps[inst];
    if (!map) return;
    const ev: ScoreSubEvent = { p, d };
    if (o !== undefined && o !== 0) ev.o = o;
    if (dyn) ev.dyn = dyn;
    if (art && art.length > 0) ev.art = art;
    const list = map.get(step);
    if (list) {
        if (!list.some(existing => existing.p === p && existing.o === ev.o)) {
            list.push(ev);
        }
    } else {
        map.set(step, [ev]);
    }
};

// Snare pickup bar (m.1 and m.21): R4(0..3), R8(4..5), 4x32nd(6..7.5), 4x accented 8th(8,10,12,14)
const addSnarePickupBar = (maps: Record<string, TrackEventMap>, bs: number, dyn: string) => {
    [6, 7].forEach(off => {
        pushEv(maps, 'snare', bs + off, 1, 0.45, dyn, undefined, 0);
        pushEv(maps, 'snare', bs + off, 1, 0.45, dyn, undefined, 0.5);
    });
    [8, 10, 12, 14].forEach(off => {
        pushEv(maps, 'snare', bs + off, 1, 1.5, dyn, ['accent']);
    });
};

// Snare groove bar variants matching PDF pages 1-8 exact sticking/rhythms:
// A  = m.2, 6, 10, 14, 22, 30:  RQ | 4x16(4>,5,6,7) | 2x16(8>,9>) + 4x32(10..11.5) | 4x16(12>,13,14,15)
// B  = m.3, 7, 11, 15, 23, 31:  R8+R16+16>(3) | 3x16(4>,5,6)+2x32(7,7.5) | 2x32(8,8.5)+16>(9)+4x32(10..11.5) | 4x16(12>,13,14,15>)
// C4 = m.4, 12:                 RQ | 4x16(4>,5,6,7) | 2x16(8>,9>) + 4x32(10..11.5) | 4x16(12>,13,14,15)
// C8 = m.8, 16, 24, 32:         RQ | 4x16(4>,5,6,7) | 8>(8..9) + 4x32(10..11.5) | 2x8(12>,14)
// D  = m.5, 9, 13, 17, 25, 33:  R8+R16+16>(3) | 4x16(4>,5,6,7) | 4x8>(8,10,12,14)
const addDangerSnareBar = (
    maps: Record<string, TrackEventMap>,
    bs: number,
    kind: 'A' | 'B' | 'C4' | 'C8' | 'D',
    dyn: string
) => {
    if (kind === 'A' || kind === 'C4') {
        [4, 5, 6, 7].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.85, off === 4 ? dyn : 'mp', off === 4 ? ['accent'] : undefined);
        });
        pushEv(maps, 'snare', bs + 8, 1, 0.85, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 9, 1, 0.85, dyn, ['accent']);
        [10, 11].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.45, 'mp', undefined, 0);
            pushEv(maps, 'snare', bs + off, 1, 0.45, 'mp', undefined, 0.5);
        });
        [12, 13, 14, 15].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.85, off === 12 ? dyn : 'mp', off === 12 ? ['accent'] : undefined);
        });
    } else if (kind === 'C8') {
        [4, 5, 6, 7].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.85, off === 4 ? dyn : 'mp', off === 4 ? ['accent'] : undefined);
        });
        pushEv(maps, 'snare', bs + 8, 1, 1.5, dyn, ['accent']);
        [10, 11].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.45, 'mp', undefined, 0);
            pushEv(maps, 'snare', bs + off, 1, 0.45, 'mp', undefined, 0.5);
        });
        pushEv(maps, 'snare', bs + 12, 1, 1.5, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 14, 1, 1.5, 'mp');
    } else if (kind === 'B') {
        pushEv(maps, 'snare', bs + 3, 1, 0.85, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 4, 1, 0.85, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 5, 1, 0.85, 'mp');
        pushEv(maps, 'snare', bs + 6, 1, 0.85, 'mp');
        pushEv(maps, 'snare', bs + 7, 1, 0.45, 'mp', undefined, 0);
        pushEv(maps, 'snare', bs + 7, 1, 0.45, 'mp', undefined, 0.5);
        pushEv(maps, 'snare', bs + 8, 1, 0.45, 'mp', undefined, 0);
        pushEv(maps, 'snare', bs + 8, 1, 0.45, dyn, ['accent'], 0.5);
        pushEv(maps, 'snare', bs + 9, 1, 0.85, dyn, ['accent']);
        [10, 11].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.45, 'mp', undefined, 0);
            pushEv(maps, 'snare', bs + off, 1, 0.45, (off === 11 ? dyn : 'mp'), undefined, 0.5);
        });
        [12, 13, 14, 15].forEach(off => {
            const acc = off === 12 || off === 15;
            pushEv(maps, 'snare', bs + off, 1, 0.85, acc ? dyn : 'mp', acc ? ['accent'] : undefined);
        });
    } else {
        // D bar
        pushEv(maps, 'snare', bs + 3, 1, 0.85, dyn, ['accent']);
        [4, 5, 6, 7].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 0.85, off === 4 ? dyn : 'mp', off === 4 ? ['accent'] : undefined);
        });
        [8, 10, 12, 14].forEach(off => {
            pushEv(maps, 'snare', bs + off, 1, 1.5, dyn, ['accent']);
        });
    }
};

// Tenor Drums (Quints): PDF Drum 1 (highest, @7) = p1, Drum 2 (@5) = p2, Drum 3 (@3) = p3, Drum 4 (@1) = p4, Spock (@9) = p5
// Beats 1-2 all bars: 0:d4(1), 1:d3(1), 2:d2(1), 3:d1(2), 5:d2(1), 6:d3(2)
// A  (m.2,6,10,14,30): b3 = 8:d1(0.5), 8.5:d1(1), 9.5:d1(0.5), 10:d1(2); b4 = 12:d1, 13:d2, 14:d3, 15:d4
// B  (m.3,7,11,15,31): b3 = 8:d1(0.5), 8.5:d1(0.5), 9:d1(0.5), 9.5:d1(0.5), 10:d1(2); b4 = 12:d1, 13:d2, 14:d3, 15:d4
// C  (m.4,8,12,16):    b3 = 8..11 spock(5); b4 = 12:d1, 13:d2, 14:d3, 15:d4
// C32 (m.32):          b3 = 8..11 d1(1);    b4 = 12:d1, 13:d2, 14:d3, 15:d4
// D  (m.5,9,13,17,33): b3-4 = 4x 8th-triplets descending d1->d2->d3->d4
const addDangerTenorsBar = (
    maps: Record<string, TrackEventMap>,
    bs: number,
    kind: 'A' | 'B' | 'C' | 'C32' | 'D',
    dyn: string
) => {
    // Beats 1-2 (steps 0..7)
    [[0, 4, 0.9], [1, 3, 0.9], [2, 2, 0.9], [3, 1, 1.5], [5, 2, 0.9], [6, 3, 1.5]].forEach(([off, dIdx, dur]) => {
        pushEv(maps, 'quints', bs + off, dIdx, dur, dyn);
    });

    if (kind === 'A') {
        pushEv(maps, 'quints', bs + 8, 1, 0.45, dyn, undefined, 0);
        pushEv(maps, 'quints', bs + 8, 1, 0.85, dyn, undefined, 0.5);
        pushEv(maps, 'quints', bs + 9, 1, 0.45, dyn, undefined, 0.5);
        pushEv(maps, 'quints', bs + 10, 1, 1.5, dyn);
        [12, 13, 14, 15].forEach((off, idx) => pushEv(maps, 'quints', bs + off, 1 + idx, 0.85, dyn));
    } else if (kind === 'B') {
        [8, 9].forEach(off => {
            pushEv(maps, 'quints', bs + off, 1, 0.45, dyn, undefined, 0);
            pushEv(maps, 'quints', bs + off, 1, 0.45, dyn, undefined, 0.5);
        });
        pushEv(maps, 'quints', bs + 10, 1, 1.5, dyn);
        [12, 13, 14, 15].forEach((off, idx) => pushEv(maps, 'quints', bs + off, 1 + idx, 0.85, dyn));
    } else if (kind === 'C' || kind === 'C32') {
        const b3Drum = kind === 'C' ? 5 : 1; // Spock (5) in m.4..16; Drum 1 in m.32
        [8, 9, 10, 11].forEach(off => pushEv(maps, 'quints', bs + off, b3Drum, 0.85, dyn));
        [12, 13, 14, 15].forEach((off, idx) => pushEv(maps, 'quints', bs + off, 1 + idx, 0.85, dyn));
    } else {
        // Beats 3-4 (8..15): 4 groups of 8th-note triplets (2 steps per triplet = 0.667 step/note) descending Drum 1->2->3->4
        const pairStarts = [8, 10, 12, 14];
        const drumNums = [1, 2, 3, 4];
        pairStarts.forEach((pStart, idx) => {
            const dNum = drumNums[idx];
            [0, 2 / 3, 4 / 3].forEach(rel => {
                const absStep = bs + pStart + Math.floor(rel);
                const frac = rel - Math.floor(rel);
                pushEv(maps, 'quints', absStep, dNum, 0.6, dyn, undefined, frac);
            });
        });
    }
};

// Bass Drums + Kick
const addDangerBDBar = (
    maps: Record<string, TrackEventMap>,
    bs: number,
    kind: 'A' | 'B' | 'C' | 'D',
    dyn: string
) => {
    const emitBD = (off: number, p: number) => {
        pushEv(maps, 'kick', bs + off, 1, 1.0, dyn, ['accent']);
        pushEv(maps, 'tonal bass', bs + off, p, 1.0, dyn, ['accent']);
    };
    if (kind === 'A') {
        emitBD(0, 1);
        pushEv(maps, 'kick', bs + 10, 1, 1.0, dyn);
        pushEv(maps, 'tonal bass', bs + 10, 2, 1.0, dyn);
        emitBD(15, 3);
    } else if (kind === 'B') {
        emitBD(0, 1);
        pushEv(maps, 'kick', bs + 10, 1, 1.0, dyn);
        pushEv(maps, 'tonal bass', bs + 10, 2, 1.0, dyn);
        pushEv(maps, 'kick', bs + 13, 1, 1.0, dyn);
        pushEv(maps, 'tonal bass', bs + 13, 3, 1.0, dyn);
    } else if (kind === 'C') {
        emitBD(0, 1); emitBD(1, 2); emitBD(2, 3);
        pushEv(maps, 'kick', bs + 10, 1, 1.0, dyn);
        pushEv(maps, 'tonal bass', bs + 10, 2, 1.0, dyn);
        emitBD(15, 1);
    } else {
        emitBD(0, 1);
        emitBD(10, 2);
        emitBD(13, 3);
    }
};

// Drumset snare-staff punch accents (with exact flam grace hits on A/B/D)
const addDangerDrumsetBar = (
    maps: Record<string, TrackEventMap>,
    bs: number,
    kind: 'A' | 'B' | 'C' | 'D',
    dyn: string
) => {
    const flamHit = (off: number, dur: number, accented = true) => {
        pushEv(maps, 'snare', bs + off, 2, 0.4, dyn, undefined, -0.15);
        pushEv(maps, 'snare', bs + off, 2, dur, dyn, accented ? ['accent'] : undefined);
    };
    if (kind === 'A' || kind === 'B') {
        flamHit(2, 2.5, true);
        flamHit(5, 2.5, true);
        flamHit(8, 3.5, true);
        pushEv(maps, 'snare', bs + 14, 2, 0.85, dyn);
        pushEv(maps, 'snare', bs + 15, 2, 0.85, dyn);
    } else if (kind === 'C') {
        pushEv(maps, 'snare', bs + 4, 2, 0.85, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 5, 2, 0.85, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 6, 2, 2.5, dyn, ['accent']);
        pushEv(maps, 'snare', bs + 9, 2, 2.5, dyn);
        pushEv(maps, 'snare', bs + 12, 2, 0.85, dyn);
        pushEv(maps, 'snare', bs + 13, 2, 0.85, dyn);
    } else {
        flamHit(2, 2.5, true);
        flamHit(5, 2.5, true);
        flamHit(8, 2.5, true);
        flamHit(11, 1.8, true);
        flamHit(13, 0.9, true);
        flamHit(14, 1.8, true);
    }
};

// Cymbal patterns matching exact PDF notation:
// 'T1A': m.2,3,6,7,8 (crash/sizzle pattern with m.3/m.7 ending)
// 'T1C': m.4 (0,1,2,4 sizzle, 6 sizzle, 8 crash, 13 sizzle, 15 sizzle)
// 'T1D': m.5,9 (0,1,2,4 sizzle, 6 crash, 10 crash, 12 sizzle)
// 'BRK_A': m.10,14,22,30 (0 crash>, 4 crash>)
// 'BRK_B': m.11,15,23,31 (6 crash)
// 'BRK_C': m.12,16,24,32 (0 sizzle, 4 sizzle>, 12 sizzle>)
// 'BRK_D': m.13,17,25,33 (4 sizzle>, 12 sizzle>)
const addDangerCymBar = (
    maps: Record<string, TrackEventMap>,
    bs: number,
    pat: 'T1A' | 'T1B' | 'T1C' | 'T1D' | 'BRK_A' | 'BRK_B' | 'BRK_C' | 'BRK_D',
    dyn: string
) => {
    const emit = (hits: Array<[number, number, boolean?]>) => {
        hits.forEach(([off, type, acc]) => pushEv(maps, 'hat', bs + off, type, 1.0, dyn, acc ? ['accent'] : undefined));
    };
    switch (pat) {
        case 'T1A': emit([[0, 3], [1, 3], [2, 3], [4, 3], [6, 3], [8, 1], [13, 3], [15, 3]]); break;
        case 'T1B': emit([[0, 3], [1, 3], [2, 3], [4, 3], [6, 3], [8, 1], [12, 1], [14, 3]]); break;
        case 'T1C': emit([[0, 3], [1, 3], [2, 3], [4, 3], [6, 3], [8, 1], [13, 3], [15, 3]]); break;
        case 'T1D': emit([[0, 3], [1, 3], [2, 3], [4, 3], [6, 1], [10, 1], [12, 3]]); break;
        case 'BRK_A': emit([[0, 1, true], [4, 1, true]]); break;
        case 'BRK_B': emit([[6, 1]]); break;
        case 'BRK_C': emit([[0, 2], [4, 2, true], [12, 2, true]]); break;
        case 'BRK_D': emit([[4, 2, true], [12, 2, true]]); break;
    }
};

// Sousaphone 4-bar groove cycle:
// lowOct=true  -> m.2-5, m.10-13, m.14-17, m.22-25 (G2=43, D2=38, F#2=42, Bb2=46, B2=47, C3=48, A2=45, G2+Bb2 dyad=43/46)
// lowOct=false -> m.6-9, m.30-33 (octave higher: G3=55, D3=50, F#3=54, Bb3=58, B3=59, C4=60, A3=57, G3+Bb3 dyad=55/58)
const addDangerSphnCycle = (maps: Record<string, TrackEventMap>, startStep: number, lowOct: boolean, dyn: string) => {
    const sh = lowOct ? 0 : 12;
    // Bar 0 (A): 0 G(43), 10 D(38), 13 F#(42)
    pushEv(maps, 'tuba', startStep + 0, 43 + sh, 3.5, dyn);
    pushEv(maps, 'tuba', startStep + 10, 38 + sh, 1.8, dyn);
    pushEv(maps, 'tuba', startStep + 13, 42 + sh, 1.8, dyn);

    // Bar 1 (B): 0 G(43), 10 G(43), 14 Bb(46), 15 B(47)
    pushEv(maps, 'tuba', startStep + 16 + 0, 43 + sh, 3.5, dyn);
    pushEv(maps, 'tuba', startStep + 16 + 10, 43 + sh, 1.8, dyn);
    pushEv(maps, 'tuba', startStep + 16 + 14, 46 + sh, 0.9, dyn);
    pushEv(maps, 'tuba', startStep + 16 + 15, 47 + sh, 0.9, dyn);

    // Bar 2 (C): 0 C(48), 10 G(43)
    pushEv(maps, 'tuba', startStep + 32 + 0, 48 + sh, 3.5, dyn);
    pushEv(maps, 'tuba', startStep + 32 + 10, 43 + sh, 3.5, dyn);

    // Bar 3 (D): 0 A(45) quarter, then G/Bb (43/46) dyads on 7(1), 8(2), 10(2), 12(1), 13(1), 14(2)
    const b3 = startStep + 48;
    pushEv(maps, 'tuba', b3 + 0, 45 + sh, 3.5, dyn);
    [[7, 0.9], [8, 1.8], [10, 1.8], [12, 0.9], [13, 0.9], [14, 1.8]].forEach(([off, dur]) => {
        pushEv(maps, 'tuba', b3 + off, 43 + sh, dur, dyn, !lowOct ? ['accent'] : undefined);
        pushEv(maps, 'tuba', b3 + off, 46 + sh, dur, dyn, !lowOct ? ['accent'] : undefined);
    });
};

// Full 4-bar "Danger" Winds & Brass Statement (m.2-5, m.6-9, m.26-29, m.30-33)
const addDangerWindsCycle = (
    maps: Record<string, TrackEventMap>,
    startStep: number,
    dyn: string,
    opts: { aSaxM29Same?: boolean; tieBar3EndingToCut?: boolean } = {}
) => {
    const b0 = startStep;
    const b1 = startStep + 16;
    const b2 = startStep + 32;
    const b3 = startStep + 48;

    // Bars 0 & 1 (A & B): 2:G(3) 5:D(3) 8:G(2) 10:F#(2) 12:G(2)
    [b0, b1].forEach((b, idx) => {
        const motif: Array<[number, number, number]> = [
            [2, 2.8, 7],   // dotted 8th G
            [5, 2.8, 2],   // dotted 8th D
            [8, 1.8, 7],   // 8th G
            [10, 1.8, 6],  // 8th F#
            [12, 1.8, 7],  // 8th G
        ];
        motif.forEach(([off, dur, semi]) => {
            const s = b + off;
            pushEv(maps, 'piccolo', s, 96 + semi, dur, dyn);    // G7(103), D7(98), F#7(102)
            pushEv(maps, 'flute', s, 72 + semi, dur, dyn);      // G5(79), D5(74), F#5(78)
            pushEv(maps, 'clarinet', s, 72 + semi, dur, dyn);   // G5(79), D5(74), F#5(78)
            pushEv(maps, 'trumpet', s, 72 + semi, dur, dyn);    // G5(79), D5(74), F#5(78)
            pushEv(maps, 'saxophone', s, 60 + semi, dur, dyn);  // T.Sax: G4(67), D4(62), F#4(66)
            pushEv(maps, 'baritone', s, 60 + semi, dur, dyn);   // Euph: G4(67), D4(62), F#4(66)
        });

        // Alto Sax & F Horn: Bar 0 = whole D5(74), Bar 1 = whole G5(79) (accented)
        const holdP = idx === 0 ? 74 : 79;
        pushEv(maps, 'saxophone', b, holdP, 15.5, dyn, idx === 1 ? ['accent'] : undefined);
        pushEv(maps, 'mellophone', b, holdP, 15.5, dyn, idx === 1 ? ['accent'] : undefined);

        // Trombone 1: D4(62) half | D4(62) 8th, C#4(61) 8th, D4(62) 8th
        pushEv(maps, 'trombone', b + 0, 62, 7.5, dyn);
        pushEv(maps, 'trombone', b + 8, 62, 1.8, dyn);
        pushEv(maps, 'trombone', b + 10, 61, 1.8, dyn);
        pushEv(maps, 'trombone', b + 12, 62, 1.8, dyn);

        // Trombone 2: Bb3(58) half | Bb3(58) 8th, A3(57) 8th, Bb3(58) 8th
        pushEv(maps, 'trombone', b + 0, 58, 7.5, dyn);
        pushEv(maps, 'trombone', b + 8, 58, 1.8, dyn);
        pushEv(maps, 'trombone', b + 10, 57, 1.8, dyn);
        pushEv(maps, 'trombone', b + 12, 58, 1.8, dyn);
    });

    // Bar 2 (C): Call & response C -> G
    // Picc: 2:C7(96)> 4:C7(96)> | 10:G7(103)> 12:G7(103)>
    // BbCl/Flute: 2:C5(72)> 4:C5(72)> | 10:G5(79)> 12:G5(79)>
    // BbTpt: 2:C6(84) 4:C6(84) | 10:G5(79)> 12:G5(79)>
    [2, 4].forEach(off => {
        pushEv(maps, 'piccolo', b2 + off, 96, 1.8, dyn, ['accent']);
        pushEv(maps, 'flute', b2 + off, 72, 1.8, dyn, ['accent']);
        pushEv(maps, 'clarinet', b2 + off, 72, 1.8, dyn, ['accent']);
        pushEv(maps, 'trumpet', b2 + off, 84, 1.8, dyn);
    });
    [10, 12].forEach(off => {
        pushEv(maps, 'piccolo', b2 + off, 103, 1.8, dyn, ['accent']);
        pushEv(maps, 'flute', b2 + off, 79, 1.8, dyn, ['accent']);
        pushEv(maps, 'clarinet', b2 + off, 79, 1.8, dyn, ['accent']);
        pushEv(maps, 'trumpet', b2 + off, 79, 1.8, dyn, ['accent']);
    });

    // T.Sax & Euph: Quarter C5(72) + Beat-2 8th-triplet Bb4(70)-A4(69)-G4(67) + Half Bb4(70)
    pushEv(maps, 'saxophone', b2 + 0, 72, 3.5, dyn, ['accent']);
    pushEv(maps, 'baritone', b2 + 0, 72, 3.5, dyn, ['accent']);
    [
        [4, 0, 70],
        [5, 1 / 3, 69],
        [6, 2 / 3, 67],
    ].forEach(([st, sub, p]) => {
        pushEv(maps, 'saxophone', b2 + st, p, 1.2, dyn, ['accent'], sub);
        pushEv(maps, 'baritone', b2 + st, p, 1.2, dyn, ['accent'], sub);
    });
    pushEv(maps, 'saxophone', b2 + 8, 70, 7.5, dyn, ['accent']);
    pushEv(maps, 'baritone', b2 + 8, 70, 7.5, dyn, ['accent']);

    // A.Sax & F Horn: Half Eb5(75) -> Half D5(74)
    pushEv(maps, 'saxophone', b2 + 0, 75, 7.5, dyn, ['accent']);
    pushEv(maps, 'saxophone', b2 + 8, 74, 7.5, dyn);
    pushEv(maps, 'mellophone', b2 + 0, 75, 7.5, dyn);
    pushEv(maps, 'mellophone', b2 + 8, 74, 7.5, dyn);

    // Tbn1: Eb4(63) half -> D4(62) half; Tbn2: C4(60) half -> Bb3(58) half
    pushEv(maps, 'trombone', b2 + 0, 63, 7.5, dyn);
    pushEv(maps, 'trombone', b2 + 8, 62, 7.5, dyn);
    pushEv(maps, 'trombone', b2 + 0, 60, 7.5, dyn);
    pushEv(maps, 'trombone', b2 + 8, 58, 7.5, dyn);

    // Bar 3 (D): Turnaround A-A-A-A-G-F#-G
    // Rhythm: 2:A(2), 4:A(2), 6:A(1), 7:A(1), 8:G(2), 10:F#(1), 11:G tied to beat 4 quarter (5 steps, or 7.5 into m.34 cut)
    const gTailDur = opts.tieBar3EndingToCut ? 7.5 : 4.8;
    const bar3Motif: Array<[number, number, number]> = [
        [2, 1.8, 9],      // 8th A
        [4, 1.8, 9],      // 8th A
        [6, 0.9, 9],      // 16th A
        [7, 0.9, 9],      // 16th A
        [8, 1.8, 7],      // 8th G
        [10, 0.9, 6],     // 16th F#
        [11, gTailDur, 7] // 16th G tied to beat-4 quarter G
    ];
    bar3Motif.forEach(([off, dur, semi]) => {
        const s = b3 + off;
        pushEv(maps, 'piccolo', s, 84 + semi, dur, dyn, ['accent']);   // A6(93), G6(91), F#6(90)
        pushEv(maps, 'flute', s, 72 + semi, dur, dyn, ['accent']);     // A5(81), G5(79), F#5(78)
        pushEv(maps, 'clarinet', s, 72 + semi, dur, dyn, ['accent']);  // A5(81), G5(79), F#5(78)
        pushEv(maps, 'trumpet', s, 72 + semi, dur, dyn, ['accent']);   // A5(81), G5(79), F#5(78)
        pushEv(maps, 'saxophone', s, 60 + semi, dur, dyn, ['accent']); // T.Sax A4(69), G4(67), F#4(66)
        pushEv(maps, 'baritone', s, 60 + semi, dur, dyn, ['accent']);  // Euph A4(69), G4(67), F#4(66)
    });

    // A.Sax & F Horn in Bar 3:
    // m.5: C5->D5; m.9: C5->G5; m.29: ASax C5->C5, FHn C5->D5; m.33: C5->G5
    const bar3IsG5End = startStep === 80 || startStep === 464;
    const aSaxSecond = opts.aSaxM29Same ? 72 : (bar3IsG5End ? 79 : 74);
    const fHnSecond = bar3IsG5End ? 79 : 74;
    pushEv(maps, 'saxophone', b3 + 0, 72, 7.5, dyn);
    pushEv(maps, 'saxophone', b3 + 8, aSaxSecond, 7.5, dyn, bar3IsG5End ? ['accent'] : undefined);
    pushEv(maps, 'mellophone', b3 + 0, 72, 7.5, dyn);
    pushEv(maps, 'mellophone', b3 + 8, fHnSecond, 7.5, dyn, bar3IsG5End ? ['accent'] : undefined);

    // Tbn1: C4(60) half -> D4(62) half; Tbn2: A3(57) half -> Bb3(58) half
    pushEv(maps, 'trombone', b3 + 0, 60, 7.5, dyn);
    pushEv(maps, 'trombone', b3 + 8, 62, 7.5, dyn);
    pushEv(maps, 'trombone', b3 + 0, 57, 7.5, dyn);
    pushEv(maps, 'trombone', b3 + 8, 58, 7.5, dyn);
};

const buildDangerTracks = (): Record<string, Array<[number, ScoreSubEvent[]]>> => {
    const maps = createTrackMaps();

    // =========================================================================
    // 1. m.1 (steps 0..15): ff Snare Pickup into m.2
    // =========================================================================
    addSnarePickupBar(maps, 0, 'ff');

    // =========================================================================
    // 2. m.2..5 (steps 16..79): Main Theme Cycle 1 (Low Sphn)
    // =========================================================================
    addDangerWindsCycle(maps, 16, 'f');
    addDangerSphnCycle(maps, 16, true, 'f');
    // m.2
    addDangerSnareBar(maps, 16, 'A', 'ff');
    addDangerDrumsetBar(maps, 16, 'A', 'mf');
    addDangerTenorsBar(maps, 16, 'A', 'mp');
    addDangerBDBar(maps, 16, 'A', 'ff');
    addDangerCymBar(maps, 16, 'T1A', 'ff');
    // m.3
    addDangerSnareBar(maps, 32, 'B', 'ff');
    addDangerDrumsetBar(maps, 32, 'B', 'mf');
    addDangerTenorsBar(maps, 32, 'B', 'mp');
    addDangerBDBar(maps, 32, 'B', 'ff');
    addDangerCymBar(maps, 32, 'T1B', 'ff');
    // m.4
    addDangerSnareBar(maps, 48, 'C4', 'ff');
    addDangerDrumsetBar(maps, 48, 'C', 'mf');
    addDangerTenorsBar(maps, 48, 'C', 'mp');
    addDangerBDBar(maps, 48, 'C', 'ff');
    addDangerCymBar(maps, 48, 'T1C', 'ff');
    // m.5
    addDangerSnareBar(maps, 64, 'D', 'ff');
    addDangerDrumsetBar(maps, 64, 'D', 'mf');
    addDangerTenorsBar(maps, 64, 'D', 'mp');
    addDangerBDBar(maps, 64, 'D', 'ff');
    addDangerCymBar(maps, 64, 'T1D', 'ff');

    // =========================================================================
    // 3. m.6..9 (steps 80..143): Main Theme Cycle 2 (fff High-Octave Sphn)
    // =========================================================================
    addDangerWindsCycle(maps, 80, 'f');
    addDangerSphnCycle(maps, 80, false, 'fff');
    // m.6
    addDangerSnareBar(maps, 80, 'A', 'ff');
    addDangerDrumsetBar(maps, 80, 'A', 'mf');
    addDangerTenorsBar(maps, 80, 'A', 'mp');
    addDangerBDBar(maps, 80, 'A', 'ff');
    addDangerCymBar(maps, 80, 'T1A', 'ff');
    // m.7
    addDangerSnareBar(maps, 96, 'B', 'ff');
    addDangerDrumsetBar(maps, 96, 'B', 'mf');
    addDangerTenorsBar(maps, 96, 'B', 'mp');
    addDangerBDBar(maps, 96, 'B', 'ff');
    addDangerCymBar(maps, 96, 'T1B', 'ff');
    // m.8
    addDangerSnareBar(maps, 112, 'C8', 'ff');
    addDangerDrumsetBar(maps, 112, 'C', 'mf');
    addDangerTenorsBar(maps, 112, 'C', 'mp');
    addDangerBDBar(maps, 112, 'C', 'ff');
    addDangerCymBar(maps, 112, 'T1C', 'ff');
    // m.9 (SD jumps to fff at beat 2)
    addDangerSnareBar(maps, 128, 'D', 'fff');
    addDangerDrumsetBar(maps, 128, 'D', 'mf');
    addDangerTenorsBar(maps, 128, 'D', 'mp');
    addDangerBDBar(maps, 128, 'D', 'ff');
    addDangerCymBar(maps, 128, 'T1D', 'ff');

    // =========================================================================
    // 4. m.10..17 (steps 144..271): Winds Cutoff + Battery & Sousaphone Break
    // =========================================================================
    // m.10 Beat 1 Winds Cutoff
    [
        ['piccolo', 91], ['flute', 79], ['clarinet', 79], ['trumpet', 79],
        ['saxophone', 79], ['saxophone', 70], ['mellophone', 79],
        ['baritone', 67], ['trombone', 62], ['trombone', 58],
    ].forEach(([inst, p]) => pushEv(maps, inst as string, 144, p as number, 2.2, 'f', ['accent']));

    // Cycle A: m.10..13 (144..207)
    addDangerSphnCycle(maps, 144, true, 'fff');
    // m.10
    addDangerSnareBar(maps, 144, 'A', 'mp');
    addDangerDrumsetBar(maps, 144, 'A', 'mp');
    addDangerTenorsBar(maps, 144, 'A', 'f');
    addDangerBDBar(maps, 144, 'A', 'f');
    addDangerCymBar(maps, 144, 'BRK_A', 'fff');
    // m.11
    addDangerSnareBar(maps, 160, 'B', 'mp');
    addDangerDrumsetBar(maps, 160, 'B', 'mp');
    addDangerTenorsBar(maps, 160, 'B', 'f');
    addDangerBDBar(maps, 160, 'B', 'f');
    addDangerCymBar(maps, 160, 'BRK_B', 'fff');
    // m.12
    addDangerSnareBar(maps, 176, 'C4', 'mp');
    addDangerDrumsetBar(maps, 176, 'C', 'mp');
    addDangerTenorsBar(maps, 176, 'C', 'f');
    addDangerBDBar(maps, 176, 'C', 'f');
    addDangerCymBar(maps, 176, 'BRK_C', 'fff');
    // m.13
    addDangerSnareBar(maps, 192, 'D', 'mp');
    addDangerDrumsetBar(maps, 192, 'D', 'mp');
    addDangerTenorsBar(maps, 192, 'D', 'f');
    addDangerBDBar(maps, 192, 'D', 'f');
    addDangerCymBar(maps, 192, 'BRK_D', 'fff');

    // Cycle B: m.14..17 (208..271)
    addDangerSphnCycle(maps, 208, true, 'fff');
    // m.14
    addDangerSnareBar(maps, 208, 'A', 'mp');
    addDangerDrumsetBar(maps, 208, 'A', 'mp');
    addDangerTenorsBar(maps, 208, 'A', 'f');
    addDangerBDBar(maps, 208, 'A', 'f');
    addDangerCymBar(maps, 208, 'BRK_A', 'fff');
    // m.15
    addDangerSnareBar(maps, 224, 'B', 'mp');
    addDangerDrumsetBar(maps, 224, 'B', 'mp');
    addDangerTenorsBar(maps, 224, 'B', 'f');
    addDangerBDBar(maps, 224, 'B', 'f');
    addDangerCymBar(maps, 224, 'BRK_B', 'fff');
    // m.16
    addDangerSnareBar(maps, 240, 'C8', 'mp');
    addDangerDrumsetBar(maps, 240, 'C', 'mp');
    addDangerTenorsBar(maps, 240, 'C', 'f');
    addDangerBDBar(maps, 240, 'C', 'f');
    addDangerCymBar(maps, 240, 'BRK_C', 'fff');
    // m.17
    addDangerSnareBar(maps, 256, 'D', 'mp');
    addDangerDrumsetBar(maps, 256, 'D', 'mp');
    addDangerTenorsBar(maps, 256, 'D', 'f');
    addDangerBDBar(maps, 256, 'D', 'f');
    addDangerCymBar(maps, 256, 'BRK_D', 'fff');

    // =========================================================================
    // 5. m.18..21 (steps 272..335): Stop-time Chokes & Groove Re-entry
    // =========================================================================
    // m.18 (272..287): BD b1 + Cym chokes on beats 2 & 4 (steps 4, 12)
    pushEv(maps, 'kick', 272, 1, 1.5, 'f', ['accent']);
    pushEv(maps, 'tonal bass', 272, 1, 1.5, 'f', ['accent']);
    [4, 12].forEach(off => pushEv(maps, 'hat', 272 + off, 2, 1.0, 'fff', ['accent']));

    // m.19 (288..303): Cym chokes ONLY on beats 2 & 4 (steps 4, 12)
    [4, 12].forEach(off => pushEv(maps, 'hat', 288 + off, 2, 1.0, 'fff', ['accent']));

    // m.20 (304..319): BD beats 1..1.5 (0,1,2) + DSet bar C pickup + Cym chokes beats 2 & 4 (SD TACET!)
    [0, 1, 2].forEach((off, idx) => {
        pushEv(maps, 'kick', 304 + off, 1, 1.0, 'f', ['accent']);
        pushEv(maps, 'tonal bass', 304 + off, 1 + idx, 1.0, 'f', ['accent']);
    });
    addDangerDrumsetBar(maps, 304, 'C', 'mp');
    [4, 12].forEach(off => pushEv(maps, 'hat', 304 + off, 2, 1.0, 'fff', ['accent']));

    // m.21 (320..335): ff SD pickup + Cym chokes beats 2 & 4 (Sphn/DSet/BD TACET)
    addSnarePickupBar(maps, 320, 'ff');
    [4, 12].forEach(off => pushEv(maps, 'hat', 320 + off, 2, 1.0, 'fff', ['accent']));

    // =========================================================================
    // 6. m.22..25 (steps 336..399): Sphn + SD + DSet + BD + Cym Break (TD TACET!)
    // =========================================================================
    addDangerSphnCycle(maps, 336, true, 'fff');
    // m.22
    addDangerSnareBar(maps, 336, 'A', 'mp');
    addDangerDrumsetBar(maps, 336, 'A', 'mp');
    addDangerBDBar(maps, 336, 'A', 'f');
    addDangerCymBar(maps, 336, 'BRK_A', 'fff');
    // m.23
    addDangerSnareBar(maps, 352, 'B', 'mp');
    addDangerDrumsetBar(maps, 352, 'B', 'mp');
    addDangerBDBar(maps, 352, 'B', 'f');
    addDangerCymBar(maps, 352, 'BRK_B', 'fff');
    // m.24
    addDangerSnareBar(maps, 368, 'C8', 'mp');
    addDangerDrumsetBar(maps, 368, 'C', 'mp');
    addDangerBDBar(maps, 368, 'C', 'f');
    addDangerCymBar(maps, 368, 'BRK_C', 'fff');
    // m.25
    addDangerSnareBar(maps, 384, 'D', 'mp');
    addDangerDrumsetBar(maps, 384, 'D', 'mp');
    addDangerBDBar(maps, 384, 'D', 'f');
    addDangerCymBar(maps, 384, 'BRK_D', 'fff');

    // =========================================================================
    // 7. m.26..29 (steps 400..463): ff Winds Over Flammed Snare Quarters -> m.29 Build
    // =========================================================================
    addDangerWindsCycle(maps, 400, 'ff', { aSaxM29Same: true });
    // m.26: BD b1 + SD 4 flammed quarters
    pushEv(maps, 'kick', 400, 1, 1.5, 'f', ['accent']);
    pushEv(maps, 'tonal bass', 400, 1, 1.5, 'f', ['accent']);
    [0, 4, 8, 12].forEach(off => {
        pushEv(maps, 'snare', 400 + off, 1, 0.35, 'ff', undefined, -0.12);
        pushEv(maps, 'snare', 400 + off, 1, 1.5, 'ff');
    });

    // m.27: SD 4 flammed quarters + mf DSet beats 3-4 fill
    [0, 4, 8, 12].forEach(off => {
        pushEv(maps, 'snare', 416 + off, 1, 0.35, 'ff', undefined, -0.12);
        pushEv(maps, 'snare', 416 + off, 1, 1.5, 'ff');
    });
    // m.27 DSet: b1-2 rest | flam dotted-8th(8) + flam 8th(11) + 16th(13) + 8th(14)
    pushEv(maps, 'snare', 416 + 8, 2, 0.4, 'mf', undefined, -0.15);
    pushEv(maps, 'snare', 416 + 8, 2, 2.5, 'mf', ['accent']);
    pushEv(maps, 'snare', 416 + 11, 2, 0.4, 'mf', undefined, -0.15);
    pushEv(maps, 'snare', 416 + 11, 2, 1.8, 'mf', ['accent']);
    pushEv(maps, 'snare', 416 + 13, 2, 0.85, 'mf', ['accent']);
    pushEv(maps, 'snare', 416 + 14, 2, 1.5, 'mf', ['accent']);

    // m.28: SD 4 flammed quarters only
    [0, 4, 8, 12].forEach(off => {
        pushEv(maps, 'snare', 432 + off, 1, 0.35, 'ff', undefined, -0.12);
        pushEv(maps, 'snare', 432 + off, 1, 1.5, 'ff');
    });

    // m.29 (448..463): SD beat 1 flam qtr + beat 2 flam 8th + 4x 32nds (6..7.5) + beats 3-4 fff 4x accented 8ths
    pushEv(maps, 'snare', 448 + 0, 1, 0.35, 'ff', undefined, -0.12);
    pushEv(maps, 'snare', 448 + 0, 1, 1.5, 'ff');
    pushEv(maps, 'snare', 448 + 4, 1, 0.35, 'ff', undefined, -0.12);
    pushEv(maps, 'snare', 448 + 4, 1, 1.5, 'ff');
    [6, 7].forEach(off => {
        pushEv(maps, 'snare', 448 + off, 1, 0.45, 'fff', undefined, 0);
        pushEv(maps, 'snare', 448 + off, 1, 0.45, 'fff', undefined, 0.5);
    });
    [8, 10, 12, 14].forEach(off => pushEv(maps, 'snare', 448 + off, 1, 1.5, 'fff', ['accent']));

    // =========================================================================
    // 8. m.30..33 (steps 464..527): fff Full Band Shout Finale (High Sphn)
    // =========================================================================
    addDangerWindsCycle(maps, 464, 'fff', { tieBar3EndingToCut: true });
    addDangerSphnCycle(maps, 464, false, 'fff');
    // m.30
    addDangerSnareBar(maps, 464, 'A', 'fff');
    addDangerDrumsetBar(maps, 464, 'A', 'ff');
    addDangerTenorsBar(maps, 464, 'A', 'f');
    addDangerBDBar(maps, 464, 'A', 'fff');
    addDangerCymBar(maps, 464, 'BRK_A', 'fff');
    // m.31
    addDangerSnareBar(maps, 480, 'B', 'fff');
    addDangerDrumsetBar(maps, 480, 'B', 'ff');
    addDangerTenorsBar(maps, 480, 'B', 'f');
    addDangerBDBar(maps, 480, 'B', 'fff');
    addDangerCymBar(maps, 480, 'BRK_B', 'fff');
    // m.32
    addDangerSnareBar(maps, 496, 'C8', 'fff');
    addDangerDrumsetBar(maps, 496, 'C', 'ff');
    addDangerTenorsBar(maps, 496, 'C32', 'f');
    addDangerBDBar(maps, 496, 'C', 'fff');
    addDangerCymBar(maps, 496, 'BRK_C', 'fff');
    // m.33
    addDangerSnareBar(maps, 512, 'D', 'fff');
    addDangerDrumsetBar(maps, 512, 'D', 'ff');
    addDangerTenorsBar(maps, 512, 'D', 'f');
    addDangerBDBar(maps, 512, 'D', 'fff');
    addDangerCymBar(maps, 512, 'BRK_D', 'fff');

    // =========================================================================
    // 9. m.34 (steps 528..543): Final Staccato Cutoff on Beat 1 + Beat 2 Cym Choke
    // =========================================================================
    const m34 = 528;
    // Upper winds/Euph/TSax are tied from m.33 into m.34 beat 1 (sustained via tieBar3EndingToCut),
    // while ASax, FHn, Tbn1, Tbn2, Sphn, and full Battery articulate m.34 Beat 1!
    [
        ['saxophone', 79],  // ASax
        ['mellophone', 79], // FHn
        ['trombone', 62],   // Tbn1
        ['trombone', 58],   // Tbn2
        ['tuba', 55],       // Sphn
    ].forEach(([inst, p]) => pushEv(maps, inst as string, m34, p as number, 2.5, 'fff', ['accent', 'marcato']));
    pushEv(maps, 'snare', m34, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'snare', m34, 2, 1.5, 'fff', ['accent']);
    pushEv(maps, 'quints', m34, 3, 1.5, 'fff', ['accent']);
    pushEv(maps, 'quints', m34, 4, 1.5, 'fff', ['accent']);
    pushEv(maps, 'kick', m34, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'tonal bass', m34, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'hat', m34, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'hat', m34 + 4, 2, 1.0, 'fff', ['accent']);

    const out: Record<string, Array<[number, ScoreSubEvent[]]>> = {};
    Object.entries(maps).forEach(([inst, map]) => {
        out[inst] = Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    });
    return out;
};

export const DANGER_TRACKS: Record<string, Array<[number, ScoreSubEvent[]]>> = buildDangerTracks();
