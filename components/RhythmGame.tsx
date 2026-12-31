
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Shield, Star, Crown, Zap, Flame, Music, Hexagon, Triangle } from 'lucide-react';
import { RhythmNote, Uniform, BandMember, InstrumentType, Moment, InstrumentDesign, GameState, SongCategory, MusicTrack, Drill, BandPose } from '../types';

const PREDEFINED_LOGOS = [
    { id: 'shield', icon: Shield },
    { id: 'star', icon: Star },
    { id: 'crown', icon: Crown },
    { id: 'zap', icon: Zap },
    { id: 'flame', icon: Flame },
    { id: 'music', icon: Music },
    { id: 'hexagon', icon: Hexagon },
    { id: 'triangle', icon: Triangle },
];

import { DEFAULT_UNIFORMS, DEFAULT_INSTRUMENT_DESIGNS, INITIAL_TRACKS, GRID_SIZE, DEFAULT_DRUM_TUNING, getSectionDisplayName } from '../constants';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { MassBandSectionId, SectionGateState, getTrackFullDurationSec } from '../services/massBandTypes';
import { BandMemberVisual } from './BandMemberVisual';
import { Button } from './Button';
import { DrumTuningLab } from './DrumTuningLab';
import { PerformanceGradeOverview } from './PerformanceGradeOverview';
import { evaluatePerformance } from '../services/gradeEvaluator';
import { PerformanceGradeOverviewData } from '../types';

export type CameraAngle =
  | 'WIDE'
  | 'BRASS'
  | 'TRUMPET'
  | 'TROMBONE'
  | 'TUBA'
  | 'WOODWINDS'
  | 'DRUMLINE'
  | 'SNARE'
  | 'TENOR'
  | 'DRUM_MAJOR'
  | 'MAJORETTES'
  | 'GUARD'
  | 'CROWD';

export interface RhythmPerformanceStats {
  score: number;
  crowdEnergy: number;
  accuracy: number;
  totalNotes: number;
  hitNotes: number;
  maxCombo: number;
  perfectHits: number;
  greatHits: number;
  goodHits: number;
  missCount: number;
  earlyHits: number;
  lateHits: number;
  crankHits: number;
}

const getSectionCameraAngle = (inst?: InstrumentType): CameraAngle => {
  switch (inst) {
    case InstrumentType.SNARE:
      return 'SNARE';
    case InstrumentType.TENOR_QUADS:
    case InstrumentType.TENOR_CHEST:
    case InstrumentType.TENOR_WAIST:
      return 'TENOR';
    case InstrumentType.BASS:
    case InstrumentType.CYMBAL:
      return 'DRUMLINE';
    case InstrumentType.TRUMPET:
      return 'TRUMPET';
    case InstrumentType.TROMBONE:
      return 'TROMBONE';
    case InstrumentType.MELLOPHONE:
    case InstrumentType.BARITONE:
      return 'BRASS';
    case InstrumentType.TUBA:
      return 'TUBA';
    case InstrumentType.PICCOLO:
    case InstrumentType.FLUTE:
    case InstrumentType.CLARINET:
    case InstrumentType.SAX:
      return 'WOODWINDS';
    case InstrumentType.MACE:
      return 'DRUM_MAJOR';
    case InstrumentType.MAJORETTE:
      return 'MAJORETTES';
    case InstrumentType.GUARD:
      return 'GUARD';
    default:
      return 'BRASS';
  }
};

export interface MassBandStageConfig {
  waitForStart: boolean;
  countdownLabel: string | null;
  roomSeed: string;
  initialTimeLeftSec?: number;
  localGate: SectionGateState;
  sectionLabel: string;
  sectionIcon: string;
  myPlayerId: string;
  feedbackBanner?: { text: string; tone: 'good' | 'glitch' | 'drop' } | null;
  sectionsSummary: Array<{
    id: MassBandSectionId;
    shortLabel: string;
    icon: string;
    activeCount: number;
    glitchCount: number;
    totalCount: number;
    gain: number;
    isMine: boolean;
    players: Array<{ id: string; name: string; score: number; gateState: SectionGateState }>;
  }>;
  memberGates: Record<string, SectionGateState>;
  onGateHit: (stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number; isPerfect: boolean }) => void;
  onGateMiss: (missDelta: number, stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number }) => void;
  onGateBadTap: (stats: { score: number; combo: number; maxCombo: number; hitNotes: number; missCount: number }) => void;
}

interface RhythmGameProps {
  onComplete: (score: number, crowdEnergy: number, accuracy?: number, playedTrack?: MusicTrack, stats?: RhythmPerformanceStats) => void;
  onCaptureMoment?: (moment: Moment) => void;
  difficulty: 'easy' | 'medium' | 'hard';
  uniform?: Uniform;
  dmUniform?: Uniform;
  majoretteUniform?: Uniform;
  guardUniform?: Uniform;
  members?: BandMember[];
  isHalftime?: boolean;
  activeDrill?: Drill;
  drillFrameIndex?: number;
  environment?: 'STADIUM' | 'PARADE' | 'CONCERT' | 'ARENA';
  tuneType?: string;
  inputMode?: 'PC' | 'MOBILE' | 'TABLET';
  instrumentDesigns?: GameState['instrumentDesigns'];
  logoGrid?: string[];
  allowedCategories?: SongCategory[];
  musicLibrary?: MusicTrack[];
  autoPlay?: boolean;
  forceTrack?: MusicTrack;
  skill?: number; // Band skill level (0-100)
  logoText?: string;
  gameState?: GameState;
  director?: any;
  isMarching?: boolean;
  isMarchingOut?: boolean;
  forcedCameraAngle?: CameraAngle | null;
  onCameraAngleChange?: (angle: CameraAngle) => void;
  massBandConfig?: MassBandStageConfig;
}

interface HitFeedback {
    id: number;
    text: string;
    color: string;
    lane: number;
}

