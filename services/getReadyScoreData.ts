import { ScoreSubEvent } from './neckScoreData';

// Exact 61-bar (976-step, 130 BPM, Concert F Minor) "Get Ready" JSU Score
// Arranged by J. Jones / D. Taylor (Jackson State University "Sonic Boom of the South")
// Transcribed note-for-note from get-ready-jsu.pdf (Pages 1-5, m.1..37) & synced to get-ready-jsu.custom_score.mp3:
//   m.1..4        (Bars  1..4,  steps   0..63):   Intro Sousaphone ostinato + Snare buildup + Tenor triplets + Cym swell
//   m.5..8 (x2)   (Bars  5..12, steps  64..191):  [A] Part 1 (repeated) - Full winds groove + m.7-8 Eb-F-Eb brass harmony
//   m.9..12       (Bars 13..16, steps 192..255):  [A] Part 2 - Upper winds call + m.12 Picc/Cl/ASax high F & SD roll
//   m.13..20      (Bars 17..24, steps 256..383):  [B] Shout Chorus (ff) - Ab -> Db -> Bb7 -> Eb/G progression
//   m.21..24      (Bars 25..28, steps 384..447):  [C] Chromatic Tag (m.22-23 Picc/Cl/Tpt chromatic climb)
//   m.5..12       (Bars 29..36, steps 448..575):  [A] Second pass (m.5..12)
//   m.13..20      (Bars 37..44, steps 576..703):  [B] Second Shout Chorus (ff)
//   m.21..24      (Bars 45..48, steps 704..767):  [C] Second Tag leading into [D]
//   m.25..28      (Bars 49..52, steps 768..831):  [D] Syncopated ff Brass Hits (Bb -> C -> Db-C-Bb) + Tenor/Bass accents
//   m.29..37      (Bars 53..61, steps 832..975):  [E] Groove (m.29-32) -> fff Tuba Solo break (m.33-35) -> fff Finale F13 chord & m.37 cutoff

export const GET_READY_STEPS = 976;
export const GET_READY_BPM = 130;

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
    if (step < 0 || step >= GET_READY_STEPS || p <= 0) return;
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

// Standard Sousaphone 2-bar ostinato (m.1-2, 3-4, 5-6, 7-8, 9-10, 11-12, 21-22, 23-24, 29-30, 31-32)
// Odd bar: F2(0) F2(2) Eb2(4) F2(6) | rest(8) Eb2(10) F2(12) Eb2(14)
// Even bar: F2(0) F2(2) Eb2(4) Bb2(6) | rest(8) Ab2(10..15 tied)
const addTubaOstinatoPair = (maps: Record<string, TrackEventMap>, barOdd: number, dyn = 'f') => {
    const s1 = barOdd * 16;
    const s2 = s1 + 16;

    pushEv(maps, 'tuba', s1 + 0, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s1 + 2, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s1 + 4, 39, 1.8, dyn);
    pushEv(maps, 'tuba', s1 + 6, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s1 + 10, 39, 1.8, dyn);
    pushEv(maps, 'tuba', s1 + 12, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s1 + 14, 39, 1.8, dyn);

    pushEv(maps, 'tuba', s2 + 0, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s2 + 2, 41, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s2 + 4, 39, 1.8, dyn);
    pushEv(maps, 'tuba', s2 + 6, 46, 1.8, dyn, ['accent']);
    pushEv(maps, 'tuba', s2 + 10, 44, 5.5, dyn, ['accent']);
};

