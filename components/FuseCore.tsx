import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GameState, SequencerTrack, MusicTrack, SongCategory } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { Midi } from '@tonejs/midi';

interface FuseCoreProps {
    gameState: GameState;
    onClose: () => void;
    onSaveTrack: (track: MusicTrack) => void;
    onDeleteTrack?: (trackId: string) => void;
}

const AVAILABLE_INSTRUMENTS = [
    'kick', 'snare', 'hat', 'bass', 'melody', 'quints', 'tonal bass'
];

export const FuseCore: React.FC<FuseCoreProps> = ({ gameState, onClose, onSaveTrack, onDeleteTrack }) => {
    const [measures, setMeasures] = useState(1);
    const [resolution, setResolution] = useState<1 | 2 | 4 | 8 | 16>(16);
    const totalSteps = measures * (+resolution); // wait, if resolution is 16, means 16 steps per measure

    const [seqGrid, setSeqGrid] = useState<SequencerTrack[]>([
        { instrument: 'Snare', notes: Array(16).fill(0) },
        { instrument: 'Quads/Quints', notes: Array(16).fill(0) },
        { instrument: 'Bass Drum', notes: Array(16).fill(0) },
        { instrument: 'Cymbals', notes: Array(16).fill(0) },
        { instrument: 'Trumpet', notes: Array(16).fill(0) }
    ]);

    const [bpm, setBpm] = useState(128);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [trackName, setTrackName] = useState("New Sequence");
    const [selectedCategory, setSelectedCategory] = useState<SongCategory>('HYPE');
    const [chantLyrics, setChantLyrics] = useState("");
    const [showImport, setShowImport] = useState(false);
    const [showAddTrack, setShowAddTrack] = useState(false);
    const [newTrackInst, setNewTrackInst] = useState("Trumpet");
    const [activeTrackIndex, setActiveTrackIndex] = useState<number | null>(0);
    const [pendingImport, setPendingImport] = useState<{file: File, dataUrl: string} | null>(null);
    const [pendingDelete, setPendingDelete] = useState<string | null>(null);
    const [importTitle, setImportTitle] = useState("");

    const handleDeleteTrack = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setPendingDelete(id);
    };

    const confirmDelete = () => {
        if (!pendingDelete) return;
        if (onDeleteTrack) {
            onDeleteTrack(pendingDelete);
        }
        setPendingDelete(null);
    };
    const [importCategory, setImportCategory] = useState<SongCategory>('SHOW');
    const seqInterval = useRef<any>(null);
    const midiInputRef = useRef<HTMLInputElement>(null);

    // UI Customization State
    const [uiTheme, setUiTheme] = useState<'dark' | 'light' | 'neo' | 'amoled'>('dark');
    const [bannerColor1, setBannerColor1] = useState('#222222');
    const [bannerColor2, setBannerColor2] = useState('#000000');
    const [logo, setLogo] = useState('🥁');
    const [isLooping, setIsLooping] = useState(true);

    const [selectedTool, setSelectedTool] = useState<'DRAW' | 'PITCH_UP' | 'PITCH_DOWN' | 'LENGTHEN' | 'ARTICULATION' | 'DYNAMICS' | 'ORNAMENT'>('DRAW');
    const [selectedArticulation, setSelectedArticulation] = useState<'none' | 'accent' | 'staccato' | 'tremolo' | 'marcato'>('accent');
    const [selectedDynamics, setSelectedDynamics] = useState('mf');
    const [selectedOrnament, setSelectedOrnament] = useState('none');
    const [selectedPitch, setSelectedPitch] = useState(60); // Default middle C
    const [selectedDuration, setSelectedDuration] = useState(1); // Default sixteenth note (1 tick)
    const [showOnboarding, setShowOnboarding] = useState(() => {
        try {
            return localStorage.getItem('MF_FUSE_ONBOARDING_SEEN') !== 'true';
        } catch {
            return false;
        }
    });
    const [fuseToast, setFuseToast] = useState<string | null>(null);

    const showFuseToast = (msg: string) => {
        setFuseToast(msg);
        setTimeout(() => setFuseToast(prev => (prev === msg ? null : prev)), 3500);
    };

    const handleDismissOnboarding = () => {
        setShowOnboarding(false);
        try {
            localStorage.setItem('MF_FUSE_ONBOARDING_SEEN', 'true');
        } catch {
            // ignore storage errors
        }
    };

    const getNoteName = (pitch: number, instrument: string) => {
        const inst = (instrument || '').toLowerCase();
        if (['snare', 'kick', 'bass drum', 'concert bass', 'drop bass', 'hat', 'cymbals', 'quints', 'quads/quints', 'tonal bass'].includes(inst) || inst.includes('tenor')) {
            if (inst === 'snare') {
                if (pitch === 1) return 'Hit';
                if (pitch === 2) return 'Rim';
                if (pitch === 3) return 'Click';
            }
            if (inst === 'cymbals' || inst === 'hat') {
                if (pitch === 1) return 'Crash';
                if (pitch === 2) return 'Choke';
                if (pitch === 3) return 'Ride';
                if (pitch >= 4) return 'Hat';
            }
            if (inst === 'quints' || inst === 'quads/quints') {
                if (pitch === 1) return 'D1';
                if (pitch === 2) return 'D2';
                if (pitch === 3) return 'D3';
                if (pitch === 4) return 'D4';
                if (pitch === 5) return 'S';
                if (pitch >= 6) return 'S2';
            }
            if (inst === 'tonal bass') {
                return `B${Math.min(8, Math.max(1, pitch))}`;
            }
            return ''; // Hide number for single pitch drums like kick, tenor tom 
        }
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const octave = Math.floor(pitch / 12) - 1;
        const name = notes[pitch % 12];
        return `${name}${octave}`;
    };

    const seqGridRef = useRef(seqGrid);
    useEffect(() => {
        seqGridRef.current = seqGrid;
        if (isPlaying && selectedCategory !== 'CHANT') {
            soundManager.updateSequenceData(
                seqGrid.map(t => ({ ...t, notes: t.notes.slice(0, totalSteps) })),
                bpm,
                isLooping
            );
        }
    }, [seqGrid, totalSteps, bpm, isLooping, isPlaying, selectedCategory]);

    useEffect(() => {
        soundManager.pauseBGMForPlayback();
        return () => {
            soundManager.stopSequence(false);
            soundManager.resumeBGMAfterPlayback();
        };
    }, []);

    // Sequence Playback Logic
    useEffect(() => {
        if (isPlaying && selectedCategory !== 'CHANT') {
            soundManager.startSequence(
                seqGridRef.current.map(t => ({ ...t, notes: t.notes.slice(0, totalSteps) })),
                bpm,
                isLooping,
                () => {
                    setIsPlaying(false);
                    setCurrentStep(0);
                }
            );
            seqInterval.current = setInterval(() => {
                const st = soundManager.getSequencerSectionState();
                if (st.isPlaying) {
                    setCurrentStep(st.currentStep % Math.max(1, totalSteps));
                }
            }, 35);
        } else {
            if (seqInterval.current) clearInterval(seqInterval.current);
            soundManager.stopSequence(false);
            setCurrentStep(0);
            if (selectedCategory !== 'CHANT') setIsPlaying(false);
        }
        return () => {
            if (seqInterval.current) clearInterval(seqInterval.current);
            soundManager.stopSequence(false);
        };
    }, [isPlaying, bpm, totalSteps, selectedCategory, isLooping]);

    // Handle measures change expanding/shrinking grid
    useEffect(() => {
        const requiredSteps = measures * 16; // Fix this at 16 steps per measure
        setSeqGrid(prev => prev.map(track => {
            const newNotes = [...track.notes];
            while (newNotes.length < requiredSteps) {
                newNotes.push(0);
            }
            return { ...track, notes: newNotes.slice(0, requiredSteps) };
        }));
    }, [measures]);

    const isTonal = (instrument: string) => {
        const i = (instrument || '').toLowerCase();
        return !['snare', 'kick', 'bass drum', 'concert bass', 'drop bass', 'hat', 'cymbals', 'quints', 'quads/quints', 'tonal bass'].includes(i) && !i.includes('tenor');
    };

    const getTonalMax = (instrument: string) => {
        const i = (instrument || '').toLowerCase();
        if (i === 'quints' || i === 'quads/quints') return 6;
        if (i === 'tonal bass') return 8;
        return 127; // Midi max
    };

    const interactWithNote = (tIdx: number, nIdx: number) => {
        const newGrid = [...seqGrid];
        const currentVal = newGrid[tIdx].notes[nIdx];
        const trackInst = newGrid[tIdx].instrument;
        
        if (selectedTool === 'DRAW') {
            if (currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
                newGrid[tIdx].notes[nIdx] = 0;
            } else {
                let noteValue = selectedPitch;
                const i = (trackInst || '').toLowerCase();
                if (i === 'quints' || i === 'quads/quints' || i === 'tonal bass') {
                    noteValue = Math.min(getTonalMax(trackInst), Math.max(1, selectedPitch)); 
                } else if (i === 'snare') {
                    noteValue = Math.min(3, Math.max(1, selectedPitch)); // 1=hit, 2=rim, 3=click
                } else if (i === 'cymbals' || i === 'hat') {
                    noteValue = Math.min(4, Math.max(1, selectedPitch)); // 1=crash, 2=choke, 3=ride, 4=hat
                } else if (!isTonal(trackInst)) {
                    noteValue = 1; // Fixed pitch drums just send 1 always
                } else {
                    noteValue = Math.max(1, selectedPitch);
                }
                newGrid[tIdx].notes[nIdx] = { pitch: noteValue, duration: selectedDuration };
            }
        } else if (selectedTool === 'PITCH_UP' && currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
            const curPitch = typeof currentVal === 'object' ? currentVal.pitch : currentVal;
            const curDur = typeof currentVal === 'object' ? (currentVal.duration || 1) : 1;
            let maxP = getTonalMax(trackInst);
            const i = (trackInst || '').toLowerCase();
            if (i === 'snare') maxP = 3;
            else if (i === 'cymbals' || i === 'hat') maxP = 4;
            else if (!isTonal(trackInst) && !['quints', 'quads/quints', 'tonal bass'].includes(i)) maxP = 1;
            newGrid[tIdx].notes[nIdx] = { pitch: Math.min(maxP, curPitch + 1), duration: curDur };
        } else if (selectedTool === 'PITCH_DOWN' && currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
            const curPitch = typeof currentVal === 'object' ? currentVal.pitch : currentVal;
            const curDur = typeof currentVal === 'object' ? (currentVal.duration || 1) : 1;
            const i = (trackInst || '').toLowerCase();
            if (!isTonal(trackInst) && !['snare', 'cymbals', 'hat', 'quints', 'quads/quints', 'tonal bass'].includes(i)) {
                newGrid[tIdx].notes[nIdx] = { pitch: 1, duration: curDur };
            } else {
                newGrid[tIdx].notes[nIdx] = { pitch: Math.max(1, curPitch - 1), duration: curDur };
            }
        } else if (selectedTool === 'ARTICULATION' && currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
            const curPitch = typeof currentVal === 'object' ? currentVal.pitch : currentVal;
            const curDur = typeof currentVal === 'object' ? (currentVal.duration || 1) : 1;
            const curDyn = typeof currentVal === 'object' ? currentVal.dynamics : undefined;
            const curOrn = typeof currentVal === 'object' ? (currentVal.ornaments || []) : [];
            const curArt = typeof currentVal === 'object' ? (currentVal.articulations || (currentVal.articulation && currentVal.articulation !== 'none' ? [currentVal.articulation] : [])) : [];
            
            if (selectedArticulation === 'none') {
                newGrid[tIdx].notes[nIdx] = { pitch: curPitch, duration: curDur, dynamics: curDyn, ornaments: curOrn, articulations: [] };
            } else {
                let newArt = [...curArt];
                if (selectedArticulation === 'tremolo') {
                    if (newArt.filter(a => a === 'tremolo').length < 3) {
                        newArt.push('tremolo');
                    }
                } else {
                    if (!newArt.includes(selectedArticulation)) {
                        newArt.push(selectedArticulation);
                    }
                }
                newGrid[tIdx].notes[nIdx] = { pitch: curPitch, duration: curDur, dynamics: curDyn, ornaments: curOrn, articulations: newArt };
            }
        } else if (selectedTool === 'DYNAMICS' && currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
            const curPitch = typeof currentVal === 'object' ? currentVal.pitch : currentVal;
            const curDur = typeof currentVal === 'object' ? (currentVal.duration || 1) : 1;
            const curArt = typeof currentVal === 'object' ? (currentVal.articulations || (currentVal.articulation && currentVal.articulation !== 'none' ? [currentVal.articulation] : [])) : [];
            const curOrn = typeof currentVal === 'object' ? (currentVal.ornaments || []) : [];
            newGrid[tIdx].notes[nIdx] = { pitch: curPitch, duration: curDur, articulations: curArt, ornaments: curOrn, dynamics: selectedDynamics };
        } else if (selectedTool === 'ORNAMENT' && currentVal && (typeof currentVal === 'object' ? currentVal.pitch > 0 : currentVal > 0)) {
            const curPitch = typeof currentVal === 'object' ? currentVal.pitch : currentVal;
            const curDur = typeof currentVal === 'object' ? (currentVal.duration || 1) : 1;
            const curArt = typeof currentVal === 'object' ? (currentVal.articulations || (currentVal.articulation && currentVal.articulation !== 'none' ? [currentVal.articulation] : [])) : [];
            const curDyn = typeof currentVal === 'object' ? currentVal.dynamics : undefined;
            const curOrn = typeof currentVal === 'object' ? (currentVal.ornaments || []) : [];
            
            if (selectedOrnament === 'none') {
                newGrid[tIdx].notes[nIdx] = { pitch: curPitch, duration: curDur, articulations: curArt, dynamics: curDyn, ornaments: [] };
            } else {
                let newOrn = [...curOrn];
                if (selectedOrnament === 'tremolo') {
                    if (newOrn.filter(a => a === 'tremolo').length < 3) {
                        newOrn.push('tremolo');
                    }
                } else {
                    if (!newOrn.includes(selectedOrnament)) {
                        newOrn.push(selectedOrnament);
                    }
                }
                newGrid[tIdx].notes[nIdx] = { pitch: curPitch, duration: curDur, articulations: curArt, dynamics: curDyn, ornaments: newOrn };
            }
        }
        
        setSeqGrid(newGrid);
    };

    const handleSave = () => {
        if (!trackName.trim()) { showFuseToast("Enter a Project Name."); return; }
        if (selectedCategory === 'CHANT' && !chantLyrics.trim()) { showFuseToast("Enter lyrics."); return; }
        
        const newTrack: MusicTrack = {
            id: `fuse-${Date.now()}`,
            title: trackName,
            artist: gameState.director.name,
            bpm: bpm,
            duration: selectedCategory === 'CHANT' ? '0:10' : `${Math.floor((totalSteps/16)*8)}s`,
            isCustom: true,
            category: selectedCategory,
            sequence: selectedCategory === 'CHANT' ? undefined : seqGrid.map(t => ({...t, notes: t.notes.slice(0, totalSteps)})),
            lyrics: selectedCategory === 'CHANT' ? chantLyrics : undefined,
            loopToggle: isLooping
        };
        onSaveTrack(newTrack);
        showFuseToast(`"${trackName}" ready for field use!`);
    };

    const confirmImport = () => {
        if (!pendingImport) return;
        const newTrack: MusicTrack = {
            id: `custom-audio-${Date.now()}`,
            title: importTitle || "Untitled",
            artist: gameState.director.name,
            bpm: 120,
            duration: "Audio File",
            isCustom: true,
            category: importCategory,
            audioUrl: pendingImport.dataUrl
        };
        onSaveTrack(newTrack);
        setPendingImport(null);
        setShowImport(false);
    };

    const handleImport = (track: MusicTrack) => {
        setTrackName(track.title);
        setBpm(track.bpm);
        setSelectedCategory(track.category);
        
        if (track.category === 'CHANT') {
            setChantLyrics(track.lyrics || "");
        } else if (track.sequence) {
            const importedSteps = track.sequence[0].notes.length;
            setMeasures(Math.max(1, Math.floor(importedSteps / 16)));
            setSeqGrid(track.sequence);
        }
        setShowImport(false);
    };

    const handleMidiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            try {
                const arrayBuffer = await file.arrayBuffer();
                const midi = new Midi(arrayBuffer);
                const firstDuration = midi.duration || 10;
                
                // Assuming 4/4 time and 120 bpm (or derived from midi)
                const bpm = midi.header.tempos.length > 0 ? Math.round(midi.header.tempos[0].bpm) : 120;
                setBpm(bpm);
                
                const secondsPerBeat = 60 / bpm;
                const secondsPerMeasure = secondsPerBeat * 4;
                const numMeasures = Math.max(1, Math.ceil(firstDuration / secondsPerMeasure));
                const totalMidiSteps = numMeasures * 16;
                setMeasures(numMeasures);
                
                const newSeqGrid: SequencerTrack[] = [];
                const secondsPerStep = secondsPerMeasure / 16;
                
                const mapInstrument = (name: string, isPercussion: boolean) => {
                    const lowerName = (name || '').toLowerCase();
                    if (isPercussion) {
                        if (lowerName.includes('snare')) return 'SNARE';
                        if (lowerName.includes('cymbal') || lowerName.includes('hi-hat') || lowerName.includes('hat')) return 'CYMBALS';
                        if (lowerName.includes('tom')) return 'QUINTS';
                        if (lowerName.includes('kick') || lowerName.includes('bass drum')) return 'KICK';
                        return 'SNARE'; // Default percussion
                    }
                    if (lowerName.includes('trumpet') || lowerName.includes('horn') || lowerName.includes('brass')) return 'TRUMPET';
                    if (lowerName.includes('trombone')) return 'TROMBONE';
                    if (lowerName.includes('tuba') || lowerName.includes('bass')) return 'TUBA';
                    if (lowerName.includes('mello') || lowerName.includes('french')) return 'MELLOPHONE';
                    if (lowerName.includes('baritone') || lowerName.includes('euphonium')) return 'BARITONE';
                    if (lowerName.includes('flute') || lowerName.includes('piccolo')) return 'FLUTE';
                    if (lowerName.includes('clarinet')) return 'CLARINET';
                    if (lowerName.includes('sax')) return 'SAXOPHONE';
                    if (lowerName.includes('whistle')) return 'WHISTLE';
                    return 'SYNTH'; // Fallback for melodic instruments
                };

                midi.tracks.forEach((track) => {
                    if (track.notes.length > 0) {
                        const instrumentName: string = mapInstrument(track.instrument.name, track.instrument.percussion);
                        const notes: any[] = Array(totalMidiSteps).fill(0);

                        track.notes.forEach(note => {
                            const exactStep = Math.max(0, note.time / secondsPerStep);
                            const stepIndex = Math.floor(exactStep);
                            if (stepIndex >= totalMidiSteps) return;

                            const rawOffset = Number((exactStep - stepIndex).toFixed(3));
                            const durSteps = Math.max(1, Math.round((note.duration || secondsPerStep) / secondsPerStep));

                            let mappedPitch = note.midi;
                            if (track.instrument.percussion) {
                                if (instrumentName === 'SNARE' || instrumentName === 'KICK' || instrumentName === 'CYMBALS') mappedPitch = 1;
                                else if (instrumentName === 'QUINTS') mappedPitch = Math.max(1, (note.midi % 6) + 1);
                                else if (instrumentName === 'TONAL BASS') mappedPitch = Math.max(1, (note.midi % 8) + 1);
                                else mappedPitch = 1;
                            }

                            const existing = notes[stepIndex];
                            if (!existing || existing === 0) {
                                if (durSteps > 1 || rawOffset > 0.02) {
                                    notes[stepIndex] = {
                                        pitch: mappedPitch,
                                        duration: durSteps,
                                        subEvents: [{ p: mappedPitch, d: durSteps, o: rawOffset > 0.02 ? rawOffset : undefined }]
                                    };
                                } else {
                                    notes[stepIndex] = mappedPitch;
                                }
                            } else if (typeof existing === 'number') {
                                notes[stepIndex] = {
                                    pitch: existing,
                                    duration: durSteps,
                                    subEvents: [
                                        { p: existing, d: 1 },
                                        { p: mappedPitch, d: durSteps, o: rawOffset > 0.02 ? rawOffset : undefined }
                                    ]
                                };
                            } else if (typeof existing === 'object') {
                                const subEvents = Array.isArray(existing.subEvents)
                                    ? [...existing.subEvents]
                                    : [{ p: existing.pitch, d: existing.duration || 1 }];
                                subEvents.push({ p: mappedPitch, d: durSteps, o: rawOffset > 0.02 ? rawOffset : undefined });
                                notes[stepIndex] = {
                                    ...existing,
                                    duration: Math.max(existing.duration || 1, durSteps),
                                    subEvents
                                };
                            }
                        });
                        newSeqGrid.push({
                            instrument: instrumentName,
                            notes
                        });
                    }
                });
                
                if (newSeqGrid.length > 0) {
                    setSeqGrid(newSeqGrid);
                    setTrackName(file.name.replace(/\.[^/.]+$/, ""));
                    showFuseToast(`Imported ${newSeqGrid.length} tracks from MIDI!`);
                } else {
                    showFuseToast("No notes found in MIDI file.");
                }
            } catch (err) {
                console.error("Failed to parse MIDI", err);
                showFuseToast("Failed to read MIDI file.");
            }
        }
        if (midiInputRef.current) midiInputRef.current.value = "";
    };

    const applyDAWPreset = (type: string) => {
        const newGrid = seqGrid.map(t => ({ ...t, notes: Array(totalSteps).fill(0) }));
        for(let m=0; m < measures; m++) {
            const offset = m * 16;
            if (type === 'HYPE_BASIC') {
                for(let i=0; i<16; i+=4) if(newGrid[0]) newGrid[0].notes[offset + i] = 1; // Kick
                if(newGrid[1]) { newGrid[1].notes[offset + 4] = 1; newGrid[1].notes[offset + 12] = 1; } // Snare
                for(let i=0; i<16; i+=2) if(newGrid[2]) newGrid[2].notes[offset + i] = 1; // Hat
            } else if (type === 'CADENCE_HEAVY') {
                for(let i=0; i<16; i++) if(newGrid[1]) newGrid[1].notes[offset + i] = Math.random() > 0.4 ? 1 : 0; // Random snare roll
                for(let i=0; i<16; i+=8) if(newGrid[0]) newGrid[0].notes[offset + i] = 1;
            } else if (type === 'MELODIC_GLIDE') {
                [0, 2, 4, 7, 9].forEach((n, idx) => {
                    const melIdx = newGrid.findIndex(g => g.instrument.toLowerCase() === 'melody' || g.instrument.toLowerCase() === 'trumpet');
                    const bassIdx = newGrid.findIndex(g => g.instrument.toLowerCase() === 'bass' || g.instrument.toLowerCase() === 'tuba');
                    if (melIdx >= 0) newGrid[melIdx].notes[offset + (idx * 2)] = 60 + n;
                    if (bassIdx >= 0) newGrid[bassIdx].notes[offset + (idx * 2)] = 36 + n;
                });
            }
        }
        setSeqGrid(newGrid);
    };

    const availableInstruments = useMemo(() => {
        let insts = Array.from(new Set(gameState.members.map(m => m.instrument)));
        insts = insts.filter(i => i !== 'Drum Major Mace');
        if (!insts.includes('Whistle' as any)) { // Cast to any to avoid type complaints if Whistle isn't in Enum
            insts.push('Whistle' as any);
        }
        return insts;
    }, [gameState.members]);

    const addTrack = () => {
        setNewTrackInst(availableInstruments[0] || 'Snare');
        setShowAddTrack(true);
    };

    const confirmAddTrack = () => {
        if (newTrackInst) {
            setSeqGrid([...seqGrid, { instrument: newTrackInst, notes: Array(totalSteps).fill(0) }]);
        }
        setShowAddTrack(false);
    };

    return (
        <div className={`w-full h-full flex flex-col font-sans relative ${
             uiTheme === 'light' ? 'bg-gray-100 text-gray-900' :
             uiTheme === 'neo' ? 'bg-gradient-to-br from-indigo-900 to-purple-900 text-white' :
             uiTheme === 'amoled' ? 'bg-black text-white' :
             'bg-[#111] text-gray-300'
        }`}>
            {pendingImport && (
                <div className="absolute inset-0 z-[200] bg-black/90 flex items-center justify-center p-8">
                    <div className="bg-gray-900 border-2 border-orange-500 p-6 w-full max-w-md shadow-2xl">
                        <h3 className="text-xl font-black text-orange-400 mb-4 uppercase tracking-widest">Import Audio File</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Track Title</label>
                                <input 
                                    type="text" 
                                    value={importTitle}
                                    onChange={(e) => setImportTitle(e.target.value)}
                                    className="w-full bg-black border border-gray-700 text-white p-2 text-sm focus:border-orange-500 outline-none"
                                />
                            </div>
                            <div className="flex gap-4 pt-4">
                                <Button onClick={() => setPendingImport(null)} variant="secondary" className="flex-1">CANCEL</Button>
                                <Button onClick={confirmImport} className="flex-1 bg-orange-600 hover:bg-orange-500 text-black border-orange-400">SAVE TRACK</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {showImport && (
                <div className="absolute inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-12">
                    <h3 className="text-3xl font-black text-white mb-8 uppercase tracking-tighter italic">LOAD PROJECT DATA</h3>
                    <div className="w-full max-w-2xl bg-gray-900 border-2 border-blue-900 max-h-96 overflow-y-auto mb-8 shadow-2xl rounded">
                        {gameState.musicLibrary?.filter(t => t.sequence || t.category === 'CHANT').map(t => (
                            <div key={t.id} onClick={() => handleImport(t)} className="p-5 hover:bg-blue-900/20 cursor-pointer border-b border-gray-800 flex justify-between items-center group transition-all">
                                <span className="font-black text-white">{t.title}</span>
                                {t.isCustom && (
                                    <button onClick={(e) => handleDeleteTrack(t.id, e)} className="text-xs bg-red-900 text-red-200 px-3 py-1 rounded hover:bg-red-700 transition-colors opacity-0 group-hover:opacity-100 uppercase tracking-widest font-black">
                                        Delete
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-4 w-full max-w-2xl">
                        <Button onClick={() => setShowImport(false)} variant="secondary" className="flex-1">ABORT</Button>
                    </div>

                    {pendingDelete && (
                        <div className="absolute inset-0 z-[120] bg-black/80 flex items-center justify-center p-8 backdrop-blur-md">
                            <div className="bg-[#111] border-2 border-red-500 p-8 max-w-sm w-full rounded-sm shadow-[0_0_50px_rgba(239,68,68,0.2)]">
                                <h3 className="text-2xl font-black text-red-500 mb-4 uppercase text-center">Delete Track?</h3>
                                <p className="text-gray-400 text-sm text-center mb-8">Are you sure you want to delete this track? This cannot be undone.</p>
                                <div className="flex gap-4">
                                    <Button onClick={() => setPendingDelete(null)} variant="secondary" className="flex-1">CANCEL</Button>
                                    <Button onClick={confirmDelete} className="flex-1 bg-red-600 hover:bg-red-500 border-red-400 text-white">DELETE</Button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {showAddTrack && (
                <div className="absolute inset-0 z-[110] bg-black/90 flex flex-col items-center justify-center p-12 backdrop-blur-sm">
                    <div className="w-full max-w-md bg-[#111] border border-gray-800 shadow-2xl rounded-sm p-6 flex flex-col gap-6">
                        <div className="flex items-center gap-3 border-b border-gray-800 pb-4">
                            <div className="w-3 h-3 bg-green-500 rounded-sm"></div>
                            <h3 className="text-xl font-black text-white uppercase tracking-tight">Add Instrument Track</h3>
                        </div>
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-[10px] font-black uppercase text-gray-500 tracking-wider">Select Instrument</label>
                            <select 
                                value={newTrackInst} 
                                onChange={(e) => setNewTrackInst(e.target.value)} 
                                className="bg-black border border-[#333] text-white px-4 py-3 text-sm font-bold outline-none focus:border-green-500 transition-colors w-full rounded-sm"
                            >
                                {availableInstruments.map(inst => (
                                    <option key={inst} value={inst}>{inst}</option>
                                ))}
                            </select>
                            <p className="text-[9px] text-gray-500 italic mt-2">Uploading custom sound files (.wav) is currently disabled on web. We map imported MIDI files and custom sequences to our built-in synth engine!</p>
                        </div>

                        <div className="flex gap-3 pt-4">
                            <button 
                                onClick={() => setShowAddTrack(false)} 
                                className="flex-1 bg-[#1a1a1a] hover:bg-[#222] border border-[#333] text-gray-300 font-bold uppercase text-xs py-3 rounded-sm transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={confirmAddTrack} 
                                className="flex-1 bg-green-700 hover:bg-green-600 border border-green-500 text-white font-bold uppercase text-xs py-3 rounded-sm transition-colors shadow-[0_0_15px_rgba(21,128,61,0.4)]"
                            >
                                Add Track
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ONBOARDING MODAL */}
            {showOnboarding && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="bg-[#151515] border border-orange-500/50 rounded p-8 max-w-2xl text-white shadow-2xl relative">
                        <h2 className="text-3xl font-black text-orange-500 uppercase tracking-tighter mb-4">Welcome to FuseCore V3</h2>
                        <div className="space-y-4 text-sm text-gray-300 font-mono">
                            <p>This is your advanced workstation for composing original cadences and field routines.</p>
                            
                            <div className="grid grid-cols-2 gap-4 mt-6">
                                <div className="bg-black p-4 rounded border border-[#333]">
                                    <h3 className="font-bold text-white mb-2 uppercase text-xs tracking-wider text-orange-400">1. Adding Notes</h3>
                                    <p className="text-xs">Select the <strong>DRAW</strong> tool. Click on the grid to place a note. The grid is divided into 16th notes (4 cells per beat).</p>
                                </div>
                                
                                <div className="bg-black p-4 rounded border border-[#333]">
                                    <h3 className="font-bold text-white mb-2 uppercase text-xs tracking-wider text-orange-400">2. Note Length</h3>
                                    <p className="text-xs">Adjust the <strong>Dur</strong> (Duration) slider in the Draw tool to make notes longer (up to a whole note / 16 cells).</p>
                                </div>
                                
                                <div className="bg-black p-4 rounded border border-[#333]">
                                    <h3 className="font-bold text-white mb-2 uppercase text-xs tracking-wider text-orange-400">3. Articulations & Tremolo</h3>
                                    <p className="text-xs">Use the <strong>ARTIC</strong> tool to add accents, staccatos, and tremolo slashes. Each tremolo slash divides the note's duration in half (1 slash = 2 hits, 2 slashes = 4 hits).</p>
                                </div>
                                
                                <div className="bg-black p-4 rounded border border-[#333]">
                                    <h3 className="font-bold text-white mb-2 uppercase text-xs tracking-wider text-orange-400">4. Dynamics & Ornaments</h3>
                                    <p className="text-xs">Use <strong>DYN</strong> to set loud/soft (f, mf, p). Use <strong>ORNAMENT</strong> to add Grace notes before a hit.</p>
                                </div>
                            </div>
                            
                            <p className="mt-4 text-yellow-500 text-xs italic">Tip: You can change the Pitch of tonal instruments using the PITCH up/down tools, or by selecting a pitch from the Draw tool dropdown.</p>
                        </div>
                        
                        <div className="mt-8 flex justify-end">
                            <button 
                                onClick={handleDismissOnboarding}
                                className="bg-orange-600 hover:bg-orange-500 text-white font-black px-8 py-3 uppercase text-sm rounded shadow-[0_0_15px_rgba(234,88,12,0.4)] transition-all"
                            >
                                Let's Make Hits
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* TOP BAR / APP HEADER */}
            {fuseToast && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[120] bg-orange-950 border-2 border-orange-400 text-orange-100 px-4 py-2 text-xs font-bold shadow-2xl">
                    {fuseToast}
                </div>
            )}
            <div 
                className="h-14 flex items-center justify-between px-6 border-b border-black shadow-lg"
                style={{ background: `linear-gradient(90deg, ${bannerColor1}, ${bannerColor2})` }}
            >
                <div className="flex items-center gap-3">
                    <span className="text-3xl drop-shadow-md">{logo}</span>
                    <span className="font-black text-white tracking-tighter text-2xl uppercase drop-shadow-md">FuseCore <span className="text-white/60 not-italic ml-2 text-xs">V3.0 WORKSTATION</span></span>
                </div>
                
                <div className="flex gap-4 items-center">
                    <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded backdrop-blur border border-white/10">
                        <label className="text-[8px] text-white/70 uppercase font-bold ml-1">Theme Config</label>
                        <select value={uiTheme} onChange={(e) => setUiTheme(e.target.value as any)} className="bg-black/50 text-[10px] text-white outline-none rounded p-1 border border-white/20">
                            <option value="dark">Dark UI</option>
                            <option value="light">Light UI</option>
                            <option value="neo">Neo Gradient</option>
                            <option value="amoled">Amoled Black</option>
                        </select>
                        <select value={logo} onChange={(e) => setLogo(e.target.value)} className="bg-black/50 text-[10px] text-white outline-none rounded p-1 border border-white/20">
                            <option value="🥁">🥁 Drums</option>
                            <option value="🎺">🎺 Brass</option>
                            <option value="🐺">🐺 Wolves</option>
                            <option value="🦅">🦅 Eagles</option>
                            <option value="⚔️">⚔️ Swords</option>
                        </select>
                        <input type="color" value={bannerColor1} onChange={e => setBannerColor1(e.target.value)} className="w-6 h-6 border-none bg-transparent cursor-pointer p-0 m-0" />
                        <input type="color" value={bannerColor2} onChange={e => setBannerColor2(e.target.value)} className="w-6 h-6 border-none bg-transparent cursor-pointer p-0 m-0" />
                    </div>

                    <button onClick={onClose} className="hover:text-red-500 font-black transition-all hover:scale-110 text-xl text-white ml-2 drop-shadow-md">X</button>
                </div>
            </div>

            {/* MAIN CONTROLS */}
            <div className="bg-[#151515] p-5 flex flex-wrap gap-6 border-b border-black items-center shadow-lg z-10 sticky top-0 justify-between">
                <div className="flex items-center gap-6">
                    <div className="flex flex-col">
                        <label className="text-[9px] uppercase font-black text-gray-500 tracking-[0.2em] mb-1">PROJECT NAME</label>
                        <input 
                            value={trackName} 
                            onChange={(e) => setTrackName(e.target.value)} 
                            className="bg-black border border-[#333] text-white px-3 py-1.5 text-sm w-56 font-bold outline-none focus:border-orange-600 rounded-sm"
                        />
                    </div>
                    <div className="flex flex-col border-l border-[#333] pl-6">
                        <label className="text-[9px] uppercase font-black text-gray-500 tracking-[0.2em] mb-1">SONG ARCHETYPE</label>
                        <select 
                            value={selectedCategory} 
                            onChange={(e) => setSelectedCategory(e.target.value as SongCategory)}
                            className="bg-black border border-[#333] text-orange-500 px-3 py-1.5 text-sm w-40 font-black outline-none cursor-pointer rounded-sm"
                        >
                            <option value="HYPE">FIELD HYPE</option>
                            <option value="CADENCE">PERCUSSION CADENCE</option>
                            <option value="CALLOUT">FAN CALLOUT</option>
                            <option value="CHANT">CHANT (LYRIC)</option>
                            <option value="SHOW">SHOW STOPPER</option>
                        </select>
                    </div>
                    {selectedCategory !== 'CHANT' && (
                        <>
                            <div className="flex flex-col border-l border-[#333] pl-6">
                                <label className="text-[9px] uppercase font-black text-gray-500 tracking-[0.2em] mb-1">TEMPO</label>
                                <div className="flex">
                                    <input 
                                        type="number" 
                                        value={bpm} 
                                        onChange={(e) => setBpm(parseInt(e.target.value))} 
                                        className="bg-black border border-[#333] text-green-500 px-3 py-1.5 text-sm w-16 font-mono font-bold outline-none rounded-l-sm text-center"
                                    />
                                    <span className="bg-[#222] border-y border-r border-[#333] text-[9px] text-gray-400 font-black flex items-center px-2 rounded-r-sm">BPM</span>
                                </div>
                            </div>
                            <div className="flex flex-col border-l border-[#333] pl-6 justify-center">
                                <label className="text-[9px] uppercase font-black text-gray-500 tracking-[0.2em] mb-1">LOOP MODE</label>
                                <button 
                                    onClick={() => setIsLooping(!isLooping)}
                                    className={`px-3 py-1 text-[10px] font-bold border ${isLooping ? 'bg-green-900 border-green-500 text-green-400' : 'bg-gray-800 border-gray-600 text-gray-400'}`}
                                >
                                    {isLooping ? 'LOOP: ON' : 'LOOP: OFF'}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <div className="flex gap-3 bg-[#0a0a0a] p-2 rounded border border-[#222]">
                    <button 
                        onClick={() => setShowImport(true)}
                        className="px-4 py-2 rounded-sm bg-[#1a1a1a] border border-[#333] hover:bg-blue-900/30 hover:border-blue-500 hover:text-blue-400 text-gray-300 font-black text-[10px] transition-all uppercase flex items-center gap-2"
                    >
                        <span>📂 Open</span>
                    </button>
                    <input 
                        type="file" 
                        accept=".mid,.midi,audio/midi" 
                        className="hidden" 
                        ref={midiInputRef}
                        onChange={handleMidiFileUpload}
                    />
                    <button 
                        onClick={() => midiInputRef.current?.click()}
                        className="px-4 py-2 rounded-sm bg-[#1a1a1a] border border-[#333] hover:bg-purple-900/30 hover:border-purple-500 hover:text-purple-400 text-gray-300 font-black text-[10px] transition-all uppercase flex items-center gap-2"
                    >
                        <span>🎹 MIDI</span>
                    </button>
                    <button 
                        onClick={addTrack}
                        className="px-4 py-2 rounded-sm bg-[#1a1a1a] border border-[#333] hover:bg-green-900/30 hover:border-green-500 hover:text-green-400 text-gray-300 font-black text-[10px] transition-all uppercase flex items-center gap-2"
                    >
                        <span>+ Inst.</span>
                    </button>
                    
                    <div className="w-px bg-[#333] mx-1"></div>

                    {selectedCategory !== 'CHANT' && (
                        <button 
                            onClick={() => setIsPlaying(!isPlaying)}
                            className={`px-8 py-2 rounded-sm font-black text-[10px] transition-all shadow-xl uppercase min-w-[100px] flex items-center justify-center gap-2 ${isPlaying ? 'bg-red-600 text-white animate-pulse' : 'bg-green-600 hover:bg-green-500 text-black border-b-2 border-green-800'}`}
                        >
                            {isPlaying ? '⏹ STOP' : '▶ PLAY'}
                        </button>
                    )}
                    
                    <button 
                        onClick={handleSave} 
                        className="px-6 py-2 bg-blue-700 hover:bg-blue-600 text-white font-black text-[10px] italic rounded-sm uppercase flex items-center gap-2"
                    >
                        <span>💾 Save</span>
                    </button>
                </div>
            </div>

            {/* DAW EDITOR */}
            {selectedCategory === 'CHANT' ? (
                <div className={`flex-grow p-12 flex flex-col items-center justify-center ${uiTheme === 'light' ? 'bg-gray-100' : uiTheme === 'neo' ? 'bg-indigo-950' : uiTheme === 'amoled' ? 'bg-black' : 'bg-[#090909]'}`}>
                    <div className={`w-full max-w-3xl border-t-8 border-orange-600 p-10 rounded shadow-2xl ${uiTheme === 'light' ? 'bg-white' : uiTheme === 'neo' ? 'bg-indigo-900' : 'bg-[#151515]'}`}>
                        <h3 className="text-orange-500 font-black mb-6 uppercase tracking-widest text-lg flex items-center gap-3">
                            <span className="w-3 h-3 bg-orange-500 animate-ping"></span> CHANT VOCALIZER
                        </h3>
                        <textarea 
                            value={chantLyrics}
                            onChange={(e) => setChantLyrics(e.target.value.toUpperCase())}
                            className="w-full h-64 bg-black border-2 border-[#333] rounded p-6 text-3xl font-black text-white placeholder-gray-800 outline-none focus:border-orange-500 transition-all shadow-inner"
                            placeholder="TYPE YOUR CHANT... (GO TEAM GO!)"
                        />
                    </div>
                </div>
            ) : (
                <div className={`flex-grow flex flex-col overflow-hidden ${uiTheme === 'light' ? 'bg-gray-100' : uiTheme === 'neo' ? 'bg-indigo-950' : uiTheme === 'amoled' ? 'bg-black' : 'bg-[#050505]'}`}>
                    {/* TOOLS AND MEASURES BAR */}
                    <div className={`border-b flex items-center justify-between px-6 py-2 ${uiTheme === 'light' ? 'bg-white border-gray-300' : uiTheme === 'neo' ? 'bg-indigo-900 border-indigo-950' : uiTheme === 'amoled' ? 'bg-[#050505] border-[#222]' : 'bg-[#111] border-black'}`}>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center bg-black p-1 rounded-sm border border-gray-800">
                                <button onClick={() => setSelectedTool('DRAW')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'DRAW' ? 'bg-orange-600 text-white' : 'text-gray-500 hover:text-white'}`}>Draw</button>
                                <button onClick={() => setSelectedTool('PITCH_UP')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'PITCH_UP' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}>Pitch +</button>
                                <button onClick={() => setSelectedTool('PITCH_DOWN')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'PITCH_DOWN' ? 'bg-blue-600 text-white' : 'text-gray-500 hover:text-white'}`}>Pitch -</button>
                                <button onClick={() => setSelectedTool('ARTICULATION')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'ARTICULATION' ? 'bg-yellow-600 text-white' : 'text-gray-500 hover:text-white'}`}>Artic.</button>
                                <button onClick={() => setSelectedTool('DYNAMICS')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'DYNAMICS' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-white'}`}>Dyn.</button>
                                <button onClick={() => setSelectedTool('ORNAMENT')} className={`px-2 py-1 text-[10px] font-black uppercase ${selectedTool === 'ORNAMENT' ? 'bg-purple-600 text-white' : 'text-gray-500 hover:text-white'}`}>Orn.</button>
                            </div>
                            
                            {selectedTool === 'ARTICULATION' && (
                                <div className="flex items-center gap-2 border-l border-gray-800 pl-4">
                                    <span className="text-[9px] font-black text-gray-500 uppercase">Artic:</span>
                                    <select
                                        value={selectedArticulation}
                                        onChange={(e) => setSelectedArticulation(e.target.value as any)}
                                        className="bg-black border border-gray-800 text-white px-2 py-1 text-xs outline-none"
                                    >
                                        <option value="none">None</option>
                                        <option value="accent">Accent (&gt;)</option>
                                        <option value="staccato">Staccato (.)</option>
                                        <option value="tremolo">Tremolo (///)</option>
                                        <option value="marcato">Marcato (^)</option>
                                    </select>
                                </div>
                            )}

                            {selectedTool === 'DYNAMICS' && (
                                <div className="flex items-center gap-2 border-l border-gray-800 pl-4">
                                    <span className="text-[9px] font-black text-gray-500 uppercase">Dyn:</span>
                                    <select
                                        value={selectedDynamics}
                                        onChange={(e) => setSelectedDynamics(e.target.value)}
                                        className="bg-black border border-gray-800 text-white px-2 py-1 text-xs outline-none"
                                    >
                                        <option value="ppp">ppp</option>
                                        <option value="pp">pp</option>
                                        <option value="p">p</option>
                                        <option value="mp">mp</option>
                                        <option value="mf">mf</option>
                                        <option value="f">f</option>
                                        <option value="ff">ff</option>
                                        <option value="fff">fff</option>
                                    </select>
                                </div>
                            )}

                            {selectedTool === 'ORNAMENT' && (
                                <div className="flex items-center gap-2 border-l border-gray-800 pl-4">
                                    <span className="text-[9px] font-black text-gray-500 uppercase">Orn:</span>
                                    <select
                                        value={selectedOrnament}
                                        onChange={(e) => setSelectedOrnament(e.target.value)}
                                        className="bg-black border border-gray-800 text-white px-2 py-1 text-xs outline-none"
                                    >
                                        <option value="none">None</option>
                                        <option value="grace">Grace Note</option>
                                        <option value="tremolo">Roll / Tremolo</option>
                                    </select>
                                </div>
                            )}

                            {selectedTool === 'DRAW' && (() => {
                                const activeInst = activeTrackIndex !== null && seqGrid[activeTrackIndex] ? seqGrid[activeTrackIndex].instrument : null;
                                const getDrumOptions = (inst: string) => {
                                    const i = (inst || '').toLowerCase();
                                    if (i === 'snare') return [{val: 1, label: 'Hit'}, {val: 2, label: 'Rim'}, {val: 3, label: 'Click'}];
                                    if (i === 'cymbals' || i === 'hat') return [{val: 1, label: 'Crash'}, {val: 2, label: 'Choke'}, {val: 3, label: 'Ride'}, {val: 4, label: 'Hat'}];
                                    if (i === 'quints' || i === 'quads/quints') return [{val: 1, label: 'D1'}, {val: 2, label: 'D2'}, {val: 3, label: 'D3'}, {val: 4, label: 'D4'}, {val: 5, label: 'S'}, {val: 6, label: 'S2'}];
                                    if (i === 'tonal bass') return Array.from({length: 8}, (_, idx) => ({val: idx + 1, label: `B${idx + 1}`}));
                                    return null;
                                };
                                const drumOptions = activeInst ? getDrumOptions(activeInst) : null;
                                const isFixedPitch = activeInst && !isTonal(activeInst) && !drumOptions;

                                return (
                                <>
                                    <div className="flex items-center gap-2 border-l border-gray-800 pl-4">
                                        <span className="text-[9px] font-black text-gray-500 uppercase">Draw Duration:</span>
                                        <select
                                            value={selectedDuration}
                                            onChange={(e) => setSelectedDuration(parseInt(e.target.value))}
                                            className="bg-black border border-gray-800 text-white px-2 py-1 text-xs outline-none"
                                        >
                                            <option value={1}>16th Note</option>
                                            <option value={2}>8th Note</option>
                                            <option value={3}>Dotted 8th</option>
                                            <option value={4}>Quarter Note</option>
                                            <option value={8}>Half Note</option>
                                            <option value={16}>Whole Note</option>
                                        </select>
                                    </div>
                                    <div className="flex items-center gap-2 border-l border-gray-800 pl-4">
                                        {drumOptions ? (
                                            <div className="flex bg-black border border-gray-800 rounded-sm">
                                                {drumOptions.map(opt => (
                                                    <button 
                                                        key={opt.val}
                                                        onClick={() => setSelectedPitch(opt.val)}
                                                        className={`px-3 py-1 text-[10px] uppercase font-black transition-colors ${selectedPitch === opt.val ? 'bg-orange-600 text-white' : 'text-gray-500 hover:text-white hover:bg-[#222]'}`}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                ))}
                                            </div>
                                        ) : isFixedPitch ? (
                                            <span className="text-[10px] font-black text-gray-500 italic bg-[#111] px-3 py-1 rounded-sm border border-gray-800">FIXED PITCH</span>
                                        ) : (
                                            <>
                                                <span className="text-[9px] font-black text-gray-500 uppercase">Note Value:</span>
                                                <input 
                                                    type="number" 
                                                    value={selectedPitch} 
                                                    onChange={(e) => setSelectedPitch(parseInt(e.target.value))} 
                                                    className="bg-black border border-gray-800 text-white px-2 py-1 text-xs w-16"
                                                />
                                                <span className="text-[9px] font-black text-orange-500 bg-[#222] px-2 py-1 border border-[#333] rounded-sm truncate max-w-[60px]">
                                                    {getNoteName(selectedPitch, "Flute")}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </>
                                )
                            })()}
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-gray-500 uppercase">SCORE LENGTH:</span>
                                <input 
                                    type="number" 
                                    min="1" 
                                    max="128" 
                                    value={measures} 
                                    onChange={(e) => setMeasures(parseInt(e.target.value) || 1)} 
                                    className="bg-black border border-[#333] text-orange-500 px-3 py-1 w-16 text-xs font-mono font-bold outline-none rounded-sm text-center"
                                />
                                <span className="text-[10px] font-black text-gray-500 uppercase">MEASURES</span>
                            </div>
                        </div>
                    </div>

                    {/* PRESETS */}
                    <div className={`px-6 py-2 border-b flex gap-3 overflow-x-auto items-center ${uiTheme === 'light' ? 'bg-gray-50 border-gray-300' : uiTheme === 'neo' ? 'bg-indigo-900/50 border-indigo-950' : uiTheme === 'amoled' ? 'bg-[#0a0a0a] border-[#222]' : 'bg-[#0c0c0c] border-[#222]'}`}>
                        <span className="text-[8px] font-black text-gray-600 uppercase tracking-widest mr-4">SMART PRESETS:</span>
                        {['HYPE_BASIC', 'CADENCE_HEAVY', 'MELODIC_GLIDE'].map(p => (
                            <button 
                                key={p} 
                                onClick={() => applyDAWPreset(p)}
                                className="bg-[#1a1a1a] hover:bg-blue-900/30 hover:border-blue-500 text-[9px] px-5 py-1.5 rounded-full font-black text-gray-400 border border-[#222] transition-all uppercase"
                            >
                                {p.replace('_', ' ')}
                            </button>
                        ))}
                        <button 
                            onClick={() => {
                                setSeqGrid(seqGrid.map(t => ({...t, notes: Array(totalSteps).fill(0)})));
                                setIsPlaying(false);
                            }}
                            className="text-[8px] font-black px-4 py-1.5 rounded-full text-red-900 border border-red-900/20 ml-auto hover:bg-red-900 hover:text-white transition-all uppercase"
                        >
                            CLEAR ALL STEPS
                        </button>
                    </div>

                    {/* SEQUENCER GRID */}
                    <div className={`flex-grow overflow-auto p-6 relative custom-scrollbar ${uiTheme === 'light' ? 'bg-gray-100' : uiTheme === 'neo' ? 'bg-indigo-950' : uiTheme === 'amoled' ? 'bg-black' : 'bg-[#050505]'}`}>
                        <div className="inline-block min-w-max">
                            {/* Steps Ruler */}
                            <div className="flex mb-2 ml-32">
                                {[...Array(totalSteps)].map((_, i) => (
                                    <div key={i} className={`w-10 flex-shrink-0 text-center text-[9px] font-black ${i % 16 === 0 ? 'text-blue-400 underline border-l border-blue-900' : Math.floor(i%16/4) === 0 ? 'text-white' : 'text-gray-700'}`}>
                                        {i + 1}
                                    </div>
                                ))}
                            </div>

                            {seqGrid.map((track, tIdx) => (
                                <div key={tIdx} className="flex mb-1 group items-center">
                                    {/* Track Header */}
                                    <div 
                                        className={`w-28 h-10 flex-shrink-0 border-y border-l rounded-l flex items-center justify-between px-3 cursor-pointer transition-all relative ${activeTrackIndex === tIdx ? 'bg-orange-600 border-orange-500 z-10' : uiTheme === 'light' ? 'bg-white border-gray-300 hover:bg-gray-50' : uiTheme === 'neo' ? 'bg-indigo-900 border-indigo-950 hover:bg-indigo-800' : 'bg-[#151515] border-gray-800 hover:bg-[#1a1a1a]'}`}
                                        onClick={() => setActiveTrackIndex(tIdx)}
                                    >
                                        <span className={`text-[10px] font-black uppercase tracking-wider truncate w-20 ${activeTrackIndex === tIdx ? 'text-white' : 'text-gray-300'}`} title={track.instrument}>{track.instrument}</span>
                                        <button 
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSeqGrid(seqGrid.filter((_, i) => i !== tIdx));
                                            }} 
                                            className="hidden group-hover:block absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-4 h-4 text-[8px] leading-none text-center outline-none z-20 shadow-md"
                                        >x</button>
                                    </div>

                                    {/* Track Grid */}
                                    <div className="flex bg-[#0f0f0f] border border-gray-900 rounded-r relative">
                                        {[...Array(totalSteps)].map((_, nIdx) => {
                                            const noteObj = track.notes[nIdx];
                                            const hasNote = noteObj && (typeof noteObj === 'object' ? noteObj.pitch > 0 : noteObj > 0);
                                            const pitch = typeof noteObj === 'object' ? noteObj.pitch : noteObj;
                                            const duration = typeof noteObj === 'object' ? (noteObj.duration || 1) : 1;
                                            const articulations = typeof noteObj === 'object' ? (noteObj.articulations || (noteObj.articulation && noteObj.articulation !== 'none' ? [noteObj.articulation] : [])) : [];
                                            const dynamics = typeof noteObj === 'object' ? noteObj.dynamics : undefined;
                                            const ornaments = typeof noteObj === 'object' ? (noteObj.ornaments || []) : [];
                                            const isMeasureStart = nIdx % 16 === 0;
                                            const isBeat = nIdx % 4 === 0;
                                            
                                            // Determine background color
                                            let bgClass = uiTheme === 'light' ? 'bg-gray-100 hover:bg-gray-200' : uiTheme === 'neo' ? 'bg-indigo-950 hover:bg-indigo-900' : uiTheme === 'amoled' ? 'bg-[#050505] hover:bg-[#111]' : 'bg-[#111] hover:bg-[#222]';
                                            let borderClass = uiTheme === 'light' ? 'border-r border-gray-300' : uiTheme === 'neo' ? 'border-r border-indigo-900' : 'border-r border-gray-900';
                                            
                                            if (isMeasureStart) {
                                                bgClass = uiTheme === 'light' ? 'bg-gray-300 hover:bg-gray-400' : uiTheme === 'neo' ? 'bg-purple-900 hover:bg-purple-800' : uiTheme === 'amoled' ? 'bg-[#1a1a1a] hover:bg-[#2a2a2a]' : 'bg-[#1a1a1a] hover:bg-[#2a2a2a]';
                                                borderClass = uiTheme === 'light' ? 'border-l-2 border-blue-500 border-r border-gray-300' : uiTheme === 'neo' ? 'border-l-2 border-pink-500 border-r border-indigo-900' : 'border-l-2 border-blue-900/50 border-r border-[#151515]';
                                            } else if (isBeat) {
                                                bgClass = uiTheme === 'light' ? 'bg-gray-200 hover:bg-gray-300' : uiTheme === 'neo' ? 'bg-indigo-900 hover:bg-indigo-800' : uiTheme === 'amoled' ? 'bg-[#111] hover:bg-[#222]' : 'bg-[#151515] hover:bg-[#222]';
                                            }

                                            let noteBgClass = '';
                                            if (hasNote) {
                                                noteBgClass = 'bg-orange-500 shadow-[0_0_10px_rgba(234,88,12,0.3)] hover:brightness-125';
                                                borderClass = 'border-orange-600 border z-10';
                                            }
                                            
                                            if (isPlaying && currentStep === nIdx) {
                                                bgClass += ' ring-inset ring-2 ring-white z-0';
                                                if (hasNote) noteBgClass += ' ring-inset ring-2 ring-white z-30';
                                            }

                                            return (
                                                <div 
                                                    key={nIdx}
                                                    onMouseDown={() => interactWithNote(tIdx, nIdx)}
                                                    onMouseEnter={(e) => e.buttons === 1 && interactWithNote(tIdx, nIdx)}
                                                    className={`w-10 h-10 flex-shrink-0 cursor-crosshair transition-colors relative flex items-center justify-center select-none ${bgClass} ${borderClass}`}
                                                    title={`Measure ${Math.floor(nIdx/16)+1}, Beat ${Math.floor((nIdx%16)/4)+1}`}
                                                >
                                                    {hasNote && (
                                                        <div 
                                                            className={`absolute top-0 bottom-0 left-0 ${noteBgClass} flex flex-col items-center justify-center border border-orange-600 rounded-sm shadow-md pointer-events-none overflow-hidden z-20`}
                                                            style={{ width: `${duration * 100}%` }}
                                                        >
                                                                <span className="text-[10px] font-black text-orange-950 px-1 drop-shadow-sm truncate">
                                                                    {getNoteName(pitch, track.instrument)} {duration > 1 && `(${duration})`}
                                                                </span>
                                                                <div className="flex gap-[2px] items-center text-[7px] font-black justify-center mt-[-2px] leading-none mb-1">
                                                                    {dynamics && <span className="text-red-800 italic">{dynamics}</span>}
                                                                    <span className="text-orange-900 flex items-center">
                                                                        {ornaments.includes('grace') && <span className="mr-[2px]">gr</span>}
                                                                        {articulations.includes('accent') && '>'}
                                                                        {articulations.includes('staccato') && '.'}
                                                                        {articulations.includes('marcato') && '^'}
                                                                        {articulations.includes('tremolo') && Array(articulations.filter((a: string) => a === 'tremolo').length).fill('/').join('')}
                                                                        {ornaments.includes('tremolo') && Array(ornaments.filter((a: string) => a === 'tremolo').length).fill('/').join('')}
                                                                    </span>
                                                                </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
