import React, { useState, useEffect, useRef } from 'react';
import { CareerState, Uniform } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';
import { InstrumentType } from '../types';

export interface FraternityData {
    id: string;
    name: string;
    greekLetters: string;
    colors: { primary: string; secondary: string; accent: string };
    motto: string;
    styleName: string;
    description: string;
    strollMoves: { id: string; name: string; key: string; icon: string; description: string; beat: number }[];
    jacketName: string;
}

export const FRATERNITIES: FraternityData[] = [
    {
        id: 'alpha_omega_nu',
        name: 'Alpha Omega Nu',
        greekLetters: 'ΑΩΝ',
        colors: { primary: '#581c87', secondary: '#eab308', accent: '#7e22ce' },
        motto: 'Strength Through Cadence, Brotherhood in Sound',
        styleName: 'The Groundshakers (Power Stomp & Cane Taps)',
        description: 'Renowned for thunderous boot stomps, cane flourishes, and synchronized yard lines that shake the campus amphitheater.',
        jacketName: 'AΩN Royal Gold & Purple Line Jacket',
        strollMoves: [
            { id: 'boot_stomp', name: 'Power Boot Stomp', key: 'Q', icon: '🥾', description: 'Heavy left-right boot drop into low stance', beat: 0 },
            { id: 'cane_tap', name: 'Cane Flourish & Tap', key: 'W', icon: '🪄', description: 'Two-count cane spin and ground strike', beat: 1 },
            { id: 'line_glide', name: 'Sideline Stroll Glide', key: 'E', icon: '⚡', description: 'Synchronized lateral glide across the yard', beat: 2 },
            { id: 'chest_pump', name: 'Omega Chest Hit', key: 'R', icon: '💥', description: 'Double chest slap and brotherhood salute', beat: 3 }
        ]
    },
    {
        id: 'phi_delta_kappa',
        name: 'Phi Delta Kappa',
        greekLetters: 'ΦΔΚ',
        colors: { primary: '#991b1b', secondary: '#fef08a', accent: '#dc2626' },
        motto: 'Precision Beyond Measure, Honor in Every Step',
        styleName: 'The Precision Steppers (Blind Turns & Military Snap)',
        description: 'Masters of razor-sharp drill precision, blind pivot turns, rapid hand-clapping sync, and fierce eye contact.',
        jacketName: 'ΦΔΚ Crimson & Cream Varsity Line Jacket',
        strollMoves: [
            { id: 'high_snap', name: 'Military High-Knee Snap', key: 'Q', icon: '🦵', description: '90-degree high-knee snap with toe pointed down', beat: 0 },
            { id: 'blind_turn', name: 'Blind Sync Pivot', key: 'W', icon: '🔄', description: '180-degree blind turn on the downbeat', beat: 1 },
            { id: 'rapid_claps', name: 'Triple Hand Claps', key: 'E', icon: '👏', description: 'Rapid 3-count clap behind the back and chest', beat: 2 },
            { id: 'salute_freeze', name: 'The Stone Salute', key: 'R', icon: '🫡', description: 'Dead freeze salute facing the judges', beat: 3 }
        ]
    },
    {
        id: 'sigma_theta_gamma',
        name: 'Sigma Theta Gamma',
        greekLetters: 'ΣΘΓ',
        colors: { primary: '#1e3a8a', secondary: '#ffffff', accent: '#2563eb' },
        motto: 'Unity, Rhythm, and Unbreakable Fellowship',
        styleName: 'The Groove Syndicate (Crowd Party Strolls & Wave Glides)',
        description: 'Famous for infectious party strolls that hype up the entire student body, wave glides, and call-and-response chants.',
        jacketName: 'ΣΘΓ Royal Blue & Ice White Line Jacket',
        strollMoves: [
            { id: 'party_glide', name: 'Smooth Yard Glide', key: 'Q', icon: '🕺', description: 'Effortless sliding step to the 808 bass kick', beat: 0 },
            { id: 'crowd_wave', name: 'The Amphitheater Wave', key: 'W', icon: '🌊', description: 'Arm ripple wave passing down the entire line', beat: 1 },
            { id: 'body_roll', name: 'Rhythm Body Drop', key: 'E', icon: '🎵', description: 'Low groove roll into half-spin bounce', beat: 2 },
            { id: 'call_pose', name: 'Sigma Call-Out Pose', key: 'R', icon: '🔥', description: 'Throwing up the Greek hand sign to the crowd', beat: 3 }
        ]
    }
];

