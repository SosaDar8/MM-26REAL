import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from './Button';
import { GameState, RoomDecoration, MusicTrack, InstrumentType, BandMember, SequencerTrack, SongCategory } from '../types';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { DEFAULT_UNIFORMS, getRandomAppearance, getSectionDisplayName } from '../constants';

export interface PracticeCompletionPayload {
    skillGain: number;
    energyCost: number;
    specificBonuses: { percussion: number; guard: number; brass: number };
    newTracks?: MusicTrack[];
    fansGain?: number;
    chemistryGain?: number;
    accuracy?: number;
}

interface PracticeModeProps {
    onBack: () => void;
    onComplete: (
        skillGain: number,
        energyCost: number,
        specificBonuses: { percussion: number; guard: number; brass: number },
        extra?: Omit<PracticeCompletionPayload, 'skillGain' | 'energyCost' | 'specificBonuses'>
    ) => void;
    gameState: GameState;
}

interface PracticeNote {
    id: number;
    lane: number; // 0..3
    progress: number; // 0..110 (strike zone around 84)
    hit: boolean;
    missed: boolean;
}

interface StudentScenarioChoice {
    id: string;
    label: string;
    detail: string;
    approveTrack?: boolean;
    bpmDelta?: number;
    extraEnergyCost?: number;
    brassDelta?: number;
    percussionDelta?: number;
    guardDelta?: number;
    marchDelta?: number;
    chemistryDelta?: number;
    fansDelta?: number;
    responseLine: string;
}

interface StudentScenario {
    id: string;
    kind: 'ARRANGEMENT' | 'CADENCE' | 'AUX_FEATURE' | 'LOW_BRASS';
    studentName: string;
    studentRole: string;
    instrument: InstrumentType;
    appearance: BandMember['appearance'];
    pitchLine: string;
    proposedTrack: MusicTrack;
    focusLabel: string;
    choices: StudentScenarioChoice[];
}

const buildStudentTrack = (
    id: string,
    title: string,
    artist: string,
    bpm: number,
    category: SongCategory
): MusicTrack => ({
    id,
    title,
    artist,
    bpm,
    isCustom: true,
    duration: category === 'CADENCE' ? '1:15' : '1:45',
    category,
    sequence: getCustomTrackSequence(category, bpm, id),
});

