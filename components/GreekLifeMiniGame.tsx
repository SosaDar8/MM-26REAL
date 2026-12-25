import React, { useState, useEffect, useRef } from 'react';
import { CareerState, DirectorOutfit, InstrumentType, Uniform } from '../types';
import { DEFAULT_STUDENT_OUTFITS } from '../constants';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';

export interface FraternityData {
    id: string;
    name: string;
    greekLetters: string;
    orgType: 'FRATERNITY' | 'SORORITY';
    memberTitle: 'Brother' | 'Sister';
    fellowshipLabel: 'Brotherhood' | 'Sisterhood';
    colors: { primary: string; secondary: string; accent: string };
    motto: string;
    styleName: string;
    description: string;
    strollMoves: { id: string; name: string; key: string; icon: string; description: string; beat: number }[];
    jacketName: string;
    lineNameOptions: [string, string, string];
}

export const FRATERNITIES: FraternityData[] = [
    {
        id: 'alpha_omega_nu',
        name: 'Alpha Omega Nu',
        greekLetters: 'ΑΩΝ',
        orgType: 'FRATERNITY',
        memberTitle: 'Brother',
        fellowshipLabel: 'Brotherhood',
        colors: { primary: '#581c87', secondary: '#eab308', accent: '#7e22ce' },
        motto: 'Strength Through Cadence, Brotherhood in Sound',
        styleName: 'The Groundshakers (Power Stomp & Cane Taps)',
        description: 'Renowned for thunderous boot stomps, cane flourishes, and synchronized yard lines that shake the campus amphitheater.',
        jacketName: 'AΩN Royal Gold & Purple Line Jacket',
        lineNameOptions: ['Thunder Step', 'Golden Cane', 'Purple Reign'],
        strollMoves: [
            { id: 'boot_stomp', name: 'Power Boot Stomp', key: 'Q', icon: '🥾', description: 'Heavy boot drop into low stance', beat: 0 },
            { id: 'cane_tap', name: 'Cane Flourish & Tap', key: 'W', icon: '🪄', description: 'Two-count cane spin and strike', beat: 1 },
            { id: 'line_glide', name: 'Sideline Stroll Glide', key: 'E', icon: '⚡', description: 'Sync lateral glide across yard', beat: 2 },
            { id: 'chest_pump', name: 'Omega Chest Hit', key: 'R', icon: '💥', description: 'Double hit & brotherhood salute', beat: 3 }
        ]
    },
    {
        id: 'phi_delta_kappa',
        name: 'Phi Delta Kappa',
        greekLetters: 'ΦΔΚ',
        orgType: 'FRATERNITY',
        memberTitle: 'Brother',
        fellowshipLabel: 'Brotherhood',
        colors: { primary: '#991b1b', secondary: '#fef08a', accent: '#dc2626' },
        motto: 'Precision Beyond Measure, Honor in Every Step',
        styleName: 'The Precision Steppers (Blind Turns & Military Snap)',
        description: 'Masters of razor-sharp drill precision, blind pivot turns, rapid hand-clapping sync, and fierce eye contact.',
        jacketName: 'ΦΔΚ Crimson & Cream Varsity Line Jacket',
        lineNameOptions: ['Crimson Precision', 'Dead Freeze', 'Sharp Edge'],
        strollMoves: [
            { id: 'high_snap', name: 'High-Knee Snap', key: 'Q', icon: '🦵', description: '90-degree snap, toe pointed down', beat: 0 },
            { id: 'blind_turn', name: 'Blind Sync Pivot', key: 'W', icon: '🔄', description: '180-degree turn on downbeat', beat: 1 },
            { id: 'rapid_claps', name: 'Triple Hand Claps', key: 'E', icon: '👏', description: 'Rapid 3-count clap combo', beat: 2 },
            { id: 'salute_freeze', name: 'The Stone Salute', key: 'R', icon: '🫡', description: 'Dead freeze facing the judges', beat: 3 }
        ]
    },
    {
        id: 'sigma_theta_gamma',
        name: 'Sigma Theta Gamma',
        greekLetters: 'ΣΘΓ',
        orgType: 'FRATERNITY',
        memberTitle: 'Brother',
        fellowshipLabel: 'Brotherhood',
        colors: { primary: '#1e3a8a', secondary: '#ffffff', accent: '#2563eb' },
        motto: 'Unity, Rhythm, and Unbreakable Fellowship',
        styleName: 'The Groove Syndicate (Crowd Party Strolls & Wave Glides)',
        description: 'Famous for infectious party strolls that hype up the entire student body, wave glides, and call-and-response chants.',
        jacketName: 'ΣΘΓ Royal Blue & Ice White Line Jacket',
        lineNameOptions: ['Wave Rider', 'Blue Velvet', 'Yard Vibe'],
        strollMoves: [
            { id: 'party_glide', name: 'Smooth Yard Glide', key: 'Q', icon: '🕺', description: 'Effortless slide to the 808', beat: 0 },
            { id: 'crowd_wave', name: 'Amphitheater Wave', key: 'W', icon: '🌊', description: 'Arm ripple down the whole line', beat: 1 },
            { id: 'body_roll', name: 'Rhythm Body Drop', key: 'E', icon: '🎵', description: 'Low groove roll & spin bounce', beat: 2 },
            { id: 'call_pose', name: 'Sigma Call-Out', key: 'R', icon: '🔥', description: 'Throw up letters to the crowd', beat: 3 }
        ]
    },
    {
        id: 'kappa_rose_omega',
        name: 'Kappa Rose Omega',
        greekLetters: 'ΚΡΩ',
        orgType: 'SORORITY',
        memberTitle: 'Sister',
        fellowshipLabel: 'Sisterhood',
        colors: { primary: '#be185d', secondary: '#34d399', accent: '#ec4899' },
        motto: 'Grace in Motion, Power in Harmony',
        styleName: 'The Velvet Roses (Poised Strolls & Crisp Sync)',
        description: 'Known across every HBCU quad for silky stroll transitions, regal poise, and show-stopping pink and emerald flair.',
        jacketName: 'ΚΡΩ Pink & Emerald Line Jacket',
        lineNameOptions: ['Velvet Grace', 'Emerald Rose', 'Pearl Precision'],
        strollMoves: [
            { id: 'rose_glide', name: 'Velvet Two-Step', key: 'Q', icon: '🌹', description: 'Silky slide with shoulder dip', beat: 0 },
            { id: 'emerald_snap', name: 'Emerald Finger Snap', key: 'W', icon: '✨', description: 'Sharp snap turn on the 2-count', beat: 1 },
            { id: 'crown_turn', name: 'Crown Spin & Stomp', key: 'E', icon: '👑', description: 'Poised pivot straight into stomp', beat: 2 },
            { id: 'rose_salute', name: 'Omega Rose Pose', key: 'R', icon: '💚', description: 'Signature sisterhood salute', beat: 3 }
        ]
    },
    {
        id: 'delta_iris_psi',
        name: 'Delta Iris Psi',
        greekLetters: 'ΔΙΨ',
        orgType: 'SORORITY',
        memberTitle: 'Sister',
        fellowshipLabel: 'Sisterhood',
        colors: { primary: '#9f1239', secondary: '#fef3c7', accent: '#e11d48' },
        motto: 'Fierce Legacy, Unshakable Sisterhood',
        styleName: 'The Crimson Torch (Power Steps & Fierce Formations)',
        description: 'Commanding steppers famed for electrifying pyramid strolls, thunderous chants, and unstoppable crimson energy.',
        jacketName: 'ΔΙΨ Crimson & Cream Line Jacket',
        lineNameOptions: ['Crimson Storm', 'Torch Bearer', 'Iron Orchid'],
        strollMoves: [
            { id: 'torch_stomp', name: 'Torch Drop Stomp', key: 'Q', icon: '🔥', description: 'Heavy sync stomp & head whip', beat: 0 },
            { id: 'pyramid_clap', name: 'Delta Pyramid Clap', key: 'W', icon: '🔺', description: 'Overhead triangle clap cadence', beat: 1 },
            { id: 'stride_march', name: 'Fierce Yard Stride', key: 'E', icon: '⚡', description: 'Double-time strut down the yard', beat: 2 },
            { id: 'crimson_freeze', name: 'Crimson Freeze', key: 'R', icon: '💎', description: 'Sharp glare freeze for judges', beat: 3 }
        ]
    },
    {
        id: 'zeta_nova_lambda',
        name: 'Zeta Nova Lambda',
        greekLetters: 'ΖΝΛ',
        orgType: 'SORORITY',
        memberTitle: 'Sister',
        fellowshipLabel: 'Sisterhood',
        colors: { primary: '#1d4ed8', secondary: '#f8fafc', accent: '#38bdf8' },
        motto: 'Scholarship, Rhythm, and Royal Radiance',
        styleName: 'The Blue Radiance (Gliding Precision & Clean Hits)',
        description: 'Celebrated for effortless royal-blue glides, mirror-clean unison turns, and crowd-lifting musicality.',
        jacketName: 'ΖΝΛ Royal Blue & Pearl Line Jacket',
        lineNameOptions: ['Blue Radiance', 'Starlight Step', 'Crown Jewel'],
        strollMoves: [
            { id: 'nova_slide', name: 'Starlight Slide', key: 'Q', icon: '💙', description: 'Crisp lateral glide & toe tap', beat: 0 },
            { id: 'pearl_ripple', name: 'Pearl Arm Ripple', key: 'W', icon: '🌊', description: 'Fluid wave across the whole line', beat: 1 },
            { id: 'royal_hop', name: 'Royal Sync Hop', key: 'E', icon: '⭐', description: 'Sync hop straight into bounce', beat: 2 },
            { id: 'lambda_pose', name: 'Zeta Shine Pose', key: 'R', icon: '🤍', description: 'High salute facing the quad', beat: 3 }
        ]
    }
];