interface GreekLifeMiniGameProps {
    careerState: CareerState;
    onUpdateCareer: (updates: Partial<CareerState>) => void;
    onClose: () => void;
}

export const GreekLifeMiniGame: React.FC<GreekLifeMiniGameProps> = ({ careerState, onUpdateCareer, onClose }) => {
    const [selectedFrat, setSelectedFrat] = useState<FraternityData>(
        FRATERNITIES.find(f => f.id === careerState.pledgeOrg) || FRATERNITIES[0]
    );

    // Stages: 'SELECT_HOUSE' | 'RUSH_INTEREST' | 'PRACTICE_STROLL' | 'PROBATE_CHALLENGE' | 'CROSSED_SUCCESS'
    const initialStage = careerState.pledgeStage === 'CROSSED' 
        ? 'CROSSED_SUCCESS' 
        : (careerState.pledgeStage === 'PLEDGING' ? 'PRACTICE_STROLL' : 'SELECT_HOUSE');

    const [gameStage, setGameStage] = useState<'SELECT_HOUSE' | 'RUSH_INTEREST' | 'PRACTICE_STROLL' | 'PROBATE_CHALLENGE' | 'CROSSED_SUCCESS'>(initialStage);

    // Pledging / Stroll Rhythm Game State
    const [tempoBpm, setTempoBpm] = useState(128);
    const [currentBeat, setCurrentBeat] = useState(0);
    const [activeTargetKey, setActiveTargetKey] = useState<'Q' | 'W' | 'E' | 'R'>('Q');
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [feedback, setFeedback] = useState<string>('LISTEN TO THE 808 BASS & HIT ON BEAT!');
    const [feedbackColor, setFeedbackColor] = useState('text-yellow-400');
    const [probateProgress, setProbateProgress] = useState(0);
    const [strollPose, setStrollPose] = useState<number>(0);
    const [isTimingWindow, setIsTimingWindow] = useState(false);
    const [isPlayingBeat, setIsPlayingBeat] = useState(false);

    const beatTimerRef = useRef<any>(null);
    const windowTimerRef = useRef<any>(null);

    // Stroll animation uniform
    const fratUniform: Uniform = {
        id: 'frat_stroll_uni',
        name: `${selectedFrat.greekLetters} Line Gear`,
        jacketColor: selectedFrat.colors.primary,
        pantsColor: '#09090b',
        hatColor: selectedFrat.colors.primary,
        plumeColor: selectedFrat.colors.secondary,
        accentColor: selectedFrat.colors.secondary,
        shoeColor: '#18181b',
        gloveColor: selectedFrat.colors.secondary,
        hatStyle: 'cap',
        jacketStyle: 'varsity',
        pantsStyle: 'regular',
        isDrumMajor: false
    };

    // Rhythm Metronome Loop
    useEffect(() => {
        if (gameStage === 'PRACTICE_STROLL' || gameStage === 'PROBATE_CHALLENGE') {
            setIsPlayingBeat(true);
            const intervalMs = (60 / tempoBpm) * 1000;

            const beatStep = () => {
                setCurrentBeat(prev => {
                    const next = (prev + 1) % 4;
                    // Change target key on each beat cycle
                    const keys: ('Q' | 'W' | 'E' | 'R')[] = ['Q', 'W', 'E', 'R'];
                    setActiveTargetKey(keys[next]);

                    // Visual pose toggle
                    setStrollPose(next);

                    // Sound
                    if (next === 0) {
                        soundManager.playDrumHit();
                    } else {
                        soundManager.playClick();
                    }

                    // Open 220ms timing hit window
                    setIsTimingWindow(true);
                    if (windowTimerRef.current) clearTimeout(windowTimerRef.current);
                    windowTimerRef.current = setTimeout(() => {
                        setIsTimingWindow(false);
                    }, 220);

                    return next;
                });
            };

            beatTimerRef.current = setInterval(beatStep, intervalMs);

            return () => {
                if (beatTimerRef.current) clearInterval(beatTimerRef.current);
                if (windowTimerRef.current) clearTimeout(windowTimerRef.current);
            };
        } else {
            setIsPlayingBeat(false);
            if (beatTimerRef.current) clearInterval(beatTimerRef.current);
        }
    }, [gameStage, tempoBpm]);

    // Handle Player Key Input
    const handleHitMove = (key: 'Q' | 'W' | 'E' | 'R') => {
        const move = selectedFrat.strollMoves.find(m => m.key === key);
        if (!move) return;

        if (isTimingWindow && activeTargetKey === key) {
            // HIT ON BEAT!
            soundManager.playDrumHit();
            setCombo(c => c + 1);
            setScore(s => s + 100 + combo * 10);
            setFeedback(`PERFECT! ${move.name.toUpperCase()} 💥`);
            setFeedbackColor('text-emerald-400');
            setStrollPose(move.beat);

            if (gameStage === 'PROBATE_CHALLENGE') {
                setProbateProgress(prev => {
                    const next = Math.min(100, prev + 10);
                    if (next >= 100) {
                        completeProbateAndCross();
                    }
                    return next;
                });
            } else {
                setProbateProgress(prev => Math.min(100, prev + 5));
            }
        } else {
            // OFF BEAT OR WRONG MOVE
            soundManager.playBuzzer();
            setCombo(0);
            setFeedback(`OFF-BEAT! Sync your steps with the line! ⚠️`);
            setFeedbackColor('text-rose-400');
        }
    };

    // Keyboard support
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const k = e.key.toUpperCase();
            if (['Q', 'W', 'E', 'R'].includes(k)) {
                handleHitMove(k as any);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isTimingWindow, activeTargetKey, gameStage, combo]);

    const handleAcceptRush = () => {
        soundManager.playSuccess();
        onUpdateCareer({
            pledgeOrg: selectedFrat.id,
            pledgeStage: 'PLEDGING',
            pledgeProgress: 25,
            strollSkill: (careerState.strollSkill || 10) + 15
        });
        setGameStage('PRACTICE_STROLL');
    };

    const completeProbateAndCross = () => {
        soundManager.playSuccess();
        const newUnlocked = [...(careerState.unlockedItems || [])];
        if (!newUnlocked.includes('item_frat_jacket')) {
            newUnlocked.push('item_frat_jacket');
        }

        onUpdateCareer({
            socialGroup: selectedFrat.name,
            pledgeOrg: selectedFrat.id,
            pledgeStage: 'CROSSED',
            pledgeProgress: 100,
            strollSkill: 100,
            sectionHype: Math.min(100, (careerState.sectionHype || 50) + 30),
            directorTrust: Math.min(100, (careerState.directorTrust || 50) + 15),
            unlockedItems: newUnlocked,
            wallet: (careerState.wallet || 0) + 100 // Fraternity brotherhood gift
        });

        setGameStage('CROSSED_SUCCESS');
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-3 font-sans text-white select-none overflow-y-auto">
            <div className="w-full max-w-4xl bg-slate-900 border-4 border-yellow-500/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[640px]">
                
                {/* Header */}
                <div className="bg-slate-950 px-6 py-3.5 border-b-2 border-slate-800 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">🏛️</span>
                        <div>
                            <div className="text-xs font-black uppercase tracking-widest text-yellow-400">GREEK LIFE & STROLL LINE</div>
                            <div className="text-base font-black text-white">{selectedFrat.name} ({selectedFrat.greekLetters})</div>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-xs font-mono text-gray-400">
                            Status: <span className="text-emerald-400 font-bold uppercase">{careerState.pledgeStage || 'RUSHING'}</span>
                        </div>
                        <button 
                            onClick={onClose} 
                            className="bg-red-600 hover:bg-red-500 text-white font-bold text-xs px-3 py-1 rounded cursor-pointer transition-colors"
                        >
                            ✕ EXIT YARD
                        </button>
                    </div>
                </div>

                {/* STAGE 1: HOUSE SELECTION */}
                {gameStage === 'SELECT_HOUSE' && (
                    <div className="p-6 flex-grow overflow-y-auto flex flex-col gap-6">
                        <div className="text-center max-w-xl mx-auto">
                            <h2 className="text-2xl font-black text-yellow-400 mb-1 uppercase tracking-tight">Visit Greek Row Houses</h2>
                            <p className="text-xs text-gray-300">
                                Fraternity life is an authentic college band tradition. Learn synchronized stepping, stroll lines, and brotherhood traditions. Visit a house on the yard below:
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {FRATERNITIES.map(frat => (
                                <div 
                                    key={frat.id}
                                    onClick={() => setSelectedFrat(frat)}
                                    className={`p-5 rounded-xl border-2 flex flex-col justify-between cursor-pointer transition-all ${
                                        selectedFrat.id === frat.id 
                                            ? 'bg-slate-800 border-yellow-400 shadow-xl scale-[1.02]' 
                                            : 'bg-slate-950 border-gray-800 hover:border-gray-600'
                                    }`}
                                >
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <span className="text-3xl font-black tracking-widest text-yellow-400 font-mono">{frat.greekLetters}</span>
                                            <div className="flex gap-1.5">
                                                <div className="w-4 h-4 rounded-full border border-white/40 shadow-sm" style={{ backgroundColor: frat.colors.primary }}></div>
                                                <div className="w-4 h-4 rounded-full border border-white/40 shadow-sm" style={{ backgroundColor: frat.colors.secondary }}></div>
                                            </div>
                                        </div>

                                        <h3 className="font-black text-lg text-white mb-1">{frat.name}</h3>
                                        <div className="text-xs font-bold text-yellow-300 mb-2">{frat.styleName}</div>
                                        <p className="text-[11px] text-gray-400 mb-4 leading-relaxed">{frat.description}</p>
                                    </div>

                                    <div>
                                        <div className="text-[10px] text-gray-500 italic mb-3">"{frat.motto}"</div>
                                        <Button 
                                            onClick={() => { setSelectedFrat(frat); setGameStage('RUSH_INTEREST'); }} 
                                            className="w-full !text-xs !py-2 !font-black !bg-yellow-500 hover:!bg-yellow-400 !text-black shadow"
                                        >
                                            RUSH THIS HOUSE ➔
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STAGE 2: RUSH INTEREST MEETING */}
                {gameStage === 'RUSH_INTEREST' && (
                    <div className="p-8 flex-grow overflow-y-auto flex flex-col items-center justify-center text-center max-w-xl mx-auto">
                        <span className="text-5xl mb-3">🤝</span>
                        <h2 className="text-2xl font-black text-yellow-400 mb-2 uppercase">Interest Meeting on Greek Row</h2>
                        <h3 className="text-lg font-bold text-white mb-4">{selectedFrat.name} ({selectedFrat.greekLetters})</h3>
                        
                        <div className="bg-slate-950 p-4 rounded-xl border border-gray-800 text-left space-y-2.5 mb-6 text-xs text-gray-300">
                            <div><strong className="text-white">Chapter Dean of Pledges:</strong> "Welcome to the yard, candidate. In this fraternity, you don't just march with sound—you walk with pride, unity, and ground-shaking footwork."</div>
                            <div><strong className="text-yellow-400">Pledge Line Task:</strong> Learn the 4 signature stroll moves and master the timing rhythm before your Probate Showcase in front of the entire campus!</div>
                            <div><strong className="text-emerald-400">Reward:</strong> Cross the sands to earn your Official Line Jacket, +Brotherhood Status, and permanent stroll acclaim.</div>
                        </div>

                        <div className="flex gap-4 w-full">
                            <Button onClick={() => setGameStage('SELECT_HOUSE')} variant="secondary" className="flex-1 !text-xs !py-3">
                                VIEW OTHER HOUSES
                            </Button>
                            <Button onClick={handleAcceptRush} className="flex-1 !text-xs !py-3 !bg-emerald-600 hover:!bg-emerald-500 !font-black">
                                ACCEPT BID & BEGIN PLEDGING ⚡
                            </Button>
                        </div>
                    </div>
                )}

                {/* STAGE 3 & 4: PRACTICE STROLL & PROBATE CHALLENGE */}
                {(gameStage === 'PRACTICE_STROLL' || gameStage === 'PROBATE_CHALLENGE') && (
                    <div className="p-6 flex-grow overflow-y-auto flex flex-col justify-between">
                        {/* Top Info Bar */}
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <span className="text-xs bg-purple-900/60 border border-purple-500 text-purple-200 px-2.5 py-0.5 rounded font-black uppercase">
                                    {gameStage === 'PROBATE_CHALLENGE' ? '🔥 OFFICIAL PROBATE STEP SHOW' : '👟 STROLL LINE REHEARSAL'}
                                </span>
                                <div className="text-xs text-gray-400 mt-1">Tempo: {tempoBpm} BPM • Line Stance: In Sync</div>
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-gray-400">COMBO: <span className="text-emerald-400 font-black">{combo}x</span></div>
                                <div className="text-xs text-yellow-400 font-bold">SCORE: {score}</div>
                            </div>
                        </div>

                        {/* Visual Stage: Player and Line Performing */}
                        <div className="bg-gradient-to-t from-slate-950 via-slate-900 to-black p-6 rounded-2xl border-2 border-slate-800 relative overflow-hidden flex flex-col items-center justify-center min-h-[220px]">
                            {/* Amphitheater lights effect */}
                            <div className="absolute top-0 left-12 w-32 h-32 bg-purple-500/10 blur-3xl rounded-full pointer-events-none"></div>
                            <div className="absolute top-0 right-12 w-32 h-32 bg-amber-500/10 blur-3xl rounded-full pointer-events-none"></div>

                            {/* Performers line */}
                            <div className="flex items-center justify-center gap-6 z-10 transform scale-110">
                                <div className="opacity-70 scale-90">
                                    <BandMemberVisual 
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={1.0}
                                    />
                                </div>

                                <div className="z-20 scale-110">
                                    <BandMemberVisual 
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={1.2}
                                    />
                                </div>

                                <div className="opacity-70 scale-90">
                                    <BandMemberVisual 
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={1.0}
                                    />
                                </div>
                            </div>

                            {/* Dynamic feedback banner */}
                            <div className={`mt-4 text-xs font-black tracking-wider uppercase font-mono ${feedbackColor} animate-pulse drop-shadow`}>
                                {feedback}
                            </div>

                            {/* Progress bar for probate crossing */}
                            <div className="w-full max-w-md mt-4">
                                <div className="flex justify-between text-[10px] text-gray-400 font-mono mb-1">
                                    <span>{gameStage === 'PROBATE_CHALLENGE' ? 'PROBATE CROWD RATING' : 'LINE MASTERY'}</span>
                                    <span>{probateProgress}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
                                    <div 
                                        className="h-full bg-gradient-to-r from-yellow-500 to-emerald-400 transition-all duration-150"
                                        style={{ width: `${probateProgress}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Move Pads */}
                        <div className="mt-4">
                            <div className="text-[11px] text-gray-400 text-center mb-2 font-mono">
                                TAP MOVE BUTTON OR PRESS KEY [Q, W, E, R] WHEN THE BEAT HIGHLIGHTS IT:
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                {selectedFrat.strollMoves.map(m => {
                                    const isTarget = activeTargetKey === m.key;
                                    return (
                                        <button
                                            key={m.id}
                                            onClick={() => handleHitMove(m.key as any)}
                                            className={`p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 ${
                                                isTarget && isTimingWindow
                                                    ? 'bg-yellow-500 border-white text-black font-black shadow-lg scale-105 animate-pulse'
                                                    : 'bg-slate-800 border-gray-700 text-gray-200 hover:bg-slate-700'
                                            }`}
                                        >
                                            <span className="text-2xl mb-1">{m.icon}</span>
                                            <span className="text-xs font-black tracking-wider uppercase">[{m.key}] {m.name}</span>
                                            <span className="text-[9px] opacity-70 mt-0.5">{m.description}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Controls Bottom */}
                        <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-800">
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => setTempoBpm(b => Math.max(100, b - 8))} 
                                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold cursor-pointer"
                                >
                                    - SLOWER TEMPO
                                </button>
                                <button 
                                    onClick={() => setTempoBpm(b => Math.min(150, b + 8))} 
                                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold cursor-pointer"
                                >
                                    + FASTER TEMPO
                                </button>
                            </div>

                            {gameStage === 'PRACTICE_STROLL' && (
                                <Button 
                                    onClick={() => {
                                        setGameStage('PROBATE_CHALLENGE');
                                        setProbateProgress(0);
                                        setScore(0);
                                        setCombo(0);
                                    }} 
                                    className="!text-xs !py-2 !px-5 !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg"
                                >
                                    START PROBATE SHOWCASE ➔
                                </Button>
                            )}

                            {gameStage === 'PROBATE_CHALLENGE' && (
                                <button 
                                    onClick={() => setGameStage('PRACTICE_STROLL')}
                                    className="text-xs text-gray-400 hover:text-white underline cursor-pointer"
                                >
                                    Back to Practice
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* STAGE 5: CROSSED SUCCESS / BROTHERHOOD */}
                {gameStage === 'CROSSED_SUCCESS' && (
                    <div className="p-8 flex-grow overflow-y-auto flex flex-col items-center justify-center text-center max-w-xl mx-auto">
                        <span className="text-6xl mb-3 animate-bounce">🏆</span>
                        <div className="text-xs font-black tracking-widest text-yellow-400 uppercase font-mono mb-1">PROBATE COMPLETE!</div>
                        <h2 className="text-3xl font-black text-white mb-1 uppercase tracking-tight">YOU CROSSED THE BURNING SANDS!</h2>
                        <h3 className="text-lg font-bold text-yellow-300 mb-4">{selectedFrat.name} ({selectedFrat.greekLetters})</h3>

                        <div className="bg-slate-950 p-5 rounded-2xl border-2 border-yellow-500/50 text-left space-y-2 mb-6 text-xs text-gray-200 w-full shadow-xl">
                            <div className="text-center pb-2 border-b border-gray-800">
                                <span className="text-sm font-black text-emerald-400 uppercase">OFFICIAL BROTHER & MASTER STEPPER</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-900">
                                <span>🧥 Official Line Jacket:</span>
                                <span className="font-bold text-yellow-400">{selectedFrat.jacketName} (Added to Wardrobe)</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-900">
                                <span>🔥 Stroll Mastery Skill:</span>
                                <span className="font-bold text-emerald-400">100 / 100 (Flawless Precision)</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-900">
                                <span>📣 Section Hype & Chemistry:</span>
                                <span className="font-bold text-blue-400">+30 Acclaim across Campus</span>
                            </div>
                            <div className="flex justify-between items-center py-1">
                                <span>💵 Brotherhood Gift:</span>
                                <span className="font-bold text-green-400">+$100 Student Stipend</span>
                            </div>
                        </div>

                        <div className="flex gap-4 w-full">
                            <Button 
                                onClick={() => setGameStage('PRACTICE_STROLL')} 
                                variant="secondary" 
                                className="flex-1 !text-xs !py-3"
                            >
                                PRACTICE STROLL ROUTINES
                            </Button>
                            <Button 
                                onClick={onClose} 
                                className="flex-1 !text-xs !py-3 !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg"
                            >
                                RETURN TO CAMPUS 🎓
                            </Button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};