export const RhythmGame: React.FC<RhythmGameProps> = ({ 
    onComplete, 
    onCaptureMoment,
    difficulty, 
    uniform, 
    dmUniform,
    majoretteUniform,
    guardUniform,
    members = [], 
    isHalftime,
    environment = 'STADIUM',
    tuneType,
    inputMode = 'PC',
    instrumentDesigns = DEFAULT_INSTRUMENT_DESIGNS,
    logoGrid,
    logoText,
    allowedCategories,
    musicLibrary,
    autoPlay = false,
    skill = 50,
    activeDrill,
    drillFrameIndex,
    gameState,
    director,
    isMarching,
    isMarchingOut,
    forceTrack,
    forcedCameraAngle,
    onCameraAngleChange,
    massBandConfig
}) => {
    const getDirectorUniform = (): Uniform | undefined => {
        if (!director) return undefined;
        const activeOutfit = director.outfits?.find((o: any) => o.id === director.currentOutfitId) || director.outfits?.[0];
        if (!activeOutfit) return undefined;

        let hatStyle: any = 'none';
        if (activeOutfit.hatId === 'hat_shako') hatStyle = 'shako';
        else if (activeOutfit.hatId === 'hat_beanie') hatStyle = 'beret';
        else if (activeOutfit.hatId === 'hat_cap') hatStyle = 'cap';
        else if (activeOutfit.hatId === 'hat_bucket') hatStyle = 'bucket';
        else if (activeOutfit.hatId === 'hat_stetson') hatStyle = 'stetson';
        else if (activeOutfit.hatId === 'hat_bearskin') hatStyle = 'bearskin';
        else if (activeOutfit.hatId === 'hat_tall_shako') hatStyle = 'tall_shako';
        else if (activeOutfit.hatId === 'hat_fedora') hatStyle = 'fedora';
        else if (activeOutfit.hatId === 'hat_trilby') hatStyle = 'trilby';
        else if (activeOutfit.hatId === 'hat_bowler') hatStyle = 'bowler';
        else if (activeOutfit.hatId === 'hat_pride') hatStyle = 'pride_hat';

        let jacketStyle: any = 'tshirt';
        if (activeOutfit.topId === 'top_varsity') jacketStyle = 'varsity';
        else if (activeOutfit.topId === 'top_hoodie') jacketStyle = 'hoodie';
        else if (activeOutfit.topId === 'top_suit') jacketStyle = 'suit';
        else if (activeOutfit.topId === 'top_hbcu') jacketStyle = 'hbcu_heritage'; 
        else if (activeOutfit.topId === 'top_windbreaker') jacketStyle = 'windbreaker';
        else if (activeOutfit.topId === 'top_polo') jacketStyle = 'polo';
        else if (activeOutfit.topId === 'top_unitard') jacketStyle = 'unitard';
        else if (activeOutfit.topId === 'top_dress') jacketStyle = 'dress';
        else if (activeOutfit.topId === 'top_bodysuit') jacketStyle = 'bodysuit';
        else if (activeOutfit.topId === 'top_tunic') jacketStyle = 'tunic';
        else if (activeOutfit.topId === 'top_pride_shirt') jacketStyle = 'pride_shirt';

        let pantsStyle: any = 'regular';
        if (activeOutfit.bottomId === 'bot_shorts') pantsStyle = 'shorts';
        else if (activeOutfit.bottomId === 'bot_slacks') pantsStyle = 'slacks';
        else if (activeOutfit.bottomId === 'bot_skirt') pantsStyle = 'skirt';
        else if (activeOutfit.bottomId === 'bot_leggings') pantsStyle = 'leggings';
        else if (activeOutfit.bottomId === 'bottom_pride_pants') pantsStyle = 'pride_pants';

        return {
            id: 'dir_preview',
            name: 'Director Preview',
            jacketColor: activeOutfit.topColor || '#fff',
            pantsColor: activeOutfit.bottomColor || '#000',
            hatColor: activeOutfit.topColor || '#fff', 
            plumeColor: activeOutfit.secondaryColor || activeOutfit.accentColor || 'transparent',
            accentColor: activeOutfit.accentColor || '#f00', 
            hatStyle,
            jacketStyle,
            pantsStyle,
            topId: activeOutfit.topId,
            bottomId: activeOutfit.bottomId,
            hatId: activeOutfit.hatId,
            logoPlacement: activeOutfit.logoPlacement
        } as Uniform;
    };

    const isMassBand = Boolean(massBandConfig);
    const massBandWaiting = Boolean(massBandConfig?.waitForStart);
    const massBandConfigRef = useRef(massBandConfig);
    massBandConfigRef.current = massBandConfig;
    const massBandWaitingRef = useRef(massBandWaiting);
    massBandWaitingRef.current = massBandWaiting;
    const massBandStartedAudioRef = useRef(false);
    const massBandPrngRef = useRef<() => number>(() => Math.random());
    const [showMassBandMixer, setShowMassBandMixer] = useState(true);

    // Game State
    const [playState, setPlayState] = useState<'SELECT' | 'PLAYING'>(() => (massBandConfig && forceTrack ? 'PLAYING' : 'SELECT'));
    const [selectedCategory, setSelectedCategory] = useState<SongCategory>(allowedCategories ? allowedCategories[0] : 'HYPE');
    const [currentTrack, setCurrentTrack] = useState<MusicTrack | null>(() => (massBandConfig && forceTrack ? forceTrack : null));
    const notesRef = useRef<RhythmNote[]>([]);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [health, setHealth] = useState(50);
    const [crowdEnergy, setCrowdEnergy] = useState(50);
    const [timeLeft, setTimeLeft] = useState(() => {
        if (massBandConfig?.initialTimeLeftSec && massBandConfig.initialTimeLeftSec > 0) {
            return massBandConfig.initialTimeLeftSec;
        }
        if (massBandConfig && forceTrack) {
            return getTrackFullDurationSec(forceTrack);
        }
        return environment === 'PARADE' ? 120 : 60;
    }); 
    const [hitFeedbacks, setHitFeedbacks] = useState<HitFeedback[]>([]);
    const [audioError, setAudioError] = useState<string | null>(null);
    const [activeLanes, setActiveLanes] = useState<boolean[]>([false, false, false, false]);
    
    // Juice State
    const [shake, setShake] = useState(0);
    const [impact, setImpact] = useState(0); // Impact frames filter
    const [perfectBurst, setPerfectBurst] = useState<{x: number, y: number, id: number}[]>([]);
    const [isCranking, setIsCranking] = useState(false);
    const [crankMeter, setCrankMeter] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [showDrumTuningModal, setShowDrumTuningModal] = useState(false);

    // Touch tracking for swipes
    const touchStartRef = useRef<{ [lane: number]: { x: number, y: number } }>({});

    const crankMeterRef = useRef(0);
    const isCrankingRef = useRef(false);
    const messUpTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const missTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const getUserVolumes = () => {
        const master = (gameState?.settings?.masterVolume ?? 80) / 100;
        const sfx = (gameState?.settings?.sfxVolume ?? 100) * master;
        const music = (gameState?.settings?.musicVolume ?? 60) * master;
        return { sfx, music };
    };

    useEffect(() => {
        crankMeterRef.current = crankMeter;
    }, [crankMeter]);

    useEffect(() => {
        isCrankingRef.current = isCranking;
    }, [isCranking]);

    // Cleanup audio on unmount
    useEffect(() => {
        return () => {
            if (messUpTimeoutRef.current) clearTimeout(messUpTimeoutRef.current);
            if (missTimeoutRef.current) clearTimeout(missTimeoutRef.current);
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            const { sfx, music } = getUserVolumes();
            soundManager.setMessedUp(false);
            soundManager.setVolume(sfx, music);
            soundManager.stopSequence();
            soundManager.stopMusicCycle();
        };
    }, []);

    // Stats Tracking
    const [totalNotes, setTotalNotes] = useState(0);
    const [hitNotes, setHitNotes] = useState(0);
    const [maxCombo, setMaxCombo] = useState(0);
    const [perfectHits, setPerfectHits] = useState(0);
    const [greatHits, setGreatHits] = useState(0);
    const [goodHits, setGoodHits] = useState(0);
    const [missCount, setMissCount] = useState(0);
    const [earlyHits, setEarlyHits] = useState(0);
    const [lateHits, setLateHits] = useState(0);
    const [crankHits, setCrankHits] = useState(0);
    const [evaluationData, setEvaluationData] = useState<PerformanceGradeOverviewData | null>(null);

    // Career Solo Mode Detection (player plays for themselves, camera locked on their section)
    const isCareerStudent = gameState?.mode === 'CAREER' && !isMassBand;
    const isCareerSolo = isCareerStudent && Boolean(gameState?.career) && !autoPlay;
    const careerPlayerInstrument = gameState?.career?.instrument;
    const careerSectionAngle = getSectionCameraAngle(careerPlayerInstrument);

    // Camera & Student POV Cam State
    const [cameraAngle, setCameraAngle] = useState<CameraAngle>(() => (isCareerSolo ? careerSectionAngle : 'WIDE'));
    const [manualCameraLock, setManualCameraLock] = useState<boolean>(() => isCareerSolo);
    const [sectionFocusMode, setSectionFocusMode] = useState<boolean>(() => isCareerSolo);
    const [showCameraMenu, setShowCameraMenu] = useState(false);
    const [isStudentCam, setIsStudentCam] = useState(false);
    const [studentCamSection, setStudentCamSection] = useState<string>('');
    const [studentCamMemberId, setStudentCamMemberId] = useState<string>('');

    useEffect(() => {
        if (isCareerSolo && !forcedCameraAngle) {
            setCameraAngle(careerSectionAngle);
            setManualCameraLock(true);
            setSectionFocusMode(true);
        }
    }, [isCareerSolo, careerSectionAngle, forcedCameraAngle]);

    const effectiveCameraAngle: CameraAngle = forcedCameraAngle || cameraAngle;

    useEffect(() => {
        if (isPaused || manualCameraLock || forcedCameraAngle || isStudentCam || sectionFocusMode || isCareerSolo) return;
        
        const angles: CameraAngle[] = [
            'WIDE',
            'DRUMLINE',
            'SNARE',
            'TRUMPET',
            'TUBA',
            'WOODWINDS',
            'MAJORETTES',
            'DRUM_MAJOR',
            'BRASS'
        ];

        let angleIdx = 0;
        const interval = setInterval(() => {
            angleIdx = (angleIdx + 1) % angles.length;
            setCameraAngle(angles[angleIdx]);
        }, 7000);
        return () => clearInterval(interval);
    }, [isPaused, manualCameraLock, forcedCameraAngle, isStudentCam, sectionFocusMode, isCareerSolo]);

    const handleSelectCamera = (angle: CameraAngle) => {
        setIsStudentCam(false);
        setSectionFocusMode(false);
        setCameraAngle(angle);
        setManualCameraLock(angle !== 'WIDE');
        if (onCameraAngleChange) onCameraAngleChange(angle);
    };

    const handleEnableSectionFocus = () => {
        setIsStudentCam(false);
        setSectionFocusMode(true);
        setCameraAngle(careerSectionAngle);
        setManualCameraLock(true);
        setShowCameraMenu(false);
    };

    const getCameraTransform = () => {
        if (gameState?.settings?.reduceMotion) return 'scale(1)';
        
        switch (effectiveCameraAngle) {
            case 'BRASS': return 'scale(1.42) translateY(25px)';
            case 'TRUMPET': return 'scale(1.62) translateY(15px) translateX(-18px)';
            case 'TROMBONE': return 'scale(1.58) translateY(10px) translateX(20px)';
            case 'TUBA': return 'scale(1.6) translateY(-10px) translateX(-65px)';
            case 'WOODWINDS': return 'scale(1.52) translateY(-30px)';
            case 'DRUM_MAJOR': return 'scale(1.85) translateY(-95px)';
            case 'MAJORETTES': return 'scale(1.68) translateY(-135px)';
            case 'GUARD': return 'scale(1.55) translateY(-120px) translateX(35px)';
            case 'DRUMLINE': return 'scale(1.52) translateY(85px)';
            case 'SNARE': return 'scale(1.75) translateY(95px) translateX(-20px)';
            case 'TENOR': return 'scale(1.75) translateY(95px) translateX(20px)';
            case 'CROWD': return 'scale(0.65) translateY(95px)';
            case 'WIDE':
            default:
                return 'scale(1)';
        }
    };
    
    // Ensure song playback always stays clean, in-tune, and on-beat
    useEffect(() => {
        soundManager.setMessedUp(false);
        return () => {
            if (messUpTimeoutRef.current) {
                clearTimeout(messUpTimeoutRef.current);
                messUpTimeoutRef.current = null;
            }
            soundManager.setMessedUp(false);
        };
    }, [playState, isPaused]);

    // Pause & Autopilot
    const [isAutopilotState, setIsAutopilotState] = useState(autoPlay);
    const isAutopilotRef = useRef(autoPlay);

    useEffect(() => {
        setIsAutopilotState(autoPlay);
        isAutopilotRef.current = autoPlay;
    }, [autoPlay]);

    const isAutopilot = isAutopilotState;
    const setIsAutopilot = (value: boolean) => {
        setIsAutopilotState(value);
        isAutopilotRef.current = value;
    };

    // Audio & Canvas Refs
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const canvasCtxRef = useRef<CanvasRenderingContext2D | null>(null);
    const lastSyncedCrankRef = useRef<number>(0);

    // Refs
    const requestRef = useRef<number>(0);
    const startTimeRef = useRef<number>(0);
    const pauseTimeRef = useRef<number>(0); 
    const totalPauseDurationRef = useRef<number>(0); 
    const lastNoteTime = useRef<number>(0);
    const timeLeftRef = useRef<number>(timeLeft);

    useEffect(() => {
        timeLeftRef.current = timeLeft;
    }, [timeLeft]);
    
    const statsRef = useRef({ 
        score, 
        crowdEnergy, 
        hitNotes, 
        totalNotes,
        maxCombo,
        perfectHits,
        greatHits,
        goodHits,
        missCount,
        earlyHits,
        lateHits,
        crankHits
    });
    useEffect(() => {
        statsRef.current = { 
            score, 
            crowdEnergy, 
            hitNotes, 
            totalNotes,
            maxCombo,
            perfectHits,
            greatHits,
            goodHits,
            missCount,
            earlyHits,
            lateHits,
            crankHits
        };
    }, [score, crowdEnergy, hitNotes, totalNotes, maxCombo, perfectHits, greatHits, goodHits, missCount, earlyHits, lateHits, crankHits]);

    const laneKeys = ['D', 'F', 'J', 'K'];
    const laneColors = ['bg-[#00ff00]', 'bg-[#ff0000]', 'bg-[#ffff00]', 'bg-[#0000ff]'];
    const laneBorderColors = ['border-[#00ff00]', 'border-[#ff0000]', 'border-[#ffff00]', 'border-[#0000ff]'];

    // Use passed library or fallback to initial tracks
    const availableTracks = musicLibrary || INITIAL_TRACKS;
    const availableCategories = allowedCategories || ['HYPE', 'CADENCE', 'CALLOUT', 'CHANT'];

    const visibleMembers = useMemo(() => {
        if (members && members.length > 0) return members;
        const fallbackSkins = ['#8d5524', '#c68642', '#e0ac69', '#5c3317', '#a66a38'];
        const fallbackDefs: InstrumentType[] = [
            InstrumentType.MACE,
            InstrumentType.TUBA,
            InstrumentType.TUBA,
            InstrumentType.SNARE,
            InstrumentType.TENOR_CHEST,
            InstrumentType.BASS,
            InstrumentType.TENOR_WAIST,
            InstrumentType.TRUMPET,
            InstrumentType.TROMBONE,
            InstrumentType.TRUMPET,
            InstrumentType.SAX,
            InstrumentType.MAJORETTE,
            InstrumentType.MAJORETTE,
        ];
        return fallbackDefs.map((instrument, idx): BandMember => ({
            id: `stage-fallback-${idx}`,
            name: `Performer ${idx + 1}`,
            instrument,
            marchSkill: 75,
            playSkill: 75,
            showmanship: 80,
            salary: 0,
            appearance: {
                skinColor: fallbackSkins[idx % fallbackSkins.length],
                hairColor: '#1a110b',
                hairStyle: (idx % 4) + 1,
                bodyType: instrument === InstrumentType.MAJORETTE ? 'slim' : 'average',
                accessoryId: 0,
            },
        }));
    }, [members]);

    const formationBuckets = useMemo(() => {
        const maces = visibleMembers.filter(m => m.instrument === InstrumentType.MACE);
        const tubas = visibleMembers.filter(m => m.instrument === InstrumentType.TUBA);
        const drumOrder: Record<string, number> = {
            [InstrumentType.SNARE]: 1,
            [InstrumentType.TENOR_QUADS]: 2,
            [InstrumentType.TENOR_CHEST]: 3,
            [InstrumentType.BASS]: 4,
            [InstrumentType.TENOR_WAIST]: 5,
            [InstrumentType.CYMBAL]: 6,
        };
        const drums = visibleMembers
            .filter(m => [InstrumentType.SNARE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.BASS, InstrumentType.CYMBAL].includes(m.instrument))
            .slice(0, 7)
            .sort((a, b) => (drumOrder[a.instrument] || 99) - (drumOrder[b.instrument] || 99));
        const brass = visibleMembers
            .filter(m => [InstrumentType.TRUMPET, InstrumentType.TROMBONE, InstrumentType.MELLOPHONE, InstrumentType.BARITONE].includes(m.instrument))
            .slice(0, 7);
        const woodwinds = visibleMembers
            .filter(m => [InstrumentType.FLUTE, InstrumentType.CLARINET, InstrumentType.SAX, InstrumentType.PICCOLO].includes(m.instrument))
            .slice(0, 7);
        const aux = visibleMembers
            .filter(m => m.instrument === InstrumentType.MAJORETTE || m.instrument === InstrumentType.GUARD)
            .slice(0, 7);
        const leftMaces = maces.slice(0, Math.min(2, Math.ceil(maces.length / 2)));
        const rightMaces = maces.slice(Math.ceil(maces.length / 2), Math.ceil(maces.length / 2) + 2);
        const leftTubas = tubas.slice(0, Math.min(3, Math.ceil(tubas.length / 2)));
        const rightTubas = tubas.slice(Math.ceil(tubas.length / 2), Math.ceil(tubas.length / 2) + 3);
        const marchingMaces = maces.slice(0, 3);
        return { leftMaces, rightMaces, leftTubas, rightTubas, drums, brass, woodwinds, aux, marchingMaces };
    }, [visibleMembers]);

    // --- STUDENT CAM (MEMBER POV) SECTION & MEMBER ORGANIZATION ---
    const getCamSectionMeta = (inst: InstrumentType): { key: string; label: string; order: number } => {
        switch (inst) {
            case InstrumentType.SNARE:
                return { key: 'SNARE', label: getSectionDisplayName(gameState, 'SNARE'), order: 1 };
            case InstrumentType.TENOR_QUADS:
            case InstrumentType.TENOR_CHEST:
            case InstrumentType.TENOR_WAIST:
                return { key: 'TENOR', label: getSectionDisplayName(gameState, 'TENOR'), order: 2 };
            case InstrumentType.BASS:
                return { key: 'BASS_DRUM', label: 'Bass Drums', order: 3 };
            case InstrumentType.CYMBAL:
                return { key: 'CYMBAL', label: 'Cymbals', order: 4 };
            case InstrumentType.TRUMPET:
                return { key: 'TRUMPET', label: getSectionDisplayName(gameState, 'TRUMPET'), order: 5 };
            case InstrumentType.MELLOPHONE:
                return { key: 'MELLOPHONE', label: 'Mellophones', order: 6 };
            case InstrumentType.TROMBONE:
                return { key: 'TROMBONE', label: getSectionDisplayName(gameState, 'TROMBONE'), order: 7 };
            case InstrumentType.BARITONE:
                return { key: 'BARITONE', label: 'Baritones', order: 8 };
            case InstrumentType.TUBA:
                return { key: 'TUBA', label: getSectionDisplayName(gameState, 'TUBA'), order: 9 };
            case InstrumentType.PICCOLO:
            case InstrumentType.FLUTE:
            case InstrumentType.CLARINET:
            case InstrumentType.SAX:
                return { key: 'WOODWINDS', label: getSectionDisplayName(gameState, 'WOODWINDS'), order: 10 };
            case InstrumentType.MACE:
                return { key: 'DRUM_MAJOR', label: getSectionDisplayName(gameState, 'DRUM_MAJOR'), order: 11 };
            case InstrumentType.MAJORETTE:
                return { key: 'MAJORETTES', label: getSectionDisplayName(gameState, 'MAJORETTES'), order: 12 };
            case InstrumentType.GUARD:
            default:
                return { key: 'GUARD', label: getSectionDisplayName(gameState, 'GUARD'), order: 13 };
        }
    };

    const studentCamRoster = useMemo(() => {
        const list = [...visibleMembers];
        if (gameState?.mode === 'CAREER' && gameState.career) {
            const c = gameState.career;
            const alreadyInList = list.some(m => m.id === 'career-player-pov' || m.name.toLowerCase() === (c.playerName || '').toLowerCase());
            if (!alreadyInList) {
                list.unshift({
                    id: 'career-player-pov',
                    name: `${c.playerName} (You)`,
                    instrument: c.instrument,
                    marchSkill: c.skill,
                    playSkill: c.skill,
                    showmanship: c.sectionHype || 75,
                    salary: 0,
                    appearance: c.playerAppearance,
                    archetype: 'Prodigy',
                    status: 'P1'
                });
            }
        }
        return list;
    }, [visibleMembers, gameState?.mode, gameState?.career]);

    const studentCamSections = useMemo(() => {
        const map = new Map<string, { key: string; label: string; order: number; members: BandMember[] }>();
        studentCamRoster.forEach(m => {
            const meta = getCamSectionMeta(m.instrument);
            const existing = map.get(meta.key);
            if (existing) {
                existing.members.push(m);
            } else {
                map.set(meta.key, { ...meta, members: [m] });
            }
        });
        return Array.from(map.values()).sort((a, b) => a.order - b.order);
    }, [studentCamRoster, gameState?.sectionNames, gameState?.identity?.sectionNames]);

    const activeCamSectionGroup = useMemo(() => {
        if (studentCamSections.length === 0) return null;
        return studentCamSections.find(s => s.key === studentCamSection) || studentCamSections[0];
    }, [studentCamSections, studentCamSection]);

    const activeCamMembers = activeCamSectionGroup?.members || [];
    const activeCamMemberIndex = useMemo(() => {
        if (activeCamMembers.length === 0) return 0;
        const idx = activeCamMembers.findIndex(m => m.id === studentCamMemberId);
        return idx >= 0 ? idx : 0;
    }, [activeCamMembers, studentCamMemberId]);
    const activeCamMember: BandMember | null = activeCamMembers[activeCamMemberIndex] || null;

    const careerSectionGroup = useMemo(() => {
        if (!isCareerSolo || !gameState?.career) return null;
        const playerMeta = getCamSectionMeta(gameState.career.instrument);
        return studentCamSections.find(s => s.key === playerMeta.key) || studentCamSections[0] || null;
    }, [isCareerSolo, gameState?.career, studentCamSections, gameState?.sectionNames, gameState?.identity?.sectionNames]);

    const careerSectionLabel = careerSectionGroup?.label || (careerPlayerInstrument ? getSectionDisplayName(gameState, careerSectionAngle) : 'Your Section');

    // Audio Mix Priority: Career Solo & Student Cam make your instrument loudest; manual broadcast cam gently focuses section; auto-cam stays balanced full-band
    useEffect(() => {
        if (playState === 'PLAYING' && !isPaused) {
            if (isStudentCam && activeCamMember) {
                soundManager.setStudentCamFocus(activeCamMember.instrument);
            } else if (isCareerSolo && sectionFocusMode && careerPlayerInstrument) {
                soundManager.setStudentCamFocus(careerPlayerInstrument);
            } else if (manualCameraLock || forcedCameraAngle) {
                soundManager.setFocusedSection(effectiveCameraAngle, false);
            } else {
                soundManager.setFocusedSection(null, false);
            }
        } else {
            soundManager.setFocusedSection(null, false);
        }
        return () => {
            soundManager.setFocusedSection(null, false);
        };
    }, [effectiveCameraAngle, manualCameraLock, forcedCameraAngle, playState, isPaused, isStudentCam, activeCamMember, isCareerSolo, sectionFocusMode, careerPlayerInstrument]);

    const enableStudentCam = () => {
        if (studentCamSections.length === 0) return;
        let targetSec = studentCamSections[0];
        let targetMember = targetSec.members[0];

        if (gameState?.mode === 'CAREER' && gameState.career) {
            const careerSec = studentCamSections.find(s => s.members.some(m => m.id === 'career-player-pov' || m.name.toLowerCase().includes((gameState.career?.playerName || '').toLowerCase())));
            if (careerSec) {
                targetSec = careerSec;
                targetMember = careerSec.members.find(m => m.id === 'career-player-pov') || careerSec.members[0];
            }
        } else if (studentCamSection && studentCamSections.some(s => s.key === studentCamSection)) {
            targetSec = studentCamSections.find(s => s.key === studentCamSection)!;
            targetMember = targetSec.members.find(m => m.id === studentCamMemberId) || targetSec.members[0];
        }

        setSectionFocusMode(false);
        setStudentCamSection(targetSec.key);
        if (targetMember) setStudentCamMemberId(targetMember.id);
        setIsStudentCam(true);
        setShowCameraMenu(false);
    };

    const selectCamSection = (secKey: string) => {
        const sec = studentCamSections.find(s => s.key === secKey);
        if (!sec) return;
        setStudentCamSection(sec.key);
        if (sec.members[0]) setStudentCamMemberId(sec.members[0].id);
    };

    const cycleCamSection = (delta: -1 | 1) => {
        if (studentCamSections.length <= 1) return;
        const currIdx = Math.max(0, studentCamSections.findIndex(s => s.key === activeCamSectionGroup?.key));
        const nextIdx = (currIdx + delta + studentCamSections.length) % studentCamSections.length;
        selectCamSection(studentCamSections[nextIdx].key);
    };

    const cycleCamMember = (delta: -1 | 1) => {
        if (activeCamMembers.length <= 1) return;
        const nextIdx = (activeCamMemberIndex + delta + activeCamMembers.length) % activeCamMembers.length;
        setStudentCamMemberId(activeCamMembers[nextIdx].id);
    };

    const isMarchingNow = Boolean(isMarching || isMarchingOut);
    const [tubaBreakState, setTubaBreakState] = useState<{ active: boolean; barIndex: number }>({ active: false, barIndex: 0 });

    useEffect(() => {
        if (playState !== 'PLAYING' || isPaused || !isMarchingNow) {
            setTubaBreakState(prev => (prev.active ? { active: false, barIndex: prev.barIndex } : prev));
            return;
        }
        const syncPoseTiming = () => {
            const sec = soundManager.getSequencerSectionState();
            const nextActive = sec.isPlaying && sec.isTubaBreak;
            setTubaBreakState(prev => {
                if (prev.active === nextActive && prev.barIndex === sec.barIndex) return prev;
                return { active: nextActive, barIndex: sec.barIndex };
            });
        };
        syncPoseTiming();
        const interval = setInterval(syncPoseTiming, 150);
        return () => clearInterval(interval);
    }, [playState, isPaused, isMarchingNow]);

    const getMemberRhythmPose = (inst: InstrumentType): BandPose => {
        if (isPaused || !isMarchingNow || !tubaBreakState.active) return 'NONE';
        if (
            inst === InstrumentType.SNARE ||
            inst === InstrumentType.TENOR_QUADS ||
            inst === InstrumentType.TENOR_CHEST ||
            inst === InstrumentType.TENOR_WAIST ||
            inst === InstrumentType.BASS
        ) {
            const drumCycle: BandPose[] = ['SNARE_LEAN', 'STICK_CROSS', 'STICK_UP', 'SNARE_LEAN'];
            return drumCycle[tubaBreakState.barIndex % drumCycle.length];
        }
        if (inst === InstrumentType.MACE) {
            return 'DM_BACKBEND';
        }
        if (
            inst === InstrumentType.TUBA ||
            inst === InstrumentType.TRUMPET ||
            inst === InstrumentType.TROMBONE ||
            inst === InstrumentType.MELLOPHONE ||
            inst === InstrumentType.BARITONE
        ) {
            return 'HORN_ARCH';
        }
        return 'NONE';
    };

    const getInstrumentConfig = (instr: InstrumentType): InstrumentDesign | undefined => {
        if (instr === InstrumentType.SNARE || instr === InstrumentType.TENOR_QUADS || instr === InstrumentType.TENOR_CHEST || instr === InstrumentType.TENOR_WAIST || instr === InstrumentType.BASS || instr === InstrumentType.CYMBAL) {
            return instrumentDesigns.percussion;
        } else if (instr === InstrumentType.TRUMPET || instr === InstrumentType.TUBA || instr === InstrumentType.BARITONE || instr === InstrumentType.MELLOPHONE || instr === InstrumentType.TROMBONE) {
            return instrumentDesigns.brass;
        } else if (instr === InstrumentType.SAX || instr === InstrumentType.CLARINET || instr === InstrumentType.FLUTE || instr === InstrumentType.PICCOLO) {
            return instrumentDesigns.woodwind;
        }
        return undefined;
    };

    const startGame = (track?: MusicTrack) => {
        // Ensure any previous audio is killed
        soundManager.stopSequence();
        soundManager.stopMusicCycle(); // Stop background music explicitly
        
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }

        hasCompletedRef.current = false;
        const initialTime = environment === 'PARADE' ? 120 : 60;
        timeLeftRef.current = initialTime;
        setTimeLeft(initialTime);

        lastNoteTime.current = 0;
        totalPauseDurationRef.current = 0;
        pauseTimeRef.current = 0;
        crankMeterRef.current = 0;
        isCrankingRef.current = false;
        lastSyncedCrankRef.current = 0;
        setCrankMeter(0);
        setIsCranking(false);
        setHealth(50);
        setIsPaused(false);
        setHitFeedbacks([]);
        statsRef.current = {
            score: 0,
            crowdEnergy: 50,
            hitNotes: 0,
            totalNotes: 0,
            maxCombo: 0,
            perfectHits: 0,
            greatHits: 0,
            goodHits: 0,
            missCount: 0,
            earlyHits: 0,
            lateHits: 0,
            crankHits: 0
        };

        setScore(0);
        setCombo(0);
        setMaxCombo(0);
        setHitNotes(0);
        setTotalNotes(0);
        setPerfectHits(0);
        setGreatHits(0);
        setGoodHits(0);
        setMissCount(0);
        setEarlyHits(0);
        setLateHits(0);
        setCrankHits(0);
        setEvaluationData(null);
        setCrowdEnergy(50);

        setPlayState('PLAYING');
        setCurrentTrack(track || null);
        notesRef.current = [];
        startTimeRef.current = Date.now();
        
        if (!autoPlay && !isMassBand) {
            const rosterForAudio = (members && members.length > 0)
                ? members
                : (gameState?.members && gameState.members.length > 0 ? gameState.members : visibleMembers);
            soundManager.setRosterMembers(rosterForAudio);
        }

        if (track) {
            const resolvedSeq = (track.sequence && track.sequence.length > 0)
                ? track.sequence
                : getCustomTrackSequence(track.category, track.bpm, track.id, track.schoolMusicKey);
            const fullDur = isMassBand && massBandConfigRef.current?.initialTimeLeftSec
                ? Math.max(10, massBandConfigRef.current.initialTimeLeftSec)
                : getTrackFullDurationSec(track, resolvedSeq);
            timeLeftRef.current = fullDur;
            setTimeLeft(fullDur);

            if (isMassBand) {
                soundManager.startMassBandSequence(resolvedSeq, track.bpm, true);
                return;
            }

            if (track.audioUrl && track.audioUrl.trim() !== '') {
                audioRef.current = new Audio(track.audioUrl);
                audioRef.current.volume = isCrankingRef.current ? 1.0 : 0.5;
                audioRef.current.addEventListener('loadedmetadata', () => {
                    if (audioRef.current && !isNaN(audioRef.current.duration)) {
                        const dur = Math.max(1, Math.ceil(audioRef.current.duration));
                        timeLeftRef.current = dur;
                        setTimeLeft(dur);
                    }
                });
                audioRef.current.addEventListener('ended', () => {
                    timeLeftRef.current = 0;
                    setTimeLeft(0);
                });
                audioRef.current.addEventListener('error', (e) => {
                    console.error("Audio load error", e);
                    audioRef.current = null;
                    if (resolvedSeq && resolvedSeq.length > 0) {
                        soundManager.playEventTrack(resolvedSeq, track.bpm, !autoPlay);
                    } else {
                        setAudioError(track.id);
                        setPlayState('SELECT');
                    }
                });
                audioRef.current.play().catch(e => {
                    console.error("Audio play error", e);
                    audioRef.current = null;
                    if (resolvedSeq && resolvedSeq.length > 0) {
                        soundManager.playEventTrack(resolvedSeq, track.bpm, !autoPlay);
                    } else {
                        soundManager.startMusicCycle();
                    }
                });
            } else if (resolvedSeq && resolvedSeq.length > 0) {
                soundManager.playEventTrack(resolvedSeq, track.bpm, !autoPlay);
            } else {
                soundManager.startMusicCycle();
            }
        } else {
            // Freestyle / Default fallback
            soundManager.startMusicCycle(); 
        }
    };

    // Initialize / synchronize Mass Band live track & PRNG
    useEffect(() => {
        if (!isMassBand || !forceTrack) return;

        let seed = (massBandConfig?.roomSeed || forceTrack.id)
            .split('')
            .reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 17);
        massBandPrngRef.current = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 0xffffffff;
        };

        if (!massBandWaiting && !massBandStartedAudioRef.current) {
            massBandStartedAudioRef.current = true;
            startGame(forceTrack);
        }
    }, [isMassBand, forceTrack?.id, massBandWaiting, massBandConfig?.roomSeed]);

    // Initialize Game Loop
    useEffect(() => {
        if (autoPlay && playState === 'SELECT') {
            if (forceTrack) {
                startGame(forceTrack);
            } else {
                const available = availableTracks.filter(t => availableCategories.includes(t.category));
                if (available.length > 0) {
                    startGame(available[Math.floor(Math.random() * available.length)]);
                } else {
                    startGame();
                }
            }
            return;
        }

        if (playState !== 'PLAYING') return;

        requestRef.current = requestAnimationFrame(gameLoop);

        if (isMassBand && massBandWaiting) {
            return () => {
                cancelAnimationFrame(requestRef.current);
            };
        }
        
        let spawnRate = difficulty === 'hard' ? 250 : difficulty === 'medium' ? 500 : 800;
        if (currentTrack && currentTrack.bpm) {
            const beatMs = 60000 / currentTrack.bpm;
            if (difficulty === 'hard') spawnRate = beatMs / 2;
            else if (difficulty === 'medium') spawnRate = beatMs;
            else spawnRate = beatMs * 2;
        }

        const noteTravelTime = 1500; 
        const nextRand = () => (isMassBand ? massBandPrngRef.current() : Math.random());

        // Note Spawner (stops spawning in final ~2s so notes never finish unreachable)
        const spawnInterval = setInterval(() => {
            if (isPaused || massBandWaitingRef.current) return;
            if (timeLeftRef.current <= 2) return;

            const time = Date.now() - startTimeRef.current - totalPauseDurationRef.current;
            
            if (time - lastNoteTime.current > spawnRate) {
                const lane = Math.floor(nextRand() * 4);
                spawnNote(time + noteTravelTime, lane);
                statsRef.current.totalNotes += 1;
                setTotalNotes(prev => prev + 1); 
                
                if (difficulty !== 'easy' && nextRand() > 0.8) {
                    const lane2 = (lane + Math.floor(nextRand() * 3) + 1) % 4;
                    spawnNote(time + noteTravelTime, lane2);
                    statsRef.current.totalNotes += 1;
                    setTotalNotes(prev => prev + 1);
                }
                lastNoteTime.current = time;
            }
        }, 50);

        // Game Timer
        const timerInterval = setInterval(() => {
            if (isPaused || massBandWaitingRef.current) return;

            // Use audio duration to set time left if it is an audio file
            if (audioRef.current && !isNaN(audioRef.current.duration)) {
                const nextTime = Math.max(0, Math.ceil(audioRef.current.duration - audioRef.current.currentTime));
                timeLeftRef.current = nextTime;
                setTimeLeft(nextTime);
            } else {
                setTimeLeft(prev => {
                    const nextTime = Math.max(0, prev - 1);
                    timeLeftRef.current = nextTime;
                    return nextTime;
                });
            }
        }, 1000);

        return () => {
            clearInterval(spawnInterval);
            clearInterval(timerInterval);
            cancelAnimationFrame(requestRef.current);
            // We do NOT stop audio here, because isPaused triggers this effect and we want audio to persist
        };
    }, [isPaused, playState, massBandWaiting, isMassBand]);    

    const hasCompletedRef = useRef(false);

    // Handle Game Completion
    useEffect(() => {
        if (playState === 'PLAYING' && timeLeft === 0 && !hasCompletedRef.current) {
            hasCompletedRef.current = true;
            soundManager.setMessedUp(false);
            if (audioRef.current) audioRef.current.pause();
            soundManager.stopSequence();
            cancelAnimationFrame(requestRef.current);

            const { 
                score, 
                crowdEnergy, 
                hitNotes, 
                maxCombo,
                perfectHits,
                greatHits,
                goodHits,
                missCount,
                earlyHits,
                lateHits,
                crankHits
            } = statsRef.current;
            const judgedNotes = hitNotes + missCount;
            const accuracy = judgedNotes > 0 ? Math.min(1, hitNotes / judgedNotes) : 0;
            const perfStats: RhythmPerformanceStats = {
                score,
                crowdEnergy,
                accuracy,
                totalNotes: judgedNotes,
                hitNotes,
                maxCombo,
                perfectHits,
                greatHits,
                goodHits,
                missCount,
                earlyHits,
                lateHits,
                crankHits
            };
            
            if (autoPlay || isMassBand) {
                // Bypass player report card in autoPlay or live Mass Band multiplayer
                const timeout = setTimeout(() => {
                    onComplete(score, crowdEnergy, accuracy, currentTrack || undefined, perfStats);
                }, 0);
                return () => clearTimeout(timeout);
            } else {
                // Compute comprehensive grade overview
                const evalData = evaluatePerformance({
                    ...perfStats,
                    trackTitle: currentTrack?.title || (tuneType === 'FIELD_SHOW' ? 'HALFTIME FIELD SHOW' : 'STAND PERFORMANCE'),
                    directorName: director?.name || gameState?.director?.name || 'DR. MARCUS PAYNE',
                    directorTitle: 'DIRECTOR OF BANDS',
                    performanceType: isCareerSolo
                        ? `${careerSectionLabel.toUpperCase()} CHECK`
                        : (tuneType === 'FIELD_SHOW' ? 'FIELD SHOW' : (isMarching ? 'MARCHING' : 'STAND PERFORMANCE')),
                    isCareerSolo,
                    playerName: gameState?.career?.playerName,
                    sectionName: careerSectionLabel
                });
                setEvaluationData(evalData);
            }
        }
    }, [timeLeft, playState, onComplete, autoPlay, isMassBand, currentTrack, director, gameState?.director?.name, gameState?.career?.playerName, isMarching, tuneType, isCareerSolo, careerSectionLabel]);

    // Juice: Shake & Impact Decay
    useEffect(() => {
        if (shake > 0) {
            const timeout = setTimeout(() => setShake(0), 100);
            return () => clearTimeout(timeout);
        }
    }, [shake]);

    useEffect(() => {
        if (impact > 0) {
            const timeout = setTimeout(() => setImpact(0), 110);
            return () => clearTimeout(timeout);
        }
    }, [impact]);

    // Handle Crank Volume
    useEffect(() => {
        const { sfx, music } = getUserVolumes();
        if (isCranking) {
            // Clean punchy boost within safe headroom so the compressor never distorts
            soundManager.setVolume(Math.min(125, Math.max(sfx * 1.2, 85)), Math.min(120, Math.max(music * 1.35, 78)));
            if (audioRef.current) {
                audioRef.current.volume = 0.95;
            }
        } else {
            soundManager.setVolume(sfx, music);
            if (audioRef.current) {
                audioRef.current.volume = Math.max(0.1, Math.min(1, music / 100));
            }
        }
    }, [isCranking, gameState?.settings?.masterVolume, gameState?.settings?.sfxVolume, gameState?.settings?.musicVolume]);

    const spawnNote = (targetTime: number, lane: number) => {
        let type: 'TAP' | 'HOLD' | 'SWIPE' = 'TAP';
        let duration = 0;
        let swipeDirection: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | undefined;

        const rand = Math.random();
        if (difficulty !== 'easy') {
            if (rand > 0.85) {
                type = 'HOLD';
                duration = 500 + Math.random() * 1000; // 0.5s to 1.5s hold
            } else if (rand > 0.7) {
                type = 'SWIPE';
                const dirs: ('UP' | 'DOWN' | 'LEFT' | 'RIGHT')[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
                swipeDirection = dirs[Math.floor(Math.random() * dirs.length)];
            }
        }

        const newNote: RhythmNote = {
            id: `n-${Date.now()}-${Math.random()}`,
            lane,
            timestamp: targetTime,
            hit: false,
            type,
            duration,
            swipeDirection
        };
        notesRef.current.push(newNote);
    };

    const gameLoop = () => {
        if (isPaused) {
            requestRef.current = requestAnimationFrame(gameLoop);
            return;
        }

        const currentTime = Date.now() - startTimeRef.current - totalPauseDurationRef.current;
        
        if (isCrankingRef.current) {
            const next = Math.max(0, crankMeterRef.current - 0.2);
            crankMeterRef.current = next;
            if (next <= 0) {
                isCrankingRef.current = false;
                lastSyncedCrankRef.current = 0;
                setIsCranking(false);
                setCrankMeter(0);
            } else if (Math.abs(lastSyncedCrankRef.current - next) >= 2) {
                lastSyncedCrankRef.current = next;
                setCrankMeter(next);
            }
        }

        let missedCount = 0;
        const notes = notesRef.current;
        let needsCompaction = false;
        for (let i = 0; i < notes.length; i++) {
            const n = notes[i];
            if (isAutopilotRef.current && !n.hit && currentTime >= n.timestamp - 20) {
                n.hit = true;
                const autoLane = n.lane;
                const autoSwipe = n.type === 'SWIPE' ? n.swipeDirection : undefined;
                setTimeout(() => handleHit(autoLane, true, autoSwipe), 0);
            }
            if (n.hit) {
                if (!(n.type === 'HOLD' && n.duration && currentTime < n.timestamp + n.duration)) {
                    needsCompaction = true;
                }
            } else if (n.timestamp < currentTime - 150) {
                missedCount++;
                needsCompaction = true;
            }
        }

        let activeNotes = notes;
        if (needsCompaction) {
            activeNotes = notes.filter(n => {
                if (n.hit && n.type === 'HOLD' && n.duration) {
                    return currentTime < n.timestamp + n.duration;
                }
                if (!n.hit && n.timestamp < currentTime - 150) {
                    return false;
                }
                return !n.hit;
            });
            notesRef.current = activeNotes;
        }

        if (missedCount > 0) {
            handleMiss(missedCount);
        }
        
        // --- CANVAS RENDERING ---
        if (canvasRef.current) {
            if (!canvasCtxRef.current) {
                canvasCtxRef.current = canvasRef.current.getContext('2d');
            }
            const ctx = canvasCtxRef.current;
            if (ctx) {
                const width = canvasRef.current.width;
                const height = canvasRef.current.height;
                ctx.clearRect(0, 0, width, height);

                const laneColorsHex = ['#00ff00', '#ff0000', '#ffff00', '#0000ff'];

                for (let idx = 0; idx < activeNotes.length; idx++) {
                    const note = activeNotes[idx];
                    const timeUntilHit = note.timestamp - currentTime;
                    const progress = 1 - (timeUntilHit / 1500);
                    
                    if (progress >= -1 && progress <= 1.1 && !note.hit) {
                        const laneWidth = width / 4;
                        const x = (note.lane * laneWidth) + (laneWidth / 2);
                        const y = progress * (height * 0.9); // 90% is the hit zone
                            
                            const size = 30 + (progress * 40);
                            
                            ctx.save();
                            
                            // Draw HOLD trail
                            if (note.type === 'HOLD' && note.duration) {
                                const endProgress = 1 - ((timeUntilHit - note.duration) / 1500);
                                const endY = endProgress * (height * 0.9);
                                
                                ctx.fillStyle = laneColorsHex[note.lane];
                                ctx.globalAlpha = 0.5;
                                ctx.fillRect(x - size/4, endY, size/2, y - endY);
                                ctx.globalAlpha = 1.0;
                            }

                            ctx.translate(x, y);
                            
                            if (note.type === 'SWIPE') {
                                // Draw Swipe Arrow
                                ctx.shadowBlur = 15;
                                ctx.shadowColor = laneColorsHex[note.lane];
                                ctx.fillStyle = laneColorsHex[note.lane];
                                
                                ctx.beginPath();
                                if (note.swipeDirection === 'UP') {
                                    ctx.moveTo(0, -size/2); ctx.lineTo(size/2, size/2); ctx.lineTo(-size/2, size/2);
                                } else if (note.swipeDirection === 'DOWN') {
                                    ctx.moveTo(0, size/2); ctx.lineTo(size/2, -size/2); ctx.lineTo(-size/2, -size/2);
                                } else if (note.swipeDirection === 'LEFT') {
                                    ctx.moveTo(-size/2, 0); ctx.lineTo(size/2, -size/2); ctx.lineTo(size/2, size/2);
                                } else if (note.swipeDirection === 'RIGHT') {
                                    ctx.moveTo(size/2, 0); ctx.lineTo(-size/2, -size/2); ctx.lineTo(-size/2, size/2);
                                } else {
                                    ctx.arc(0, 0, size/2, 0, Math.PI * 2);
                                }
                                ctx.fill();
                                ctx.closePath();
                            } else {
                                // Draw Normal/Hold Note Head
                                ctx.rotate(Math.PI / 4); // 45 degrees
                                
                                // Glow effect
                                ctx.shadowBlur = 15;
                                ctx.shadowColor = laneColorsHex[note.lane];
                                
                                // Brightness boost near hit zone
                                if (progress > 0.85 && progress < 1.05) {
                                    ctx.fillStyle = '#ffffff';
                                } else {
                                    ctx.fillStyle = laneColorsHex[note.lane];
                                }
                                
                                ctx.fillRect(-size/2, -size/2, size, size);
                                
                                // Inner border
                                ctx.strokeStyle = 'rgba(0,0,0,0.5)';
                                ctx.lineWidth = 2;
                                ctx.strokeRect(-size/2 + 4, -size/2 + 4, size - 8, size - 8);
                                
                                // Outer border
                                ctx.strokeStyle = '#ffffff';
                                ctx.lineWidth = 2;
                                ctx.strokeRect(-size/2, -size/2, size, size);
                            }
                            
                            ctx.restore();
                        }
                    }
                }
            }
        
        requestRef.current = requestAnimationFrame(gameLoop);
    };

    const togglePause = () => {
        if (isMassBand) return;
        if (isPaused) {
            const now = Date.now();
            totalPauseDurationRef.current += (now - pauseTimeRef.current);
            if (audioRef.current) audioRef.current.play();
            soundManager.resumeAudio(); // Resume context
            setIsPaused(false);
        } else {
            pauseTimeRef.current = Date.now();
            if (audioRef.current) audioRef.current.pause();
            soundManager.suspendAudio(); // Suspend context instead of stopping sequence
            setIsPaused(true);
        }
    };

    const addHitFeedback = (text: string, color: string, lane: number) => {
        const id = Date.now() + Math.random();
        setHitFeedbacks(prev => [...prev, { id, text, color, lane }]);
        setTimeout(() => {
            setHitFeedbacks(prev => prev.filter(f => f.id !== id));
        }, 800);
    };

    const handleMiss = (count: number) => {
        if (isAutopilotRef.current) return;
        setCombo(0);
        statsRef.current.missCount += count;
        statsRef.current.crowdEnergy = Math.max(0, statsRef.current.crowdEnergy - (isCrankingRef.current ? 5 : 2));
        setMissCount(m => m + count);
        const penalty = isCrankingRef.current ? 10 : 5; // Higher penalty for cranking
        setHealth(h => Math.max(0, h - (penalty * count)));
        setCrowdEnergy(e => Math.max(0, e - (isCrankingRef.current ? 5 : 2)));

        if (isMassBand) {
            massBandConfigRef.current?.onGateMiss(count, {
                score: statsRef.current.score,
                combo: 0,
                maxCombo: statsRef.current.maxCombo,
                hitNotes: statsRef.current.hitNotes,
                missCount: statsRef.current.missCount,
            });
        } else {
            // Play miss cue without detuning or glitching the band's song playback
            soundManager.playRecordScratch();
            if (missTimeoutRef.current) clearTimeout(missTimeoutRef.current);
            if (!audioRef.current) {
                const { sfx, music } = getUserVolumes();
                soundManager.setVolume(Math.max(25, sfx * 0.75), Math.max(25, music * 0.75));
                missTimeoutRef.current = setTimeout(() => {
                    if (isCrankingRef.current) {
                        soundManager.setVolume(Math.min(125, Math.max(sfx * 1.2, 85)), Math.min(120, Math.max(music * 1.35, 78)));
                    } else {
                        soundManager.setVolume(sfx, music);
                    }
                }, 300);
            }
        }

        addHitFeedback("MISS", "text-red-500", 1);
        setShake(5); 
    };

    const triggerLaneFlash = (lane: number) => {
        setActiveLanes(prev => {
            const newLanes = [...prev];
            newLanes[lane] = true;
            return newLanes;
        });
        setTimeout(() => {
            setActiveLanes(prev => {
                const reset = [...prev];
                reset[lane] = false;
                return reset;
            });
        }, 100);
    };

    const handleHit = (lane: number, isAutomated = false, swipeDirection?: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
        if (isPaused || massBandWaitingRef.current) return;

        const currentTime = Date.now() - startTimeRef.current - totalPauseDurationRef.current;
        triggerLaneFlash(lane);
        
        const noteIndex = notesRef.current.findIndex(n => 
            !n.hit && 
            n.lane === lane && 
            (isAutomated || Math.abs(n.timestamp - currentTime) < 150) &&
            (n.type !== 'SWIPE' || n.swipeDirection === swipeDirection || isAutomated || inputMode === 'PC')
        );

        if (noteIndex !== -1) {
            const note = notesRef.current[noteIndex];
            const diff = isAutomated ? 0 : Math.abs(note.timestamp - currentTime);
            
            // Crank Logic: Tighter windows, Higher Points
            const windowMultiplier = isCrankingRef.current ? 0.6 : 1.0; 
            const scoreMultiplier = isCrankingRef.current ? 2.5 : 1.0;

            let points = 50;
            let text = "GOOD";
            let color = "text-blue-400";
            
            if (diff < 50 * windowMultiplier) {
                points = 200;
                text = isCrankingRef.current ? "CRANKED!" : "PERFECT";
                color = isCrankingRef.current ? "text-red-500 font-black" : "text-yellow-400";
                setPerfectHits(p => p + 1);
                // JUICE: Impact Frames & Sub-Bass Punch
                setImpact(isCrankingRef.current ? 7 : 5); 
                if (!gameState?.settings?.disableRhythmSounds) {
                    soundManager.playOrchestraHit();
                    soundManager.playSubBassPunch(isCrankingRef.current ? 1.4 : 1.1);
                }
                const burstId = Date.now() + Math.random();
                setPerfectBurst(prev => [...prev.slice(-5), { x: lane * 25 + 12.5, y: 80, id: burstId }]);
                setTimeout(() => setPerfectBurst(prev => prev.filter(b => b.id !== burstId)), 500);
            } else if (diff < 100 * windowMultiplier) {
                points = 100;
                text = "GREAT";
                color = "text-green-400";
                setGreatHits(g => g + 1);
                if (!gameState?.settings?.disableRhythmSounds && (lane === 0 || lane === 1)) {
                    soundManager.playSubBassPunch(0.7);
                }
            } else {
                setGoodHits(g => g + 1);
            }

            // Note timing breakdown
            if (note.timestamp > currentTime + 25) {
                setEarlyHits(e => e + 1);
            } else if (note.timestamp < currentTime - 25) {
                setLateHits(l => l + 1);
            }

            if (isCrankingRef.current) {
                setCrankHits(c => c + 1);
            }

            if (!isCrankingRef.current) {
                setCrankMeter(c => Math.min(100, c + (points > 100 ? 5 : 2)));
            }

            const gainedScore = Math.floor(points * scoreMultiplier);
            const energyGain = points > 100 ? 2 : 1;
            statsRef.current.score += gainedScore;
            statsRef.current.hitNotes += 1;
            statsRef.current.crowdEnergy = Math.min(100, statsRef.current.crowdEnergy + energyGain);
            if (points === 200) statsRef.current.perfectHits += 1;
            else if (points === 100) statsRef.current.greatHits += 1;
            else statsRef.current.goodHits += 1;
            if (note.timestamp > currentTime + 25) statsRef.current.earlyHits += 1;
            else if (note.timestamp < currentTime - 25) statsRef.current.lateHits += 1;
            if (isCrankingRef.current) statsRef.current.crankHits += 1;

            setScore(s => s + gainedScore);
            setCombo(c => {
                const next = c + 1;
                statsRef.current.maxCombo = Math.max(statsRef.current.maxCombo, next);
                setMaxCombo(m => Math.max(m, next));
                // Dynamic Crowd Roar Swell at combo milestones (10, 25, 50, 75, 100+)
                if (next === 10 || next === 25 || next === 50 || next === 75 || next === 100 || (next > 100 && next % 50 === 0)) {
                    if (!gameState?.settings?.disableRhythmSounds) {
                        soundManager.playCrowdRoarSwell(next);
                        soundManager.playSubBassPunch(1.25);
                    }
                }
                return next;
            });
            setHitNotes(h => h + 1);
            setCrowdEnergy(e => Math.min(100, e + energyGain));
            setHealth(h => Math.min(100, h + 1));
            addHitFeedback(text, color, lane);
            
            if (!gameState?.settings?.disableRhythmSounds) {
                if (note.lane === 0 || note.lane === 1) soundManager.playDrumHit();
                else soundManager.playClick();
            }

            notesRef.current[noteIndex] = { ...note, hit: true };

            if (isMassBand) {
                massBandConfigRef.current?.onGateHit({
                    score: statsRef.current.score,
                    combo: statsRef.current.maxCombo > 0 ? statsRef.current.maxCombo : 1,
                    maxCombo: statsRef.current.maxCombo,
                    hitNotes: statsRef.current.hitNotes,
                    missCount: statsRef.current.missCount,
                    isPerfect: points === 200,
                });
            }
        } else if (!isAutomated && isMassBand && currentTime > 500) {
            setCombo(0);
            statsRef.current.missCount += 1;
            setMissCount(m => m + 1);
            addHitFeedback("SLIP", "text-amber-400", lane);
            massBandConfigRef.current?.onGateBadTap({
                score: statsRef.current.score,
                combo: 0,
                maxCombo: statsRef.current.maxCombo,
                hitNotes: statsRef.current.hitNotes,
                missCount: statsRef.current.missCount,
            });
        }
    };

    // Keyboard controls
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.repeat) return;
            if (!e || !e.key) return;
            const key = e.key.toLowerCase();
            
            // Support Arrow Keys OR DFJK
            if (key === 'd' || key === 'arrowleft') handleHit(0);
            else if (key === 'f' || key === 'arrowdown') handleHit(1);
            else if (key === 'j' || key === 'arrowup') handleHit(2);
            else if (key === 'k' || key === 'arrowright') handleHit(3);
            else if (key === 'shift') {
                if (crankMeterRef.current > 0) setIsCranking(true);
            }
            else if (key === ' ') handleCapture(); 
            else if (key === 'escape' || key === 'p') togglePause();
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e?.key && e.key.toLowerCase() === 'shift') setIsCranking(false);
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [isPaused, score, isCranking]); 

    const handleCapture = () => {
        if (onCaptureMoment) {
            soundManager.playClick(); 
            const moment: Moment = {
                id: `m-${Date.now()}`,
                title: `${tuneType || 'Performance'} Highlight`,
                date: new Date().toLocaleDateString(),
                description: `Captured during a high energy performance! Score: ${score}`,
                thumbnailColor: '#ff00ff'
            };
            onCaptureMoment(moment);
            addHitFeedback("CAPTURED!", "text-white", 2);
        }
    };

    const getEnvironmentStyle = () => {
        switch(environment) {
            case 'PARADE': return "bg-slate-900";
            case 'CONCERT': return "bg-[#1a0505]";
            case 'ARENA': return "bg-amber-950";
            case 'STADIUM': default: return "bg-slate-800 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]";
        }
    };


    // (isCareerStudent declared above near camera state)

    // In Career Mode, the school director calls the tune automatically based on performance type
    const careerSelectedTrack = useMemo(() => {
        if (!isCareerStudent) return null;
        if (forceTrack) return forceTrack;
        let pool = availableTracks;
        if (tuneType === 'FIELD_SHOW' || (allowedCategories && allowedCategories.includes('SHOW'))) {
            const showTracks = pool.filter(t => t.category === 'SHOW');
            if (showTracks.length > 0) pool = showTracks;
        } else if (tuneType === 'CADENCE' || (allowedCategories && allowedCategories.includes('CADENCE'))) {
            const cadenceTracks = pool.filter(t => t.category === 'CADENCE');
            if (cadenceTracks.length > 0) pool = cadenceTracks;
        } else if (tuneType === 'BATTLE' || (allowedCategories && allowedCategories.includes('CALLOUT'))) {
            const battleTracks = pool.filter(t => t.category === 'CALLOUT' || t.category === 'HYPE');
            if (battleTracks.length > 0) pool = battleTracks;
        } else if (allowedCategories && allowedCategories.length > 0) {
            const catTracks = pool.filter(t => allowedCategories.includes(t.category));
            if (catTracks.length > 0) pool = catTracks;
        }
        return pool[Math.floor(Math.random() * pool.length)] || availableTracks[0];
    }, [isCareerStudent, forceTrack, availableTracks, tuneType, allowedCategories]);

    if (playState === 'SELECT') {
        // CAREER MODE: The Band Director calls the song! The student does not pick songs.
        if (isCareerStudent && careerSelectedTrack) {
            const directorName = director?.name || gameState?.identity?.directorName || 'Dr. Taylor';
            const bandTitle = gameState?.bandName || gameState?.identity?.schoolName || 'The Band';

            return (
                <div className="w-full h-full bg-black/95 p-6 sm:p-10 text-white font-mono flex flex-col items-center justify-center relative overflow-hidden animate-fade-in">
                    {/* Background stadium glow */}
                    <div className="absolute inset-0 bg-radial from-yellow-500/10 via-transparent to-black pointer-events-none"></div>

                    {/* School / Band Top Banner */}
                    <div className="relative z-10 text-center mb-6">
                        <div className="inline-block bg-yellow-500 text-black px-4 py-1 text-xs font-black uppercase tracking-widest rounded-full mb-2 shadow">
                            📣 DIRECTOR'S PODIUM COMMAND
                        </div>
                        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-wider uppercase">
                            {bandTitle}
                        </h1>
                        <p className="text-gray-400 text-xs sm:text-sm mt-1">
                            {tuneType === 'FIELD_SHOW' ? 'HALFTIME FIELD SHOW' : (tuneType === 'CADENCE' ? 'DRUMLINE CADENCE' : (tuneType === 'BATTLE' ? 'STAND BATTLE DUEL' : 'STAND TUNE PERFORMANCE'))}
                        </p>
                    </div>

                    {/* Director Command Speech Card */}
                    <div className="relative z-10 max-w-xl w-full bg-gray-900/90 border-4 border-yellow-500 rounded-xl p-6 sm:p-8 shadow-[0_0_30px_rgba(234,179,8,0.3)] mb-6 text-center">
                        <div className="text-4xl mb-3 animate-bounce">📢</div>
                        
                        <div className="text-xs uppercase font-bold text-yellow-400 mb-1">
                            {directorName} steps to the ladder:
                        </div>
                        
                        <blockquote className="text-lg sm:text-2xl font-black text-white mb-4 italic tracking-wide">
                            "{careerSelectedTrack.title}!" — <span className="text-yellow-400">{gameState?.career?.playerName ? `${gameState.career.playerName}, ` : ''}you're up on {careerPlayerInstrument || 'your horn'}!</span>
                        </blockquote>

                        <div className="bg-black/60 p-3 rounded-lg border border-gray-700 flex flex-wrap justify-around items-center gap-2 text-xs mb-4">
                            <div>
                                <span className="text-gray-400 uppercase text-[10px] block">Your Part</span>
                                <span className="font-bold text-emerald-400">{careerPlayerInstrument || 'Student'}</span>
                            </div>
                            <div>
                                <span className="text-gray-400 uppercase text-[10px] block">Section</span>
                                <span className="font-bold text-yellow-300">{careerSectionLabel}</span>
                            </div>
                            <div>
                                <span className="text-gray-400 uppercase text-[10px] block">Tempo</span>
                                <span className="font-mono font-bold text-yellow-400">{careerSelectedTrack.bpm} BPM</span>
                            </div>
                            <div>
                                <span className="text-gray-400 uppercase text-[10px] block">Style</span>
                                <span className="font-bold text-blue-400">{careerSelectedTrack.category}</span>
                            </div>
                        </div>

                        <p className="text-xs text-gray-300 font-bold uppercase tracking-wider mb-2">
                            "Camera's locked on {careerSectionLabel}. Play YOUR part clean and stay in the pocket!"
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="relative z-10 flex flex-col sm:flex-row gap-4 w-full max-w-md justify-center">
                        <Button 
                            onClick={() => {
                                soundManager.playWhistle();
                                startGame(careerSelectedTrack);
                            }}
                            className="flex-1 py-4 text-base sm:text-lg font-black bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black border-2 border-white shadow-[0_0_20px_rgba(234,179,8,0.6)] cursor-pointer tracking-wider animate-pulse"
                        >
                            🎺 HORNS UP! (READY TO PLAY)
                        </Button>
                        <Button 
                            onClick={() => setShowDrumTuningModal(true)} 
                            variant="secondary"
                            className="px-4 py-4 text-xs font-bold uppercase tracking-wider bg-slate-800 border-amber-400 text-amber-300 hover:bg-slate-700"
                        >
                            🥁 TUNE DRUMS
                        </Button>
                        <Button 
                            onClick={() => onComplete(0, 0, 0)} 
                            variant="secondary"
                            className="px-6 py-4 text-xs font-bold uppercase tracking-wider"
                        >
                            STAND DOWN
                        </Button>
                    </div>

                    {showDrumTuningModal && (
                        <DrumTuningLab 
                            currentTuning={gameState?.drumTuning || DEFAULT_DRUM_TUNING}
                            onSave={(newTuning) => {
                                soundManager.setDrumTuning(newTuning);
                                if (gameState) gameState.drumTuning = newTuning;
                            }}
                            onClose={() => setShowDrumTuningModal(false)}
                        />
                    )}
                </div>
            );
        }

        // DIRECTOR MODE: Director selects the tune from the repertoire
        return (
            <div className="w-full h-full bg-black/90 p-8 text-white font-mono flex flex-col items-center">
                <div className="w-full flex justify-between items-center mb-6 border-b border-gray-700 pb-4">
                    <div className="flex items-center gap-4">
                        <h2 className="text-3xl text-yellow-400 font-black">SELECT TUNE</h2>
                        <Button 
                            onClick={() => setShowDrumTuningModal(true)}
                            className="text-xs px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-black font-black border border-amber-300"
                        >
                            🥁 TUNE DRUMS
                        </Button>
                    </div>
                    <Button onClick={() => onComplete(0, 0, 0)} variant="danger" className="text-xs px-4 py-2">CANCEL</Button>
                </div>
                
                <p className="text-sm text-gray-400 mb-4 uppercase font-bold">{tuneType === 'FIELD_SHOW' ? 'PERFORM FULL SHOW' : 'PLAY STAND TUNE'}</p>
                {audioError && (
                    <div className="bg-red-900 border-2 border-red-500 text-white p-4 mb-4 rounded font-bold animate-pulse text-center max-w-lg">
                        AUDIO FILE MISSING: The selected track could not be played. 
                        Please repair it in the Music Library.
                        <button onClick={() => setAudioError(null)} className="ml-4 underline text-red-200 hover:text-white">Dismiss</button>
                    </div>
                )}
                
                <div className="flex gap-2 mb-8 flex-wrap justify-center">
                    {availableCategories.map(cat => (
                        <Button 
                            key={cat} 
                            onClick={() => setSelectedCategory(cat as any)} 
                            className={`text-xs px-3 py-2 ${selectedCategory === cat ? 'bg-blue-600 border-white' : 'bg-gray-800 border-gray-600'}`}
                        >
                            {cat}
                        </Button>
                    ))}
                </div>
                <div className="w-full max-w-2xl bg-gray-900 border-2 border-gray-700 h-64 overflow-y-auto">
                    {availableTracks.filter(t => t.category === selectedCategory).map(track => (
                        <div key={track.id} onClick={() => startGame(track)} className="p-4 border-b border-gray-800 hover:bg-gray-800 cursor-pointer flex justify-between items-center">
                            <div className="flex flex-col">
                                <span className="font-bold text-white">{track.title}</span>
                                <span className="text-[10px] text-gray-500 uppercase">{track.artist}</span>
                            </div>
                            <div className="flex items-center gap-4">
                                {track.isCustom && <span className="text-[9px] bg-purple-900 px-2 rounded text-purple-300">CUSTOM</span>}
                                <span className="text-gray-400 text-xs font-mono">{track.bpm} BPM</span>
                            </div>
                        </div>
                    ))}
                    <div onClick={() => startGame()} className="p-4 border-b border-gray-800 hover:bg-gray-800 cursor-pointer flex justify-between">
                        <span className="font-bold text-gray-500 italic">FREESTYLE (No Track)</span>
                    </div>
                </div>

                {showDrumTuningModal && (
                    <DrumTuningLab 
                        currentTuning={gameState?.drumTuning || DEFAULT_DRUM_TUNING}
                        onSave={(newTuning) => {
                            soundManager.setDrumTuning(newTuning);
                            if (gameState) gameState.drumTuning = newTuning;
                        }}
                        onClose={() => setShowDrumTuningModal(false)}
                    />
                )}
            </div>
        );
    }

    return (
        <div 
            className={`preserve-stage-dark flex w-full h-full bg-black border-4 border-gray-800 select-none relative font-mono transition-colors duration-100 ${isCranking && !gameState?.settings?.disableEffects ? 'crank-active' : ''} ${gameState?.settings?.retroMode ? 'retro-active' : ''}`} 
            style={{
                transform: gameState?.settings?.reduceMotion ? 'none' : `translate(${Math.random() * (shake + impact) - (shake + impact)/2}px, ${Math.random() * (shake + impact) - (shake + impact)/2}px)`,
                filter: gameState?.settings?.disableEffects ? 'none' : `blur(${impact/3}px) contrast(${100 + impact*20}%)`
            }}
        >
            {/* CRT TV Filter (Definitive Edition) */}
            {!gameState?.settings?.disableEffects && (
                <div className="absolute inset-0 pointer-events-none z-[100] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%] opacity-30 mix-blend-overlay"></div>
            )}
            
            {/* PAUSE MENU */}
            {isPaused && (
                <div className="absolute inset-0 z-[100] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
                    <h2 className="text-6xl font-pixel text-yellow-400 mb-8 tracking-widest italic transform -skew-x-12">PAUSED</h2>
                    <div className="flex flex-col gap-4 w-64">
                        <Button onClick={togglePause} className="py-4 text-xl">RESUME</Button>
                        <Button 
                            onClick={() => setIsAutopilot(!isAutopilot)} 
                            className={`py-4 text-xl border-2 ${isAutopilot ? 'bg-green-600 border-green-400' : 'bg-gray-800 border-gray-600'}`}
                        >
                            AUTOPILOT: {isAutopilot ? 'ON' : 'OFF'}
                        </Button>
                        <Button onClick={() => onComplete(0, 0, 0)} variant="danger" className="py-4 text-xl">QUIT</Button>
                    </div>
                </div>
            )}

            {/* LEFT: ARCADE HIGHWAY */}
            <div className="w-1/2 relative bg-black border-r-4 border-gray-700 overflow-hidden highway-container">
                {/* Background Grid for highway */}
                <div className="absolute inset-0 opacity-40" 
                     style={{
                         backgroundImage: `linear-gradient(rgba(0, 255, 255, 0.3) 1px, transparent 1px),
                                           linear-gradient(90deg, rgba(0, 255, 255, 0.3) 1px, transparent 1px)`,
                         backgroundSize: '20px 20px',
                         transform: 'perspective(500px) rotateX(60deg)',
                         transformOrigin: 'bottom'
                     }}>
                </div>

                <div className="absolute inset-x-10 top-0 bottom-0 highway-board">
                    {/* The Fretboard */}
                    <div className="absolute inset-0 flex bg-black/80 border-x-4 border-white/20 shadow-[0_0_50px_rgba(255,255,255,0.1)]">
                        {[0, 1, 2, 3].map(i => {
                            const isTouchMode = inputMode === 'MOBILE' || inputMode === 'TABLET';
                            return (
                            <div 
                                key={i} 
                                className={`flex-1 relative border-r border-white/10 select-none ${activeLanes[i] ? 'lane-flash-anim' : ''} ${isTouchMode ? 'cursor-pointer active:bg-white/20' : ''}`}
                                onTouchStart={(e) => { 
                                    e.preventDefault(); 
                                    touchStartRef.current[i] = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                                    handleHit(i); // Try as TAP first
                                }}
                                onTouchEnd={(e) => {
                                    e.preventDefault();
                                    const start = touchStartRef.current[i];
                                    if (start && e.changedTouches.length > 0) {
                                        const end = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
                                        const dx = end.x - start.x;
                                        const dy = end.y - start.y;
                                        if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
                                            let dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
                                            if (Math.abs(dx) > Math.abs(dy)) {
                                                dir = dx > 0 ? 'RIGHT' : 'LEFT';
                                            } else {
                                                dir = dy > 0 ? 'DOWN' : 'UP';
                                            }
                                            handleHit(i, false, dir);
                                        }
                                    }
                                    delete touchStartRef.current[i];
                                }}
                                onMouseDown={(e) => {
                                    if (isTouchMode) {
                                        touchStartRef.current[i] = { x: e.clientX, y: e.clientY };
                                        handleHit(i);
                                    }
                                }} 
                                onMouseUp={(e) => {
                                    if (isTouchMode) {
                                        const start = touchStartRef.current[i];
                                        if (start) {
                                            const dx = e.clientX - start.x;
                                            const dy = e.clientY - start.y;
                                            if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
                                                let dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
                                                if (Math.abs(dx) > Math.abs(dy)) {
                                                    dir = dx > 0 ? 'RIGHT' : 'LEFT';
                                                } else {
                                                    dir = dy > 0 ? 'DOWN' : 'UP';
                                                }
                                                handleHit(i, false, dir);
                                            }
                                        }
                                        delete touchStartRef.current[i];
                                    }
                                }}
                            >
                                {/* Hit Target Zone */}
                                <div className={`absolute bottom-0 w-full h-8 border-y-4 ${laneBorderColors[i]} bg-white/10 opacity-50`}></div>
                                
                                {/* Key / Touch Label */}
                                <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 text-2xl font-black ${laneColors[i].replace('bg', 'text')} opacity-80 flex flex-col items-center pointer-events-none`}>
                                    {inputMode === 'MOBILE' ? (
                                        <span className="text-xs uppercase tracking-widest text-white/70 font-mono bg-black/60 px-1 rounded">TAP</span>
                                    ) : inputMode === 'TABLET' ? (
                                        <div className="flex flex-col items-center">
                                            <span className="text-[10px] text-gray-300 font-mono">[{laneKeys[i]}]</span>
                                            <span className="text-xs text-yellow-300 font-bold">TAP</span>
                                        </div>
                                    ) : (
                                        laneKeys[i]
                                    )}
                                </div>
                            </div>
                        );})}
                    </div>

                    {/* NOTES CANVAS */}
                    <canvas 
                        ref={canvasRef} 
                        width={800} 
                        height={600} 
                        className="absolute inset-0 w-full h-full pointer-events-none z-10"
                        style={{ filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.2))' }}
                    />

                    {/* Mass Band Synchronized Countdown Overlay */}
                    {isMassBand && massBandConfig?.countdownLabel && (
                        <div className="absolute inset-0 z-40 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center pointer-events-none">
                            <div className="text-xs font-mono uppercase tracking-[0.3em] text-amber-300 mb-2">
                                Mass Band Live Sync
                            </div>
                            <div className="text-7xl font-black tracking-widest text-amber-400 drop-shadow-[0_0_25px_rgba(245,158,11,0.9)] animate-bounce">
                                {massBandConfig.countdownLabel}
                            </div>
                        </div>
                    )}

                    {/* Mass Band Section Stem Feedback Banner */}
                    {isMassBand && massBandConfig?.feedbackBanner && (
                        <div className="absolute top-28 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
                            <div
                                className={`px-4 py-1 text-[11px] font-black uppercase tracking-wider border shadow-lg ${
                                    massBandConfig.feedbackBanner.tone === 'good'
                                        ? 'bg-emerald-500 text-black border-emerald-200'
                                        : massBandConfig.feedbackBanner.tone === 'glitch'
                                          ? 'bg-amber-400 text-black border-amber-100'
                                          : 'bg-rose-600 text-white border-rose-300'
                                }`}
                            >
                                {massBandConfig.feedbackBanner.text}
                            </div>
                        </div>
                    )}
                </div>

                {/* HUD Elements */}
                <div className="absolute top-4 left-4 z-20 pointer-events-none">
                    {isMassBand && massBandConfig && (
                        <div
                            className={`mb-2 inline-flex items-center gap-2 border px-2.5 py-1 text-[11px] font-mono font-black uppercase tracking-wider shadow ${
                                massBandConfig.localGate === 'LOCKED'
                                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                                    : massBandConfig.localGate === 'GLITCH'
                                      ? 'bg-amber-950/90 border-amber-400 text-amber-300 animate-pulse'
                                      : 'bg-rose-950/90 border-rose-400 text-rose-300'
                            }`}
                        >
                            <span>{massBandConfig.sectionIcon}</span>
                            <span>{massBandConfig.sectionLabel}</span>
                            <span>•</span>
                            <span>
                                {massBandConfig.localGate === 'LOCKED'
                                    ? 'STEM LOCKED'
                                    : massBandConfig.localGate === 'GLITCH'
                                      ? 'GLITCHING!'
                                      : 'SILENT (HIT CUES)'}
                            </span>
                        </div>
                    )}
                    {isCareerSolo && (
                        <div className="mb-1.5 inline-flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/80 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                            <span>🎯</span>
                            <span>YOUR PART · {careerSectionLabel}</span>
                        </div>
                    )}
                    <div className="text-4xl font-pixel text-white italic drop-shadow-md">
                        SCORE <span className="text-yellow-400">{score}</span>
                    </div>
                    <div className="text-2xl font-bold text-gray-300 mt-2">
                        COMBO <span className={`${combo > 10 ? 'text-cyan-400 animate-pulse scale-110 inline-block' : 'text-white'}`}>{combo}x</span>
                    </div>
                    
                    {/* CRANK METER */}
                    <div className="mt-4 w-48">
                        <div className="text-xs font-bold text-white mb-1 uppercase tracking-widest">CRANK METER</div>
                        <div className="h-4 w-full bg-black border-2 border-white overflow-hidden relative">
                            <div 
                                className={`h-full transition-all duration-100 ${crankMeter >= 100 ? 'bg-red-500 animate-pulse' : 'bg-orange-500'}`} 
                                style={{ width: `${crankMeter}%` }}
                            ></div>
                        </div>
                        {crankMeter >= 100 && !isCranking && <div className="text-[10px] text-red-400 mt-1 animate-bounce">HOLD SHIFT TO CRANK!</div>}
                    </div>

                    {isAutopilot && <div className="text-green-400 font-bold bg-black/50 px-2 mt-2 border border-green-500 inline-block">AUTOPILOT</div>}
                    {isCranking && (
                        <div className="mt-4 text-4xl font-black text-red-500 italic animate-bounce tracking-widest drop-shadow-[2px_2px_0_white]">
                            CRANK MODE! (2x)
                        </div>
                    )}
                </div>

                {/* Feedback Popups */}
                {hitFeedbacks.map(fb => (
                    <div 
                        key={fb.id}
                        className={`absolute top-1/2 left-0 w-full text-center text-5xl font-black ${fb.color} score-popup z-50 drop-shadow-[0_4px_0_rgba(0,0,0,1)] pointer-events-none`}
                        style={{ left: `${(fb.lane - 1.5) * 15}%` }} 
                    >
                        {fb.text}
                    </div>
                ))}

                {/* Perfect Particles */}
                {perfectBurst.map(burst => (
                    <div 
                        key={burst.id}
                        className="absolute w-20 h-20 pointer-events-none z-40 animate-[ping_0.5s_ease-out] border-4 border-yellow-400 rounded-full opacity-50"
                        style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
                    ></div>
                ))}
            </div>


            {/* RIGHT: BAND VISUALS */}
            <div className={`w-1/2 relative overflow-hidden flex flex-col ${getEnvironmentStyle()}`}>
                 <div className="absolute top-4 right-4 z-50 flex gap-2">
                     {/* Mobile / Tablet Crank Toggle */}
                     {(inputMode === 'MOBILE' || inputMode === 'TABLET') && (
                         <button 
                            onTouchStart={(e) => { e.preventDefault(); setIsCranking(true); }} 
                            onTouchEnd={(e) => { e.preventDefault(); setIsCranking(false); }}
                            onMouseDown={() => setIsCranking(true)}
                            onMouseUp={() => setIsCranking(false)}
                            onMouseLeave={() => setIsCranking(false)}
                            className={`w-28 h-12 border-2 text-white font-black text-xs select-none transition-all flex items-center justify-center gap-1.5 shadow-lg cursor-pointer active:scale-95 ${isCranking ? 'bg-red-600 border-white shadow-[0_0_15px_red]' : 'bg-gray-900/90 border-gray-400 hover:bg-gray-800'}`}
                            title="Hold to boost crank points"
                         >
                             <span className="text-yellow-400">⚡</span> <span>HOLD CRANK</span>
                         </button>
                     )}
                     <button
                         type="button"
                         onClick={() => {
                             if (isStudentCam) {
                                 setIsStudentCam(false);
                                 if (isCareerSolo) setSectionFocusMode(true);
                             } else {
                                 enableStudentCam();
                             }
                         }}
                         className={`h-12 px-3 border-2 font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[2px_2px_0_0_#000] transition-colors cursor-pointer ${
                             isStudentCam
                                 ? 'bg-emerald-500 text-black border-white'
                                 : 'bg-gray-900/90 text-white border-white/70 hover:bg-gray-800'
                         }`}
                         title="Toggle Student Cam (Member POV)"
                     >
                         <span>👤</span>
                         <span className="hidden sm:inline">{isStudentCam ? 'POV ON' : 'STUDENT CAM'}</span>
                     </button>
                     {!forcedCameraAngle && (
                         <div className="relative">
                             <button
                                 type="button"
                                 onClick={() => setShowCameraMenu(prev => !prev)}
                                 className={`w-12 h-12 border-2 text-white flex items-center justify-center font-bold text-lg shadow-[2px_2px_0_0_#000] transition-colors cursor-pointer ${
                                     showCameraMenu || (manualCameraLock && !isStudentCam)
                                         ? 'bg-amber-500 text-black border-white'
                                         : 'bg-gray-900/90 border-white/70 hover:bg-gray-800'
                                 }`}
                                 title="Switch camera angle"
                             >
                                 🎥
                             </button>
                             {showCameraMenu && (
                                 <div className="absolute right-0 top-14 w-52 bg-black/95 border-2 border-white/40 p-1.5 shadow-2xl flex flex-col gap-1 z-50 max-h-72 overflow-y-auto">
                                     {isCareerSolo && (
                                         <button
                                             type="button"
                                             onClick={handleEnableSectionFocus}
                                             className={`px-2 py-1.5 text-left text-[10px] font-black uppercase tracking-wider cursor-pointer border-b border-white/15 ${
                                                 sectionFocusMode && !isStudentCam
                                                     ? 'bg-amber-400 text-black'
                                                     : 'text-amber-300 hover:bg-white/10'
                                             }`}
                                         >
                                             🎯 My Section ({careerSectionLabel})
                                         </button>
                                     )}
                                     <button
                                         type="button"
                                         onClick={() => isStudentCam ? setIsStudentCam(false) : enableStudentCam()}
                                         className={`px-2 py-1.5 text-left text-[10px] font-black uppercase tracking-wider cursor-pointer border-b border-white/15 mb-0.5 ${
                                             isStudentCam
                                                 ? 'bg-emerald-400 text-black'
                                                 : 'text-emerald-300 hover:bg-white/10'
                                         }`}
                                     >
                                         👤 Student Cam (Solo POV)
                                     </button>
                                     {([
                                         { id: 'WIDE', label: 'Auto Camera' },
                                         { id: 'BRASS', label: getSectionDisplayName(gameState, 'BRASS') },
                                         { id: 'TRUMPET', label: getSectionDisplayName(gameState, 'TRUMPET') },
                                         { id: 'TROMBONE', label: getSectionDisplayName(gameState, 'TROMBONE') },
                                         { id: 'TUBA', label: getSectionDisplayName(gameState, 'TUBA') },
                                         { id: 'WOODWINDS', label: getSectionDisplayName(gameState, 'WOODWINDS') },
                                         { id: 'DRUMLINE', label: getSectionDisplayName(gameState, 'DRUMLINE') },
                                         { id: 'SNARE', label: getSectionDisplayName(gameState, 'SNARE') },
                                         { id: 'TENOR', label: getSectionDisplayName(gameState, 'TENOR') },
                                         { id: 'DRUM_MAJOR', label: getSectionDisplayName(gameState, 'DRUM_MAJOR') },
                                         { id: 'MAJORETTES', label: getSectionDisplayName(gameState, 'MAJORETTES') }
                                     ] as { id: CameraAngle; label: string }[]).map(cam => (
                                         <button
                                             key={cam.id}
                                             type="button"
                                             onClick={() => { handleSelectCamera(cam.id); setShowCameraMenu(false); }}
                                             className={`px-2 py-1 text-left text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                                                 !isStudentCam && !sectionFocusMode && effectiveCameraAngle === cam.id
                                                     ? 'bg-amber-400 text-black'
                                                     : 'text-gray-200 hover:bg-white/10'
                                             }`}
                                         >
                                             {cam.label}
                                         </button>
                                     ))}
                                 </div>
                             )}
                         </div>
                     )}
                     {isMassBand && (
                         <button
                             type="button"
                             onClick={() => setShowMassBandMixer((prev) => !prev)}
                             className={`h-12 px-3 border-2 font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[2px_2px_0_0_#000] transition-colors cursor-pointer ${
                                 showMassBandMixer
                                     ? 'bg-amber-500 text-black border-white'
                                     : 'bg-gray-900/90 text-white border-white/70 hover:bg-gray-800'
                             }`}
                             title="Toggle Party Section Stems"
                         >
                             <span>🎛️</span>
                             <span className="hidden sm:inline">STEMS</span>
                         </button>
                     )}
                     {!isMassBand && (
                         <button onClick={togglePause} className="w-12 h-12 bg-gray-900 border-2 border-white text-white flex items-center justify-center font-bold text-xl hover:bg-gray-700 shadow-[2px_2px_0_0_#000]">
                             II
                         </button>
                     )}
                 </div>

                 {/* LIVE MASS BAND PARTY STEMS HUD OVERLAY */}
                 {isMassBand && massBandConfig && showMassBandMixer && !isStudentCam && (
                     <div className="absolute top-3 left-3 z-40 w-[230px] sm:w-[270px] bg-black/85 border border-amber-400/60 p-2 shadow-2xl pointer-events-auto">
                         <div className="flex items-center justify-between border-b border-white/15 pb-1 mb-1.5">
                             <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                                 PARTY STEMS MIXER
                             </span>
                             <span className="text-[9px] font-mono text-gray-400">
                                 {massBandConfig.sectionsSummary.filter((s) => s.totalCount > 0).length} ACTIVE
                             </span>
                         </div>
                         <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
                             {massBandConfig.sectionsSummary
                                 .filter((sec) => sec.totalCount > 0)
                                 .map((sec) => {
                                     const isGlitch = sec.activeCount > 0 && sec.glitchCount >= sec.activeCount;
                                     const isDropped = sec.activeCount === 0;
                                     return (
                                         <div
                                             key={sec.id}
                                             className={`px-1.5 py-1 border text-[10px] font-mono ${
                                                 isDropped
                                                     ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                                                     : isGlitch
                                                       ? 'bg-amber-950/70 border-amber-400 text-amber-200 animate-pulse'
                                                       : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
                                             } ${sec.isMine ? 'ring-1 ring-amber-300' : ''}`}
                                         >
                                             <div className="flex items-center justify-between gap-1 font-bold">
                                                 <span className="truncate">
                                                     {sec.icon} {sec.shortLabel} {sec.isMine ? '(YOU)' : ''}
                                                 </span>
                                                 <span>
                                                     {isDropped
                                                         ? 'OFF'
                                                         : isGlitch
                                                           ? `GLITCH`
                                                           : `${sec.activeCount} ON ${sec.gain.toFixed(1)}x`}
                                                 </span>
                                             </div>
                                             <div className="text-[9px] text-gray-300 truncate mt-0.5">
                                                 {sec.players.map((p) => `${p.name}:${p.score}`).join(' · ')}
                                             </div>
                                         </div>
                                     );
                                 })}
                         </div>
                     </div>
                 )}

                 {/* STUDENT CAM (MEMBER POV) HUD SWITCHER */}
                 {isStudentCam && activeCamSectionGroup && activeCamMember && (
                     <div className="absolute top-3 left-3 z-40 max-w-[290px] sm:max-w-[330px] bg-black/90 border border-emerald-400/70 p-2.5 shadow-2xl">
                         <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/15">
                             <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-emerald-400">
                                 <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse inline-block" />
                                 <span>STUDENT CAM POV</span>
                             </div>
                             <button
                                 type="button"
                                 onClick={() => {
                                     setIsStudentCam(false);
                                     if (isCareerSolo) setSectionFocusMode(true);
                                 }}
                                 className="text-[10px] font-bold text-slate-300 hover:text-white uppercase cursor-pointer"
                             >
                                 Exit POV
                             </button>
                         </div>

                         {/* Section Switcher */}
                         <div className="flex items-center gap-1 mb-1.5">
                             <button
                                 type="button"
                                 onClick={() => cycleCamSection(-1)}
                                 disabled={studentCamSections.length <= 1}
                                 className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black border border-white/20 cursor-pointer"
                                 title="Previous Section"
                             >
                                 ◀
                             </button>
                             <select
                                 value={activeCamSectionGroup.key}
                                 onChange={(e) => {
                                     selectCamSection(e.target.value);
                                     e.currentTarget.blur();
                                 }}
                                 onKeyDown={(e) => e.stopPropagation()}
                                 className="flex-1 min-w-0 bg-slate-900 text-amber-300 text-[11px] font-bold uppercase tracking-wide px-2 py-1 border border-white/20 outline-none cursor-pointer"
                             >
                                 {studentCamSections.map(sec => (
                                     <option key={sec.key} value={sec.key}>
                                         {sec.label} ({sec.members.length})
                                     </option>
                                 ))}
                             </select>
                             <button
                                 type="button"
                                 onClick={() => cycleCamSection(1)}
                                 disabled={studentCamSections.length <= 1}
                                 className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black border border-white/20 cursor-pointer"
                                 title="Next Section"
                             >
                                 ▶
                             </button>
                         </div>

                         {/* Member Switcher */}
                         <div className="flex items-center gap-1">
                             <button
                                 type="button"
                                 onClick={() => cycleCamMember(-1)}
                                 disabled={activeCamMembers.length <= 1}
                                 className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black border border-white/20 cursor-pointer"
                                 title="Previous Member"
                             >
                                 ◀
                             </button>
                             <div className="flex-1 min-w-0 bg-slate-950 border border-emerald-500/40 px-2 py-1 text-center truncate">
                                 <div className="text-xs font-black text-white truncate">{activeCamMember.name}</div>
                                 <div className="text-[10px] text-emerald-300 font-mono tabular-nums">
                                     #{activeCamMemberIndex + 1}/{activeCamMembers.length} · {activeCamMember.instrument}
                                 </div>
                             </div>
                             <button
                                 type="button"
                                 onClick={() => cycleCamMember(1)}
                                 disabled={activeCamMembers.length <= 1}
                                 className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[11px] font-black border border-white/20 cursor-pointer"
                                 title="Next Member"
                             >
                                 ▶
                             </button>
                         </div>

                         <div className="mt-1.5 text-[9px] font-mono text-slate-300 tracking-wider uppercase truncate">
                             MIX: <span className="text-emerald-300 font-bold">{activeCamMember.instrument} LOUDEST</span> · BAND BED LOW
                         </div>
                     </div>
                 )}

                 {/* Subtle Broadcast Scan Grid */}
                 <div className="absolute inset-0 pointer-events-none opacity-15 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.06)_0,rgba(255,255,255,0.06)_2px,transparent_2px,transparent_14px)]"></div>

                 {/* Stadium Steps */}
                 {environment === 'STADIUM' && (
                     <div className="absolute inset-0 pointer-events-none" style={{
                         background: 'repeating-linear-gradient(to top, transparent, transparent 40px, rgba(0,0,0,0.22) 40px, rgba(0,0,0,0.22) 45px)'
                     }}></div>
                 )}

                 <div className="absolute top-20 right-4 z-20 text-right pointer-events-none">
                     <div className="text-5xl font-black text-white drop-shadow-[4px_4px_0_#000] tabular-nums">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</div>
                     <div className="text-xs uppercase font-bold tracking-widest text-yellow-500 bg-black/85 px-1.5 inline-block">TIME REMAINING</div>
                     {isMarchingNow && tubaBreakState.active && !isPaused && (
                         <div className="mt-1 block">
                             <span className="px-2 py-0.5 bg-amber-500 text-black text-[10px] font-black uppercase tracking-widest border border-white shadow">
                                 {isMarchingOut ? 'MARCH-OUT BREAK' : 'TUBA BREAK'}
                             </span>
                         </div>
                     )}
                     {inputMode === 'PC' && <div className="text-[10px] text-gray-300 mt-1">HOLD SHIFT TO CRANK</div>}
                     {inputMode === 'MOBILE' && <div className="text-[10px] text-yellow-400 mt-1">TAP LANES • HOLD CRANK BUTTON</div>}
                     {inputMode === 'TABLET' && <div className="text-[10px] text-yellow-400 mt-1">TAP LANES / KEYS • HOLD CRANK</div>}
                 </div>

                 <div className="flex-grow flex items-center justify-center p-8 relative z-10 perspective-container">
                    {isStudentCam && activeCamMember ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden">
                            {/* POV Spotlight Glow */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background: `radial-gradient(circle at 50% 48%, ${gameState?.identity?.primaryColor || '#10b981'}35 0%, rgba(0,0,0,0.88) 70%)`
                                }}
                            />
                            {/* Viewfinder Brackets */}
                            <div className="absolute inset-4 pointer-events-none border border-white/10">
                                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-emerald-400/80" />
                                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-emerald-400/80" />
                                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-emerald-400/80" />
                                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-emerald-400/80" />
                            </div>

                            {/* Only This Selected Member in the Cam */}
                            <div className="relative z-10 flex flex-col items-center justify-center mt-14">
                                <div
                                    className="transform transition-transform duration-150"
                                    style={{ transform: `scale(${combo > 20 ? 1.07 : 1})` }}
                                >
                                    <BandMemberVisual
                                        instrument={activeCamMember.instrument}
                                        uniform={
                                            activeCamMember.instrument === InstrumentType.MACE
                                                ? (dmUniform || uniform || DEFAULT_UNIFORMS[0])
                                                : activeCamMember.instrument === InstrumentType.MAJORETTE
                                                    ? (majoretteUniform || uniform || DEFAULT_UNIFORMS[0])
                                                    : activeCamMember.instrument === InstrumentType.GUARD
                                                        ? (guardUniform || uniform || DEFAULT_UNIFORMS[0])
                                                        : (uniform || DEFAULT_UNIFORMS[0])
                                        }
                                        appearance={activeCamMember.appearance}
                                        isPlaying={!isPaused}
                                        isMarching={isMarchingNow}
                                        pose={getMemberRhythmPose(activeCamMember.instrument)}
                                        inStands={!isMarchingNow && !activeDrill && (environment === 'STADIUM' || environment === 'ARENA' || tuneType === 'STAND' || tuneType === 'STANDS' || tuneType === 'BATTLE')}
                                        scale={1.55}
                                        instrumentConfig={getInstrumentConfig(activeCamMember.instrument)}
                                        maceConfig={instrumentDesigns?.mace}
                                        logoGrid={logoGrid}
                                        isCranking={isCranking}
                                        bandIdentity={gameState?.identity}
                                        customAssets={gameState?.customAssets}
                                    />
                                </div>

                                <div className="mt-6 bg-black/80 border-t border-b border-emerald-400/50 px-5 py-2 text-center">
                                    <div className="text-sm font-black text-white tracking-wider uppercase">{activeCamMember.name}</div>
                                    <div className="text-[11px] font-mono text-emerald-300 tabular-nums mt-0.5">
                                        {activeCamMember.instrument.toUpperCase()} · PLAY {activeCamMember.playSkill} · MARCH {activeCamMember.marchSkill}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : isCareerSolo && sectionFocusMode && !forcedCameraAngle && careerSectionGroup ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden">
                            {/* Section Spotlight Glow */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background: `radial-gradient(circle at 50% 52%, ${gameState?.identity?.secondaryColor || '#f59e0b'}28 0%, ${gameState?.identity?.primaryColor || '#1e3a8a'}30 42%, rgba(0,0,0,0.82) 78%)`
                                }}
                            />
                            {/* Zoomed-in Section Label */}
                            <div className="absolute top-3 left-3 z-30 bg-black/85 border border-amber-400/70 px-3 py-1.5 shadow-lg pointer-events-none">
                                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-amber-300">
                                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse inline-block" />
                                    <span>SECTION CAM · {careerSectionLabel}</span>
                                </div>
                                <div className="text-[9px] font-mono text-gray-300 uppercase mt-0.5">
                                    {gameState?.career?.playerName || 'You'} · {careerPlayerInstrument} LOUDEST
                                </div>
                            </div>
                            {/* Turf / Riser Floor Highlight */}
                            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none" />
                            {/* Zoomed Section Lineup with YOU Centered */}
                            {(() => {
                                const secMembers = careerSectionGroup.members.slice(0, 5);
                                const youMember = secMembers.find(m => m.id === 'career-player-pov') || careerSectionGroup.members.find(m => m.id === 'career-player-pov');
                                const others = secMembers.filter(m => m.id !== youMember?.id).slice(0, 4);
                                const leftCount = Math.floor(others.length / 2);
                                const orderedSection = youMember
                                    ? [...others.slice(0, leftCount), youMember, ...others.slice(leftCount)]
                                    : secMembers;
                                const memberCount = orderedSection.length;
                                const sectionScale = memberCount <= 2 ? 1.38 : memberCount === 3 ? 1.25 : 1.08;
                                return (
                                    <div className="relative z-20 flex flex-col items-center justify-center w-full px-2 mt-8">
                                        <div className="flex items-end justify-center gap-2 sm:gap-5 transform scale-105 sm:scale-110 transition-transform duration-500">
                                            {orderedSection.map((member) => {
                                                const isYou = member.id === 'career-player-pov' || (!!gameState?.career?.playerName && member.name.toLowerCase().includes(gameState.career.playerName.toLowerCase()));
                                                const memberUniform = member.instrument === InstrumentType.MACE
                                                    ? (dmUniform || uniform || DEFAULT_UNIFORMS[0])
                                                    : member.instrument === InstrumentType.MAJORETTE
                                                        ? (majoretteUniform || uniform || DEFAULT_UNIFORMS[0])
                                                        : member.instrument === InstrumentType.GUARD
                                                            ? (guardUniform || uniform || DEFAULT_UNIFORMS[0])
                                                            : (uniform || DEFAULT_UNIFORMS[0]);
                                                return (
                                                    <div
                                                        key={member.id}
                                                        className={`relative flex flex-col items-center transition-transform duration-150 ${isYou ? 'z-30' : 'opacity-90 z-10'}`}
                                                        style={{ transform: `scale(${isYou ? (combo > 15 ? 1.12 : 1.06) : 0.94})` }}
                                                    >
                                                        {isYou && (
                                                            <div className="mb-1.5 px-2 py-0.5 bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider border border-white shadow-[0_0_12px_rgba(251,191,36,0.9)] animate-bounce">
                                                                ▼ YOU
                                                            </div>
                                                        )}
                                                        <BandMemberVisual
                                                            instrument={member.instrument}
                                                            uniform={memberUniform}
                                                            appearance={member.appearance}
                                                            isPlaying={!isPaused}
                                                            isMarching={isMarchingNow}
                                                            pose={getMemberRhythmPose(member.instrument)}
                                                            inStands={!isMarchingNow && !activeDrill && (environment === 'STADIUM' || environment === 'ARENA' || tuneType === 'STAND' || tuneType === 'STANDS' || tuneType === 'BATTLE')}
                                                            scale={sectionScale}
                                                            instrumentConfig={getInstrumentConfig(member.instrument)}
                                                            maceConfig={instrumentDesigns?.mace}
                                                            logoGrid={logoGrid}
                                                            isCranking={isCranking && isYou}
                                                            bandIdentity={gameState?.identity}
                                                            customAssets={gameState?.customAssets}
                                                        />
                                                        {isYou && (
                                                            <div className="mt-1 w-16 h-2.5 rounded-full bg-amber-400/50 blur-[2px] border border-amber-300/80" />
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    ) : activeDrill && drillFrameIndex !== undefined ? (
                        <div className="relative w-full h-full bg-green-800 border-4 border-white overflow-hidden">
                            <div className="absolute inset-0 transition-transform duration-1000 ease-in-out" style={{ transform: getCameraTransform() }}>
                                {activeDrill.frames[drillFrameIndex]?.points.map(point => {
                                    const member = members.find(m => m.id === point.memberId);
                                    if (!member) return null;
                                    
                                    const memberUniform = (member.instrument === InstrumentType.MACE && dmUniform) ? dmUniform 
                                        : (member.instrument === InstrumentType.MAJORETTE && majoretteUniform) ? majoretteUniform
                                        : (member.instrument === InstrumentType.GUARD && guardUniform) ? guardUniform
                                        : (uniform || DEFAULT_UNIFORMS[0]);

                                    return (
                                        <div key={member.id} className="absolute transition-all duration-500" style={{ left: `${(point.x / GRID_SIZE) * 100}%`, top: `${(point.y / GRID_SIZE) * 100}%` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={memberUniform}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.5} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                maceConfig={instrumentDesigns?.mace}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-4 w-full mt-10 z-50 transition-transform duration-1000 ease-in-out" style={{ transform: getCameraTransform() }}>
                            <div className="flex justify-center gap-8 w-full px-4">
                                {/* Left Tubas & Side DMs */}
                                <div className="flex flex-col gap-4 items-center justify-end">
                                    {!isMarchingNow && formationBuckets.leftMaces.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={dmUniform || uniform || DEFAULT_UNIFORMS[0]}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                maceConfig={instrumentDesigns?.mace}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                    {formationBuckets.leftTubas.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={uniform || DEFAULT_UNIFORMS[0]}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                </div>

                                {/* Main Block (Back to Front) */}
                                <div className="flex flex-col gap-6 items-center flex-1">
                                    {/* Drumline (Back) */}
                                    {formationBuckets.drums.length > 0 && (() => {
                                        const isInStandsStage = !isMarchingNow && !activeDrill && (environment === 'STADIUM' || environment === 'ARENA' || tuneType === 'STAND' || tuneType === 'STANDS' || tuneType === 'BATTLE');
                                        return (
                                            <div className="flex gap-2 justify-center flex-wrap max-w-lg">
                                                {formationBuckets.drums.map(member => (
                                                    <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                                        <BandMemberVisual 
                                                            instrument={member.instrument}
                                                            uniform={uniform || DEFAULT_UNIFORMS[0]}
                                                            appearance={member.appearance}
                                                            isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                            isMarching={isMarchingNow}
                                                            pose={getMemberRhythmPose(member.instrument)}
                                                            inStands={isInStandsStage}
                                                            scale={0.9} 
                                                            instrumentConfig={getInstrumentConfig(member.instrument)}
                                                            logoGrid={logoGrid}
                                                            isCranking={isCranking}
                                                            bandIdentity={gameState?.identity}
                                                            customAssets={gameState?.customAssets}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        );
                                    })()}
                                    {/* Brass */}
                                    {formationBuckets.brass.length > 0 && (
                                        <div className="flex gap-2 justify-center flex-wrap max-w-lg">
                                            {formationBuckets.brass.map(member => (
                                                <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                                    <BandMemberVisual 
                                                        instrument={member.instrument}
                                                        uniform={uniform || DEFAULT_UNIFORMS[0]}
                                                        appearance={member.appearance}
                                                        isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                        isMarching={isMarchingNow}
                                                        pose={getMemberRhythmPose(member.instrument)}
                                                        scale={0.9} 
                                                        instrumentConfig={getInstrumentConfig(member.instrument)}
                                                        logoGrid={logoGrid}
                                                        isCranking={isCranking}
                                                        bandIdentity={gameState?.identity}
                                                        customAssets={gameState?.customAssets}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {/* Woodwinds */}
                                    {formationBuckets.woodwinds.length > 0 && (
                                        <div className="flex gap-2 justify-center flex-wrap max-w-lg">
                                            {formationBuckets.woodwinds.map(member => (
                                                <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                                    <BandMemberVisual 
                                                        instrument={member.instrument}
                                                        uniform={uniform || DEFAULT_UNIFORMS[0]}
                                                        appearance={member.appearance}
                                                        isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                        isMarching={isMarchingNow}
                                                        pose={getMemberRhythmPose(member.instrument)}
                                                        scale={0.9} 
                                                        instrumentConfig={getInstrumentConfig(member.instrument)}
                                                        logoGrid={logoGrid}
                                                        isCranking={isCranking}
                                                        bandIdentity={gameState?.identity}
                                                        customAssets={gameState?.customAssets}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {/* Majorettes & Guard (Front) if NOT marching */}
                                    {!isMarchingNow && formationBuckets.aux.length > 0 && (
                                        <div className="flex gap-2 justify-center flex-wrap max-w-lg">
                                            {formationBuckets.aux.map(member => (
                                                <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                                    <BandMemberVisual 
                                                        instrument={member.instrument}
                                                        uniform={member.instrument === InstrumentType.MAJORETTE ? (majoretteUniform || uniform || DEFAULT_UNIFORMS[0]) : (guardUniform || uniform || DEFAULT_UNIFORMS[0])}
                                                        appearance={member.appearance}
                                                        isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                        isMarching={isMarchingNow}
                                                        pose={getMemberRhythmPose(member.instrument)}
                                                        scale={0.9} 
                                                        instrumentConfig={getInstrumentConfig(member.instrument)}
                                                        logoGrid={logoGrid}
                                                        isCranking={isCranking}
                                                        bandIdentity={gameState?.identity}
                                                        customAssets={gameState?.customAssets}
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Right Tubas & Side DMs */}
                                <div className="flex flex-col gap-4 items-center justify-end">
                                    {!isMarchingNow && formationBuckets.rightMaces.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={dmUniform || uniform || DEFAULT_UNIFORMS[0]}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                maceConfig={instrumentDesigns?.mace}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                    {formationBuckets.rightTubas.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={uniform || DEFAULT_UNIFORMS[0]}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* DMs (All Together) */}
                            {isMarchingNow && formationBuckets.marchingMaces.length > 0 && (
                                <div className="mt-4 flex gap-8 justify-center z-20">
                                    {formationBuckets.marchingMaces.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={dmUniform || uniform || DEFAULT_UNIFORMS[0]}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                maceConfig={instrumentDesigns?.mace}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Majorettes & Guard (Front) */}
                            {isMarchingNow && formationBuckets.aux.length > 0 && (
                                <div className="mt-2 flex gap-4 justify-center z-30">
                                    {formationBuckets.aux.map(member => (
                                        <div key={member.id} className="transform transition-transform duration-100" style={{ transform: `scale(${combo > 20 ? 1.1 : 1})` }}>
                                            <BandMemberVisual 
                                                instrument={member.instrument}
                                                uniform={member.instrument === InstrumentType.MAJORETTE ? (majoretteUniform || uniform || DEFAULT_UNIFORMS[0]) : (guardUniform || uniform || DEFAULT_UNIFORMS[0])}
                                                appearance={member.appearance}
                                                isPlaying={!isPaused && !massBandWaiting && (!isMassBand || massBandConfig?.memberGates[member.id] !== 'DROPPED')}
                                                isMarching={isMarchingNow}
                                                pose={getMemberRhythmPose(member.instrument)}
                                                scale={0.9} 
                                                instrumentConfig={getInstrumentConfig(member.instrument)}
                                                logoGrid={logoGrid}
                                                isCranking={isCranking}
                                                bandIdentity={gameState?.identity}
                                                customAssets={gameState?.customAssets}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Banner Holders & Banner */}
                            {isMarchingNow && ((gameState?.identity?.bannerSchoolName || gameState?.identity?.bannerBandName || gameState?.identity?.bannerText) && environment === 'STADIUM') && (
                                <div className="mt-6 flex justify-center items-center gap-2 relative z-40 scale-[0.85] origin-top">
                                    <BandMemberVisual 
                                        instrument={InstrumentType.GUARD}
                                        showInstrument={false}
                                        uniform={guardUniform || uniform || DEFAULT_UNIFORMS[0]}
                                        appearance={{ skinColor: '#dca586', hairColor: '#000', hairStyle: 1, bodyType: 'average', accessoryId: 0 }}
                                        isPlaying={false}
                                        scale={0.9}
                                    />
                                    
                                    {(() => {
                                        const bannerLogo = gameState.identity.bannerLogo;
                                        const SelectedIcon = PREDEFINED_LOGOS.find(l => l.id === bannerLogo)?.icon || PREDEFINED_LOGOS[0].icon;
                                        return (
                                        <div className="bg-blue-900 border-[6px] border-yellow-500 shadow-[0_15px_30px_rgba(0,0,0,1)] px-8 py-4 relative overflow-hidden flex-1 shrink-0" style={{ backgroundColor: gameState.identity.bannerPrimaryColor || gameState.identity.primaryColor || '#1e3a8a', borderColor: gameState.identity.bannerSecondaryColor || gameState.identity.secondaryColor || '#eab308' }}>
                                            <div className="absolute inset-0 bg-gradient-to-tr from-black/60 to-black/20 mix-blend-overlay"></div>
                                            <div className="relative z-10 flex flex-col items-center justify-center text-center drop-shadow-[0_4px_10px_rgba(0,0,0,1)]">
                                                <div className="mb-2" style={{ color: gameState.identity.bannerSecondaryColor || gameState.identity.secondaryColor || '#eab308' }}>
                                                    {bannerLogo === 'school_logo' && gameState.identity.schoolLogo ? (
                                                        <div className="grid w-10 h-10" style={{ gridTemplateColumns: `repeat(${Math.sqrt(gameState.identity.schoolLogo.length)}, 1fr)` }}>
                                                            {gameState.identity.schoolLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                                        </div>
                                                    ) : bannerLogo === 'band_logo' && gameState.identity.bandLogo ? (
                                                        <div className="grid w-10 h-10" style={{ gridTemplateColumns: `repeat(${Math.sqrt(gameState.identity.bandLogo.length)}, 1fr)` }}>
                                                            {gameState.identity.bandLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                                        </div>
                                                    ) : (
                                                        <SelectedIcon size={40} strokeWidth={1.5} />
                                                    )}
                                                </div>
                                                {gameState?.identity?.bannerSchoolName && (
                                                    <h3 className="text-base md:text-lg font-bold text-white tracking-[0.3em] uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">
                                                        {gameState.identity.bannerSchoolName}
                                                    </h3>
                                                )}
                                                
                                                {(gameState?.identity?.bannerBandName || gameState?.identity?.bannerText) && (
                                                    <h1 className="text-2xl md:text-4xl font-black uppercase tracking-tight drop-shadow-[0_5px_5px_rgba(0,0,0,1)]" style={{ color: gameState.identity.bannerSecondaryColor || gameState.identity.secondaryColor || '#eab308' }}>
                                                        {gameState?.identity?.bannerBandName || gameState?.identity?.bannerText}
                                                    </h1>
                                                )}
                                                
                                                {(gameState?.identity?.bannerLocation || gameState?.identity?.bannerQuote) && (
                                                    <div className="mt-2 flex flex-col gap-1 items-center">
                                                        {gameState?.identity?.bannerLocation && (
                                                            <div className="px-3 py-1 bg-black/60 border-2 font-bold uppercase tracking-widest text-xs" style={{ borderColor: gameState.identity.bannerSecondaryColor || gameState.identity.secondaryColor || '#eab308', color: gameState.identity.bannerSecondaryColor || gameState.identity.secondaryColor || '#eab308' }}>
                                                                {gameState.identity.bannerLocation}
                                                            </div>
                                                        )}
                                                        {gameState?.identity?.bannerQuote && (
                                                            <div className="text-sm font-serif italic text-gray-300 drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">
                                                                "{gameState.identity.bannerQuote}"
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        );
                                    })()}

                                    <BandMemberVisual 
                                        instrument={InstrumentType.GUARD}
                                        showInstrument={false}
                                        uniform={guardUniform || uniform || DEFAULT_UNIFORMS[0]}
                                        appearance={{ skinColor: '#8a6245', hairColor: '#2b1d16', hairStyle: 2, bodyType: 'tall', accessoryId: 0 }}
                                        isPlaying={false}
                                        scale={0.9}
                                    />
                                </div>
                            )}

                            {/* Director on Podium */}
                            {!isMarchingNow && (
                            <div className="relative mt-8 flex flex-col items-center">
                                {/* Director (Facing BACK) */}
                                <div className="absolute bottom-16 z-10">
                                    <BandMemberVisual 
                                        instrument={InstrumentType.MACE}
                                        showInstrument={false}
                                        uniform={getDirectorUniform() || dmUniform || uniform || DEFAULT_UNIFORMS[0]}
                                        appearance={director?.appearance || { skinColor: '#dca586', hairColor: '#000', hairStyle: 1, bodyType: 'average', accessoryId: 0 }}
                                        isPlaying={!isPaused}
                                        scale={0.9} 
                                        isCranking={isCranking}
                                        view="BACK"
                                    />
                                </div>
                                {/* Podium (Ladder style) */}
                                <div className="w-24 h-32 bg-transparent border-x-4 border-t-4 border-gray-400 flex flex-col items-center justify-between py-2 relative z-20">
                                    <div className="w-full h-2 bg-gray-500 shadow-md"></div>
                                    <div className="w-full h-2 bg-gray-500 shadow-md"></div>
                                    <div className="w-full h-2 bg-gray-500 shadow-md"></div>
                                    <div className="w-full h-2 bg-gray-500 shadow-md"></div>
                                    <div className="w-full h-2 bg-gray-500 shadow-md"></div>
                                </div>
                            </div>
                            )}
                        </div>
                    )}
                 </div>

                 {/* CROWD METER */}
                 <div className="absolute bottom-8 left-8 right-8 z-20">
                     <div className="flex justify-between text-xs font-bold text-white mb-1 uppercase tracking-widest bg-black px-2 inline-block">
                         <span>Bored</span>
                         <span>Hyped</span>
                     </div>
                     <div className="h-8 w-full bg-black border-4 border-white overflow-hidden relative shadow-[4px_4px_0_0_#000]">
                         <div className="absolute inset-0 bg-red-900 w-full"></div>
                         
                         <div 
                            className={`h-full transition-all duration-300 ${crowdEnergy > 80 ? 'bg-yellow-400 animate-pulse' : 'bg-cyan-500'}`} 
                            style={{ width: `${crowdEnergy}%` }}
                         >
                             <div className="w-full h-full bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(0,0,0,0.1)_10px,rgba(0,0,0,0.1)_20px)]"></div>
                         </div>
                         
                         <div className="absolute top-0 bottom-0 left-[20%] w-1 bg-red-500 z-10"></div>
                     </div>
                     <div className="text-center text-xs mt-1 text-gray-400 font-pixel">CROWD ENERGY</div>
                 </div>
            </div>

            {/* PERFORMANCE GRADE OVERVIEW */}
            {evaluationData && (
                <PerformanceGradeOverview
                    data={evaluationData}
                    onContinue={() => {
                        const {
                            score,
                            crowdEnergy,
                            hitNotes,
                            maxCombo,
                            perfectHits,
                            greatHits,
                            goodHits,
                            missCount,
                            earlyHits,
                            lateHits,
                            crankHits
                        } = statsRef.current;
                        const judgedNotes = hitNotes + missCount;
                        const accuracy = judgedNotes > 0 ? Math.min(1, hitNotes / judgedNotes) : 0;
                        setEvaluationData(null);
                        onComplete(score, crowdEnergy, accuracy, currentTrack || undefined, {
                            score,
                            crowdEnergy,
                            accuracy,
                            totalNotes: judgedNotes,
                            hitNotes,
                            maxCombo,
                            perfectHits,
                            greatHits,
                            goodHits,
                            missCount,
                            earlyHits,
                            lateHits,
                            crankHits
                        });
                    }}
                    onRetry={() => {
                        setEvaluationData(null);
                        startGame(currentTrack || undefined);
                    }}
                    performanceType={isCareerSolo ? `${careerSectionLabel.toUpperCase()} CHECK` : (tuneType === 'FIELD_SHOW' ? 'FIELD SHOW' : (isMarching ? 'MARCHING' : 'STAND PERFORMANCE'))}
                    schoolColors={{ 
                        primary: gameState?.identity?.primaryColor || '#1e3a8a', 
                        secondary: gameState?.identity?.secondaryColor || '#f59e0b' 
                    }}
                />
            )}
        </div>
    );
};