export const getGreekOrgById = (orgId?: string): FraternityData | undefined => {
    if (!orgId) return undefined;
    return FRATERNITIES.find(f => f.id === orgId);
};

export const getGreekOrgByName = (name?: string): FraternityData | undefined => {
    if (!name) return undefined;
    return FRATERNITIES.find(f => f.name.toLowerCase() === name.toLowerCase());
};

export const getGreekTopId = (orgId: string): string => `top_greek_${orgId}`;

export const getGreekOrgByTopId = (topId?: string): FraternityData | undefined => {
    if (!topId || !topId.startsWith('top_greek_')) return undefined;
    return getGreekOrgById(topId.slice('top_greek_'.length));
};

export const buildGreekLineJacket = (org: FraternityData): DirectorOutfit => ({
    id: `greek_jacket_${org.id}`,
    name: org.jacketName,
    topColor: org.colors.primary,
    secondaryColor: org.colors.secondary,
    accentColor: org.colors.secondary,
    bottomColor: '#0f172a',
    hatColor: org.colors.primary,
    shoeColor: '#111827',
    style: 'casual',
    topId: getGreekTopId(org.id),
    bottomId: 'bot_jeans',
    hatId: 'hat_cap',
    greekLetters: org.greekLetters,
    orgType: org.orgType,
    logoPlacement: {
        enabled: true,
        logoType: 'CUSTOM',
        position: 'CHEST_CENTER',
        size: 'MEDIUM',
        applyTo: 'CASUAL',
        customText: org.greekLetters,
        fontColor: org.colors.secondary,
    }
});