// Standard Bass Drum / Lower Tenor groove: Beat 1(0), 2+(6), 3(8), 3+(10), 4+(14)
const addGrooveBatteryBar = (
    maps: Record<string, TrackEventMap>,
    barIdx: number,
    dyn: string,
    mode: 'normal' | 'snareRoll' | 'm8Triplet' | 'tripletCadence' = 'normal',
    tenorMode: 'none' | 'a1' | 'c' | 'e' = 'none',
    cymOnFour = false,
    cymOnOne = false
) => {
    const s = barIdx * 16;

    // Snare Drum
    if (mode === 'snareRoll') {
        // m.12 beat 1, beat 2, then 32nds across beat 2+..4+
        pushEv(maps, 'snare', s + 0, 1, 1.2, dyn, ['accent']);
        pushEv(maps, 'snare', s + 4, 1, 1.2, dyn, ['accent']);
        for (let i = 6; i < 16; i++) {
            pushEv(maps, 'snare', s + i, 1, 0.45, dyn, i % 2 === 0 ? ['accent'] : undefined, 0);
            pushEv(maps, 'snare', s + i, 1, 0.45, dyn, undefined, 0.5);
        }
    } else {
        [0, 4, 8, 12].forEach(off => pushEv(maps, 'snare', s + off, 1, 1.2, dyn, ['accent']));
    }

    // Bass Drum + Kick + Lower Tenor (spock)
    if (mode === 'tripletCadence') {
        // m.12 / m.16 pattern: beat 1(0), beat 2(4), beat 2+(6), then 2 beats of 8th triplets (p -> ff)
        [[0, 2, 2.2], [4, 3, 1.5], [6, 3, 1.5]].forEach(([off, bassDrum, dur]) => {
            pushEv(maps, 'tonal bass', s + off, bassDrum, dur, dyn, ['accent']);
            pushEv(maps, 'kick', s + off, 1, dur, dyn, ['accent']);
            pushEv(maps, 'quints', s + off, 1, dur, dyn, ['accent']);
        });
        [8.0, 9.33, 10.67, 12.0, 13.33, 14.67].forEach((pos, idx) => {
            const st = Math.floor(pos);
            const subO = Number((pos - st).toFixed(2));
            const dDyn = idx < 3 ? 'mf' : 'ff';
            pushEv(maps, 'tonal bass', s + st, 3, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
            pushEv(maps, 'kick', s + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
            pushEv(maps, 'quints', s + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
        });
    } else {
        [[0, 2, 2.5], [6, 3, 1.5], [8, 3, 1.5], [10, 3, 1.5], [14, 1, 1.5]].forEach(([off, bassDrum, dur]) => {
            pushEv(maps, 'tonal bass', s + off, bassDrum, dur, dyn, ['accent']);
            pushEv(maps, 'kick', s + off, 1, dur, dyn, ['accent']);
            pushEv(maps, 'quints', s + off, 1, dur, dyn, ['accent']);
        });
    }

    // Upper Tenor parts from PDF
    if (tenorMode === 'a1') {
        // m.5..7: 8th(s-1), four 32nds(s+3), two 8ths(s+3, s-3), four 16ths(s+3), four 16ths(s+1)
        pushEv(maps, 'quints', s + 0, 3, 1.5, dyn, ['accent']);
        [2, 2.5, 3, 3.5].forEach(pos => {
            const st = Math.floor(pos);
            pushEv(maps, 'quints', s + st, 1, 0.45, dyn, ['accent'], pos - st);
        });
        pushEv(maps, 'quints', s + 4, 1, 1.5, dyn, ['accent']);
        pushEv(maps, 'quints', s + 6, 4, 1.5, dyn, ['accent']);
        if (mode === 'm8Triplet') {
            [8.0, 9.33, 10.67].forEach(pos => {
                const st = Math.floor(pos);
                pushEv(maps, 'quints', s + st, 1, 1.0, dyn, ['accent'], Number((pos - st).toFixed(2)));
            });
            [12.0, 13.33, 14.67].forEach(pos => {
                const st = Math.floor(pos);
                pushEv(maps, 'quints', s + st, 2, 1.0, dyn, ['accent'], Number((pos - st).toFixed(2)));
            });
        } else {
            [8, 9, 10, 11].forEach(off => pushEv(maps, 'quints', s + off, 1, 0.8, dyn, ['accent']));
            [12, 13, 14, 15].forEach(off => pushEv(maps, 'quints', s + off, 2, 0.8, dyn, ['accent']));
        }
    } else if (tenorMode === 'c') {
        // m.21..24: 8th(0,3), 16th(3,1), 8th(6,4), four 16ths(8..11,1), four 16ths(12..15,2)
        pushEv(maps, 'quints', s + 0, 3, 1.5, 'mf', ['accent']);
        pushEv(maps, 'quints', s + 3, 1, 0.8, 'mf', ['accent']);
        pushEv(maps, 'quints', s + 6, 4, 1.5, 'mf', ['accent']);
        [8, 9, 10, 11].forEach(off => pushEv(maps, 'quints', s + off, 1, 0.8, 'mf', ['accent']));
        [12, 13, 14, 15].forEach(off => pushEv(maps, 'quints', s + off, 2, 0.8, 'mf', ['accent']));
    } else if (tenorMode === 'e') {
        // m.29..32: 16ths pattern across drums 4->1->4->2->1->3
        [
            [0, 4], [1, 1], [2, 4], [3, 4],
            [4, 1], [5, 4], [6, 2], [7, 2],
            [8, 1], [9, 1], [10, 1],
            [12, 1], [14, 3], [15, 3]
        ].forEach(([off, drum]) => pushEv(maps, 'quints', s + off, drum, 0.8, 'mf', ['accent']));
    }

    if (cymOnOne) {
        pushEv(maps, 'hat', s + 0, 2, 2.0, dyn, ['accent']); // Choke crash
    }
    if (cymOnFour) {
        pushEv(maps, 'hat', s + 12, 1, 4.5, dyn, ['accent']); // Crash tied into next bar
    }
};

// Horn / A.Sax / T.Sax / Euph / Trombone rhythmic comping ostinato (2-bar pair)
// Exact PDF pitches:
//   A.Sax & F Hn: G4(67) -> Ab4(68) -> G4(67)
//   Tbn 1: Eb4(63) -> Enat4(64) -> Eb4(63)
//   Tbn 2-3: C4/A3 (60/57) -> Db4/Bb3 (61/58) -> C4/Ab3 (60/56)
//   When T.Sax/Euph comp (m.21..24 & m.29..32): T.Sax doubles Eb4/Enat4/Eb4 (63/64/63), Euph doubles Eb4/A3 -> Enat4/Bb3 -> Eb4/Ab3
const addAccompOstinatoPair = (
    maps: Record<string, TrackEventMap>,
    barOdd: number,
    opts: {
        dyn?: string;
        aSaxBar1?: boolean;
        aSaxBar2?: boolean;
        fHnBar1?: boolean;
        fHnBar2?: boolean;
        lowComp?: boolean; // T.Sax & Euph comping (m.21..24, m.29..32)
        skipBeat1All?: boolean; // m.21 beat 1 is F resolution instead
    } = {}
) => {
    const {
        dyn = 'f',
        aSaxBar1 = true,
        aSaxBar2 = true,
        fHnBar1 = true,
        fHnBar2 = true,
        lowComp = false,
        skipBeat1All = false,
    } = opts;
    const s1 = barOdd * 16;
    const s2 = s1 + 16;

    // Bar 1 (odd): staccato hits at 0 (beat 1), 6 (beat 2+), 12 (beat 4)
    [0, 6, 12].forEach(off => {
        if (skipBeat1All && off === 0) return;
        const dur = off === 12 ? 2.4 : 1.4;
        if (aSaxBar1) pushEv(maps, 'saxophone', s1 + off, 67, dur, dyn, ['staccato']);
        if (fHnBar1) pushEv(maps, 'mellophone', s1 + off, 67, dur, dyn, ['staccato']);
        pushEv(maps, 'trombone', s1 + off, 63, dur, dyn, ['staccato']);
        pushEv(maps, 'trombone', s1 + off, 60, dur, dyn, ['staccato']);
        pushEv(maps, 'trombone', s1 + off, 57, dur, dyn, ['staccato']);
        if (lowComp) {
            pushEv(maps, 'saxophone', s1 + off, 63, dur, dyn, ['staccato']);
            pushEv(maps, 'baritone', s1 + off, 63, dur, dyn, ['staccato']);
            pushEv(maps, 'baritone', s1 + off, 57, dur, dyn, ['staccato']);
        }
    });

    // Bar 2 (even): 0 (beat 1), 6 (beat 2+), 10..15 tied (beat 3+ accented)
    if (aSaxBar2) {
        pushEv(maps, 'saxophone', s2 + 0, 67, 1.4, dyn, ['staccato']);
        pushEv(maps, 'saxophone', s2 + 6, 68, 1.4, dyn, ['staccato']);
        pushEv(maps, 'saxophone', s2 + 10, 67, 5.2, dyn, ['accent']);
    }
    if (fHnBar2) {
        pushEv(maps, 'mellophone', s2 + 0, 67, 1.4, dyn, ['staccato']);
        pushEv(maps, 'mellophone', s2 + 6, 68, 1.4, dyn, ['staccato']);
        pushEv(maps, 'mellophone', s2 + 10, 67, 5.2, dyn, ['accent']);
    }
    // Trombones: Eb4/C4/A3 (0) -> Enat4/Db4/Bb3 (6) -> Eb4/C4/Ab3 (10..15)
    pushEv(maps, 'trombone', s2 + 0, 63, 1.4, dyn, ['staccato']);
    pushEv(maps, 'trombone', s2 + 0, 60, 1.4, dyn, ['staccato']);
    pushEv(maps, 'trombone', s2 + 0, 57, 1.4, dyn, ['staccato']);

    pushEv(maps, 'trombone', s2 + 6, 64, 1.4, dyn, ['staccato']);
    pushEv(maps, 'trombone', s2 + 6, 61, 1.4, dyn, ['staccato']);
    pushEv(maps, 'trombone', s2 + 6, 58, 1.4, dyn, ['staccato']);

    pushEv(maps, 'trombone', s2 + 10, 63, 5.2, dyn, ['accent']);
    pushEv(maps, 'trombone', s2 + 10, 60, 5.2, dyn, ['accent']);
    pushEv(maps, 'trombone', s2 + 10, 56, 5.2, dyn, ['accent']);

    if (lowComp) {
        pushEv(maps, 'saxophone', s2 + 0, 63, 1.4, dyn, ['staccato']);
        pushEv(maps, 'saxophone', s2 + 6, 64, 1.4, dyn, ['staccato']);
        pushEv(maps, 'saxophone', s2 + 10, 63, 5.2, dyn, ['accent']);

        pushEv(maps, 'baritone', s2 + 0, 63, 1.4, dyn, ['staccato']);
        pushEv(maps, 'baritone', s2 + 0, 57, 1.4, dyn, ['staccato']);
        pushEv(maps, 'baritone', s2 + 6, 64, 1.4, dyn, ['staccato']);
        pushEv(maps, 'baritone', s2 + 6, 58, 1.4, dyn, ['staccato']);
        pushEv(maps, 'baritone', s2 + 10, 63, 5.2, dyn, ['accent']);
        pushEv(maps, 'baritone', s2 + 10, 56, 5.2, dyn, ['accent']);
    }
};

// [A] Part 1: m.5..8 (4 bars)
const addSectionA1 = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const s = startBar * 16;

    addTubaOstinatoPair(maps, startBar, 'f');
    addTubaOstinatoPair(maps, startBar + 2, 'f');

    addAccompOstinatoPair(maps, startBar, { dyn: 'f', aSaxBar1: true, aSaxBar2: true, fHnBar1: true, fHnBar2: true });
    // m.7-8: A.Sax only comps on m.7 beats 1 & 2+ (0, 6), then plays Eb-F-Eb melody on m.7 beat 3+..4+ & m.8 beat 1; drops out m.8 beats 2-4
    addAccompOstinatoPair(maps, startBar + 2, { dyn: 'f', aSaxBar1: false, aSaxBar2: false, fHnBar1: true, fHnBar2: true });
    pushEv(maps, 'saxophone', s + 32 + 0, 67, 1.4, 'f', ['staccato']);
    pushEv(maps, 'saxophone', s + 32 + 6, 67, 1.4, 'f', ['staccato']);

    addGrooveBatteryBar(maps, startBar, 'f', 'normal', 'a1', false, true);
    addGrooveBatteryBar(maps, startBar + 1, 'f', 'normal', 'a1', true, false);
    addGrooveBatteryBar(maps, startBar + 2, 'f', 'normal', 'a1', false, true);
    addGrooveBatteryBar(maps, startBar + 3, 'f', 'm8Triplet', 'a1', true, false);

    // Melody helper (Tpt concert = cMidi; Picc = cMidi+24; Cl/Fl = cMidi+12; T.Sax/Euph = cMidi-12)
    const addMel = (stepOff: number, cMidi: number, dur: number) => {
        pushEv(maps, 'trumpet', s + stepOff, cMidi, dur, 'f', ['accent']);
        pushEv(maps, 'baritone', s + stepOff, cMidi - 12, dur, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + stepOff, cMidi - 12, dur, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + stepOff, cMidi + 12, dur, 'f', ['accent']);
        pushEv(maps, 'flute', s + stepOff, cMidi + 12, dur, 'f', ['accent']);
        pushEv(maps, 'piccolo', s + stepOff, cMidi + 24, dur, 'f', ['accent']);
    };

    // m.5 (0..15): F(0, qtr), F(4, 8th), F(6, 8th), Ab(8, 8th), Bb(10, 8th), R8(12), C(14, 8th)
    addMel(0, 65, 3.5);
    addMel(4, 65, 1.8);
    addMel(6, 65, 1.8);
    addMel(8, 68, 1.8);
    addMel(10, 70, 1.8);
    addMel(14, 72, 1.8);

    // m.6 (16..31): R8(16), Bb(18..21 tied, d=3.6), Ab(22, 8th), Bb(24, 8th), Ab(26, 8th), F(28, qtr)
    addMel(18, 70, 3.6);
    addMel(22, 68, 1.8);
    addMel(24, 70, 1.8);
    addMel(26, 68, 1.8);
    addMel(28, 65, 3.5);

    // m.7 (32..47): Ab(32, qtr), F(36, qtr), R8(40), then 3-part brass harmony at 42, 44, 46 -> m.8 beat 1 (48)
    addMel(32, 68, 3.5);
    addMel(36, 65, 3.5);

    // m.7 beat 3+..4+ (42, 44, 46): Eb-F-Eb in Picc/Cl/ASax/Tpt1/TSax/Euph; C-C-Bb in Tpt2; A-A-G in Tpt3
    const splitHarmony: Array<[number, number, number, number, number]> = [
        [42, 75, 72, 69, 1.8],
        [44, 77, 72, 69, 1.8],
        [46, 75, 70, 67, 1.8],
        [48, 77, 72, 69, 3.5], // m.8 beat 1 quarter
    ];
    splitHarmony.forEach(([off, p1, p2, p3, dur]) => {
        pushEv(maps, 'piccolo', s + off, p1 + 24, dur, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, p1 + 12, dur, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, p1 + 12, dur, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, p1, dur, 'f', ['accent']); // A.Sax high Eb5-F5
        pushEv(maps, 'trumpet', s + off, p1, dur, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, p2, dur, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, p3, dur, 'f', ['accent']);
        pushEv(maps, 'baritone', s + off, p1 - 12, dur, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, p1 - 12, dur, 'f', ['accent']); // T.Sax
    });
};

// [A] Part 2: m.9..12 (4 bars)
const addSectionA2 = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const s = startBar * 16;

    addTubaOstinatoPair(maps, startBar, 'f');
    addTubaOstinatoPair(maps, startBar + 2, 'f');

    // A.Sax plays melody in m.9, comps in m.10-11, plays beat 1+..2+ F5 in m.12
    addAccompOstinatoPair(maps, startBar, { dyn: 'f', aSaxBar1: false, aSaxBar2: true, fHnBar1: true, fHnBar2: true });
    addAccompOstinatoPair(maps, startBar + 2, { dyn: 'f', aSaxBar1: true, aSaxBar2: false, fHnBar1: true, fHnBar2: true });

    addGrooveBatteryBar(maps, startBar, 'f', 'normal', 'none', false, true);
    addGrooveBatteryBar(maps, startBar + 1, 'f', 'normal', 'none', true, false);
    addGrooveBatteryBar(maps, startBar + 2, 'f', 'normal', 'none', false, true);
    addGrooveBatteryBar(maps, startBar + 3, 'f', 'snareRoll', 'none', false, false);
    // Replace m.12 BD/TDl with triplet cadence
    for (let i = 0; i < 16; i++) {
        maps['tonal bass'].delete(s + 48 + i);
        maps.kick.delete(s + 48 + i);
        maps.quints.delete(s + 48 + i);
    }
    // Re-add m.12 triplet cadence cleanly (while preserving m.12 snareRoll!)
    [[0, 2, 2.2], [4, 3, 1.5], [6, 3, 1.5]].forEach(([off, bassDrum, dur]) => {
        pushEv(maps, 'tonal bass', s + 48 + off, bassDrum, dur, 'f', ['accent']);
        pushEv(maps, 'kick', s + 48 + off, 1, dur, 'f', ['accent']);
        pushEv(maps, 'quints', s + 48 + off, 1, dur, 'f', ['accent']);
    });
    [8.0, 9.33, 10.67, 12.0, 13.33, 14.67].forEach((pos, idx) => {
        const st = Math.floor(pos);
        const subO = Number((pos - st).toFixed(2));
        const dDyn = idx < 3 ? 'p' : 'ff';
        pushEv(maps, 'tonal bass', s + 48 + st, 3, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
        pushEv(maps, 'kick', s + 48 + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
        pushEv(maps, 'quints', s + 48 + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
    });

    // m.9 (0..15): C(0, 8th), C(2, 8th), Bb(4, 8th), C(6, 8th), C(8, 8th), R8(10), RQ(12)
    [[0, 72], [2, 72], [4, 70], [6, 72], [8, 72]].forEach(([off, cMidi]) => {
        pushEv(maps, 'piccolo', s + off, cMidi + 24, 1.8, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, cMidi + 5, 1.8, 'f', ['accent']); // A.Sax high F5-F5-Eb5-F5-F5
        pushEv(maps, 'trumpet', s + off, cMidi, 1.8, 'f', ['accent']);
        pushEv(maps, 'baritone', s + off, cMidi - 7, 1.8, 'f', ['accent']); // Euph/T.Sax F4-F4-Eb4-F4-F4!
        pushEv(maps, 'saxophone', s + off, cMidi - 7, 1.8, 'f', ['accent']);
    });

    // m.10 (16..31): C(16, 8th), Bb(18, 8th), Ab(20, 8th), F(22, 8th), RH(24)
    [[16, 72], [18, 70], [20, 68], [22, 65]].forEach(([off, cMidi]) => {
        pushEv(maps, 'piccolo', s + off, cMidi + 24, 1.8, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, cMidi, 1.8, 'f', ['accent']);
        pushEv(maps, 'baritone', s + off, cMidi - 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, cMidi - 12, 1.8, 'f', ['accent']);
    });

    // m.11 (32..47): C(32, 8th), Bb(34, qtr), Ab(38, qtr), F(42, qtr), F(46, 8th)
    [[32, 72, 1.8], [34, 70, 3.5], [38, 68, 3.5], [42, 65, 3.5], [46, 65, 1.8]].forEach(([off, cMidi, dur]) => {
        pushEv(maps, 'piccolo', s + off, cMidi + 24, dur, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, cMidi + 12, dur, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, cMidi + 12, dur, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, cMidi, dur, 'f', ['accent']);
        pushEv(maps, 'baritone', s + off, cMidi - 12, dur, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, cMidi - 12, dur, 'f', ['accent']);
    });

    // m.12 (48..63):
    //   Tpt / TSax / Euph: Ab(48, 8th) -> F(50, qtr) -> F(54, 8th)
    //   Picc: Ab6(92, 48) -> F7(101, 50) -> F7(101, 54)
    //   BbCl: Ab5(80, 48) -> F6(89, 50) -> F6(89, 54)
    //   A.Sax: R8(48) -> F5(77, 50) -> F5(77, 54)
    [[48, 68, 1.8], [50, 65, 3.5], [54, 65, 1.8]].forEach(([off, cMidi, dur]) => {
        pushEv(maps, 'trumpet', s + off, cMidi, dur, 'f', ['accent']);
        pushEv(maps, 'baritone', s + off, cMidi - 12, dur, 'f', ['accent']);
        pushEv(maps, 'saxophone', s + off, cMidi - 12, dur, 'f', ['accent']);
    });
    pushEv(maps, 'piccolo', s + 48, 92, 1.8, 'f', ['accent']);
    pushEv(maps, 'piccolo', s + 50, 101, 3.5, 'f', ['accent']);
    pushEv(maps, 'piccolo', s + 54, 101, 1.8, 'f', ['accent']);
    pushEv(maps, 'flute', s + 48, 80, 1.8, 'f', ['accent']);
    pushEv(maps, 'flute', s + 50, 89, 3.5, 'f', ['accent']);
    pushEv(maps, 'flute', s + 54, 89, 1.8, 'f', ['accent']);
    pushEv(maps, 'clarinet', s + 48, 80, 1.8, 'f', ['accent']);
    pushEv(maps, 'clarinet', s + 50, 89, 3.5, 'f', ['accent']);
    pushEv(maps, 'clarinet', s + 54, 89, 1.8, 'f', ['accent']);
    pushEv(maps, 'saxophone', s + 50, 77, 3.5, 'f', ['accent']);
    pushEv(maps, 'saxophone', s + 54, 77, 1.8, 'f', ['accent']);
};

// [B] Shout Chorus: m.13..20 (8 bars, ff)
const addSectionB = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const roots = [44, 49, 46, 51, 44, 49, 46, 51];
    const fifths = [39, 44, 41, 46, 39, 44, 41, 46];

    for (let i = 0; i < 8; i++) {
        const b = startBar + i;
        const s = b * 16;
        const root = roots[i];
        const low = fifths[i];

        // Sousaphone exact PDF rhythm: 0(qtr root), 4(8th low), 6(qtr via tie 6..9 root), 10(8th low), 12(8th root), 14(8th passing)
        pushEv(maps, 'tuba', s + 0, root, 3.5, 'ff', ['accent']);
        pushEv(maps, 'tuba', s + 4, low, 1.8, 'ff');
        pushEv(maps, 'tuba', s + 6, root, 3.5, 'ff', ['accent']);
        pushEv(maps, 'tuba', s + 10, low, 1.8, 'ff');
        pushEv(maps, 'tuba', s + 12, root, 1.8, 'ff', ['accent']);
        const passNote = (i === 1 || i === 5) ? 48 : (i === 7 ? 53 : low); // m.14/18 -> C3(48), m.20 -> F3(53)
        pushEv(maps, 'tuba', s + 14, passNote, 1.8, 'ff', ['accent']);

        // Whole-note Trombone power chords (exact PDF voicings!)
        if (i % 4 === 0) {
            // m.13, 17: Eb4(63) + C4(60) + Ab3(56)
            pushEv(maps, 'trombone', s, 63, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 60, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 56, 15.5, 'ff', ['accent']);
        } else if (i % 4 === 1) {
            // m.14, 18: F4(65) + Db4(61) + Ab3(56)
            pushEv(maps, 'trombone', s, 65, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 61, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 56, 15.5, 'ff', ['accent']);
        } else if (i % 4 === 2) {
            // m.15, 19: F4(65) + Dnat4(62) + Ab3(56)
            pushEv(maps, 'trombone', s, 65, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 62, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 56, 15.5, 'ff', ['accent']);
        } else {
            // m.16, 20: F4(65) + Db4(61) + G3(55)
            pushEv(maps, 'trombone', s, 65, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 61, 15.5, 'ff', ['accent']);
            pushEv(maps, 'trombone', s, 55, 15.5, 'ff', ['accent']);
        }

        // Cymbal whole-note crashes m.13..19 + m.20 dotted half(0) & beat 4 crash(12)
        if (i === 7) {
            pushEv(maps, 'hat', s + 0, 1, 11.0, 'ff', ['accent']);
            pushEv(maps, 'hat', s + 12, 1, 4.5, 'ff', ['accent']);
        } else {
            pushEv(maps, 'hat', s + 0, 1, 14.0, 'ff', ['accent']);
        }

        // Snare ff: quarter(0) + 32nd-pattern across beats 2..4 (m.13..16, 17..20 repeated via %)
        pushEv(maps, 'snare', s + 0, 1, 1.0, 'ff', ['accent']);
        [4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].forEach(off => {
            pushEv(maps, 'snare', s + off, 1, 0.45, 'ff', (off === 4 || off === 8 || off === 12) ? ['accent'] : undefined, 0);
            if (off >= 6) {
                pushEv(maps, 'snare', s + off, 1, 0.45, 'ff', undefined, 0.5);
            }
        });

        // Bass Drum + Lower Tenor: quarter(0) + six 8ths (4, 6, 8, 10, 12, 14) with m.16/m.20 triplet cadence on beats 3-4
        if (i % 4 === 3) {
            [[0, 2, 2.2], [4, 3, 1.5], [6, 3, 1.5]].forEach(([off, bassDrum, dur]) => {
                pushEv(maps, 'tonal bass', s + off, bassDrum, dur, 'ff', ['accent']);
                pushEv(maps, 'kick', s + off, 1, dur, 'ff', ['accent']);
                pushEv(maps, 'quints', s + off, 1, dur, 'ff', ['accent']);
            });
            [8.0, 9.33, 10.67, 12.0, 13.33, 14.67].forEach((pos, idx) => {
                const st = Math.floor(pos);
                const subO = Number((pos - st).toFixed(2));
                const dDyn = idx < 3 ? 'p' : 'ff';
                pushEv(maps, 'tonal bass', s + st, 3, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
                pushEv(maps, 'kick', s + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
                pushEv(maps, 'quints', s + st, 1, 1.0, dDyn, idx >= 3 ? ['accent'] : undefined, subO);
            });
        } else {
            [0, 4, 6, 8, 10, 12, 14].forEach(off => {
                const dDrum = off === 0 ? 2 : 3;
                const dDyn = off === 0 || off >= 12 ? 'ff' : 'mp';
                pushEv(maps, 'tonal bass', s + off, dDrum, 1.4, dDyn, ['accent']);
                pushEv(maps, 'kick', s + off, 1, 1.4, dDyn, ['accent']);
                pushEv(maps, 'quints', s + off, 1, 1.2, dDyn, ['accent']);
            });
        }
    }

    const b0 = startBar * 16;

    // Low/Mid Countermelody (T.Sax, F Hn, Euph) in m.13-14 & m.17-18:
    //   m.13/17: Eb(0), F(4), Ab(8), Bb(12)
    //   m.14/18: Ab(0, half), R8(8), F(10, 8th), Ab(12, qtr)
    [0, 4].forEach(barOff => {
        const ms = b0 + barOff * 16;
        [[0, 51], [4, 53], [8, 56], [12, 58]].forEach(([off, p]) => {
            pushEv(maps, 'baritone', ms + off, p, 3.6, 'ff', ['accent']);
            pushEv(maps, 'saxophone', ms + off, p, 3.6, 'ff', ['accent']);
            pushEv(maps, 'mellophone', ms + off, p + 12, 3.6, 'ff', ['accent']);
        });
        pushEv(maps, 'baritone', ms + 16, 56, 7.2, 'ff', ['accent']);
        pushEv(maps, 'saxophone', ms + 16, 56, 7.2, 'ff', ['accent']);
        pushEv(maps, 'mellophone', ms + 16, 68, 7.2, 'ff', ['accent']);

        pushEv(maps, 'baritone', ms + 26, 53, 1.8, 'ff', ['accent']);
        pushEv(maps, 'saxophone', ms + 26, 53, 1.8, 'ff', ['accent']);
        pushEv(maps, 'mellophone', ms + 26, 65, 1.8, 'ff', ['accent']);

        pushEv(maps, 'baritone', ms + 28, 56, 3.5, 'ff', ['accent']);
        pushEv(maps, 'saxophone', ms + 28, 56, 3.5, 'ff', ['accent']);
        pushEv(maps, 'mellophone', ms + 28, 68, 3.5, 'ff', ['accent']);
    });

    const addShoutHigh = (
        stepOff: number,
        cMidi: number,
        dur: number,
        midJoin = false,
        clDrop8va = false
    ) => {
        pushEv(maps, 'trumpet', b0 + stepOff, cMidi, dur, 'ff', ['accent']);
        pushEv(maps, 'clarinet', b0 + stepOff, clDrop8va ? cMidi : cMidi + 12, dur, 'ff', ['accent']);
        pushEv(maps, 'flute', b0 + stepOff, cMidi + 12, dur, 'ff', ['accent']);
        pushEv(maps, 'piccolo', b0 + stepOff, cMidi + 24, dur, 'ff', ['accent']);
        pushEv(maps, 'saxophone', b0 + stepOff, cMidi, dur, 'ff', ['accent']);
        if (midJoin) {
            pushEv(maps, 'mellophone', b0 + stepOff, cMidi, dur, 'ff', ['accent']);
            pushEv(maps, 'baritone', b0 + stepOff, cMidi - 12, dur, 'ff', ['accent']);
            pushEv(maps, 'saxophone', b0 + stepOff, cMidi - 12, dur, 'ff', ['accent']);
        }
    };

    // m.13 (0..15): RQ(0), C5(4, qtr), C5(8, qtr), Bb4(12, 8th), Ab4(14, 8th)
    addShoutHigh(4, 72, 3.5);
    addShoutHigh(8, 72, 3.5);
    addShoutHigh(12, 70, 1.8);
    addShoutHigh(14, 68, 1.8);

    // m.14 (16..31): C5(16, qtr), Bb4(20, 8th), Ab4(22, qtr), F4(26, 8th), Ab4(28, qtr)
    addShoutHigh(16, 72, 3.5);
    addShoutHigh(20, 70, 1.8);
    addShoutHigh(22, 68, 3.5);
    addShoutHigh(26, 65, 1.8);
    addShoutHigh(28, 68, 3.5);

    // m.15 (32..47): Bb4(32, qtr), Bb4(36, qtr), R8(40), Ab4(42, 8th), Bb4(44, qtr) -> all winds join!
    addShoutHigh(32, 70, 3.5, true);
    addShoutHigh(36, 70, 3.5, true);
    addShoutHigh(42, 68, 1.8, true);
    addShoutHigh(44, 70, 3.5, true);

    // m.16 (48..63): C5(48, qtr), R8(52), Bb4(54..57 tied qtr), Ab4(58, 8th), F4(60, qtr)
    addShoutHigh(48, 72, 3.5, true);
    addShoutHigh(54, 70, 3.5, true);
    addShoutHigh(58, 68, 1.8, true);
    addShoutHigh(60, 65, 3.5, true);

    // m.17 (64..79): RQ(64), C5(68, 8th), Eb5(70, 8th), C5(72, qtr), Bb4(76, 8th), Ab4(78, 8th) (BbCl drops 8va!)
    addShoutHigh(68, 72, 1.8, false, true);
    addShoutHigh(70, 75, 1.8, false, true);
    addShoutHigh(72, 72, 3.5, false, true);
    addShoutHigh(76, 70, 1.8, false, true);
    addShoutHigh(78, 68, 1.8, false, true);

    // m.18 (80..95): C5(80, 8th), Ab4(82, 8th), Bb4(84, 8th), Ab4(86, qtr), F4(90, 8th), Ab4(92, qtr)
    addShoutHigh(80, 72, 1.8, false, true);
    addShoutHigh(82, 68, 1.8, false, true);
    addShoutHigh(84, 70, 1.8, false, true);
    addShoutHigh(86, 68, 3.5, false, true);
    addShoutHigh(90, 65, 1.8, false, false);
    addShoutHigh(92, 68, 3.5, false, false);

    // m.19 (96..111): Bb4(96, qtr), Bb4(100, qtr), R8(104), Ab4(106, 8th), Bb4(108, qtr)
    addShoutHigh(96, 70, 3.5, true);
    addShoutHigh(100, 70, 3.5, true);
    addShoutHigh(106, 68, 1.8, true);
    addShoutHigh(108, 70, 3.5, true);

    // m.20 (112..127): C5(112, qtr), R8(116), Bb4(118..121 tied), then pickup (122, 124, 126) with 3-part Tpt split!
    addShoutHigh(112, 72, 3.5, true);
    addShoutHigh(118, 70, 3.5, true);
    [
        [122, 75, 72, 69],
        [124, 77, 72, 69],
        [126, 75, 70, 67],
    ].forEach(([off, p1, p2, p3]) => {
        pushEv(maps, 'piccolo', b0 + off, p1 + 24, 1.8, 'ff', ['accent']);
        pushEv(maps, 'flute', b0 + off, p1 + 12, 1.8, 'ff', ['accent']);
        pushEv(maps, 'clarinet', b0 + off, p1 + 12, 1.8, 'ff', ['accent']);
        pushEv(maps, 'saxophone', b0 + off, p1, 1.8, 'ff', ['accent']);
        pushEv(maps, 'mellophone', b0 + off, p1, 1.8, 'ff', ['accent']);
        pushEv(maps, 'trumpet', b0 + off, p1, 1.8, 'ff', ['accent']);
        pushEv(maps, 'trumpet', b0 + off, p2, 1.8, 'ff', ['accent']);
        pushEv(maps, 'trumpet', b0 + off, p3, 1.8, 'ff', ['accent']);
        pushEv(maps, 'baritone', b0 + off, p1 - 12, 1.8, 'ff', ['accent']);
        pushEv(maps, 'saxophone', b0 + off, p1 - 12, 1.8, 'ff', ['accent']);
    });
};

// [C] Chromatic Tag: m.21..24 (4 bars)
const addSectionC = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const s = startBar * 16;

    addTubaOstinatoPair(maps, startBar, 'f');
    addTubaOstinatoPair(maps, startBar + 2, 'f');
    addAccompOstinatoPair(maps, startBar, { dyn: 'f', aSaxBar1: true, aSaxBar2: true, fHnBar1: true, fHnBar2: true, lowComp: true, skipBeat1All: true });
    addAccompOstinatoPair(maps, startBar + 2, { dyn: 'f', aSaxBar1: true, aSaxBar2: true, fHnBar1: true, fHnBar2: true, lowComp: true });

    addGrooveBatteryBar(maps, startBar, 'f', 'normal', 'c', false, true);
    addGrooveBatteryBar(maps, startBar + 1, 'f', 'normal', 'c', true, false);
    addGrooveBatteryBar(maps, startBar + 2, 'f', 'normal', 'c', false, true);
    addGrooveBatteryBar(maps, startBar + 3, 'f', 'normal', 'c', false, false);

    // m.21 beat 1 cutoff from m.20 pickup across all winds
    pushEv(maps, 'piccolo', s + 0, 101, 1.8, 'f', ['accent']);
    pushEv(maps, 'flute', s + 0, 89, 1.8, 'f', ['accent']);
    pushEv(maps, 'clarinet', s + 0, 89, 1.8, 'f', ['accent']);
    pushEv(maps, 'saxophone', s + 0, 77, 1.8, 'f', ['accent']); // A.Sax
    pushEv(maps, 'saxophone', s + 0, 65, 1.8, 'f', ['accent']); // T.Sax
    pushEv(maps, 'mellophone', s + 0, 77, 1.8, 'f', ['accent']);
    pushEv(maps, 'trumpet', s + 0, 77, 1.8, 'f', ['accent']);
    pushEv(maps, 'trumpet', s + 0, 72, 1.8, 'f', ['accent']);
    pushEv(maps, 'trumpet', s + 0, 69, 1.8, 'f', ['accent']);
    pushEv(maps, 'baritone', s + 0, 65, 1.8, 'f', ['accent']);
    pushEv(maps, 'trombone', s + 0, 63, 1.4, 'f', ['staccato']);
    pushEv(maps, 'trombone', s + 0, 60, 1.4, 'f', ['staccato']);
    pushEv(maps, 'trombone', s + 0, 57, 1.4, 'f', ['staccato']);

    // m.22 beat 2+..4+ (steps 22, 24, 26, 28, 30): Ab->Anat->C->D->F climb
    [
        [22, 68], [24, 69], [26, 72], [28, 74], [30, 77]
    ].forEach(([off, cMidi]) => {
        pushEv(maps, 'piccolo', s + off, cMidi + 24, 1.8, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, cMidi + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, cMidi, 1.8, 'f', ['accent']);
    });

    // m.23 beats 2..3+ (steps 36, 38, 40, 42): split harmony tag!
    //   Picc/Tpt1: D -> Eb -> D -> Eb
    //   Tpt2: Bnat -> C -> Bnat -> C
    //   Tpt3: Ab -> Anat -> Ab -> Anat
    //   BbCl: divisi (D+Bnat) -> (Eb+C) -> (D+Bnat) -> (Eb+C)
    [
        [36, 74, 71, 68],
        [38, 75, 72, 69],
        [40, 74, 71, 68],
        [42, 75, 72, 69],
    ].forEach(([off, p1, p2, p3]) => {
        pushEv(maps, 'piccolo', s + off, p1 + 24, 1.8, 'f', ['accent']);
        pushEv(maps, 'flute', s + off, p1 + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, p1 + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'clarinet', s + off, p2 + 12, 1.8, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, p1, 1.8, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, p2, 1.8, 'f', ['accent']);
        pushEv(maps, 'trumpet', s + off, p3, 1.8, 'f', ['accent']);
    });
};

// [D] Syncopated ff Brass Hits: m.25..28 (4 bars)
// Exact PDF chords: Bb major (Bb2, F3/Bb3, D4, F4, Bb4) -> C major (C3, G3/C4, E4, G4, C5) -> Db major (m.28) -> C -> Bb
const addSectionD = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const s = startBar * 16;

    const hitChord = (stepOff: number, dur: number, rootOffset: number) => {
        // rootOffset = 0 (Bb), 2 (C), 3 (Db)
        pushEv(maps, 'tuba', s + stepOff, 46 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'trombone', s + stepOff, 62 + rootOffset, dur, 'ff', ['accent']); // Tbn1: D4 / E4 / F4
        pushEv(maps, 'trombone', s + stepOff, 58 + rootOffset, dur, 'ff', ['accent']); // Tbn2: Bb3 / C4 / Db4
        pushEv(maps, 'trombone', s + stepOff, 53 + rootOffset, dur, 'ff', ['accent']); // Tbn3: F3 / G3 / Ab3
        pushEv(maps, 'baritone', s + stepOff, 58 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'baritone', s + stepOff, 53 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'saxophone', s + stepOff, 58 + rootOffset, dur, 'ff', ['accent']); // T.Sax
        pushEv(maps, 'saxophone', s + stepOff, 53 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'saxophone', s + stepOff, 70 + rootOffset, dur, 'ff', ['accent']); // A.Sax divisi
        pushEv(maps, 'saxophone', s + stepOff, 65 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'mellophone', s + stepOff, 70 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'mellophone', s + stepOff, 65 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'trumpet', s + stepOff, 70 + rootOffset, dur, 'ff', ['accent']); // Tpt1: Bb4 / C5 / Db5
        pushEv(maps, 'trumpet', s + stepOff, 65 + rootOffset, dur, 'ff', ['accent']); // Tpt2: F4 / G4 / Ab4
        pushEv(maps, 'trumpet', s + stepOff, 62 + rootOffset, dur, 'ff', ['accent']); // Tpt3: D4 / E4 / F4
        pushEv(maps, 'clarinet', s + stepOff, 82 + rootOffset, dur, 'ff', ['accent']); // BbCl divisi
        pushEv(maps, 'clarinet', s + stepOff, 77 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'flute', s + stepOff, 82 + rootOffset, dur, 'ff', ['accent']);
        pushEv(maps, 'piccolo', s + stepOff, 94 + rootOffset, dur, 'ff', ['accent']);
    };

    // m.25 & m.26: Bb(0, qtr) -> C(6, dotted half tied)
    hitChord(0, 3.5, 0);
    hitChord(6, 9.5, 2);
    hitChord(16, 3.5, 0);
    hitChord(22, 9.5, 2);

    // m.27: Bb(32, qtr) -> C(38, half via tie 38..43) -> Bb(44, 8th) -> C(46, 8th)
    hitChord(32, 3.5, 0);
    hitChord(38, 5.5, 2);
    hitChord(44, 1.8, 0);
    hitChord(46, 1.8, 2);

    // m.28: Db(48, 8th), Db(50, 8th), R8(52), Db(54, 8th), C(56, qtr), Bb(60, qtr)
    hitChord(48, 1.8, 3);
    hitChord(50, 1.8, 3);
    hitChord(54, 1.8, 3);
    hitChord(56, 3.5, 2);
    hitChord(60, 3.5, 0);

    // Battery m.25..27: SD rests; BD/TD/Cym play syncopated accents
    for (let bar = 0; bar < 3; bar++) {
        const bs = s + bar * 16;
        pushEv(maps, 'hat', bs + 0, 1, 5.5, 'ff', ['accent']);
        pushEv(maps, 'hat', bs + 6, 1, 5.5, 'ff', ['accent']);
        [2, 3, 4].forEach(off => {
            pushEv(maps, 'tonal bass', bs + off, 3, 1.0, 'ff', ['accent']);
            pushEv(maps, 'kick', bs + off, 1, 1.0, 'ff', ['accent']);
        });
        // TDu + TDl punches
        [
            [0, 3], [0, 4], [2, 1], [3, 1], [4, 1], [6, 2],
            [10, 1], [12, 1], [13, 1], [14, 2], [15, 2]
        ].forEach(([off, drum]) => pushEv(maps, 'quints', bs + off, drum, 0.9, 'ff', ['accent']));
    }
    // m.28: 0, 2, 6 hits + beats 3-4 triplets into m.29
    const b28 = s + 48;
    [0, 2, 6].forEach(off => {
        pushEv(maps, 'tonal bass', b28 + off, 3, 1.4, 'ff', ['accent']);
        pushEv(maps, 'kick', b28 + off, 1, 1.4, 'ff', ['accent']);
        pushEv(maps, 'quints', b28 + off, off === 6 ? 3 : 4, 1.4, 'ff', ['accent']);
    });
    [0, 2, 12].forEach(off => pushEv(maps, 'hat', b28 + off, 1, off === 12 ? 4.5 : 1.8, 'ff', ['accent']));
    pushEv(maps, 'hat', b28 + 6, 1, 4.5, 'ff', ['accent']);
    [8.0, 9.33, 10.67, 12.0, 13.33, 14.67].forEach((pos, idx) => {
        const st = Math.floor(pos);
        const subO = Number((pos - st).toFixed(2));
        const dDyn = idx < 3 ? 'mf' : 'ff';
        pushEv(maps, 'quints', b28 + st, idx < 3 ? 1 : 2, 1.0, dDyn, ['accent'], subO);
    });
    [8, 12].forEach(off => {
        pushEv(maps, 'tonal bass', b28 + off, 3, 2.2, 'ff', ['accent']);
        pushEv(maps, 'kick', b28 + off, 1, 2.2, 'ff', ['accent']);
    });
};

// [E] Groove + fff Tuba Solo Break + fff Finale: m.29..37 (9 bars)
const addSectionE = (maps: Record<string, TrackEventMap>, startBar: number) => {
    const m29 = startBar * 16;

    // m.29..32: Ostinato across Sphn, Tbn1, Tbn23, A.Sax, F Hn, T.Sax, Euph + Battery
    addTubaOstinatoPair(maps, startBar, 'f');
    addTubaOstinatoPair(maps, startBar + 2, 'f');
    addAccompOstinatoPair(maps, startBar, { dyn: 'f', aSaxBar1: true, aSaxBar2: true, fHnBar1: true, fHnBar2: true, lowComp: true });
    addAccompOstinatoPair(maps, startBar + 2, { dyn: 'f', aSaxBar1: true, aSaxBar2: true, fHnBar1: true, fHnBar2: true, lowComp: true });

    addGrooveBatteryBar(maps, startBar, 'f', 'normal', 'e', false, true);
    addGrooveBatteryBar(maps, startBar + 1, 'f', 'normal', 'e', true, false);
    addGrooveBatteryBar(maps, startBar + 2, 'f', 'normal', 'e', false, true);
    addGrooveBatteryBar(maps, startBar + 3, 'f', 'normal', 'e', true, false);

    // Picc & BbCl m.29..32 exact call figure:
    //   m.29, 31: R8(0), Eb(2), F(4), R8(6), Eb(8), F(10), R8(12), Eb(14)
    //   m.30, 32: F(0), Eb(2), R8(4), Ab(6), R8(8), F(10..15 tied)
    [0, 2].forEach(barOff => {
        const bsOdd = m29 + barOff * 16;
        const bsEven = bsOdd + 16;
        [[2, 87], [4, 89], [8, 87], [10, 89], [14, 87]].forEach(([off, picMidi]) => {
            pushEv(maps, 'piccolo', bsOdd + off, picMidi, 1.8, 'f', ['accent']);
            pushEv(maps, 'flute', bsOdd + off, picMidi - 12, 1.8, 'f', ['accent']);
            pushEv(maps, 'clarinet', bsOdd + off, picMidi - 12, 1.8, 'f', ['accent']);
        });
        [[0, 89, 1.8], [2, 87, 1.8], [6, 92, 1.8], [10, 89, 5.2]].forEach(([off, picMidi, dur]) => {
            pushEv(maps, 'piccolo', bsEven + off, picMidi, dur, 'f', ['accent']);
            pushEv(maps, 'flute', bsEven + off, picMidi - 12, dur, 'f', ['accent']);
            pushEv(maps, 'clarinet', bsEven + off, picMidi - 12, dur, 'f', ['accent']);
        });
        // Tpts enter ONLY on beat 3+..4 of m.30 & m.32: F5(77) / Dnat5(74) / A4+Eb4(69/63)
        pushEv(maps, 'trumpet', bsEven + 10, 77, 5.2, 'f', ['accent']);
        pushEv(maps, 'trumpet', bsEven + 10, 74, 5.2, 'f', ['accent']);
        pushEv(maps, 'trumpet', bsEven + 10, 69, 5.2, 'f', ['accent']);
        pushEv(maps, 'trumpet', bsEven + 10, 63, 5.2, 'f', ['accent']);
    });

    // m.33 (bar+4): Beat 1 battery fff cutoff + Tuba Solo Break on beat 1+!
    const m33 = (startBar + 4) * 16;
    pushEv(maps, 'snare', m33 + 0, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'quints', m33 + 0, 4, 1.5, 'fff', ['accent']);
    pushEv(maps, 'tonal bass', m33 + 0, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'kick', m33 + 0, 1, 1.5, 'fff', ['accent']);
    pushEv(maps, 'hat', m33 + 0, 2, 1.5, 'fff', ['accent']);

    // m.33 Sphn: R8(0), C3(2, 8th), Eb3(4, qtr), F3(8, qtr), Eb3(12, 8th), C3(14, 8th)
    pushEv(maps, 'tuba', m33 + 2, 48, 1.8, 'fff', ['accent']);
    pushEv(maps, 'tuba', m33 + 4, 51, 3.5, 'fff', ['marcato']);
    pushEv(maps, 'tuba', m33 + 8, 53, 3.5, 'fff', ['marcato']);
    pushEv(maps, 'tuba', m33 + 12, 51, 1.8, 'fff', ['accent']);
    pushEv(maps, 'tuba', m33 + 14, 48, 1.8, 'fff', ['accent']);

    // m.34 Sphn: 16th-16th-8th x3 + 8th-16th-16th
    const m34 = m33 + 16;
    [
        [0, 46, 0.9], [1, 48, 0.9], [2, 51, 1.8],
        [4, 46, 0.9], [5, 48, 0.9], [6, 51, 1.8],
        [8, 47, 0.9], [9, 46, 0.9], [10, 44, 1.8],
        [12, 44, 1.8], [14, 41, 0.9], [15, 39, 0.9],
    ].forEach(([off, midi, dur]) => {
        pushEv(maps, 'tuba', m34 + off, midi, dur, 'fff', off % 4 === 0 ? ['accent'] : undefined);
    });

    // m.35 Sphn: F2(41) half note cutoff
    const m35 = m33 + 32;
    pushEv(maps, 'tuba', m35 + 0, 41, 7.0, 'fff', ['accent']);

    // m.36..37: fff Finale Chord (F13: F, A, C, Eb, D) tied across barline to m.37 beat 1 cutoff!
    const m36 = m33 + 48;
    const m37 = m33 + 64;

    // Whole-bar winds starting m.36 beat 1 tied to m.37 beat 1 (dur=17.5)
    pushEv(maps, 'tuba', m36, 41, 17.5, 'fff', ['accent']);       // F2
    pushEv(maps, 'trombone', m36, 63, 17.5, 'fff', ['accent']);   // Eb4
    pushEv(maps, 'trombone', m36, 60, 17.5, 'fff', ['accent']);   // C4
    pushEv(maps, 'trombone', m36, 57, 17.5, 'fff', ['accent']);   // An3
    pushEv(maps, 'trumpet', m36, 77, 17.5, 'fff', ['accent']);    // F5
    pushEv(maps, 'trumpet', m36, 74, 17.5, 'fff', ['accent']);    // Dn5
    pushEv(maps, 'trumpet', m36, 69, 17.5, 'fff', ['accent']);    // An4
    pushEv(maps, 'clarinet', m36, 77, 17.5, 'fff', ['accent']);   // F5
    pushEv(maps, 'flute', m36, 89, 17.5, 'fff', ['accent']);      // F6
    pushEv(maps, 'piccolo', m36, 89, 17.5, 'fff', ['accent']);    // F6

    // Half-note staggered winds entering m.36 beat 3 (step+8) tied to m.37 beat 1 (dur=9.5)
    pushEv(maps, 'saxophone', m36 + 8, 65, 9.5, 'fff', ['accent']);  // A.Sax/T.Sax F4
    pushEv(maps, 'mellophone', m36 + 8, 77, 9.5, 'fff', ['accent']); // F Hn F5
    pushEv(maps, 'baritone', m36 + 8, 65, 9.5, 'fff', ['accent']);   // Euph F4

    // m.36 Battery + m.37 Beat 1 cutoff
    for (let i = 0; i < 16; i++) {
        pushEv(maps, 'snare', m36 + i, 1, 0.45, 'fff', i === 0 ? ['accent'] : undefined, 0);
        pushEv(maps, 'snare', m36 + i, 1, 0.45, 'fff', undefined, 0.5);
    }
    pushEv(maps, 'snare', m37, 1, 1.5, 'fff', ['accent']);

    // TDu descending triplets across drums 1 -> 2 -> 3 -> 4 -> m.37 hit
    for (let bt = 0; bt < 4; bt++) {
        const drum = bt + 1;
        [0, 1.33, 2.67].forEach(off => {
            pushEv(maps, 'quints', m36 + bt * 4 + Math.floor(off), drum, 0.9, 'fff', ['accent'], Number((off - Math.floor(off)).toFixed(2)));
        });
    }
    pushEv(maps, 'quints', m37, 4, 1.5, 'fff', ['accent']);

    // BD, Cym, TDl m.36 -> m.37 cutoff
    [0, 4, 8, 12].forEach(off => {
        pushEv(maps, 'hat', m36 + off, 1, 2.5, 'ff', ['accent']);
        if (off < 12) {
            pushEv(maps, 'tonal bass', m36 + off, 2, 2.2, 'ff', ['accent']);
            pushEv(maps, 'kick', m36 + off, 1, 2.2, 'ff', ['accent']);
            pushEv(maps, 'quints', m36 + off, 1, 2.2, 'ff', ['accent']);
        }
    });
    [12.0, 13.33, 14.67].forEach((pos, idx) => {
        const st = Math.floor(pos);
        const subO = Number((pos - st).toFixed(2));
        pushEv(maps, 'tonal bass', m36 + st, 3, 0.9, 'ff', ['accent'], subO);
        pushEv(maps, 'kick', m36 + st, 1, 0.9, 'ff', ['accent'], subO);
        if (idx === 2) pushEv(maps, 'quints', m36 + st, 1, 0.9, 'ff', ['accent'], subO);
    });
    pushEv(maps, 'tonal bass', m37, 1, 1.5, 'ff', ['accent']);
    pushEv(maps, 'kick', m37, 1, 1.5, 'ff', ['accent']);
    pushEv(maps, 'hat', m37, 2, 1.2, 'ff', ['accent']);
};

const buildGetReadyTracks = (): Record<string, Array<[number, ScoreSubEvent[]]>> => {
    const maps = createTrackMaps();

    // Bars 1..4 (m.1..4): Intro Sousaphone + Snare buildup + Tenor descending triplets (drums 1->2->3->4) + Cym beat 4 crash
    addTubaOstinatoPair(maps, 0, 'f');
    addTubaOstinatoPair(maps, 2, 'f');
    pushEv(maps, 'snare', 16 + 14, 1, 0.45, 'mf', ['accent'], 0);
    pushEv(maps, 'snare', 16 + 14, 1, 0.45, 'mf', undefined, 0.5);
    pushEv(maps, 'snare', 16 + 15, 1, 0.45, 'mf', undefined, 0);
    pushEv(maps, 'snare', 16 + 15, 1, 0.45, 'mf', undefined, 0.5);
    [32, 36, 40, 44, 48, 52, 56, 60].forEach(st => pushEv(maps, 'snare', st, 1, 1.5, 'f', ['accent']));
    for (let bt = 0; bt < 4; bt++) {
        const drum = bt + 1;
        [0, 1.33, 2.67].forEach(off => {
            pushEv(maps, 'quints', 48 + bt * 4 + Math.floor(off), drum, 0.9, 'mf', ['accent'], Number((off - Math.floor(off)).toFixed(2)));
        });
    }
    pushEv(maps, 'hat', 48 + 12, 1, 4.5, 'f', ['accent']);

    // Bars 5..8: [A] Part 1 (m.5..8)
    addSectionA1(maps, 4);
    // Bars 9..12: [A] Part 1 repeated (m.5..8)
    addSectionA1(maps, 8);
    // Bars 13..16: [A] Part 2 (m.9..12)
    addSectionA2(maps, 12);
    // Bars 17..24: [B] Shout Chorus (m.13..20)
    addSectionB(maps, 16);
    // Bars 25..28: [C] Chromatic Tag (m.21..24)
    addSectionC(maps, 24);

    // Bars 29..32: [A] Part 1 (2nd pass)
    addSectionA1(maps, 28);
    // Bars 33..36: [A] Part 2
    addSectionA2(maps, 32);
    // Bars 37..44: [B] Shout Chorus
    addSectionB(maps, 36);
    // Bars 45..48: [C] Chromatic Tag
    addSectionC(maps, 44);

    // Bars 49..52: [D] Syncopated Hits (m.25..28)
    addSectionD(maps, 48);
    // Bars 53..61: [E] Groove + Tuba Solo + Finale (m.29..37)
    addSectionE(maps, 52);

    const out: Record<string, Array<[number, ScoreSubEvent[]]>> = {};
    Object.entries(maps).forEach(([inst, map]) => {
        out[inst] = Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
    });
    return out;
};

export const GET_READY_TRACKS: Record<string, Array<[number, ScoreSubEvent[]]>> = buildGetReadyTracks();