export const PracticeMode: React.FC<PracticeModeProps> = ({ onBack, onComplete, gameState }) => {
    const isCareer = gameState.mode === 'CAREER';
    const addressTitle = isCareer ? 'Section Captain' : 'Director';

    // Staff bonuses
    const hasArranger = gameState.staff.some(s => s.role === 'Music Arranger');
    const hasVisualTech = gameState.staff.some(s => s.role === 'Visual Tech');
    const hasAssistant = gameState.staff.some(s => s.role === 'Assistant Director');
    const hasPercussionInst = gameState.staff.some(s => s.role === 'Percussion Instructor');
    const hasGuardInst = gameState.staff.some(s => s.role === 'Guard Instructor');
    const hasBrassHead = gameState.staff.some(s => s.role === 'Brass Caption Head');

    // Tracks for Song Block & Cadence Block
    const songOptions = useMemo(() => {
        const list = (gameState.musicLibrary || []).filter(t => t.category !== 'CHANT' && t.category !== 'CADENCE');
        return list.length > 0 ? list : (gameState.musicLibrary || []).filter(t => t.category !== 'CHANT');
    }, [gameState.musicLibrary]);

    const cadenceOptions = useMemo(() => {
        const list = (gameState.musicLibrary || []).filter(t => t.category === 'CADENCE');
        if (list.length > 0) return list;
        return [buildStudentTrack('cadence_fallback', 'Yardline Crank Cadence', 'Drumline', 132, 'CADENCE')];
    }, [gameState.musicLibrary]);

    const [selectedSongId, setSelectedSongId] = useState<string>(() => songOptions[0]?.id || '');
    const [selectedCadenceId, setSelectedCadenceId] = useState<string>(() => cadenceOptions[0]?.id || '');

    const activeSongTrack = useMemo(
        () => songOptions.find(t => t.id === selectedSongId) || songOptions[0],
        [songOptions, selectedSongId]
    );
    const activeCadenceTrack = useMemo(
        () => cadenceOptions.find(t => t.id === selectedCadenceId) || cadenceOptions[0],
        [cadenceOptions, selectedCadenceId]
    );

    // Phase state machine
    type PracticePhase = 'ROOM_VIEW' | 'MONTAGE_SONG' | 'SCENARIO_1' | 'MONTAGE_CADENCE' | 'SCENARIO_2' | 'RESULTS';
    const [phase, setPhase] = useState<PracticePhase>('ROOM_VIEW');
    const [expressMode, setExpressMode] = useState(false);

    // Active audio/visual rehearsal montage state
    const [blockTimeLeft, setBlockTimeLeft] = useState(14);
    const [notes, setNotes] = useState<PracticeNote[]>([]);
    const notesRef = useRef<PracticeNote[]>([]);
    const nextNoteIdRef = useRef(1);
    const [activeLanes, setActiveLanes] = useState<boolean[]>([false, false, false, false]);
    const [hitFeedback, setHitFeedback] = useState<{ text: string; color: string } | null>(null);
    const [combo, setCombo] = useState(0);
    const [maxCombo, setMaxCombo] = useState(0);
    const [hits, setHits] = useState(0);
    const [totalAttempts, setTotalAttempts] = useState(0);
    const [beatPulse, setBeatPulse] = useState(0);

    // Student scenario state
    const [isAuditioningScenario, setIsAuditioningScenario] = useState(false);
    const [chosenOutcomeNote, setChosenOutcomeNote] = useState<string | null>(null);
    const [approvedTracks, setApprovedTracks] = useState<MusicTrack[]>([]);
    const [scenarioStats, setScenarioStats] = useState({
        brass: 0,
        percussion: 0,
        guard: 0,
        march: 0,
        chemistry: 0,
        fans: 0,
        extraEnergy: 0,
    });

    // Uniforms & roster for stage rendering
    const uniform = gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0] || DEFAULT_UNIFORMS[0];
    const dmUniform = gameState.uniforms.find(u => u.id === gameState.dmUniformId) || uniform;
    const majoretteUniform = gameState.uniforms.find(u => u.id === gameState.majoretteUniformId) || uniform;
    const guardUniform = gameState.uniforms.find(u => u.id === gameState.guardUniformId) || uniform;

    // Helper to pick real member or create fallback
    const pickRosterMember = (instruments: InstrumentType[], fallbackName: string, fallbackInst: InstrumentType): BandMember => {
        const found = (gameState.members || []).find(m => m && instruments.includes(m.instrument));
        if (found) return found;
        return {
            id: `temp-${fallbackName}`,
            name: fallbackName,
            instrument: fallbackInst,
            marchSkill: 72,
            playSkill: 78,
            showmanship: 80,
            salary: 0,
            appearance: getRandomAppearance(),
        };
    };

    // Build 2 randomized yet varied Student Showcase Scenarios per session
    const scenarios = useMemo<[StudentScenario, StudentScenario]>(() => {
        const brassLead = pickRosterMember(
            [InstrumentType.TRUMPET, InstrumentType.MELLOPHONE, InstrumentType.TROMBONE],
            'Devon Brooks',
            InstrumentType.TRUMPET
        );
        const snareLead = pickRosterMember(
            [InstrumentType.SNARE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST],
            'Malik Carter',
            InstrumentType.SNARE
        );
        const tubaLead = pickRosterMember(
            [InstrumentType.TUBA, InstrumentType.BARITONE],
            'Tyson Holloway',
            InstrumentType.TUBA
        );
        const auxLead = pickRosterMember(
            [InstrumentType.MAJORETTE, InstrumentType.GUARD],
            'Brianna Vance',
            InstrumentType.MAJORETTE
        );

        const suffix = Math.floor(10 + Math.random() * 89);

        const arrangementPool: StudentScenario[] = [
            {
                id: 'scen_brass_arr',
                kind: 'ARRANGEMENT',
                studentName: brassLead.name,
                studentRole: `Lead ${brassLead.instrument} · Student Arranger`,
                instrument: brassLead.instrument,
                appearance: brassLead.appearance,
                focusLabel: 'HORNLINE ARRANGEMENT PITCH',
                pitchLine: `"${addressTitle}, I scored a brand-new 5th-Quarter chart called 'Midtown Thunder'! Heavy low-brass walkdown straight into a high-C trumpet stab. Can the horns run a piece of it for you?"`,
                proposedTrack: buildStudentTrack(`stu_arr_${Date.now()}_1`, `Midtown Thunder #${suffix}`, `${brassLead.name} (Student Arr.)`, 134, 'HYPE'),
                choices: [
                    {
                        id: 'approve',
                        label: 'Approve & Add to Official Setlist',
                        detail: 'Saves arrangement to Music Library · +4 Brass Skill · +50 Fans',
                        approveTrack: true,
                        brassDelta: 4,
                        chemistryDelta: 5,
                        fansDelta: 50,
                        responseLine: `${brassLead.name}: "YES! Horns up everybody — 'Midtown Thunder' is officially on Friday's sheet!"`,
                    },
                    {
                        id: 'crank',
                        label: 'Workshop & Crank Tempo (+10 BPM)',
                        detail: 'Adds cranked chart to Library · +6 Brass Skill · +8 Chemistry · -3 Energy',
                        approveTrack: true,
                        bpmDelta: 10,
                        extraEnergyCost: 3,
                        brassDelta: 6,
                        chemistryDelta: 8,
                        fansDelta: 80,
                        responseLine: `${brassLead.name}: "Oh that faster pocket hits way harder!! Locking it in right now!"`,
                    },
                    {
                        id: 'pass',
                        label: 'Keep Fundamentals First (Hold Chart)',
                        detail: 'No library change · +4 Marching Discipline',
                        marchDelta: 4,
                        chemistryDelta: 2,
                        responseLine: `${brassLead.name}: "Heard that, ${addressTitle}. We'll lock our tone center first and polish it next week."`,
                    }
                ]
            },
            {
                id: 'scen_tuba_riff',
                kind: 'LOW_BRASS',
                studentName: tubaLead.name,
                studentRole: `${tubaLead.instrument} Section Captain`,
                instrument: tubaLead.instrument,
                appearance: tubaLead.appearance,
                focusLabel: 'LOW BRASS WALKOUT PITCH',
                pitchLine: `"${addressTitle}, the low brass came up with an 808 stadium callout called 'Foundation Earthquake'. Let us blow a few bars so you can hear the bottom end!"`,
                proposedTrack: buildStudentTrack(`stu_tuba_${Date.now()}_1`, `Foundation Earthquake #${suffix}`, `${tubaLead.name} & Low Brass`, 122, 'CALLOUT'),
                choices: [
                    {
                        id: 'approve',
                        label: 'Put It In The Stands Book!',
                        detail: 'Saves callout to Music Library · +4 Brass Skill · +65 Fans',
                        approveTrack: true,
                        brassDelta: 4,
                        chemistryDelta: 6,
                        fansDelta: 65,
                        responseLine: `${tubaLead.name}: "Sousa wall ready to rattle the press box! Appreciate you, ${addressTitle}!"`,
                    },
                    {
                        id: 'layer',
                        label: 'Layer Baritone & Trombone Harmonies',
                        detail: 'Saves fortified chart · +5 Brass Skill · +7 Chemistry · -3 Energy',
                        approveTrack: true,
                        bpmDelta: 4,
                        extraEnergyCost: 3,
                        brassDelta: 5,
                        chemistryDelta: 7,
                        fansDelta: 85,
                        responseLine: `${tubaLead.name}: "Adding bones on the counter-line made that chord stadium-wide!"`,
                    },
                    {
                        id: 'pass',
                        label: 'Focus Breathing & Pitch Exercises',
                        detail: '+4 Brass Endurance · Keeps energy steady',
                        brassDelta: 3,
                        marchDelta: 2,
                        responseLine: `${tubaLead.name}: "Copy that — long tones and air support first!"`,
                    }
                ]
            }
        ];

        const cadencePool: StudentScenario[] = [
            {
                id: 'scen_drum_cadence',
                kind: 'CADENCE',
                studentName: snareLead.name,
                studentRole: `${snareLead.instrument} Line · Battery Captain`,
                instrument: snareLead.instrument,
                appearance: snareLead.appearance,
                focusLabel: 'DRUMLINE CADENCE SHOWCASE',
                pitchLine: `"Hold up ${addressTitle}! The drumline stayed after block writing a new high-tension cadence called 'Iron Crate Crank' with bass splits and stick-tap visuals. Let us run it!"`,
                proposedTrack: buildStudentTrack(`stu_cad_${Date.now()}_2`, `Iron Crate Crank #${suffix}`, `${snareLead.name} & Battery`, 138, 'CADENCE'),
                choices: [
                    {
                        id: 'approve',
                        label: 'Greenlight Cadence for Game Day!',
                        detail: 'Saves cadence to Music Library · +5 Percussion Skill · +6 Chemistry',
                        approveTrack: true,
                        percussionDelta: 5,
                        chemistryDelta: 6,
                        fansDelta: 60,
                        responseLine: `${snareLead.name}: "Battery, sticks up!! We're marching in with 'Iron Crate Crank' on Saturday!"`,
                    },
                    {
                        id: 'clean_splits',
                        label: 'Clean Bass Splits + Stick Tricks (+8 BPM)',
                        detail: 'Saves cranked cadence · +7 Percussion Skill · +90 Fans · -3 Energy',
                        approveTrack: true,
                        bpmDelta: 8,
                        extraEnergyCost: 3,
                        percussionDelta: 7,
                        chemistryDelta: 8,
                        fansDelta: 90,
                        responseLine: `${snareLead.name}: "Tape's fresh and the splits are razor clean now — crowd is gonna lose it!"`,
                    },
                    {
                        id: 'pass',
                        label: 'Tighten Paradiddles & Metronome Timing',
                        detail: '+4 Percussion Discipline · Conserves stamina',
                        percussionDelta: 3,
                        marchDelta: 3,
                        responseLine: `${snareLead.name}: "Bet. Locking hands to the click first before we debut it."`,
                    }
                ]
            },
            {
                id: 'scen_aux_feature',
                kind: 'AUX_FEATURE',
                studentName: auxLead.name,
                studentRole: `${getSectionDisplayName(gameState.sectionNames, auxLead.instrument === InstrumentType.GUARD ? 'GUARD' : 'MAJORETTES')} Captain`,
                instrument: auxLead.instrument,
                appearance: auxLead.appearance,
                focusLabel: 'AUXILIARY & PERCUSSION BREAK',
                pitchLine: `"${addressTitle}! The auxiliary paired with the battery to choreograph a halftime breakdown called 'Crown Step Groove'. Can we show you the counts?"`,
                proposedTrack: buildStudentTrack(`stu_aux_${Date.now()}_2`, `Crown Step Groove #${suffix}`, `${auxLead.name} & Battery`, 128, 'SHOW'),
                choices: [
                    {
                        id: 'approve',
                        label: 'Feature It During Halftime!',
                        detail: 'Saves show groove to Library · +5 Guard/Majorette · +70 Fans',
                        approveTrack: true,
                        guardDelta: 5,
                        percussionDelta: 2,
                        chemistryDelta: 6,
                        fansDelta: 70,
                        responseLine: `${auxLead.name}: "Thank you!! Wait till the bleachers see those kicks on beat four!"`,
                    },
                    {
                        id: 'polish',
                        label: 'Sync Transitions Tighter With Battery',
                        detail: 'Saves track · +6 Guard & +3 Percussion · -3 Energy',
                        approveTrack: true,
                        bpmDelta: 4,
                        extraEnergyCost: 3,
                        guardDelta: 6,
                        percussionDelta: 3,
                        chemistryDelta: 8,
                        fansDelta: 85,
                        responseLine: `${auxLead.name}: "Zero hesitation on the flag tosses now — total showstopper!"`,
                    },
                    {
                        id: 'pass',
                        label: 'Drill Basic Marching Intervals First',
                        detail: '+4 Marching Precision · Conserves stamina',
                        guardDelta: 2,
                        marchDelta: 4,
                        responseLine: `${auxLead.name}: "Got it — crisp postures and spacing first!"`,
                    }
                ]
            }
        ];

        return [
            arrangementPool[Math.floor(Math.random() * arrangementPool.length)],
            cadencePool[Math.floor(Math.random() * cadencePool.length)]
        ];
    }, []);

    const activeScenario = phase === 'SCENARIO_1' ? scenarios[0] : phase === 'SCENARIO_2' ? scenarios[1] : null;

    // Clean up audio on unmount
    useEffect(() => {
        return () => {
            soundManager.setFocusedSection(null);
            soundManager.stopSequence();
            soundManager.resumeBGMAfterPlayback();
        };
    }, []);

    // Montage Loop (Song / Cadence Audio + Falling Beat Cues)
    useEffect(() => {
        if (phase !== 'MONTAGE_SONG' && phase !== 'MONTAGE_CADENCE') return;

        const isCadence = phase === 'MONTAGE_CADENCE';
        const track = isCadence ? activeCadenceTrack : activeSongTrack;
        const bpm = track?.bpm || (isCadence ? 132 : 128);
        const seq: SequencerTrack[] = (track?.sequence && track.sequence.length > 0)
            ? track.sequence
            : getCustomTrackSequence(track?.category || (isCadence ? 'CADENCE' : 'HYPE'), bpm, track?.id, track?.schoolMusicKey);

        soundManager.pauseBGMForPlayback();
        soundManager.disableMassBandMix();
        if (gameState.members && gameState.members.length > 0) {
            soundManager.setRosterMembers(gameState.members);
        }
        soundManager.setFocusedSection(isCadence ? 'DRUMLINE' : null);
        soundManager.startSequence(seq, bpm, true, undefined, true);

        notesRef.current = [];
        setNotes([]);
        setBlockTimeLeft(expressMode ? 8 : 14);
        setChosenOutcomeNote(null);
        setIsAuditioningScenario(false);

        const spawnEveryMs = Math.max(380, Math.round((60 / bpm) * 1000));
        const spawner = setInterval(() => {
            setBeatPulse(p => (p + 1) % 4);
            const lane = Math.floor(Math.random() * 4);
            const newNote: PracticeNote = {
                id: nextNoteIdRef.current++,
                lane,
                progress: 0,
                hit: false,
                missed: false
            };
            notesRef.current = [...notesRef.current, newNote];
            setNotes([...notesRef.current]);
        }, spawnEveryMs);

        const mover = setInterval(() => {
            let missedNow = false;
            notesRef.current = notesRef.current
                .map(n => {
                    const nextProg = n.progress + 3.2;
                    if (!n.hit && !n.missed && nextProg > 98) {
                        missedNow = true;
                        return { ...n, progress: nextProg, missed: true };
                    }
                    return { ...n, progress: nextProg };
                })
                .filter(n => n.progress < 112);

            if (missedNow) {
                setCombo(0);
                setTotalAttempts(t => t + 1);
            }
            setNotes([...notesRef.current]);
        }, 40);

        const clock = setInterval(() => {
            setBlockTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(clock);
                    clearInterval(spawner);
                    clearInterval(mover);
                    soundManager.setFocusedSection(null);
                    soundManager.stopSequence();
                    setPhase(prevPhase => {
                        if (prevPhase === 'MONTAGE_SONG') return 'SCENARIO_1';
                        if (prevPhase === 'MONTAGE_CADENCE') return expressMode ? 'RESULTS' : 'SCENARIO_2';
                        return 'RESULTS';
                    });
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            clearInterval(spawner);
            clearInterval(mover);
            clearInterval(clock);
            soundManager.setFocusedSection(null);
            soundManager.stopSequence();
        };
    }, [phase, activeSongTrack, activeCadenceTrack, expressMode]);

    // Trigger lane hit (keyboard or tap)
    const triggerLaneHit = (laneIdx: number) => {
        if (phase !== 'MONTAGE_SONG' && phase !== 'MONTAGE_CADENCE') return;

        setActiveLanes(prev => prev.map((v, i) => (i === laneIdx ? true : v)));
        setTimeout(() => {
            setActiveLanes(prev => prev.map((v, i) => (i === laneIdx ? false : v)));
        }, 120);

        soundManager.init();
        soundManager.playDrumHit();

        // Find closest unhit note in this lane (or closest note overall if Spacebar)
        const candidates = notesRef.current.filter(n => !n.hit && !n.missed && (laneIdx === -1 || n.lane === laneIdx));
        const target = candidates.find(n => Math.abs(n.progress - 84) <= 18);

        setTotalAttempts(t => t + 1);
        if (target) {
            const delta = Math.abs(target.progress - 84);
            const isPerfect = delta <= 8;
            notesRef.current = notesRef.current.map(n => n.id === target.id ? { ...n, hit: true } : n);
            setNotes([...notesRef.current]);
            setHits(h => h + 1);
            setCombo(c => {
                const next = c + 1;
                setMaxCombo(mc => Math.max(mc, next));
                return next;
            });
            setHitFeedback({
                text: isPerfect ? 'LOCKED IN!' : 'CLEAN!',
                color: isPerfect ? 'text-amber-300' : 'text-emerald-400'
            });
        } else {
            setCombo(0);
            setHitFeedback({ text: 'RUSHED / DRAGGED', color: 'text-rose-400' });
        }
        setTimeout(() => setHitFeedback(null), 500);
    };

    // Keyboard controls for Interactive Montage
    useEffect(() => {
        if (phase !== 'MONTAGE_SONG' && phase !== 'MONTAGE_CADENCE') return;
        const onKeyDown = (e: KeyboardEvent) => {
            const k = e.key.toLowerCase();
            if (k === 'a' || k === '1' || k === 'd') triggerLaneHit(0);
            else if (k === 's' || k === '2' || k === 'f') triggerLaneHit(1);
            else if (k === 'j' || k === '3') triggerLaneHit(2);
            else if (k === 'k' || k === '4' || k === 'l') triggerLaneHit(3);
            else if (e.code === 'Space') {
                e.preventDefault();
                // Hit nearest active note in any lane
                const target = notesRef.current.find(n => !n.hit && !n.missed && Math.abs(n.progress - 84) <= 18);
                triggerLaneHit(target ? target.lane : 0);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [phase]);

    const handleAdvanceBlock = () => {
        soundManager.setFocusedSection(null);
        soundManager.stopSequence();
        if (phase === 'MONTAGE_SONG') setPhase('SCENARIO_1');
        else if (phase === 'MONTAGE_CADENCE') setPhase(expressMode ? 'RESULTS' : 'SCENARIO_2');
    };

    const handleToggleAuditionScenario = () => {
        if (!activeScenario) return;
        if (isAuditioningScenario) {
            soundManager.setFocusedSection(null);
            soundManager.stopSequence();
            setIsAuditioningScenario(false);
        } else {
            const track = activeScenario.proposedTrack;
            const seq = track.sequence || getCustomTrackSequence(track.category, track.bpm, track.id, track.schoolMusicKey);
            soundManager.pauseBGMForPlayback();
            soundManager.setFocusedSection(
                activeScenario.kind === 'CADENCE'
                    ? 'DRUMLINE'
                    : activeScenario.kind === 'LOW_BRASS'
                        ? 'TUBA'
                        : activeScenario.kind === 'AUX_FEATURE'
                            ? 'MAJORETTES'
                            : 'BRASS'
            );
            soundManager.startSequence(seq, track.bpm);
            setIsAuditioningScenario(true);
        }
    };

    const handleSelectScenarioChoice = (choice: StudentScenarioChoice) => {
        if (!activeScenario) return;
        soundManager.setFocusedSection(null);
        soundManager.stopSequence();
        setIsAuditioningScenario(false);

        if (choice.approveTrack) {
            const base = activeScenario.proposedTrack;
            const tunedBpm = base.bpm + (choice.bpmDelta || 0);
            const finalTrack: MusicTrack = {
                ...base,
                bpm: tunedBpm,
                title: choice.bpmDelta ? `${base.title} (${tunedBpm} BPM)` : base.title,
                sequence: getCustomTrackSequence(base.category, tunedBpm, base.id, base.schoolMusicKey),
            };
            setApprovedTracks(prev => [...prev, finalTrack]);
            soundManager.playSuccess();
        } else {
            soundManager.playClick();
        }

        setScenarioStats(prev => ({
            brass: prev.brass + (choice.brassDelta || 0),
            percussion: prev.percussion + (choice.percussionDelta || 0),
            guard: prev.guard + (choice.guardDelta || 0),
            march: prev.march + (choice.marchDelta || 0),
            chemistry: prev.chemistry + (choice.chemistryDelta || 0),
            fans: prev.fans + (choice.fansDelta || 0),
            extraEnergy: prev.extraEnergy + (choice.extraEnergyCost || 0),
        }));

        setChosenOutcomeNote(choice.responseLine);
    };

    const handleContinueFromScenario = () => {
        setChosenOutcomeNote(null);
        soundManager.stopSequence();
        setIsAuditioningScenario(false);
        if (phase === 'SCENARIO_1') {
            setPhase('MONTAGE_CADENCE');
        } else {
            setPhase('RESULTS');
        }
    };

    // Computed session rewards
    const accuracyPct = totalAttempts > 0 ? Math.min(100, Math.round((hits / totalAttempts) * 100)) : 85;
    const rhythmSkillBonus = accuracyPct >= 85 ? 3 : accuracyPct >= 65 ? 2 : 1;
    const baseSkillGain = 5 + (hasArranger ? 2 : 0) + (hasVisualTech ? 2 : 0) + rhythmSkillBonus + scenarioStats.march;
    const finalEnergyCost = Math.max(3, (expressMode ? 7 : 10) - (hasAssistant ? 3 : 0) + scenarioStats.extraEnergy);

    const specificBonuses = {
        percussion: (hasPercussionInst ? 3 : 0) + scenarioStats.percussion + (phase === 'RESULTS' ? 1 : 0),
        guard: (hasGuardInst ? 3 : 0) + scenarioStats.guard,
        brass: (hasBrassHead ? 3 : 0) + scenarioStats.brass + (phase === 'RESULTS' ? 1 : 0),
    };

    const startPractice = (isExpress: boolean) => {
        setExpressMode(isExpress);
        setHits(0);
        setTotalAttempts(0);
        setCombo(0);
        setMaxCombo(0);
        setApprovedTracks([]);
        setScenarioStats({ brass: 0, percussion: 0, guard: 0, march: 0, chemistry: 0, fans: 0, extraEnergy: 0 });
        setChosenOutcomeNote(null);
        soundManager.init();
        setPhase('MONTAGE_SONG');
    };

    const renderBandRoom = () => {
        const room = gameState.bandRoom || { wallColor: '#262b38', floorColor: '#3a4152', decorations: [] };
        return (
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div
                    className="absolute inset-0"
                    style={{
                        backgroundColor: room.floorColor,
                        backgroundImage: 'linear-gradient(rgba(0,0,0,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.12) 1px, transparent 1px)',
                        backgroundSize: '40px 40px'
                    }}
                >
                    <div className="absolute top-0 left-0 w-full h-1/3 border-b-8 border-black/30 shadow-xl" style={{ backgroundColor: room.wallColor }} />
                    {(room.decorations || []).map((decor: RoomDecoration) => (
                        <div
                            key={decor.id}
                            className="absolute"
                            style={{
                                left: `${decor.x}%`,
                                top: `${decor.y}%`,
                                transform: `translate(-50%, -50%) scale(${decor.scale}) rotate(${decor.rotation}deg)`
                            }}
                        >
                            {decor.type === 'POSTER' && <div className="w-24 h-32 bg-blue-900 border-4 border-white shadow-lg flex items-center justify-center text-xs text-white text-center p-2 font-bold">BAND POSTER</div>}
                            {decor.type === 'TROPHY' && <div className="text-5xl drop-shadow-lg">🏆</div>}
                            {decor.type === 'FURNITURE' && <div className="w-32 h-16 bg-amber-800 rounded-lg shadow-xl border-2 border-amber-900" />}
                            {decor.type === 'INSTRUMENT_RACK' && <div className="w-40 h-24 bg-gray-800 border-2 border-gray-600 flex items-end justify-around pb-2 shadow-xl"><div className="w-2 h-16 bg-yellow-600" /><div className="w-2 h-16 bg-yellow-600" /><div className="w-2 h-16 bg-yellow-600" /></div>}
                            {decor.type === 'PLANT' && <div className="text-5xl drop-shadow-lg">🪴</div>}
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // Animated stage ensemble depending on whether we're doing Songs or Drumline Cadences
    const renderStagePerformers = (mode: 'SONG' | 'CADENCE', playing: boolean) => {
        const line: { inst: InstrumentType; uniformObj: any }[] = mode === 'CADENCE'
            ? [
                { inst: InstrumentType.SNARE, uniformObj: uniform },
                { inst: InstrumentType.TENOR_QUADS, uniformObj: uniform },
                { inst: InstrumentType.TENOR_CHEST, uniformObj: uniform },
                { inst: InstrumentType.TENOR_WAIST, uniformObj: uniform },
                { inst: InstrumentType.BASS, uniformObj: uniform },
            ]
            : [
                { inst: InstrumentType.TUBA, uniformObj: uniform },
                { inst: InstrumentType.TROMBONE, uniformObj: uniform },
                { inst: InstrumentType.MACE, uniformObj: dmUniform },
                { inst: InstrumentType.TRUMPET, uniformObj: uniform },
                { inst: InstrumentType.MAJORETTE, uniformObj: majoretteUniform },
                { inst: InstrumentType.GUARD, uniformObj: guardUniform },
            ];

        return (
            <div className="flex items-end justify-center gap-4 sm:gap-7 py-2 relative z-10">
                {line.map((slot, idx) => {
                    const member = (gameState.members || []).find(m => m && m.instrument === slot.inst);
                    return (
                        <div key={`${slot.inst}-${idx}`} className="flex flex-col items-center">
                            <div className="transform scale-90 sm:scale-100 origin-bottom">
                                <BandMemberVisual
                                    instrument={slot.inst}
                                    uniform={slot.uniformObj}
                                    appearance={member?.appearance || getRandomAppearance()}
                                    isPlaying={playing}
                                    scale={0.95}
                                    instrumentConfig={
                                        [InstrumentType.SNARE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.BASS].includes(slot.inst)
                                            ? gameState.instrumentDesigns?.percussion
                                            : gameState.instrumentDesigns?.brass
                                    }
                                    maceConfig={gameState.instrumentDesigns?.mace}
                                    logoGrid={gameState.identity?.bandLogo || gameState.identity?.schoolLogo}
                                    logoText={gameState.identity?.bandLogoText || gameState.identity?.schoolLogoText}
                                    bandIdentity={gameState.identity}
                                    inStands={false}
                                />
                            </div>
                            <span className="mt-1 text-[10px] font-mono text-slate-300 bg-black/60 px-1.5 py-0.5 border border-white/10">
                                {member?.name ? member.name.split(' ')[0] : slot.inst.split(' ')[0]}
                            </span>
                        </div>
                    );
                })}
            </div>
        );
    };

    // --- PHASE 1: SETUP ROOM VIEW ---
    if (phase === 'ROOM_VIEW') {
        return (
            <div className="h-full bg-slate-950 text-white font-mono relative overflow-hidden flex flex-col">
                {renderBandRoom()}
                <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px]" />

                <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
                    <div className="w-full max-w-4xl bg-slate-900/95 border-2 border-amber-400/80 shadow-2xl p-5 sm:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700 pb-4 mb-5">
                            <div>
                                <div className="text-xs font-bold tracking-widest text-amber-400 uppercase">Interactive Rehearsal Montage</div>
                                <h1 className="text-3xl sm:text-4xl font-pixel text-white mt-1">BAND HALL REHEARSAL</h1>
                                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                                    Play through a live song &amp; drumline cadence montage — and listen to students pitch their own arrangements!
                                </p>
                            </div>
                            <Button onClick={onBack} variant="secondary" className="text-xs px-4 py-2">BACK</Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                            <div className="bg-slate-950/90 border border-slate-700 p-4">
                                <label className="block text-[11px] font-bold text-cyan-300 uppercase mb-2">Block 1 · Show / Stand Tune</label>
                                <select
                                    value={activeSongTrack?.id || ''}
                                    onChange={(e) => setSelectedSongId(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-600 text-white text-sm px-3 py-2 focus:outline-none focus:border-cyan-400"
                                >
                                    {songOptions.map(t => (
                                        <option key={t.id} value={t.id}>
                                            {t.title} ({t.bpm} BPM · {t.category})
                                        </option>
                                    ))}
                                </select>
                                <div className="text-[11px] text-slate-400 mt-2">
                                    Full hornline, saxophones, tubas, majorettes &amp; color guard hit live on the floor.
                                </div>
                            </div>

                            <div className="bg-slate-950/90 border border-slate-700 p-4">
                                <label className="block text-[11px] font-bold text-amber-300 uppercase mb-2">Block 2 · Drumline Cadence</label>
                                <select
                                    value={activeCadenceTrack?.id || ''}
                                    onChange={(e) => setSelectedCadenceId(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-600 text-white text-sm px-3 py-2 focus:outline-none focus:border-amber-400"
                                >
                                    {cadenceOptions.map(t => (
                                        <option key={t.id} value={t.id}>
                                            {t.title} ({t.bpm} BPM · CADENCE)
                                        </option>
                                    ))}
                                </select>
                                <div className="text-[11px] text-slate-400 mt-2">
                                    Battery close-up featuring Snare, Chest Tenor, Waist Tenor &amp; Bass splits.
                                </div>
                            </div>
                        </div>

                        {/* Pending Student Showcases Notice */}
                        <div className="bg-emerald-950/50 border border-emerald-500/60 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                                    Student Showcases Ready Today
                                </div>
                                <div className="text-sm text-white font-semibold mt-0.5">
                                    {scenarios[0].studentName} ({scenarios[0].instrument}) &amp; {scenarios[1].studentName} ({scenarios[1].instrument}) want to play their new music for you!
                                </div>
                                <div className="text-[11px] text-emerald-200/80 mt-0.5">
                                    Audition their charts live during breaks and approve favorites straight into your playable Music Library.
                                </div>
                            </div>
                            <div className="text-right shrink-0 text-xs font-mono text-amber-300 tabular-nums">
                                Est. Cost: -{Math.max(3, 10 - (hasAssistant ? 3 : 0))} Energy
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-3 justify-end">
                            <Button onClick={() => startPractice(true)} variant="secondary" className="px-5 py-3 text-sm">
                                QUICK SHED (1 SONG + 1 PITCH)
                            </Button>
                            <Button onClick={() => startPractice(false)} className="px-7 py-3 text-base bg-emerald-600 hover:bg-emerald-500">
                                START INTERACTIVE MONTAGE
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- PHASE 2 & 4: LIVE MONTAGE BLOCK (SONG OR DRUMLINE CADENCE) ---
    if (phase === 'MONTAGE_SONG' || phase === 'MONTAGE_CADENCE') {
        const isCadence = phase === 'MONTAGE_CADENCE';
        const track = isCadence ? activeCadenceTrack : activeSongTrack;
        const laneLabels = isCadence
            ? [
                { key: 'A', name: 'SNARE', accent: 'border-cyan-400 bg-cyan-950/80 text-cyan-200' },
                { key: 'S', name: 'QUADS', accent: 'border-amber-400 bg-amber-950/80 text-amber-200' },
                { key: 'J', name: 'BASS', accent: 'border-rose-400 bg-rose-950/80 text-rose-200' },
                { key: 'K', name: 'CRANK', accent: 'border-emerald-400 bg-emerald-950/80 text-emerald-200' }
            ]
            : [
                { key: 'A', name: 'BRASS', accent: 'border-amber-400 bg-amber-950/80 text-amber-200' },
                { key: 'S', name: 'WOODS', accent: 'border-cyan-400 bg-cyan-950/80 text-cyan-200' },
                { key: 'J', name: 'GROOVE', accent: 'border-fuchsia-400 bg-fuchsia-950/80 text-fuchsia-200' },
                { key: 'K', name: 'STAB', accent: 'border-emerald-400 bg-emerald-950/80 text-emerald-200' }
            ];

        return (
            <div className="h-full bg-slate-950 text-white font-mono relative overflow-hidden flex flex-col">
                {renderBandRoom()}
                <div className="absolute inset-0 bg-gradient-to-b from-slate-950/85 via-slate-900/65 to-slate-950/95" />

                {/* Top Rehearsal HUD */}
                <div className="relative z-20 flex items-center justify-between px-5 py-3 bg-black/75 border-b border-white/15">
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                            {isCadence ? 'Montage Block 2 · Drumline Cadence' : 'Montage Block 1 · Full Song Rehearsal'}
                        </div>
                        <div className="text-lg font-black text-white flex items-center gap-3">
                            <span>{track?.title || 'Ensemble Run'}</span>
                            <span className="text-xs font-mono text-cyan-300 tabular-nums">{track?.bpm || 130} BPM</span>
                        </div>
                    </div>

                    <div className="flex items-center gap-6 tabular-nums">
                        <div className="text-center">
                            <div className="text-[10px] text-slate-400">COMBO</div>
                            <div className="text-xl font-black text-amber-300">{combo}x</div>
                        </div>
                        <div className="text-center">
                            <div className="text-[10px] text-slate-400">LOCKED</div>
                            <div className="text-xl font-black text-emerald-400">{accuracyPct}%</div>
                        </div>
                        <div className="text-center">
                            <div className="text-[10px] text-slate-400">TIME</div>
                            <div className="text-xl font-black text-white">{blockTimeLeft}s</div>
                        </div>
                        <button
                            type="button"
                            onClick={handleAdvanceBlock}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-500 text-xs font-bold cursor-pointer"
                        >
                            NEXT BLOCK →
                        </button>
                    </div>
                </div>

                {/* Live Visual Band Floor + Interactive Beat Lanes */}
                <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-5 overflow-hidden">
                    {/* Animated Ensemble Stage */}
                    <div className="lg:col-span-7 bg-black/60 border border-white/15 flex flex-col justify-between p-4 relative overflow-hidden">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                            <span className="font-bold text-amber-300">
                                {isCadence ? 'DRUMLINE SHED FLOOR' : 'FULL ENSEMBLE STAGE'}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                                BEAT {beatPulse + 1} / 4
                            </span>
                        </div>

                        <div className="flex-1 flex items-end justify-center relative">
                            {/* Stage Floor Glow */}
                            <div
                                className="absolute bottom-2 left-8 right-8 h-12 rounded-full blur-xl opacity-40 transition-opacity"
                                style={{ backgroundColor: isCadence ? '#f59e0b' : (gameState.identity?.primaryColor || '#3b82f6') }}
                            />
                            {renderStagePerformers(isCadence ? 'CADENCE' : 'SONG', true)}
                        </div>

                        {hitFeedback && (
                            <div className={`absolute top-12 left-1/2 -translate-x-1/2 text-2xl font-black tracking-wider ${hitFeedback.color} drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]`}>
                                {hitFeedback.text}
                            </div>
                        )}

                        <div className="text-[11px] text-slate-400 text-center border-t border-white/10 pt-2">
                            {isCadence
                                ? 'Snare, chest tenor, waist tenor & bass lines locking hands to the cadence pocket.'
                                : 'Horns & auxiliary drilling choreography and brass blend across the floor.'}
                        </div>
                    </div>

                    {/* Interactive Rhythm Cue Strip */}
                    <div className="lg:col-span-5 bg-black/80 border-2 border-slate-700 flex flex-col p-3 relative">
                        <div className="text-[11px] text-slate-300 flex justify-between items-center mb-2">
                            <span>TAP LANES ON THE LINE</span>
                            <span className="text-cyan-300 font-bold">Keys: A · S · J · K or Space</span>
                        </div>

                        <div className="flex-1 grid grid-cols-4 gap-2 relative bg-slate-950/90 border border-slate-800 p-2 overflow-hidden min-h-[240px]">
                            {/* Strike Target Line */}
                            <div className="absolute left-0 right-0 bottom-[16%] h-2.5 bg-white/20 border-y border-amber-400/70 pointer-events-none z-10" />

                            {[0, 1, 2, 3].map(laneIdx => (
                                <div key={laneIdx} className="relative bg-slate-900/70 border-x border-slate-800/80 h-full overflow-hidden">
                                    {notes
                                        .filter(n => n.lane === laneIdx && !n.hit)
                                        .map(n => (
                                            <div
                                                key={n.id}
                                                className={`absolute left-1.5 right-1.5 h-5 rounded-sm border-2 transition-opacity ${
                                                    n.missed
                                                        ? 'bg-rose-800/60 border-rose-500 opacity-40'
                                                        : 'bg-amber-400 border-white shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                                                }`}
                                                style={{ top: `${n.progress}%`, transform: 'translateY(-50%)' }}
                                            />
                                        ))}
                                </div>
                            ))}
                        </div>

                        {/* Interactive Touch/Click Pads */}
                        <div className="grid grid-cols-4 gap-2 mt-2.5">
                            {laneLabels.map((pad, idx) => (
                                <button
                                    key={pad.name}
                                    type="button"
                                    onClick={() => triggerLaneHit(idx)}
                                    className={`py-3 border-2 font-black text-xs transition-transform active:scale-95 cursor-pointer flex flex-col items-center ${pad.accent} ${activeLanes[idx] ? 'scale-95 brightness-125' : ''}`}
                                >
                                    <span className="text-[10px] opacity-80">[{pad.key}]</span>
                                    <span>{pad.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- PHASE 3 & 5: STUDENT ARRANGEMENT & DRUMLINE CADENCE SCENARIO ---
    if ((phase === 'SCENARIO_1' || phase === 'SCENARIO_2') && activeScenario) {
        const isDrumScenario = activeScenario.kind === 'CADENCE';
        return (
            <div className="h-full bg-slate-950 text-white font-mono relative overflow-hidden flex flex-col">
                {renderBandRoom()}
                <div className="absolute inset-0 bg-slate-950/82 backdrop-blur-[2px]" />

                <div className="relative z-10 flex-1 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
                    <div className="w-full max-w-4xl bg-slate-900 border-2 border-cyan-400/80 shadow-2xl p-5 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3 mb-4">
                            <div>
                                <div className="text-[11px] font-bold text-cyan-300 uppercase tracking-widest">
                                    {activeScenario.focusLabel}
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-black text-white">
                                    {activeScenario.studentName} Steps Forward
                                </h2>
                                <div className="text-xs text-slate-400">{activeScenario.studentRole}</div>
                            </div>
                            <div className="text-xs font-mono bg-slate-950 border border-slate-700 px-3 py-1.5 text-amber-300 tabular-nums">
                                Pitch: {activeScenario.proposedTrack.title} · {activeScenario.proposedTrack.bpm} BPM
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center mb-5">
                            {/* Student & Section Visual Showcase */}
                            <div className="md:col-span-5 bg-slate-950 border border-slate-700 p-4 flex flex-col items-center justify-center min-h-[210px] relative">
                                <div className="flex items-end justify-center gap-3">
                                    <BandMemberVisual
                                        instrument={activeScenario.instrument}
                                        uniform={activeScenario.instrument === InstrumentType.MAJORETTE ? majoretteUniform : activeScenario.instrument === InstrumentType.GUARD ? guardUniform : uniform}
                                        appearance={activeScenario.appearance}
                                        isPlaying={isAuditioningScenario}
                                        scale={1.05}
                                        instrumentConfig={isDrumScenario ? gameState.instrumentDesigns?.percussion : gameState.instrumentDesigns?.brass}
                                        bandIdentity={gameState.identity}
                                    />
                                    {isDrumScenario && (
                                        <BandMemberVisual
                                            instrument={InstrumentType.BASS}
                                            uniform={uniform}
                                            appearance={getRandomAppearance()}
                                            isPlaying={isAuditioningScenario}
                                            scale={0.95}
                                            instrumentConfig={gameState.instrumentDesigns?.percussion}
                                            bandIdentity={gameState.identity}
                                        />
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleToggleAuditionScenario}
                                    className={`mt-4 w-full py-2.5 px-4 font-black text-xs border-2 transition-colors cursor-pointer ${
                                        isAuditioningScenario
                                            ? 'bg-rose-600 hover:bg-rose-500 border-rose-300 text-white'
                                            : 'bg-amber-500 hover:bg-amber-400 border-amber-200 text-black'
                                    }`}
                                >
                                    {isAuditioningScenario ? '⏹ STOP LIVE PREVIEW' : `▶ HEAR "${activeScenario.proposedTrack.title.toUpperCase()}" LIVE`}
                                </button>
                            </div>

                            {/* Speech Bubble + Choices */}
                            <div className="md:col-span-7 flex flex-col justify-between gap-4">
                                <div className="bg-slate-800/90 border border-slate-600 p-4 text-sm text-slate-100 leading-relaxed">
                                    {activeScenario.pitchLine}
                                </div>

                                {!chosenOutcomeNote ? (
                                    <div className="space-y-2.5">
                                        {activeScenario.choices.map(choice => (
                                            <button
                                                key={choice.id}
                                                type="button"
                                                onClick={() => handleSelectScenarioChoice(choice)}
                                                className="w-full text-left bg-slate-950 hover:bg-slate-800 border border-slate-600 hover:border-cyan-400 p-3 transition-colors cursor-pointer"
                                            >
                                                <div className="font-bold text-sm text-white">{choice.label}</div>
                                                <div className="text-[11px] text-emerald-300 mt-0.5">{choice.detail}</div>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-emerald-950/60 border-2 border-emerald-400 p-4 space-y-4">
                                        <div className="text-sm text-emerald-100 font-semibold">{chosenOutcomeNote}</div>
                                        <Button onClick={handleContinueFromScenario} className="w-full py-3 bg-emerald-600 hover:bg-emerald-500">
                                            {phase === 'SCENARIO_1' ? 'NEXT: DRUMLINE CADENCE BLOCK →' : 'FINISH REHEARSAL MONTAGE →'}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- PHASE 6: RESULTS SUMMARY ---
    return (
        <div className="h-full bg-slate-950 text-white flex flex-col items-center justify-center font-mono relative overflow-hidden p-4">
            {renderBandRoom()}
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

            <div className="relative z-10 w-full max-w-2xl p-6 sm:p-8 border-2 border-emerald-500 bg-slate-900 shadow-2xl">
                <div className="text-xs font-bold text-emerald-400 uppercase tracking-widest text-center">Montage Complete</div>
                <h1 className="text-3xl sm:text-4xl text-white mt-1 mb-5 font-pixel text-center">REHEARSAL REPORT</h1>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 tabular-nums text-center">
                    <div className="bg-black/70 p-3 border border-slate-700">
                        <div className="text-[10px] text-slate-400">OVERALL SKILL</div>
                        <div className="text-xl font-black text-emerald-400">+{baseSkillGain}</div>
                    </div>
                    <div className="bg-black/70 p-3 border border-slate-700">
                        <div className="text-[10px] text-slate-400">ACCURACY</div>
                        <div className="text-xl font-black text-cyan-300">{accuracyPct}%</div>
                    </div>
                    <div className="bg-black/70 p-3 border border-slate-700">
                        <div className="text-[10px] text-slate-400">BEST COMBO</div>
                        <div className="text-xl font-black text-amber-300">{maxCombo}x</div>
                    </div>
                    <div className="bg-black/70 p-3 border border-slate-700">
                        <div className="text-[10px] text-slate-400">ENERGY</div>
                        <div className="text-xl font-black text-rose-400">-{finalEnergyCost}</div>
                    </div>
                </div>

                {/* Section Breakdown */}
                <div className="bg-black/60 border border-slate-700 p-3.5 mb-5 flex flex-wrap justify-between gap-3 text-xs tabular-nums">
                    <span>Brass Focus: <strong className="text-amber-300">+{specificBonuses.brass}</strong></span>
                    <span>Battery Focus: <strong className="text-cyan-300">+{specificBonuses.percussion}</strong></span>
                    <span>Guard &amp; Aux: <strong className="text-pink-300">+{specificBonuses.guard}</strong></span>
                    {scenarioStats.fans > 0 && (
                        <span>Buzz / Fans: <strong className="text-emerald-300">+{scenarioStats.fans}</strong></span>
                    )}
                </div>

                {/* Student Tracks Added */}
                {approvedTracks.length > 0 && (
                    <div className="bg-emerald-950/40 border border-emerald-500/60 p-3.5 mb-6">
                        <div className="text-xs font-bold text-emerald-300 uppercase mb-2">
                            Added to Playable Music Library ({approvedTracks.length})
                        </div>
                        <div className="space-y-1.5">
                            {approvedTracks.map(t => (
                                <div key={t.id} className="flex items-center justify-between text-xs bg-black/50 px-3 py-1.5 border border-emerald-500/30">
                                    <span className="font-bold text-white">{t.title}</span>
                                    <span className="text-emerald-300 font-mono">{t.category} · {t.bpm} BPM</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <Button
                    onClick={() => {
                        soundManager.setFocusedSection(null);
                        soundManager.stopSequence();
                        soundManager.resumeBGMAfterPlayback();
                        onComplete(baseSkillGain, finalEnergyCost, specificBonuses, {
                            newTracks: approvedTracks,
                            fansGain: scenarioStats.fans,
                            chemistryGain: scenarioStats.chemistry + (accuracyPct >= 75 ? 4 : 2),
                            accuracy: accuracyPct,
                        });
                    }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 font-black"
                >
                    RETURN TO HUB
                </Button>
            </div>
        </div>
    );
};