export const ensureGreekJacketInOutfits = (
    existingOutfits: DirectorOutfit[] | undefined,
    org: FraternityData,
    baseDefaults: DirectorOutfit[] = DEFAULT_STUDENT_OUTFITS
): { outfits: DirectorOutfit[]; jacket: DirectorOutfit; added: boolean } => {
    const jacket = buildGreekLineJacket(org);
    const list = (existingOutfits && existingOutfits.length > 0 ? existingOutfits : baseDefaults).map(o => ({ ...o }));
    const existingIdx = list.findIndex(o => o.id === jacket.id);
    if (existingIdx >= 0) {
        const existing = list[existingIdx];
        if (existing.topId !== jacket.topId || existing.greekLetters !== org.greekLetters) {
            list[existingIdx] = {
                ...existing,
                topId: jacket.topId,
                greekLetters: org.greekLetters,
                orgType: org.orgType,
                logoPlacement: jacket.logoPlacement,
            };
        }
        return { outfits: list, jacket: list[existingIdx], added: false };
    }
    return { outfits: [jacket, ...list], jacket, added: true };
};

interface GreekLifeMiniGameProps {
    careerState: CareerState;
    onUpdateCareer: (updates: Partial<CareerState>) => void;
    onClose: () => void;
}

export const GreekLifeMiniGame: React.FC<GreekLifeMiniGameProps> = ({ careerState, onUpdateCareer, onClose }) => {
    const resolvedOrg =
        getGreekOrgById(careerState.pledgeOrg) ||
        getGreekOrgByName(careerState.socialGroup) ||
        FRATERNITIES[0];

    const [selectedFrat, setSelectedFrat] = useState<FraternityData>(resolvedOrg);
    const [orgFilter, setOrgFilter] = useState<'ALL' | 'FRATERNITY' | 'SORORITY'>('ALL');

    // Stages: 'SELECT_HOUSE' | 'RUSH_INTEREST' | 'PRACTICE_STROLL' | 'PROBATE_CHALLENGE' | 'CROSSED_SUCCESS'
    const initialStage = careerState.pledgeStage === 'CROSSED'
        ? 'CROSSED_SUCCESS'
        : (careerState.pledgeStage === 'PLEDGING' ? 'PRACTICE_STROLL' : 'SELECT_HOUSE');

    const [gameStage, setGameStage] = useState<'SELECT_HOUSE' | 'RUSH_INTEREST' | 'PRACTICE_STROLL' | 'PROBATE_CHALLENGE' | 'CROSSED_SUCCESS'>(initialStage);

    // Pledging / Stroll Rhythm Game State
    const [tempoBpm, setTempoBpm] = useState(128);
    const [, setCurrentBeat] = useState(0);
    const [activeTargetKey, setActiveTargetKey] = useState<'Q' | 'W' | 'E' | 'R'>('Q');
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [feedback, setFeedback] = useState<string>('HIT [Q/W/E/R] ON THE BEAT!');
    const [feedbackColor, setFeedbackColor] = useState('text-yellow-400');
    const [probateProgress, setProbateProgress] = useState(0);
    const [, setStrollPose] = useState<number>(0);
    const [isTimingWindow, setIsTimingWindow] = useState(false);
    const [isPlayingBeat, setIsPlayingBeat] = useState(false);
    const [chosenLineName, setChosenLineName] = useState<string>(careerState.lineName || '');
    const [wardrobeStatus, setWardrobeStatus] = useState<'EQUIPPED' | 'ADDED' | ''>('');

    const beatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const windowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Backfill jacket into wardrobe for players who already crossed in older saves
    useEffect(() => {
        if (careerState.pledgeStage !== 'CROSSED') return;
        const org = getGreekOrgById(careerState.pledgeOrg) || getGreekOrgByName(careerState.socialGroup);
        if (!org) return;
        const { outfits, jacket, added } = ensureGreekJacketInOutfits(careerState.outfits, org);
        const expectedTopId = getGreekTopId(org.id);
        const needsCasualUpgrade = careerState.casualOutfit?.id === jacket.id && careerState.casualOutfit.topId !== expectedTopId;
        const needsListUpgrade = outfits.some((o, i) => o.id === jacket.id && careerState.outfits?.[i]?.topId !== expectedTopId);
        if (added || needsListUpgrade || needsCasualUpgrade) {
            onUpdateCareer({
                outfits,
                pledgeOrg: org.id,
                socialGroup: org.name,
                ...(needsCasualUpgrade ? { casualOutfit: jacket } : {}),
            });
            setWardrobeStatus(needsCasualUpgrade || careerState.casualOutfit?.id === jacket.id ? 'EQUIPPED' : 'ADDED');
        } else if (careerState.casualOutfit?.id === jacket.id || careerState.casualOutfit?.topId === expectedTopId) {
            setWardrobeStatus('EQUIPPED');
        }
    }, [careerState.pledgeStage, careerState.pledgeOrg, careerState.socialGroup]);

    useEffect(() => {
        if (careerState.lineName && !chosenLineName) {
            setChosenLineName(careerState.lineName);
        }
    }, [careerState.lineName]);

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
        jacketStyle: 'frat_jacket',
        pantsStyle: 'regular',
        isDrumMajor: false,
        logoPlacement: {
            enabled: true,
            logoType: 'CUSTOM',
            position: 'CHEST_CENTER',
            size: 'MEDIUM',
            applyTo: 'CASUAL',
            customText: selectedFrat.greekLetters,
            fontColor: selectedFrat.colors.secondary,
        }
    };

    // Rhythm Metronome Loop
    useEffect(() => {
        if (gameStage === 'PRACTICE_STROLL' || gameStage === 'PROBATE_CHALLENGE') {
            setIsPlayingBeat(true);
            const intervalMs = (60 / tempoBpm) * 1000;

            const beatStep = () => {
                setCurrentBeat(prev => {
                    const next = (prev + 1) % 4;
                    const keys: ('Q' | 'W' | 'E' | 'R')[] = ['Q', 'W', 'E', 'R'];
                    setActiveTargetKey(keys[next]);
                    setStrollPose(next);

                    if (next === 0) {
                        soundManager.playDrumHit();
                    } else {
                        soundManager.playClick();
                    }

                    setIsTimingWindow(true);
                    if (windowTimerRef.current) clearTimeout(windowTimerRef.current);
                    windowTimerRef.current = setTimeout(() => {
                        setIsTimingWindow(false);
                    }, 260);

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

    const handleHitMove = (key: 'Q' | 'W' | 'E' | 'R') => {
        const move = selectedFrat.strollMoves.find(m => m.key === key);
        if (!move) return;

        if (isTimingWindow && activeTargetKey === key) {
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
            soundManager.playBuzzer();
            setCombo(0);
            setFeedback('OFF-BEAT! Tap on the highlighted pad!');
            setFeedbackColor('text-rose-400');
        }
    };

    // Keyboard support
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (gameStage !== 'PRACTICE_STROLL' && gameStage !== 'PROBATE_CHALLENGE') return;
            const k = e.key.toUpperCase();
            if (['Q', 'W', 'E', 'R'].includes(k)) {
                handleHitMove(k as 'Q' | 'W' | 'E' | 'R');
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isTimingWindow, activeTargetKey, gameStage, combo, selectedFrat]);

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

        const { outfits, jacket } = ensureGreekJacketInOutfits(careerState.outfits, selectedFrat);
        const keepLineName = selectedFrat.lineNameOptions.includes(chosenLineName as any)
            ? chosenLineName
            : undefined;

        onUpdateCareer({
            socialGroup: selectedFrat.name,
            pledgeOrg: selectedFrat.id,
            pledgeStage: 'CROSSED',
            pledgeProgress: 100,
            strollSkill: 100,
            lineName: keepLineName,
            sectionHype: Math.min(100, (careerState.sectionHype || 50) + 30),
            directorTrust: Math.min(100, (careerState.directorTrust || 50) + 15),
            unlockedItems: newUnlocked,
            outfits,
            casualOutfit: jacket,
            wallet: (careerState.wallet || 0) + 100
        });

        setWardrobeStatus('EQUIPPED');
        setGameStage('CROSSED_SUCCESS');
    };

    const handleSelectLineName = (name: string) => {
        soundManager.playSuccess();
        setChosenLineName(name);
        onUpdateCareer({ lineName: name });
    };

    const handleEquipJacketNow = () => {
        const { outfits, jacket } = ensureGreekJacketInOutfits(careerState.outfits, selectedFrat);
        soundManager.playClick();
        onUpdateCareer({ outfits, casualOutfit: jacket });
        setWardrobeStatus('EQUIPPED');
    };

    const filteredOrgs = orgFilter === 'ALL'
        ? FRATERNITIES
        : FRATERNITIES.filter(f => f.orgType === orgFilter);

    const isWearingJacket =
        careerState.casualOutfit?.id === `greek_jacket_${selectedFrat.id}` ||
        careerState.casualOutfit?.topId === getGreekTopId(selectedFrat.id);

    return (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-1.5 sm:p-3 font-sans text-white select-none overflow-y-auto">
            <div className="w-full max-w-4xl bg-slate-900 border-2 sm:border-4 border-yellow-500/80 rounded-xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[94dvh]">

                {/* Header */}
                <div className="bg-slate-950 px-3 py-2.5 sm:px-6 sm:py-3.5 border-b-2 border-slate-800 flex justify-between items-center gap-2 shrink-0">
                    <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                        <span className="text-xl sm:text-2xl shrink-0">🏛️</span>
                        <div className="min-w-0">
                            <div className="text-[9px] sm:text-xs font-black uppercase tracking-widest text-yellow-400 truncate">
                                GREEK ROW &amp; STROLL LINE
                            </div>
                            <div className="text-xs sm:text-base font-black text-white truncate">
                                {selectedFrat.name} ({selectedFrat.greekLetters})
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                        <div className="text-[10px] sm:text-xs font-mono text-gray-400 hidden sm:block">
                            Status: <span className="text-emerald-400 font-bold uppercase">{careerState.pledgeStage || 'RUSHING'}</span>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded cursor-pointer transition-colors whitespace-nowrap"
                        >
                            ✕ EXIT
                        </button>
                    </div>
                </div>

                {/* STAGE 1: HOUSE SELECTION */}
                {gameStage === 'SELECT_HOUSE' && (
                    <div className="p-3 sm:p-6 flex-grow overflow-y-auto flex flex-col gap-3 sm:gap-5">
                        <div className="text-center max-w-xl mx-auto">
                            <h2 className="text-lg sm:text-2xl font-black text-yellow-400 mb-1 uppercase tracking-tight">
                                Visit Greek Row Houses
                            </h2>
                            <p className="text-[11px] sm:text-xs text-gray-300">
                                Rush a fraternity or sorority, learn their stroll, unlock their line jacket in your wardrobe, and pick your line name.
                            </p>
                        </div>

                        {/* Filter Tabs */}
                        <div className="flex justify-center gap-1.5 sm:gap-2">
                            {([
                                { id: 'ALL', label: `ALL (${FRATERNITIES.length})` },
                                { id: 'FRATERNITY', label: 'FRATS (3)' },
                                { id: 'SORORITY', label: 'SORORITIES (3)' },
                            ] as const).map(tab => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setOrgFilter(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black border cursor-pointer transition-colors ${
                                        orgFilter === tab.id
                                            ? 'bg-yellow-500 text-black border-yellow-300'
                                            : 'bg-slate-950 text-gray-300 border-gray-700 hover:border-gray-500'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 pb-2">
                            {filteredOrgs.map(frat => (
                                <div
                                    key={frat.id}
                                    onClick={() => setSelectedFrat(frat)}
                                    className={`p-3.5 sm:p-5 rounded-xl border-2 flex flex-col justify-between cursor-pointer transition-all ${
                                        selectedFrat.id === frat.id
                                            ? 'bg-slate-800 border-yellow-400 shadow-xl'
                                            : 'bg-slate-950 border-gray-800 hover:border-gray-600'
                                    }`}
                                >
                                    <div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-2xl sm:text-3xl font-black tracking-widest text-yellow-400 font-mono">
                                                {frat.greekLetters}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                                    frat.orgType === 'SORORITY'
                                                        ? 'bg-pink-900/70 text-pink-200 border border-pink-500/50'
                                                        : 'bg-blue-900/70 text-blue-200 border border-blue-500/50'
                                                }`}>
                                                    {frat.orgType === 'SORORITY' ? 'Sorority' : 'Frat'}
                                                </span>
                                                <div className="w-3.5 h-3.5 rounded-full border border-white/40" style={{ backgroundColor: frat.colors.primary }} />
                                                <div className="w-3.5 h-3.5 rounded-full border border-white/40" style={{ backgroundColor: frat.colors.secondary }} />
                                            </div>
                                        </div>

                                        <h3 className="font-black text-base sm:text-lg text-white mb-0.5">{frat.name}</h3>
                                        <div className="text-[11px] font-bold text-yellow-300 mb-1.5">{frat.styleName}</div>
                                        <p className="text-[11px] text-gray-400 mb-2 leading-relaxed">{frat.description}</p>
                                        <div className="text-[10px] text-emerald-300/90 mb-2">
                                            🧥 Unlocks: <span className="font-bold">{frat.jacketName}</span>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-[10px] text-gray-500 italic mb-2.5">"{frat.motto}"</div>
                                        <Button
                                            onClick={() => { setSelectedFrat(frat); setGameStage('RUSH_INTEREST'); }}
                                            className="w-full !text-xs !py-2 !font-black !bg-yellow-500 hover:!bg-yellow-400 !text-black shadow"
                                        >
                                            RUSH {frat.greekLetters} ➔
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STAGE 2: RUSH INTEREST MEETING */}
                {gameStage === 'RUSH_INTEREST' && (
                    <div className="p-4 sm:p-8 flex-grow overflow-y-auto flex flex-col items-center justify-center text-center max-w-xl mx-auto w-full">
                        <span className="text-4xl sm:text-5xl mb-2 sm:mb-3">🤝</span>
                        <h2 className="text-lg sm:text-2xl font-black text-yellow-400 mb-1 uppercase">
                            {selectedFrat.orgType === 'SORORITY' ? 'Sorority Interest Meeting' : 'Fraternity Interest Meeting'}
                        </h2>
                        <h3 className="text-sm sm:text-lg font-bold text-white mb-3 sm:mb-4">
                            {selectedFrat.name} ({selectedFrat.greekLetters})
                        </h3>

                        <div className="bg-slate-950 p-3.5 sm:p-4 rounded-xl border border-gray-800 text-left space-y-2 mb-5 text-[11px] sm:text-xs text-gray-300 w-full">
                            <div>
                                <strong className="text-white">Chapter Dean:</strong> "Welcome to the yard, candidate. In {selectedFrat.name}, you don't just march with sound—you walk with pride, unity, and ground-shaking footwork."
                            </div>
                            <div>
                                <strong className="text-yellow-400">Pledge Task:</strong> Learn the 4 signature stroll moves and hit your beats during the Probate Showcase.
                            </div>
                            <div>
                                <strong className="text-emerald-400">Crossing Rewards:</strong> Official <span className="text-white font-bold">{selectedFrat.jacketName}</span> unlocked as a swappable Top in your dorm wardrobe, official <span className="text-white font-bold">{selectedFrat.memberTitle}</span> status, and your choice of 3 custom line names!
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-4 w-full">
                            <Button onClick={() => setGameStage('SELECT_HOUSE')} variant="secondary" className="flex-1 !text-xs !py-2.5 sm:!py-3">
                                OTHER HOUSES
                            </Button>
                            <Button onClick={handleAcceptRush} className="flex-1 !text-xs !py-2.5 sm:!py-3 !bg-emerald-600 hover:!bg-emerald-500 !font-black">
                                ACCEPT BID &amp; PLEDGE ⚡
                            </Button>
                        </div>
                    </div>
                )}

                {/* STAGE 3 & 4: PRACTICE STROLL & PROBATE CHALLENGE */}
                {(gameStage === 'PRACTICE_STROLL' || gameStage === 'PROBATE_CHALLENGE') && (
                    <div className="p-3 sm:p-6 flex-grow overflow-y-auto flex flex-col justify-between gap-2.5 sm:gap-4">
                        {/* Top Info Bar */}
                        <div className="flex justify-between items-center gap-2">
                            <div className="min-w-0">
                                <span className="text-[10px] sm:text-xs bg-purple-900/60 border border-purple-500 text-purple-200 px-2 py-0.5 rounded font-black uppercase inline-block">
                                    {gameStage === 'PROBATE_CHALLENGE' ? '🔥 PROBATE SHOW' : '👟 STROLL PRACTICE'}
                                </span>
                                <div className="text-[10px] sm:text-xs text-gray-400 mt-0.5">{tempoBpm} BPM</div>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="text-[10px] sm:text-xs text-gray-400">
                                    COMBO: <span className="text-emerald-400 font-black">{combo}x</span>
                                </div>
                                <div className="text-[10px] sm:text-xs text-yellow-400 font-bold">SCORE: {score}</div>
                            </div>
                        </div>

                        {/* Visual Stage: Player and Line Performing */}
                        <div className="bg-gradient-to-t from-slate-950 via-slate-900 to-black p-3 sm:p-6 rounded-xl sm:rounded-2xl border-2 border-slate-800 relative overflow-hidden flex flex-col items-center justify-center min-h-[160px] sm:min-h-[210px]">
                            <div className="absolute top-0 left-8 w-28 h-28 bg-purple-500/10 blur-3xl rounded-full pointer-events-none" />
                            <div className="absolute top-0 right-8 w-28 h-28 bg-amber-500/10 blur-3xl rounded-full pointer-events-none" />

                            <div className="flex items-center justify-center gap-2 sm:gap-6 z-10 scale-[0.82] sm:scale-110">
                                <div className="opacity-70 scale-90">
                                    <BandMemberVisual
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={0.95}
                                    />
                                </div>
                                <div className="z-20 scale-105">
                                    <BandMemberVisual
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={1.15}
                                    />
                                </div>
                                <div className="opacity-70 scale-90">
                                    <BandMemberVisual
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        isPlaying={isPlayingBeat}
                                        scale={0.95}
                                    />
                                </div>
                            </div>

                            <div className={`mt-2 sm:mt-4 text-[10px] sm:text-xs font-black tracking-wider uppercase font-mono text-center ${feedbackColor} drop-shadow`}>
                                {feedback}
                            </div>

                            <div className="w-full max-w-md mt-2.5 sm:mt-4">
                                <div className="flex justify-between text-[9px] sm:text-[10px] text-gray-400 font-mono mb-1">
                                    <span>{gameStage === 'PROBATE_CHALLENGE' ? 'PROBATE RATING' : 'LINE MASTERY'}</span>
                                    <span>{probateProgress}%</span>
                                </div>
                                <div className="w-full h-2 sm:h-2.5 bg-gray-800 rounded-full overflow-hidden border border-gray-700">
                                    <div
                                        className="h-full bg-gradient-to-r from-yellow-500 to-emerald-400 transition-all duration-150"
                                        style={{ width: `${probateProgress}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Interactive Move Pads */}
                        <div>
                            <div className="text-[10px] sm:text-[11px] text-gray-400 text-center mb-1.5 font-mono">
                                TAP THE HIGHLIGHTED PAD (OR PRESS Q / W / E / R):
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {selectedFrat.strollMoves.map(m => {
                                    const isTarget = activeTargetKey === m.key;
                                    return (
                                        <button
                                            key={m.id}
                                            type="button"
                                            onClick={() => handleHitMove(m.key as 'Q' | 'W' | 'E' | 'R')}
                                            className={`p-2.5 sm:p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all cursor-pointer active:scale-95 min-h-[72px] ${
                                                isTarget && isTimingWindow
                                                    ? 'bg-yellow-500 border-white text-black font-black shadow-lg scale-[1.03]'
                                                    : 'bg-slate-800 border-gray-700 text-gray-200 hover:bg-slate-700'
                                            }`}
                                        >
                                            <span className="text-xl sm:text-2xl mb-0.5">{m.icon}</span>
                                            <span className="text-[10px] sm:text-xs font-black tracking-wide uppercase text-center leading-tight">
                                                [{m.key}] {m.name}
                                            </span>
                                            <span className="text-[9px] opacity-70 mt-0.5 hidden sm:block text-center">{m.description}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Controls Bottom */}
                        <div className="flex flex-wrap justify-between items-center gap-2 pt-2.5 border-t border-slate-800">
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setTempoBpm(b => Math.max(100, b - 8))}
                                    className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-[10px] sm:text-[11px] font-bold cursor-pointer"
                                >
                                    - BPM
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTempoBpm(b => Math.min(150, b + 8))}
                                    className="px-2 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-[10px] sm:text-[11px] font-bold cursor-pointer"
                                >
                                    + BPM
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
                                    className="!text-[11px] sm:!text-xs !py-2 !px-3.5 sm:!px-5 !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg"
                                >
                                    START PROBATE ➔
                                </Button>
                            )}

                            {gameStage === 'PROBATE_CHALLENGE' && (
                                <button
                                    type="button"
                                    onClick={() => setGameStage('PRACTICE_STROLL')}
                                    className="text-[11px] text-gray-400 hover:text-white underline cursor-pointer"
                                >
                                    Back to Practice
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* STAGE 5: CROSSED SUCCESS & 3-OPTION LINE NAME PICKER */}
                {gameStage === 'CROSSED_SUCCESS' && (
                    <div className="p-4 sm:p-6 flex-grow overflow-y-auto flex flex-col items-center text-center max-w-2xl mx-auto w-full gap-3 sm:gap-4">
                        <div className="flex flex-col items-center">
                            <span className="text-4xl sm:text-5xl mb-1 animate-bounce">🏆</span>
                            <div className="text-[10px] sm:text-xs font-black tracking-widest text-yellow-400 uppercase font-mono">
                                PROBATE COMPLETE!
                            </div>
                            <h2 className="text-xl sm:text-3xl font-black text-white uppercase tracking-tight leading-tight">
                                YOU CROSSED THE BURNING SANDS!
                            </h2>
                            <h3 className="text-sm sm:text-lg font-bold text-yellow-300 mt-0.5">
                                {selectedFrat.name} ({selectedFrat.greekLetters})
                            </h3>
                            {chosenLineName && (
                                <div className="mt-1.5 inline-flex items-center gap-1.5 bg-emerald-950 border border-emerald-400/70 px-3 py-1 rounded-full text-xs font-black text-emerald-300">
                                    <span>{selectedFrat.memberTitle}</span>
                                    <span>"{chosenLineName}"</span>
                                </div>
                            )}
                        </div>

                        {/* Live Jacket Preview + Rewards */}
                        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 w-full bg-slate-950 p-3.5 sm:p-4 rounded-2xl border-2 border-yellow-500/50 shadow-xl items-center">
                            <div className="flex flex-col items-center justify-center bg-slate-900/90 rounded-xl p-2 border border-slate-700/80">
                                <div className="scale-90 sm:scale-100">
                                    <BandMemberVisual
                                        appearance={careerState.playerAppearance}
                                        instrument={InstrumentType.MACE}
                                        uniform={fratUniform}
                                        scale={0.95}
                                    />
                                </div>
                                <span className="text-[9px] font-black uppercase text-yellow-300 mt-1">
                                    {selectedFrat.greekLetters} LINE JACKET
                                </span>
                            </div>

                            <div className="text-left space-y-1.5 text-[11px] sm:text-xs text-gray-200">
                                <div className="pb-1.5 border-b border-gray-800 flex items-center justify-between gap-2 flex-wrap">
                                    <span className="font-black text-emerald-400 uppercase text-[10px] sm:text-xs">
                                        OFFICIAL {selectedFrat.memberTitle.toUpperCase()} &amp; MASTER STEPPER
                                    </span>
                                    <button
                                        type="button"
                                        onClick={handleEquipJacketNow}
                                        className={`text-[10px] font-black px-2 py-0.5 rounded border cursor-pointer ${
                                            isWearingJacket || wardrobeStatus === 'EQUIPPED'
                                                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200'
                                                : 'bg-yellow-500 hover:bg-yellow-400 border-yellow-300 text-black'
                                        }`}
                                    >
                                        {isWearingJacket || wardrobeStatus === 'EQUIPPED' ? '✓ WORN' : 'EQUIP JACKET'}
                                    </button>
                                </div>
                                <div className="flex justify-between items-start gap-2 py-0.5 border-b border-gray-900">
                                    <span className="shrink-0">🧥 Wardrobe:</span>
                                    <span className="font-bold text-yellow-400 text-right">{selectedFrat.jacketName}</span>
                                </div>
                                <div className="flex justify-between items-center py-0.5 border-b border-gray-900">
                                    <span>🔥 Stroll Skill:</span>
                                    <span className="font-bold text-emerald-400">100 / 100</span>
                                </div>
                                <div className="flex justify-between items-center py-0.5 border-b border-gray-900">
                                    <span>📣 Hype &amp; Acclaim:</span>
                                    <span className="font-bold text-blue-400">+30 Section Hype</span>
                                </div>
                                <div className="flex justify-between items-center py-0.5">
                                    <span>💵 {selectedFrat.fellowshipLabel} Gift:</span>
                                    <span className="font-bold text-green-400">+$100 Stipend</span>
                                </div>
                            </div>
                        </div>

                        {/* 3-OPTION LINE NAME PICKER */}
                        <div className="w-full bg-slate-950 p-3.5 sm:p-4 rounded-2xl border-2 border-purple-500/60 shadow-lg text-left">
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-purple-300">
                                    ✨ Choose Your {selectedFrat.greekLetters} {selectedFrat.orgType === 'SORORITY' ? 'Sorority' : 'Frat'} Line Name
                                </div>
                                <span className="text-[9px] sm:text-[10px] font-mono text-gray-400">
                                    {chosenLineName ? 'Selected ✓' : 'Pick 1 of 3'}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {selectedFrat.lineNameOptions.map((option, idx) => {
                                    const active = chosenLineName === option;
                                    return (
                                        <button
                                            key={option}
                                            type="button"
                                            onClick={() => handleSelectLineName(option)}
                                            className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer active:scale-[0.98] ${
                                                active
                                                    ? 'text-black border-white shadow-lg scale-[1.01]'
                                                    : 'bg-slate-900 border-slate-700 hover:border-yellow-400/70 text-white'
                                            }`}
                                            style={active ? { backgroundColor: selectedFrat.colors.secondary } : undefined}
                                        >
                                            <div className={`text-[9px] font-mono uppercase font-bold ${active ? 'text-black/70' : 'text-gray-400'}`}>
                                                Option {idx + 1} {active ? '• ACTIVE' : ''}
                                            </div>
                                            <div className="text-sm sm:text-base font-black leading-tight mt-0.5">
                                                "{option}"
                                            </div>
                                            <div className={`text-[10px] mt-1 ${active ? 'text-black/80 font-bold' : 'text-gray-400'}`}>
                                                {selectedFrat.memberTitle} of {selectedFrat.greekLetters}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 w-full pb-1">
                            <Button
                                onClick={() => setGameStage('PRACTICE_STROLL')}
                                variant="secondary"
                                className="flex-1 !text-xs !py-2.5 sm:!py-3"
                            >
                                PRACTICE STROLLS
                            </Button>
                            <Button
                                onClick={onClose}
                                className="flex-1 !text-xs !py-2.5 sm:!py-3 !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg"
                            >
                                {chosenLineName ? `RETURN AS "${chosenLineName}" 🎓` : 'RETURN TO CAMPUS 🎓'}
                            </Button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};
