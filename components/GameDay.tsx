
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Button } from './Button';
import { RhythmGame, RhythmPerformanceStats } from './RhythmGame';
import { GameState, EventType, InstrumentType, BandMember, WeatherCondition, MusicTrack, BandIdentity } from '../types';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';
import { DEFAULT_UNIFORMS, getSchoolSongs, getRandomAppearance, generateOpponentIdentity, RIVAL_CHANTS, GRID_SIZE, SCHOOL_PREFIXES, SCHOOL_NOUNS, getSectionDisplayName } from '../constants';
import { StandBattle } from './StandBattle';
import { HackerMenu } from './HackerMenu';
import { PerformanceGradeOverview } from './PerformanceGradeOverview';
import { evaluatePerformance } from '../services/gradeEvaluator';
import { stadiumClassicArt } from '../services/artAssets';

interface GameDayProps {
    gameState: GameState;
    onEndGame: (win: boolean, eventId: string, scores?: { us: number, them: number }, replayData?: any) => void;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

type GamePhase = 'MARCH_IN' | 'GAME_ACTIVE' | 'HALFTIME_SHOW' | 'MARCH_OUT' | 'RESULTS' | 'CONCERT_WALK' | 'BATTLE_ACTIVE';
type Quarter = 1 | 2 | 3 | 4 | 5; // 5 = OT

interface PlayerEntity {
    id: number;
    team: 'HOME' | 'AWAY';
    x: number;
    y: number;
    baseY?: number;
    possession: boolean;
}

// Simulation Constants
const REAL_TIME_PER_TICK_MS = 6000; // 6 seconds per tick (slowed down)
const QUARTER_LENGTH_SECONDS = 900; // 15 mins

export const GameDay: React.FC<GameDayProps> = ({ gameState, onEndGame, setGameState }) => {
    const currentEvent = gameState.schedule.find(e => e.id === gameState.activeEventId) || gameState.schedule[0];
    const isFootball = currentEvent.type === EventType.FOOTBALL_GAME || currentEvent.type === EventType.HOMECOMING;
    const isBasketball = currentEvent.type === EventType.BASKETBALL_GAME;
    const isGame = isFootball || isBasketball;
    const isParade = currentEvent.type === EventType.PARADE;
    const isBattle = currentEvent.type === EventType.BATTLE || currentEvent.type === 'Battle of the Bands';
    const isConcert = currentEvent.type === EventType.CONCERT;
    const isHomecoming = currentEvent.type === EventType.HOMECOMING;

    const isChampionship = currentEvent.name === "NATIONAL CHAMPIONSHIP";

    const activeMembers = useMemo(() => {
        if (isBasketball) {
            return gameState.members.slice(0, Math.max(1, Math.floor(gameState.members.length / 2)));
        }
        return gameState.members;
    }, [gameState.members, isBasketball]);

    const staticFallbackAppearance = useMemo(() => getRandomAppearance(), []);
    const opponentWatchMembers50 = useMemo(() => (
        Array.from({ length: 20 }, (_, i) => ({
            id: i,
            name: `Member ${i}`,
            instrument: [InstrumentType.TRUMPET, InstrumentType.TROMBONE, InstrumentType.SNARE, InstrumentType.BASS, InstrumentType.CYMBAL, InstrumentType.TUBA, InstrumentType.MELLOPHONE, InstrumentType.BARITONE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.MAJORETTE][i % 12],
            skill: 50,
            energy: 100,
            morale: 100,
            appearance: getRandomAppearance()
        }))
    ), []);
    const opponentWatchMembers75 = useMemo(() => (
        Array.from({ length: 20 }, (_, i) => ({
            id: i,
            name: `Member ${i}`,
            instrument: [InstrumentType.TRUMPET, InstrumentType.TROMBONE, InstrumentType.SNARE, InstrumentType.BASS, InstrumentType.CYMBAL, InstrumentType.TUBA, InstrumentType.MELLOPHONE, InstrumentType.BARITONE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.MAJORETTE][i % 12],
            skill: 75,
            energy: 100,
            morale: 100,
            appearance: getRandomAppearance()
        }))
    ), []);

    // Simulation State
    const [phase, setPhase] = useState<GamePhase>(isConcert ? 'CONCERT_WALK' : 'MARCH_IN');
    const [quarter, setQuarter] = useState<Quarter>(1);
    const [gameSeconds, setGameSeconds] = useState(QUARTER_LENGTH_SECONDS);
    const [homeScore, setHomeScore] = useState(0);
    const [awayScore, setAwayScore] = useState(0);
    const [playedTracks, setPlayedTracks] = useState<MusicTrack[]>([]);
    const [simSpeed, setSimSpeed] = useState<1 | 2>(1);
    const [showBetting, setShowBetting] = useState(false);
    const [bettingError, setBettingError] = useState<string | null>(null);
    
    // Football Stats & Entities
    const [down, setDown] = useState(1);
    const [yardsToGo, setYardsToGo] = useState(10);
    const [ballOn, setBallOn] = useState(25); // 0-100. 0 = Home Endzone, 100 = Away Endzone.
    const [possession, setPossession] = useState<'HOME'|'AWAY'>('HOME');
    const [players, setPlayers] = useState<PlayerEntity[]>([]);
    
    // Halftime State
    const [drillFrameIndex, setDrillFrameIndex] = useState(0);
    const activeDrill = gameState.drills.find(d => d.id === gameState.activeDrillId) || gameState.drills.find(d => d.frames.length > 1) || gameState.drills[0];

    // Weather System
    const [weather, setWeather] = useState<WeatherCondition>('CLEAR');

    const [playDescription, setPlayDescription] = useState("Kickoff to start the game.");

    // Announcer Booth State (Chuck & Coach Reed)
    const [announcerSpeaker, setAnnouncerSpeaker] = useState<'CHUCK' | 'COACH_REED'>('CHUCK');
    const [announcerCommentary, setAnnouncerCommentary] = useState<string>("WELCOME TO GAME DAY! Band is hyped and the stands are rocking!");
    const [isAnnouncerSpeaking, setIsAnnouncerSpeaking] = useState<boolean>(true);
    const [announcerMouthOpen, setAnnouncerMouthOpen] = useState<boolean>(false);
    const [announcerStyle, setAnnouncerStyle] = useState<'TV' | 'PA' | 'RADIO'>('TV');

    // Cheerleader Routine State
    const [cheerRoutineIndex, setCheerRoutineIndex] = useState<number>(0);
    const [cheerSpeechBubble, setCheerSpeechBubble] = useState<string | null>("DEFENSE! 📣");

    // Dynamic Football Play Action State
    const [activePlayAction, setActivePlayAction] = useState<{
        type: 'RUN' | 'PASS' | 'SACK' | 'TOUCHDOWN' | 'INTERCEPTION' | 'FG' | 'PUNT' | 'IDLE';
        yards: number;
        isHome: boolean;
        ballFlightProgress?: number;
    }>({ type: 'IDLE', yards: 0, isHome: true });
    const [touchdownCelebration, setTouchdownCelebration] = useState<boolean>(false);
    const [tackleImpact, setTackleImpact] = useState<{ active: boolean; x: number; y: number; text: string } | null>(null);

    // Battle / Band State
    const [standBattleState, setStandBattleState] = useState<'NONE' | 'CHALLENGE_PENDING' | 'BATTLE_SETUP' | 'BATTLE_RESULTS' | 'WATCHING_OTHER_BANDS' | 'WATCHING_FINAL_BATTLE'>('NONE');
    const [bandsToWatch, setBandsToWatch] = useState<BandIdentity[]>([]);
    const [currentBandIndex, setCurrentBandIndex] = useState(0);
    const [battleType, setBattleType] = useState<'ZERO_QUARTER' | 'FIFTH_QUARTER'>('ZERO_QUARTER');
    const [challengeText, setChallengeText] = useState("");
    const [battleOpponentScore, setBattleOpponentScore] = useState(0);
    const battleCooldown = useRef(false);
    const [isPlayingTune, setIsPlayingTune] = useState(false);
    const [tuneType, setTuneType] = useState<string>('STAND');
    const [momentum, setMomentum] = useState(50);
    const [eventLog, setEventLog] = useState<string[]>([]);
    const [paradeScroll, setParadeScroll] = useState(0);
    const [opponentScore, setOpponentScore] = useState(0); // For Battle Mode
    const [battlePhase, setBattlePhase] = useState<'INTRO' | 'OPPONENT' | 'PLAYER' | 'RESULTS'>(isBattle ? 'INTRO' : 'PLAYER');
    const [isWatchingOpponent, setIsWatchingOpponent] = useState(false);
    const [gameResult, setGameResult] = useState<'WIN'|'LOSS'|null>(null);

    // Chant Popup State
    const [activeChant, setActiveChant] = useState<string | null>(null);
    const [showHackerMenu, setShowHackerMenu] = useState(false);
    const [isCalloutModalOpen, setIsCalloutModalOpen] = useState(false);
    const [recentCalloutNotice, setRecentCalloutNotice] = useState<string | null>(null);

    // Career Mode Director Call Logic (Student waits for school director to call songs)
    const isCareerMode = gameState.mode === 'CAREER';
    const schoolDirectorName = isCareerMode 
        ? (gameState.director?.name || gameState.identity?.directorName || 'Dr. Kedric Taylor') 
        : (gameState.director?.name || 'Band Director');
    const [activeForcedTrack, setActiveForcedTrack] = useState<MusicTrack | null>(null);
    const [careerDirectorTune, setCareerDirectorTune] = useState<{
        track: MusicTrack;
        cueMessage: string;
        isReady: boolean;
    } | null>(null);
    const rhythmStatsRef = useRef<{
        runs: number;
        score: number;
        crowdEnergySum: number;
        hitNotes: number;
        totalNotes: number;
        maxCombo: number;
        perfectHits: number;
        greatHits: number;
        goodHits: number;
        missCount: number;
        earlyHits: number;
        lateHits: number;
        crankHits: number;
    }>({
        runs: 0,
        score: 0,
        crowdEnergySum: 0,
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
    });

    const opponentData = useMemo(() => {
        if (gameState.rivalIdentity && currentEvent.id.startsWith('COMMUNITY_BATTLE')) {
            return {
                identity: gameState.rivalIdentity,
                uniform: { 
                    id: `opp_community`, 
                    name: gameState.rivalIdentity.schoolName, 
                    jacketColor: gameState.rivalIdentity.primaryColor, 
                    pantsColor: gameState.rivalIdentity.secondaryColor, 
                    hatColor: gameState.rivalIdentity.primaryColor, 
                    plumeColor: gameState.rivalIdentity.secondaryColor, 
                    accentColor: gameState.rivalIdentity.secondaryColor, 
                    hatStyle: 'shako', 
                    jacketStyle: 'classic', 
                    pantsStyle: 'regular', 
                    isDrumMajor: false 
                }
            };
        }
        return generateOpponentIdentity(currentEvent.opponent || 'RIVAL');
    }, [currentEvent.opponent, currentEvent.id, gameState.rivalIdentity]);
    // Static lineup for Opponent Marching Band sitting in Visitor Stands across the field
    const opponentStandMembers = useMemo(() => [
        { id: 'opp-dm', instrument: InstrumentType.MACE, isDM: true },
        { id: 'opp-tuba-1', instrument: InstrumentType.TUBA },
        { id: 'opp-tuba-2', instrument: InstrumentType.TUBA },
        { id: 'opp-bone-1', instrument: InstrumentType.TROMBONE },
        { id: 'opp-bone-2', instrument: InstrumentType.TROMBONE },
        { id: 'opp-tpt-1', instrument: InstrumentType.TRUMPET },
        { id: 'opp-tpt-2', instrument: InstrumentType.TRUMPET },
        { id: 'opp-snare-1', instrument: InstrumentType.SNARE },
        { id: 'opp-quads-1', instrument: InstrumentType.TENOR_QUADS },
        { id: 'opp-chest-1', instrument: InstrumentType.TENOR_CHEST },
        { id: 'opp-bass-1', instrument: InstrumentType.BASS },
        { id: 'opp-maj-1', instrument: InstrumentType.MAJORETTE },
        { id: 'opp-maj-2', instrument: InstrumentType.MAJORETTE },
    ].map((m, idx) => ({
        ...m,
        appearance: getRandomAppearance(),
    })), [opponentData.identity.schoolName]);

    // Static lineup for Our Own Marching Band sitting in Home Stands
    const homeStandMembers = useMemo(() => [
        { id: 'home-dm', instrument: InstrumentType.MACE, isDM: true },
        { id: 'home-tuba-1', instrument: InstrumentType.TUBA },
        { id: 'home-tuba-2', instrument: InstrumentType.TUBA },
        { id: 'home-bone-1', instrument: InstrumentType.TROMBONE },
        { id: 'home-bone-2', instrument: InstrumentType.TROMBONE },
        { id: 'home-tpt-1', instrument: InstrumentType.TRUMPET },
        { id: 'home-tpt-2', instrument: InstrumentType.TRUMPET },
        { id: 'home-snare-1', instrument: InstrumentType.SNARE },
        { id: 'home-quads-1', instrument: InstrumentType.TENOR_QUADS },
        { id: 'home-chest-1', instrument: InstrumentType.TENOR_CHEST },
        { id: 'home-bass-1', instrument: InstrumentType.BASS },
        { id: 'home-maj-1', instrument: InstrumentType.MAJORETTE },
        { id: 'home-maj-2', instrument: InstrumentType.MAJORETTE },
    ].map((m, idx) => ({
        ...m,
        appearance: getRandomAppearance(),
    })), [gameState.bandName]);


    // Check for valid field show (Drill)
    const hasFieldShow = useMemo(() => {
        return activeDrill && activeDrill.frames.length > 1; 
    }, [activeDrill]);

    // DM Uniform Logic
    const dmUniform = useMemo(() => {
        return gameState.uniforms.find(u => u.id === gameState.dmUniformId) || gameState.uniforms.find(u => u.isDrumMajor) || { ...gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0], isDrumMajor: true };
    }, [gameState.uniforms, gameState.dmUniformId, gameState.currentUniformId]);

    const majoretteUniform = useMemo(() => {
        return gameState.uniforms.find(u => u.id === gameState.majoretteUniformId) || gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0];
    }, [gameState.uniforms, gameState.majoretteUniformId, gameState.currentUniformId]);

    const guardUniform = useMemo(() => {
        return gameState.uniforms.find(u => u.id === gameState.guardUniformId) || gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0];
    }, [gameState.uniforms, gameState.guardUniformId, gameState.currentUniformId]);

    useEffect(() => {
        const handleCheat = (e: any) => {
            const { action, amount } = e.detail;
            if (action === 'ADD_SCORE_US') {
                if (isGame) setHomeScore(s => s + amount);
                else setMomentum(m => Math.min(100, m + amount));
            } else if (action === 'ADD_SCORE_THEM') {
                if (isGame) setAwayScore(s => Math.max(0, s + amount));
                else setOpponentScore(s => Math.max(0, s + amount));
            } else if (action === 'END_QUARTER') {
                setGameSeconds(0);
            } else if (action === 'MAX_MOMENTUM') {
                setMomentum(100);
            }
        };
        window.addEventListener('HACKER_CHEAT', handleCheat);
        return () => window.removeEventListener('HACKER_CHEAT', handleCheat);
    }, [isGame]);

    const handlePlaceBet = (amount: number, type: 'FUNDS' | 'FANS') => {
        if (type === 'FUNDS' && gameState.funds < amount) {
            setBettingError("Insufficient Funds for this wager!");
            return;
        }
        if (type === 'FANS' && gameState.fans < amount) {
            setBettingError("Insufficient Fans for this wager!");
            return;
        }

        setBettingError(null);
        setGameState(prev => ({
            ...prev,
            funds: type === 'FUNDS' ? prev.funds - amount : prev.funds,
            fans: type === 'FANS' ? prev.fans - amount : prev.fans,
            activeBet: { amount, type, eventId: currentEvent.id }
        }));
        setShowBetting(false);
        soundManager.playSuccess(); 
    };

    useEffect(() => {
        // Stop background music immediately
        soundManager.stopMusicCycle();
        soundManager.startCrowdAmbience();
        if (isHomecoming) setEventLog(l => ["HOMECOMING CROWD IS ELECTRIC!", ...l]);
        
        // Random Weather
        const rand = Math.random();
        if (rand < 0.1) setWeather('SNOW');
        else if (rand < 0.25) setWeather('RAIN');
        else if (rand < 0.4) setWeather('NIGHT');
        else setWeather('CLEAR');

        if (isConcert) {
            setTimeout(() => { if(phase === 'CONCERT_WALK') setPhase('GAME_ACTIVE'); }, 4000);
        }

        // Init players
        if (isGame) {
            initPlayers();
        }

        return () => {
            soundManager.stopCrowdAmbience();
            soundManager.stopSequence();
            // Optional: Restart music cycle if going back to menu, but that's handled by dashboard usually
        };
    }, []);

    // Announcer Mouth & Speech Animation Loop
    useEffect(() => {
        if (!isAnnouncerSpeaking) {
            setAnnouncerMouthOpen(false);
            return;
        }
        const interval = setInterval(() => {
            setAnnouncerMouthOpen(prev => !prev);
        }, 180);
        const timeout = setTimeout(() => {
            setIsAnnouncerSpeaking(false);
            setAnnouncerMouthOpen(false);
        }, 4000);
        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, [isAnnouncerSpeaking, announcerCommentary]);

    // Cheerleader Routine & Speech Bubble Cycling
    useEffect(() => {
        if (!isGame || phase !== 'GAME_ACTIVE') return;
        const cheers = [
            "DEFENSE! HOLD THAT LINE! 🛡️",
            "GO BIG BLUE! L-E-T-S G-O! 📣",
            "S-C-O-R-E! SCORE TEAM SCORE! 🎉",
            "WHO ROCKS THE HOUSE?! 👏",
            "TOUCHDOWN! MOVE THE CHAINS! ⚡",
            "STAND UP AND MAKE SOME NOISE! 📢"
        ];
        const interval = setInterval(() => {
            setCheerRoutineIndex(prev => (prev + 1) % 5);
            setCheerSpeechBubble(cheers[Math.floor(Math.random() * cheers.length)]);
        }, 3200);
        return () => clearInterval(interval);
    }, [isGame, phase]);

    const initPlayers = () => {
        const p: PlayerEntity[] = [];
        const numPlayers = isBasketball ? 5 : 11;
        const spacing = isBasketball ? 12 : 5;
        const startY = isBasketball ? 25 : 24;
        
        // Home Team
        for(let i=0; i<numPlayers; i++) {
            const y = startY + i * spacing;
            p.push({ id: i, team: 'HOME', x: 46, y, baseY: y, possession: i === 0 && possession === 'HOME' });
        }
        // Away Team
        for(let i=0; i<numPlayers; i++) {
            const y = startY + i * spacing;
            p.push({ id: i+20, team: 'AWAY', x: 54, y, baseY: y, possession: i === 0 && possession === 'AWAY' });
        }
        setPlayers(p);
    };

    // Opponent Band Background Sounds (Removed per user request)
    useEffect(() => {
        if (!isGame || phase !== 'GAME_ACTIVE' || isPlayingTune || standBattleState === 'CHALLENGE_PENDING') {
            soundManager.stopOpponentBand();
            return;
        }

        return () => {
            soundManager.stopOpponentBand();
        };
    }, [isGame, phase, isPlayingTune, standBattleState]);

    // Simulation Loop with Speed Control
    useEffect(() => {
        if (!isGame || phase !== 'GAME_ACTIVE' || isPlayingTune || standBattleState !== 'NONE') return;

        const interval = setInterval(() => {
            if (isBasketball) {
                simulateBasketballTick();
            } else {
                simulateFootballTick();
            }
        }, REAL_TIME_PER_TICK_MS / simSpeed);

        return () => clearInterval(interval);
    }, [phase, isPlayingTune, standBattleState, gameSeconds, quarter, possession, down, ballOn, yardsToGo, simSpeed, isBasketball]);

    // Update Player Visuals when ball moves (fixed base coordinates prevent drifting)
    useEffect(() => {
        if (!isGame) return;
        setPlayers(prev => prev.map(p => {
            const lineX = Math.max(14, Math.min(86, ballOn));
            const isOffense = p.team === possession;
            const baseY = p.baseY ?? p.y;
            const offsetY = (Math.random() - 0.5) * 3; 
            const offsetX = (Math.random() * 3.5);

            let targetX = lineX;
            if (possession === 'HOME') {
                targetX = isOffense ? lineX - 2.5 - offsetX : lineX + 2.5 + offsetX;
            } else {
                targetX = isOffense ? lineX + 2.5 + offsetX : lineX - 2.5 - offsetX;
            }

            targetX = Math.max(12, Math.min(88, targetX));
            const targetY = Math.max(22, Math.min(78, baseY + offsetY));
            return { ...p, x: targetX, y: targetY };
        }));
    }, [ballOn, possession, isGame]);

    const addLog = (text: string) => {
        setEventLog(prev => [text, ...prev].slice(0, 50));
    };

    const simulateFootballTick = () => {
        if (Math.random() < 0.02 && !battleCooldown.current && !isPlayingTune) {
            triggerStandChallenge();
            return; 
        }

        let timeRunoff = Math.floor(Math.random() * 20) + 15; 
        let newTime = gameSeconds - timeRunoff;

        if (newTime <= 0) {
            handleQuarterEnd();
            return;
        }
        setGameSeconds(newTime);

        const isHomeOffense = possession === 'HOME';
        const homeFieldAdvantage = currentEvent.isHome ? 5 : 0;
        
        // Rebalanced difficulty logic: Base strength higher for home team
        const teamSkill = isHomeOffense ? (65 + momentum/4 + homeFieldAdvantage) : (60 + homeFieldAdvantage);
        const oppSkill = isHomeOffense ? 55 : (50 - momentum/4);
        
        let fumbleChance = 0.03;
        if (weather === 'RAIN') fumbleChance = 0.08;
        if (weather === 'SNOW') fumbleChance = 0.06;

        const dist = yardsToGo;
        let playType = 'RUN';
        if (down === 4) {
            if (ballOn > 65) playType = 'FG';
            else playType = 'PUNT';
        } else {
            if (dist > 8) playType = 'PASS';
            else playType = Math.random() > 0.5 ? 'RUN' : 'PASS';
        }

        let yardsGained = 0;
        let resultText = "";
        let turnover = false;
        let scorePoints = 0;

        const triggerAnnouncer = (type: string, yards: number, isScore: boolean, isTurnover: boolean, isHome: boolean) => {
            const speaker = Math.random() > 0.4 ? 'CHUCK' : 'COACH_REED';
            setAnnouncerSpeaker(speaker);
            setIsAnnouncerSpeaking(true);
            try { soundManager.playClick(); } catch(e) {}

            const homeTeamName = gameState.identity.schoolName;
            const awayTeamName = opponentData.identity.schoolName;
            const teamName = isHome ? homeTeamName : awayTeamName;

            let line = "";
            if (isScore) {
                line = speaker === 'CHUCK' 
                    ? `TOUCHDOWN ${teamName.toUpperCase()}!! UNBELIEVABLE MOVES IN OPEN TURF! THE STADIUM IS ERUPTING!`
                    : `WHAT EXECUTION! Perfect blocking scheme clears the way straight into the painted endzone!`;
                setTouchdownCelebration(true);
                setTimeout(() => setTouchdownCelebration(false), 4500);
            } else if (isTurnover) {
                line = speaker === 'CHUCK'
                    ? `TURNOVER! BALL POPPED LOOSE OR PICKED OFF! GOING THE OTHER WAY!`
                    : `Ball security is everything in this rivalry, and the defense capitalized!`;
                setTackleImpact({ active: true, x: ballOn, y: 50, text: 'TURNOVER! ⚡' });
                setTimeout(() => setTackleImpact(null), 2500);
            } else if (type === 'SACK') {
                line = speaker === 'CHUCK'
                    ? `BOOOOOM! SACKED IN THE BACKFIELD! He got leveled before he could set his feet!`
                    : `Defensive coordinator dialed up the all-out blitz and got home clean!`;
                setTackleImpact({ active: true, x: ballOn, y: 50, text: 'SACK! 💥' });
                setTimeout(() => setTackleImpact(null), 2000);
            } else if (type === 'PASS' && yards > 20) {
                line = speaker === 'CHUCK'
                    ? `LAUNCHES DEEP DOWN THE SIDELINE... HAULED IN! WHAT A RECEPTION!`
                    : `Pinpoint spiral right in the breadbasket. Big first down pickup!`;
            } else if (type === 'RUN' && yards > 10) {
                line = speaker === 'CHUCK'
                    ? `BREAKS A TACKLE! Sprints through the secondary for a huge chunk of yardage!`
                    : `Look at the vision and cutback ability. He turned nothing into a big gain!`;
            } else if (type === 'INCOMPLETE') {
                line = speaker === 'CHUCK'
                    ? `Fires across the middle... hits the turf incomplete! 3rd down coming up.`
                    : `Tight coverage by the secondary. Blanket defense on that route.`;
            } else if (type === 'FG') {
                line = speaker === 'CHUCK'
                    ? `Snap is clean, kick is up in the air... IT IS GOOD! Right through the uprights!`
                    : `Clean ball rotation from the kicker. Three points on the board.`;
            } else {
                const calls = [
                    `Heavy contact at the line of scrimmage, picking up ${Math.max(1, yards)} hard-fought yards.`,
                    `Quick toss to the perimeter, defense swarms fast to make the tackle.`,
                    `Quarterback reads the zone coverage and checks down for positive yardage.`,
                    `Handoff up the middle, running back lowers his shoulder right into the pile.`
                ];
                line = calls[Math.floor(Math.random() * calls.length)];
            }
            setAnnouncerCommentary(line);
        };

        if (playType === 'PUNT') {
            const puntDist = 35 + Math.floor(Math.random() * 15);
            setBallOn(100 - (ballOn + puntDist));
            setPossession(prev => prev === 'HOME' ? 'AWAY' : 'HOME');
            setDown(1);
            setYardsToGo(10);
            resultText = `4th Down. ${isHomeOffense ? 'Home' : 'Away'} punts ${puntDist} yards.`;
            setActivePlayAction({ type: 'PUNT', yards: puntDist, isHome: isHomeOffense });
            triggerAnnouncer('PUNT', puntDist, false, false, isHomeOffense);
            addLog(resultText);
            setPlayDescription(resultText);
            return;
        }

        if (playType === 'FG') {
            let successChance = 0.8;
            if (weather === 'SNOW' || weather === 'RAIN') successChance = 0.6;
            
            if (Math.random() < successChance) {
                scorePoints = 3;
                resultText = `KICK IS GOOD! ${isHomeOffense ? 'Home' : 'Away'} FG!`;
                soundManager.playSuccess();
                triggerAnnouncer('FG', 35, true, false, isHomeOffense);
            } else {
                resultText = `Kick is wide left! No good.`;
                soundManager.playError();
                triggerAnnouncer('INCOMPLETE', 0, false, false, isHomeOffense);
            }
            if (scorePoints > 0) {
                if (isHomeOffense) setHomeScore(s => s + 3); else setAwayScore(s => s + 3);
            }
            setActivePlayAction({ type: 'FG', yards: 3, isHome: isHomeOffense });
            resetAfterScore(isHomeOffense);
            addLog(resultText);
            setPlayDescription(resultText);
            return;
        }

        let successRoll = Math.random() * 100 + (teamSkill - oppSkill);
        
        if (Math.random() < 0.05) {
            const penalty = Math.random() > 0.5 ? "Holding" : "False Start";
            setYardsToGo(y => y + 5);
            setBallOn(b => Math.max(1, b - 5));
            resultText = `FLAG! ${penalty} on the offense. 5 yard penalty.`;
            addLog(resultText);
            setPlayDescription(resultText);
            soundManager.playWhistle();
            setAnnouncerSpeaker('COACH_REED');
            setAnnouncerCommentary(`Yellow flag on the field! That mental mistake backs them up 5 yards.`);
            setIsAnnouncerSpeaking(true);
            return;
        }

        let isSack = false;
        if (playType === 'RUN') {
            yardsGained = Math.floor((Math.random() * 8) - 2); 
            if (successRoll > 70) yardsGained += Math.floor(Math.random() * 15); // Breakaway
            resultText = `Handoff up the middle for ${yardsGained} yards.`;
            setActivePlayAction({ type: 'RUN', yards: yardsGained, isHome: isHomeOffense });
        } else {
            if (successRoll < 35) {
                if (Math.random() > 0.7) {
                    yardsGained = -Math.floor(Math.random() * 8);
                    resultText = "SACKED in the backfield!";
                    isSack = true;
                    setActivePlayAction({ type: 'SACK', yards: yardsGained, isHome: isHomeOffense });
                } else {
                    yardsGained = 0;
                    resultText = "Pass incomplete.";
                    setGameSeconds(t => t - 5);
                    setActivePlayAction({ type: 'PASS', yards: 0, isHome: isHomeOffense });
                }
            } else {
                yardsGained = Math.floor(Math.random() * 15) + 5;
                if (successRoll > 85) yardsGained += 40; // Big play
                resultText = `Pass complete! Gain of ${yardsGained}.`;
                setActivePlayAction({ type: 'PASS', yards: yardsGained, isHome: isHomeOffense });
            }
        }

        if (Math.random() < fumbleChance) {
            turnover = true;
            resultText = `FUMBLE! Recovered by defense! ${weather === 'RAIN' ? '(Slippery ball!)' : ''}`;
            soundManager.playDrumHit();
        } else if (playType === 'PASS' && successRoll < 15 && Math.random() < 0.3) {
            turnover = true;
            resultText = "INTERCEPTED! Turnover!";
            soundManager.playDrumHit();
        }

        if (turnover) {
            setPossession(prev => prev === 'HOME' ? 'AWAY' : 'HOME');
            setBallOn(100 - ballOn);
            setDown(1);
            setYardsToGo(10);
            triggerAnnouncer('TURNOVER', 0, false, true, isHomeOffense);
            addLog(resultText);
            setPlayDescription(resultText);
            return;
        }

        const newLocation = ballOn + yardsGained;
        if (newLocation >= 100) {
            scorePoints = 7;
            resultText = `TOUCHDOWN ${isHomeOffense ? 'HOME' : 'AWAY'}!!!`;
            if (isHomeOffense) {
                setHomeScore(s => s + 7);
                soundManager.playAirhorn();
            } else {
                setAwayScore(s => s + 7);
                soundManager.playWhistle();
                soundManager.startOpponentBand('loud', 'good', 'song');
                setTimeout(() => soundManager.stopOpponentBand(), 10000);
            }
            triggerAnnouncer('TOUCHDOWN', yardsGained, true, false, isHomeOffense);
            resetAfterScore(isHomeOffense);
        } else {
            setBallOn(newLocation);
            if (yardsGained >= yardsToGo) {
                setDown(1);
                setYardsToGo(10);
                resultText += " 1ST DOWN!";
            } else {
                setDown(d => d + 1);
                setYardsToGo(y => y - yardsGained);
            }
            triggerAnnouncer(isSack ? 'SACK' : playType, yardsGained, false, false, isHomeOffense);
        }

        addLog(`Q${quarter} ${formatTime(newTime)}: ${resultText}`);
        setPlayDescription(resultText);
    };

    const simulateBasketballTick = () => {
        if (Math.random() < 0.02 && !battleCooldown.current && !isPlayingTune) {
            triggerStandChallenge();
            return; 
        }

        let timeRunoff = Math.floor(Math.random() * 15) + 10; 
        let newTime = gameSeconds - timeRunoff;

        if (newTime <= 0) {
            handleQuarterEnd();
            return;
        }
        setGameSeconds(newTime);

        const isHomeOffense = possession === 'HOME';
        const homeFieldAdvantage = currentEvent.isHome ? 5 : 0;
        
        const teamSkill = isHomeOffense ? (65 + momentum/4 + homeFieldAdvantage) : (60 + homeFieldAdvantage);
        const oppSkill = isHomeOffense ? 55 : (50 - momentum/4);
        
        let successRoll = Math.random() * 100 + (teamSkill - oppSkill);
        let resultText = "";
        let turnover = false;

        // Basketball specific logic
        if (Math.random() < 0.05) {
            const penalty = Math.random() > 0.5 ? "Foul" : "Traveling";
            resultText = `WHISTLE! ${penalty} on the offense. Turnover.`;
            turnover = true;
            soundManager.playWhistle();
        } else {
            if (successRoll > 60) {
                // Score
                const isThreePointer = Math.random() > 0.7;
                const points = isThreePointer ? 3 : 2;
                resultText = `${isThreePointer ? 'From downtown... SWISH!' : 'Drives to the basket... SCORE!'} ${points} points for ${isHomeOffense ? 'Home' : 'Away'}.`;
                
                if (isHomeOffense) {
                    setHomeScore(s => s + points);
                    soundManager.playSuccess();
                } else {
                    setAwayScore(s => s + points);
                    soundManager.playDrumHit();
                    soundManager.startOpponentBand('loud', 'good', 'cadence');
                    setTimeout(() => soundManager.stopOpponentBand(), 5000);
                }
                turnover = true; // Ball goes to other team after score
            } else if (successRoll < 30) {
                // Steal or Block
                resultText = Math.random() > 0.5 ? "STEAL! Fast break the other way!" : "REJECTED! Huge block by the defense!";
                turnover = true;
                soundManager.playDrumHit();
            } else {
                // Missed shot, rebound
                const offRebound = Math.random() > 0.7;
                if (offRebound) {
                    resultText = "Missed shot... Offensive rebound! Second chance.";
                } else {
                    resultText = "Missed shot... Defensive rebound.";
                    turnover = true;
                }
            }
        }

        if (turnover) {
            setPossession(prev => prev === 'HOME' ? 'AWAY' : 'HOME');
            // In basketball, ball position isn't as strictly tracked like football yards, 
            // but we can flip it for visual purposes if needed.
            setBallOn(100 - ballOn); 
        } else {
            // Move ball around half court
            setBallOn(isHomeOffense ? 70 + Math.random() * 20 : 30 - Math.random() * 20);
        }

        addLog(`Q${quarter} ${formatTime(newTime)}: ${resultText}`);
        setPlayDescription(resultText);
    };

    const resetAfterScore = (scoringTeamHome: boolean) => {
        setPossession(scoringTeamHome ? 'AWAY' : 'HOME');
        setBallOn(25);
        setDown(1);
        setYardsToGo(10);
    };

    const handleQuarterEnd = () => {
        if (quarter === 1) {
            setQuarter(2);
            setGameSeconds(QUARTER_LENGTH_SECONDS);
            addLog("END OF 1ST QUARTER");
        } else if (quarter === 2) {
            setPhase('HALFTIME_SHOW');
            addLog("HALFTIME! BANDS TAKE THE FIELD.");
        } else if (quarter === 3) {
            setQuarter(4);
            setGameSeconds(QUARTER_LENGTH_SECONDS);
            addLog("END OF 3RD QUARTER. 4TH QUARTER BEGINS!");
        } else if (quarter === 4) {
            if (homeScore === awayScore) {
                setQuarter(5); 
                setGameSeconds(300);
                addLog("OVERTIME!");
            } else {
                endGame();
            }
        } else {
            endGame(); 
        }
    };

    const endGame = () => {
        setPhase('MARCH_OUT');
        setGameResult(homeScore > awayScore ? 'WIN' : 'LOSS');
        addLog(`GAME OVER. FINAL: ${homeScore} - ${awayScore}`);
    };

    const formatTime = (secs: number) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const triggerStandChallenge = () => {
        const isFifth = quarter >= 3;
        setBattleType(isFifth ? 'FIFTH_QUARTER' : 'ZERO_QUARTER');
        setChallengeText(RIVAL_CHANTS[Math.floor(Math.random() * RIVAL_CHANTS.length)].replace('{bandName}', gameState.bandName).replace('{mascot}', gameState.identity.mascot));
        setStandBattleState('CHALLENGE_PENDING');
        soundManager.playWhistle();
        
        // Play opponent cadence or song in background
        const type = Math.random() > 0.5 ? 'cadence' : 'song';
        soundManager.startOpponentBand('loud', 'good', type);
    };

    const handleAcceptChallenge = () => {
        soundManager.stopOpponentBand();
        setStandBattleState('NONE');
        setPhase('BATTLE_ACTIVE');
        battleCooldown.current = true;
        setTimeout(() => { battleCooldown.current = false; }, 60000); 
    };

    const handleDeclineChallenge = () => {
        soundManager.stopOpponentBand();
        setStandBattleState('NONE');
        addLog("Declined stand battle. Crowd boos slightly.");
        setMomentum(m => Math.max(0, m - 5));
    };

    const triggerDirectorCall = useCallback((customReason?: string) => {
        if (!isCareerMode) return;
        const pool = gameState.musicLibrary.filter(t => t.category === 'HYPE' || t.category === 'CADENCE' || t.category === 'CALLOUT' || t.category === 'SHOW');
        const track = pool[Math.floor(Math.random() * pool.length)] || gameState.musicLibrary[0];
        if (!track) return;

        soundManager.playWhistle();
        const msg = `${schoolDirectorName} blows the whistle: "BAND! ATTENTION! WE ARE RUNNING: '${track.title.toUpperCase()}'! HORNS UP!"`;
        setCareerDirectorTune({
            track,
            cueMessage: msg,
            isReady: true
        });
        addLog(`📢 DIRECTOR CALL: ${msg}`);
    }, [isCareerMode, gameState.musicLibrary, schoolDirectorName]);

    // Periodically trigger Director calls in Career Mode during football game
    useEffect(() => {
        if (isCareerMode && isGame && phase === 'GAME_ACTIVE' && !careerDirectorTune && !isPlayingTune) {
            const timer = setTimeout(() => {
                triggerDirectorCall("Next possession series!");
            }, 8000);
            return () => clearTimeout(timer);
        }
    }, [isCareerMode, isGame, phase, careerDirectorTune, isPlayingTune, triggerDirectorCall]);

    const CALLOUT_OPTIONS: {
        id: 'trumpet' | 'tuba' | 'full' | 'drumline' | 'snare';
        title: string;
        icon: string;
        typeBadge: string;
        badgeColor: string;
        description: string;
        hypeBonus: number;
    }[] = [
        {
            id: 'trumpet',
            title: 'Trumpet Solo Callout',
            icon: '🎺',
            typeBadge: 'SOLO INSTRUMENT',
            badgeColor: 'bg-amber-500 text-black',
            description: 'Screaming lead soprano shrieks into the upper register with blistering swagger and vibrato.',
            hypeBonus: 15
        },
        {
            id: 'tuba',
            title: 'Tuba / Sousa Callout',
            icon: '📯',
            typeBadge: 'SOLO / SECTION',
            badgeColor: 'bg-yellow-500 text-black',
            description: 'Thunderous sousaphone break that rattles the stadium turf and commands total respect.',
            hypeBonus: 18
        },
        {
            id: 'full',
            title: 'Full Band Callout',
            icon: '🎷',
            typeBadge: 'FULL BAND',
            badgeColor: 'bg-red-500 text-white',
            description: 'Massive stacked brass power chords and full battery unison explosion that silences rivals.',
            hypeBonus: 20
        },
        {
            id: 'drumline',
            title: 'Full Drumline Callout',
            icon: '🥁',
            typeBadge: 'FULL DRUMLINE',
            badgeColor: 'bg-purple-500 text-white',
            description: 'Snares, quints, and 5-bass splits cooking complex syncopated grooves and rimshot crunches.',
            hypeBonus: 16
        },
        {
            id: 'snare',
            title: 'Snare Solo Callout',
            icon: '🥢',
            typeBadge: 'SOLO INSTRUMENT',
            badgeColor: 'bg-blue-500 text-white',
            description: 'Center snare unloads blazing double-stroke rolls, stick clicks, and syncopated rimshots.',
            hypeBonus: 14
        }
    ];

    const handlePlayerCallout = () => {
        setIsCalloutModalOpen(true);
    };

    const executeCallout = (callout: typeof CALLOUT_OPTIONS[0], launchChallenge: boolean = false) => {
        soundManager.playCallout(callout.id);
        setMomentum(m => Math.min(100, m + callout.hypeBonus));
        const notice = `${callout.icon} ${callout.title.toUpperCase()}! ${callout.description.slice(0, 50)}... (+${callout.hypeBonus} MOMENTUM)`;
        setRecentCalloutNotice(notice);
        addLog(`🔥 CALLOUT: ${callout.title} executed! The stadium erupts!`);
        setTimeout(() => setRecentCalloutNotice(null), 4500);

        if (launchChallenge) {
            if (battleCooldown.current) {
                addLog("Band already challenged recently! Stand battle on cooldown.");
            } else {
                const isFifth = quarter >= 3;
                setBattleType(isFifth ? 'FIFTH_QUARTER' : 'ZERO_QUARTER');
                setPhase('BATTLE_ACTIVE');
                const typeName = isFifth ? "5th Quarter" : "Zero Quarter";
                addLog(`⚔️ You issued a ${typeName} Challenge to ${opponentData.identity.schoolName} with ${callout.title}!`);
                battleCooldown.current = true;
                setTimeout(() => { battleCooldown.current = false; }, 90000); 
            }
        }
        setIsCalloutModalOpen(false);
    };

    const startShow = (forced?: MusicTrack) => {
        console.log("startShow called. isGame:", isGame, "isBattle:", isBattle, "currentEvent:", currentEvent);
        if (isGame) {
            if (phase === 'HALFTIME_SHOW') {
                if (isCareerMode) {
                    addLog(`📢 ${schoolDirectorName}: "BAND! TAKE THE FIELD FOR THE HALFTIME FIELD SHOW!"`);
                }
                if (!hasFieldShow) {
                    addLog("No Field Show ready. Watching opponent perform...");
                    setIsWatchingOpponent(true);
                    setTimeout(() => {
                        addLog(`${opponentData.identity.schoolName} finished their show. Not bad.`);
                        handleHalftimeComplete();
                    }, 5000);
                    return;
                }
                setTuneType('FIELD_SHOW');
                setIsPlayingTune(true);
            } else {
                if (isCareerMode) {
                    // Career mode: player cannot pick songs! Must play the director's called song!
                    if (forced) {
                        setActiveForcedTrack(forced);
                        setCareerDirectorTune(null);
                        setTuneType('STAND');
                        setIsPlayingTune(true);
                    } else if (careerDirectorTune?.isReady) {
                        setActiveForcedTrack(careerDirectorTune.track);
                        setCareerDirectorTune(null);
                        setTuneType('STAND');
                        setIsPlayingTune(true);
                    } else {
                        addLog(`Wait for ${schoolDirectorName}'s count-off whistle! The band director calls when we play.`);
                        triggerDirectorCall("Calling the next stand tune on Director's cue!");
                    }
                    return;
                }
                setTuneType('STAND');
                setIsPlayingTune(true);
            }
        } else if (isBattle) {
            console.log("Initiating battle...");
            const numBands = Math.floor(Math.random() * 2) + 2; // 2 or 3 bands
            const bands = Array.from({ length: numBands }, () => generateOpponentIdentity(SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)] + " " + SCHOOL_NOUNS[Math.floor(Math.random() * SCHOOL_NOUNS.length)]));
            setBandsToWatch(bands.map(b => b.identity));
            setCurrentBandIndex(0);
            setStandBattleState('WATCHING_OTHER_BANDS');
            setPlayDescription("Watching other bands perform...");
        } else {
            setTuneType(isConcert ? 'SHOW' : 'STAND'); 
            setIsPlayingTune(true);
        }
    };

    const handleBattleWin = (reward: number) => {
        addLog(`🏆 WON THE BATTLE! THE CROWD LOVES IT!`);
        setMomentum(m => Math.min(100, m + 30));
        setHomeScore(s => s + 3);
        
        if(isBattle) {
            setStandBattleState('WATCHING_FINAL_BATTLE');
            const finalBand = generateOpponentIdentity(SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)] + " " + SCHOOL_NOUNS[Math.floor(Math.random() * SCHOOL_NOUNS.length)]);
            setBandsToWatch([finalBand.identity]);
            setCurrentBandIndex(0);
        } else {
            setPhase('GAME_ACTIVE');
        }
        soundManager.playSuccess();
    };

    const handleBattleLose = () => {
        addLog(`💀 LOST THE BATTLE. ${opponentData.identity.schoolName} takes the glory.`);
        setMomentum(m => Math.max(0, m - 20));
        
        if(isBattle) {
            setStandBattleState('WATCHING_FINAL_BATTLE');
            const finalBand = generateOpponentIdentity(SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)] + " " + SCHOOL_NOUNS[Math.floor(Math.random() * SCHOOL_NOUNS.length)]);
            setBandsToWatch([finalBand.identity]);
            setCurrentBandIndex(0);
        } else {
            setPhase('GAME_ACTIVE');
        }
        soundManager.playError();
    };

    const handleRhythmComplete = (score: number, crowdEnergy?: number, accuracy?: number, track?: MusicTrack, stats?: RhythmPerformanceStats) => {
        if (stats && stats.totalNotes > 0) {
            const agg = rhythmStatsRef.current;
            agg.runs += 1;
            agg.score += stats.score;
            agg.crowdEnergySum += stats.crowdEnergy;
            agg.hitNotes += stats.hitNotes;
            agg.totalNotes += stats.totalNotes;
            agg.maxCombo = Math.max(agg.maxCombo, stats.maxCombo);
            agg.perfectHits += stats.perfectHits;
            agg.greatHits += stats.greatHits;
            agg.goodHits += stats.goodHits;
            agg.missCount += stats.missCount;
            agg.earlyHits += stats.earlyHits;
            agg.lateHits += stats.lateHits;
            agg.crankHits += stats.crankHits;
        }
        if (track) {
            setPlayedTracks(prev => [...prev, track]);
        }
        if (phase === 'MARCH_IN') {
            setIsPlayingTune(false);
            soundManager.stopSequence();
            addLog("March-In Complete. Taking positions.");
            setGameState(prev => ({
                ...prev,
                uploadedVideos: [{
                    id: `vid-marchin-${Date.now()}`,
                    title: `GAME DAY: March In Cadence`,
                    views: Math.floor(Math.random() * 5000),
                    comments: Math.floor(Math.random() * 100),
                    likes: Math.floor(Math.random() * 1000),
                    duration: track?.duration || "1:30",
                    thumbnailId: Math.floor(Math.random() * 6) + 1,
                    uploadedAt: Date.now(),
                    track: track // save track for playback in VideoApp
                }, ...prev.uploadedVideos]
            }));
            setPhase('GAME_ACTIVE');
            return;
        } else if (phase === 'MARCH_OUT') {
            setIsPlayingTune(false);
            soundManager.stopSequence();
            addLog("March-Out Complete. Band dismissed.");
            setGameState(prev => ({
                ...prev,
                uploadedVideos: [{
                    id: `vid-marchout-${Date.now()}`,
                    title: `GAME DAY: March Out Cadence`,
                    views: Math.floor(Math.random() * 5000),
                    comments: Math.floor(Math.random() * 100),
                    likes: Math.floor(Math.random() * 1000),
                    duration: track?.duration || "1:30",
                    thumbnailId: Math.floor(Math.random() * 6) + 1,
                    uploadedAt: Date.now(),
                    track: track // save track for playback in VideoApp
                }, ...prev.uploadedVideos]
            }));
            setPhase('RESULTS');
            return;
        }

        setIsPlayingTune(false);
        soundManager.stopSequence();
        setActiveForcedTrack(null);
        setCareerDirectorTune(null);
        if (isCareerMode) {
            const acc = accuracy ?? (stats && stats.totalNotes > 0 ? stats.hitNotes / stats.totalNotes : 0.75);
            if (acc >= 0.86) {
                addLog(`📢 ${schoolDirectorName}: "Outstanding work on your part! Razor-sharp timing — keep that energy rolling!"`);
            } else if (acc >= 0.70) {
                addLog(`📢 ${schoolDirectorName}: "Solid run! Keep your eyes up on the ladder and stay locked in the pocket."`);
            } else if (acc >= 0.45) {
                addLog(`📢 ${schoolDirectorName}: "A little shaky on that cue — tighten up your timing for the next call!"`);
            } else {
                addLog(`📢 ${schoolDirectorName}: "Tough rep — shake it off, watch the ictus, and lock back in!"`);
            }
        }
        
        // Gain a band clip
        setGameState(prev => ({ 
            ...prev, 
            clips: (prev.clips || 0) + 1,
            uploadedVideos: (phase !== 'HALFTIME_SHOW') ? [{
                id: `vid-stand-${Date.now()}`,
                title: `${isGame ? 'Game Day' : 'Performance'} Clip: ${track ? track.title : 'Stand Tune'}`,
                views: Math.floor(Math.random() * 2000),
                comments: Math.floor(Math.random() * 50),
                likes: Math.floor(Math.random() * 300),
                duration: track?.duration || "0:45",
                thumbnailId: Math.floor(Math.random() * 6) + 1,
                uploadedAt: Date.now(),
                track: track // save track for playback in VideoApp
            }, ...prev.uploadedVideos] : prev.uploadedVideos
        }));
        
        const pointsAdded = Math.floor(score / 500);
        if (isGame) {
             setMomentum(m => Math.min(100, m + 10));
        } else {
             setHomeScore(s => s + score); 
        }

        addLog(`Performance Complete! Score: ${score}`);
        
        if (isGame && phase === 'HALFTIME_SHOW') {
            handleHalftimeComplete();
        } else if (!isGame && !isBattle) {
            setPhase('RESULTS');
            setGameResult('WIN'); 
        }
    };

    const handleHalftimeComplete = () => {
        setIsWatchingOpponent(false);
        setPhase('GAME_ACTIVE');
        setQuarter(3);
        setGameSeconds(QUARTER_LENGTH_SECONDS);
        addLog("Halftime over. Q3 Kickoff.");
    };

    const triggerHypeSong = () => {
        // Logic to pick a custom song if available, or default
        const customHype = gameState.musicLibrary.filter(t => t.category === 'HYPE' || t.category === 'CHANT');
        if (customHype.length > 0) {
            const track = customHype[Math.floor(Math.random() * customHype.length)];
            
            if (track.category === 'CHANT') {
                // CHANT Logic: Show text popup, instant morale boost, NO RHYTHM GAME
                setActiveChant(track.lyrics || "LET'S GO!");
                setMomentum(m => Math.min(100, m + 15));
                addLog(`📣 CHANT: ${track.title}! Morale Boost!`);
                soundManager.playDefenseChant(); // Simple audio effect
                setTimeout(() => setActiveChant(null), 3000);
            } else {
                setTuneType('STAND');
                setIsPlayingTune(true);
            }
        } else {
            setMomentum(m => Math.min(100, m + 10));
            addLog("Playing Hype Song!");
            soundManager.playDefenseChant();
        }
    };

    const renderConfetti = () => {
        if (!gameResult) return null;
        const colors = gameResult === 'WIN' 
            ? [gameState.identity.primaryColor, gameState.identity.secondaryColor, '#ffffff'] 
            : ['#555', '#333', '#111']; 
        
        return (
            <div className="absolute inset-0 pointer-events-none z-[70] overflow-hidden">
                {gameResult === 'LOSS' && <div className="absolute inset-0 bg-blue-900/30 mix-blend-multiply pointer-events-none"></div>} 
                {[...Array(50)].map((_, i) => (
                    <div 
                        key={i}
                        className={`absolute w-3 h-3 ${gameResult === 'WIN' ? 'animate-[spin_2s_linear_infinite]' : ''}`}
                        style={{
                            backgroundColor: colors[i % colors.length],
                            left: `${Math.random() * 100}%`,
                            top: `-10px`,
                            animation: `fall ${2 + Math.random() * 3}s linear infinite`,
                            animationDelay: `${Math.random() * 5}s`
                        }}
                    ></div>
                ))}
            </div>
        );
    };

    const GamePlayer = ({ 
        id, 
        color, 
        team, 
        possession, 
        isBasketball, 
        isAlternate, 
        isTouchdown 
    }: { 
        id: number; 
        color: string; 
        team: 'HOME' | 'AWAY'; 
        possession: boolean; 
        isBasketball: boolean; 
        isAlternate: boolean;
        isTouchdown?: boolean;
    }) => {
        const primaryColor = isAlternate ? '#ffffff' : color;
        const secondaryColor = isAlternate ? color : '#ffffff';
        const number = (id % 99) + 1;
        const isQB = id % 11 === 0;
        const isLineman = (id % 11) >= 4 && (id % 11) <= 7;
        
        return (
            <div 
                className={`relative flex flex-col items-center transition-all duration-[${2500/simSpeed}ms] ${possession ? 'z-40 scale-110' : 'z-20'} ${isTouchdown && possession ? 'animate-bounce' : ''}`}
                style={{ 
                    animation: isTouchdown && possession 
                        ? 'bounce 0.4s infinite' 
                        : possession 
                            ? (isBasketball ? `dribble ${1/simSpeed}s infinite` : `run ${0.4/simSpeed}s infinite`) 
                            : `bounce ${1.2/simSpeed}s infinite ${(id % 5) * 0.15}s` 
                }}
            >
                {/* Touchdown Celebration Glow & Arms Up Indicator */}
                {isTouchdown && possession && (
                    <div className="absolute -top-7 text-xs font-black text-yellow-300 bg-red-600 px-1 rounded animate-pulse shadow-md whitespace-nowrap z-50">
                        TOUCHDOWN! 🙌
                    </div>
                )}

                {/* HELMET (Detailed retro 16-bit gridiron dome) */}
                <div 
                    className={`relative rounded-t-lg border-2 border-black z-20 flex flex-col items-center justify-end overflow-hidden shadow-sm ${
                        isBasketball ? 'w-4 h-4 rounded-full bg-[#dca586]' : (isLineman ? 'w-6 h-5' : 'w-5 h-4.5')
                    }`} 
                    style={{ backgroundColor: isBasketball ? '#dca586' : primaryColor }}
                >
                    {!isBasketball && (
                        <>
                            {/* Helmet Center Stripe */}
                            <div className="absolute top-0 w-1 h-full bg-white opacity-80"></div>
                            {/* Dome Top Highlight */}
                            <div className="absolute top-0.5 left-1 w-1.5 h-1 bg-white/40 rounded-full"></div>
                            {/* Face Mask Grill & Dark Tinted Visor */}
                            <div className="w-full bg-black/85 flex flex-col items-center justify-center py-0.5 border-t border-white/40">
                                <div className="w-4 h-0.5 bg-gray-200"></div>
                                <div className="w-3.5 h-0.5 bg-gray-300 mt-0.5"></div>
                            </div>
                        </>
                    )}
                </div>
                
                {/* TORSO & SHOULDER PADS */}
                <div 
                    className={`relative z-10 flex flex-col items-center justify-center border-2 border-black shadow-inner ${
                        isBasketball ? 'w-5 h-6 rounded-b-sm' : (isLineman ? 'w-8 h-7 rounded-t-lg' : 'w-6.5 h-6 rounded-t-md')
                    }`} 
                    style={{ backgroundColor: primaryColor }}
                >
                    {/* Heavy Shoulder Pads (Football) */}
                    {!isBasketball && (
                        <>
                            <div className="absolute -left-2 top-0.5 w-3 h-3 bg-black/40 border border-black/30 rounded-full transform -rotate-12"></div>
                            <div className="absolute -right-2 top-0.5 w-3 h-3 bg-black/40 border border-black/30 rounded-full transform rotate-12"></div>
                            {/* Contrast Jersey Sleeve Trim */}
                            <div className="absolute top-2 left-0 w-1 h-2" style={{ backgroundColor: secondaryColor }}></div>
                            <div className="absolute top-2 right-0 w-1 h-2" style={{ backgroundColor: secondaryColor }}></div>
                        </>
                    )}
                    {/* Jersey Number */}
                    <span className="text-[8px] font-black tracking-tighter drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)] z-10" style={{ color: secondaryColor }}>
                        {isQB ? '7' : number}
                    </span>
                </div>
                
                {/* FOOTBALL PANTS / KNICKERS & KNEE PADS */}
                <div className="flex gap-1 mt-0">
                    <div className="w-2.5 h-3.5 border-x border-b border-black/50 flex flex-col justify-end" style={{ backgroundColor: '#ffffff' }}>
                        {/* Knee Pad & Tall Team Sock */}
                        <div className="w-full h-1.5 border-t border-black/30" style={{ backgroundColor: primaryColor }}></div>
                        {/* Cleat Shoe */}
                        <div className="w-full h-1 bg-black"></div>
                    </div>
                    <div className="w-2.5 h-3.5 border-x border-b border-black/50 flex flex-col justify-end" style={{ backgroundColor: '#ffffff' }}>
                        <div className="w-full h-1.5 border-t border-black/30" style={{ backgroundColor: primaryColor }}></div>
                        <div className="w-full h-1 bg-black"></div>
                    </div>
                </div>

                {/* ARMS (Running pump or celebrating arms) */}
                <div 
                    className={`absolute top-4 -left-2.5 w-2 h-5 rounded-full border border-black/30 origin-top transition-transform ${
                        isTouchdown && possession 
                            ? 'rotate-[-160deg] -top-1' 
                            : possession 
                                ? 'rotate-[-55deg]' 
                                : 'rotate-[15deg]'
                    }`} 
                    style={{ backgroundColor: primaryColor }}
                ></div>
                <div 
                    className={`absolute top-4 -right-2.5 w-2 h-5 rounded-full border border-black/30 origin-top transition-transform ${
                        isTouchdown && possession 
                            ? 'rotate-[160deg] -top-1' 
                            : possession 
                                ? 'rotate-[55deg]' 
                                : 'rotate-[-15deg]'
                    }`} 
                    style={{ backgroundColor: primaryColor }}
                ></div>

                {/* FOOTBALL / BASKETBALL */}
                {possession && (
                    isBasketball ? (
                        <div className="absolute top-6 -right-4 w-4 h-4 bg-[#d97706] rounded-full border-2 border-black z-50 flex items-center justify-center overflow-hidden animate-[bounce_0.3s_infinite]">
                            <div className="w-[1px] h-full bg-black/60"></div>
                            <div className="absolute w-full h-[1px] bg-black/60"></div>
                        </div>
                    ) : (
                        <div className="absolute top-4.5 right-[-5px] w-5 h-3.5 bg-[#6d2809] rounded-full border-2 border-black rotate-[-25deg] z-50 flex items-center justify-center shadow-lg">
                            {/* Grip Laces */}
                            <div className="w-full h-[1.5px] bg-white/90"></div>
                            <div className="absolute h-full w-[1.5px] bg-white/90"></div>
                        </div>
                    )
                )}
            </div>
        );
    };

    const Cheerleader = ({ 
        color, 
        skirtColor, 
        isAlternate, 
        id, 
        routineIndex = 0,
        momentum = 50,
        isHomeTeam = true
    }: { 
        color: string; 
        skirtColor: string; 
        isAlternate: boolean; 
        id: number;
        routineIndex?: number;
        momentum?: number;
        isHomeTeam?: boolean;
    }) => {
        const primaryColor = isAlternate ? '#ffffff' : color;
        const secondaryColor = isAlternate ? color : skirtColor;
        
        // Dynamic routine cycle per cheerleader
        const routine = (id + routineIndex) % 5;
        const isStuntFlyer = id === 3 && routine === 4;
        const isMegaphone = routine === 2;
        const isSignHolder = routine === 3;
        const isKick = routine === 1;

        // Letters for cheer signs
        const signLetters = ["D", "E", "F", "E", "N", "S", "E"];
        const currentLetter = signLetters[(id - 1) % signLetters.length];

        return (
            <div className={`relative flex flex-col items-center transition-transform ${isStuntFlyer ? '-translate-y-5 scale-110 z-30' : ''}`}>
                
                {/* Dynamic Cheer Speech Bubble (Periodic Team Shout) */}
                {id === 2 && cheerSpeechBubble && (
                    <div className="absolute -top-7 bg-white text-black font-black text-[9px] px-2 py-0.5 rounded-full border-2 border-black shadow-[2px_2px_0_black] animate-bounce whitespace-nowrap z-40">
                        {cheerSpeechBubble}
                    </div>
                )}

                {/* SIGN ROUTINE: Cheerleader holds sign above head */}
                {isSignHolder && (
                    <div className="absolute -top-6 z-40 bg-white border-2 border-black px-1.5 py-0.5 rounded shadow-md flex items-center justify-center animate-pulse">
                        <span className="text-[10px] font-black text-red-600 tracking-tighter">
                            {possession === (isHomeTeam ? 'AWAY' : 'HOME') ? currentLetter : (id % 2 === 0 ? "GO!" : "WIN!")}
                        </span>
                    </div>
                )}

                {/* MEGAPHONE ROUTINE: Cheerleader holds megaphone */}
                {isMegaphone && (
                    <div className="absolute top-2 -left-3 z-30 transform -rotate-12 animate-pulse">
                        <div 
                            className="w-4 h-2.5 border border-black rounded-l-sm" 
                            style={{ 
                                backgroundColor: primaryColor, 
                                clipPath: 'polygon(0 35%, 100% 0, 100% 100%, 0 65%)' 
                            }}
                        ></div>
                        {/* Sound Wave Ripple */}
                        <div className="absolute -left-2 top-0 w-2 h-2 rounded-full border border-yellow-300 animate-ping opacity-75"></div>
                    </div>
                )}

                {/* POM POMS (Glittering Conic Ribbons) */}
                {!isSignHolder && !isMegaphone && (
                    <>
                        <div 
                            className={`absolute -left-4 w-5 h-5 rounded-full border border-black/20 animate-[spin_1.2s_infinite] shadow-sm ${
                                isKick ? '-top-4' : '-top-2'
                            }`} 
                            style={{ 
                                backgroundColor: primaryColor, 
                                backgroundImage: `repeating-conic-gradient(from 0deg, transparent 0deg 20deg, ${secondaryColor} 20deg 40deg)` 
                            }}
                        ></div>
                        <div 
                            className={`absolute -right-4 w-5 h-5 rounded-full border border-black/20 animate-[spin_1.2s_infinite_reverse] shadow-sm ${
                                isKick ? '-top-4' : '-top-2'
                            }`} 
                            style={{ 
                                backgroundColor: primaryColor, 
                                backgroundImage: `repeating-conic-gradient(from 0deg, transparent 0deg 20deg, ${secondaryColor} 20deg 40deg)` 
                            }}
                        ></div>
                    </>
                )}
                
                {/* HEAD & HAIR WITH CHEER BOW */}
                <div className="w-4.5 h-4.5 bg-[#dca586] rounded-full mb-0.5 z-20 border border-black/30 relative shadow-sm">
                    {/* Hair Bow */}
                    <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-2 bg-yellow-400 rounded-sm border border-black/40 z-30"></div>
                    {/* Hair Ponytail */}
                    <div className="absolute -top-1 -left-1 w-6 h-3 rounded-t-full z-10" style={{ backgroundColor: id % 2 === 0 ? '#3b2111' : '#d4a373' }}></div>
                </div>
                
                {/* CHEER V-NECK TOP */}
                <div 
                    className="w-5 h-5 z-10 flex flex-col items-center justify-center rounded-t-md border-x-2 border-t-2 border-black relative" 
                    style={{ backgroundColor: primaryColor }}
                >
                    <div className="text-[7px] font-black drop-shadow" style={{ color: secondaryColor }}>
                        {isHomeTeam ? (gameState.identity.schoolName[0] || 'U') : 'V'}
                    </div>
                </div>
                
                {/* PLEATED CHEER SKIRT */}
                <div 
                    className="w-6.5 h-4 border-x-2 border-b-2 border-black z-10 rounded-b-sm shadow-sm" 
                    style={{ 
                        backgroundColor: secondaryColor, 
                        clipPath: 'polygon(10% 0, 90% 0, 100% 100%, 0 100%)',
                        backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.15) 3px, rgba(0,0,0,0.15) 6px)` 
                    }}
                ></div>
                
                {/* LEGS (Animate High Kick or Standard Jump) */}
                <div className={`flex gap-1.5 ${isKick ? 'transform -rotate-12 translate-y-[-2px]' : ''}`}>
                    <div className="w-1.5 h-4 bg-[#dca586] border border-black/20 flex flex-col justify-end">
                        <div className="w-full h-1 bg-white border-t border-black/40"></div> {/* White Cheer Sock */}
                    </div>
                    <div className={`w-1.5 h-4 bg-[#dca586] border border-black/20 flex flex-col justify-end ${isKick ? 'transform -rotate-45 origin-top' : ''}`}>
                        <div className="w-full h-1 bg-white border-t border-black/40"></div>
                    </div>
                </div>
            </div>
        );
    };

    const renderChallengeOverlay = () => (
        <div className="absolute inset-0 z-50 bg-red-900/90 flex flex-col items-center justify-center animate-bounce-in border-y-8 border-yellow-500">
            <h2 className="text-5xl font-black text-white italic drop-shadow-[4px_4px_0_black] mb-4">
                {battleType === 'FIFTH_QUARTER' ? '🔥 5TH QUARTER BATTLE 🔥' : '⚔️ ZERO QUARTER CHALLENGE ⚔️'}
            </h2>
            <div className="bg-black p-6 border-4 border-white mb-8 text-center max-w-lg">
                <div className="text-yellow-400 text-xs font-bold uppercase mb-2">RIVAL BAND SAYS:</div>
                <p className="text-2xl text-white font-mono uppercase">"{challengeText}"</p>
            </div>
            <div className="flex gap-4">
                <Button onClick={handleAcceptChallenge} variant="success" className="text-xl px-8 py-4 animate-pulse">BRING IT ON!</Button>
                <Button onClick={handleDeclineChallenge} variant="secondary" className="text-xl px-8 py-4">IGNORE THEM</Button>
            </div>
        </div>
    );

    return (
        <div className={`h-full flex flex-col bg-black text-white font-mono relative ${isChampionship ? 'bg-gradient-to-b from-purple-900 to-black' : ''}`}>
            {isChampionship && (
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                    <img src={stadiumClassicArt} alt="National Championship Classic" className="w-full h-full object-cover opacity-20" style={{ imageRendering: 'pixelated' }} />
                    <div className="absolute inset-0 opacity-40 animate-pulse" style={{ backgroundImage: 'radial-gradient(circle, rgba(250,204,21,0.45) 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
                    <div className="absolute top-20 left-1/2 -translate-x-1/2 text-8xl font-black text-yellow-400 drop-shadow-[0_0_30px_rgba(255,215,0,0.8)] animate-bounce tracking-widest uppercase z-10 opacity-20 whitespace-nowrap">
                        NATIONAL CHAMPIONSHIP
                    </div>
                    <div className="absolute bottom-0 w-full h-1/2 bg-gradient-to-t from-yellow-600/20 to-transparent"></div>
                </div>
            )}
            {renderConfetti()}

            {/* Chant Popup */}
            {activeChant && (
                <div className="absolute inset-0 z-[100] flex items-center justify-center pointer-events-none">
                    <div className="bg-black/90 border-4 border-orange-500 p-8 transform rotate-2 animate-bounce-in shadow-[0_0_50px_rgba(234,88,12,0.8)]">
                         <div className="text-white text-6xl font-black text-center uppercase tracking-tighter italic drop-shadow-xl animate-pulse">
                             {activeChant}
                         </div>
                    </div>
                </div>
            )}

            {/* Stadium Callout Notification Banner */}
            {recentCalloutNotice && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[110] flex items-center justify-center pointer-events-none animate-bounce-in w-11/12 max-w-xl">
                    <div className="bg-gradient-to-r from-red-950 via-black to-red-950 border-4 border-yellow-400 p-3 sm:p-4 rounded-xl shadow-[0_0_50px_rgba(234,179,8,0.8)] text-center w-full">
                        <div className="inline-block bg-yellow-400 text-black text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full mb-1">
                            📢 STADIUM CALLOUT FIRED!
                        </div>
                        <div className="text-white text-xs sm:text-base font-black tracking-wide drop-shadow">
                            {recentCalloutNotice}
                        </div>
                    </div>
                </div>
            )}

            {/* Betting Modal */}
            {showBetting && (
                <div className="absolute inset-0 z-[200] bg-black/90 flex items-center justify-center p-8">
                    <div className="bg-gray-900 border-4 border-yellow-500 p-8 max-w-md w-full text-center shadow-[0_0_50px_rgba(234,179,8,0.3)]">
                        <h2 className="text-3xl font-black text-yellow-500 mb-2 italic">PLACE YOUR BET</h2>
                        <p className="text-gray-400 mb-6 text-sm">Wager on a VICTORY. Double your money if you win.</p>
                        
                        <div className="grid grid-cols-2 gap-4 mb-6">
                            <button onClick={() => handlePlaceBet(100, 'FUNDS')} className="bg-green-900 border border-green-500 p-4 hover:bg-green-800 transition-colors">
                                <div className="text-xs text-green-400 font-bold">WAGER FUNDS</div>
                                <div className="text-2xl font-black text-white">$100</div>
                            </button>
                            <button onClick={() => handlePlaceBet(500, 'FUNDS')} className="bg-green-900 border border-green-500 p-4 hover:bg-green-800 transition-colors">
                                <div className="text-xs text-green-400 font-bold">WAGER FUNDS</div>
                                <div className="text-2xl font-black text-white">$500</div>
                            </button>
                            <button onClick={() => handlePlaceBet(50, 'FANS')} className="bg-blue-900 border border-blue-500 p-4 hover:bg-blue-800 transition-colors">
                                <div className="text-xs text-blue-400 font-bold">WAGER FANS</div>
                                <div className="text-2xl font-black text-white">50 Fans</div>
                            </button>
                            <button onClick={() => handlePlaceBet(100, 'FANS')} className="bg-blue-900 border border-blue-500 p-4 hover:bg-blue-800 transition-colors">
                                <div className="text-xs text-blue-400 font-bold">WAGER FANS</div>
                                <div className="text-2xl font-black text-white">100 Fans</div>
                            </button>
                        </div>
                        
                        {bettingError && (
                            <div className="mb-4 bg-red-950 border border-red-500 text-red-200 text-xs font-bold py-2 px-3">
                                {bettingError}
                            </div>
                        )}
                        <Button onClick={() => { setBettingError(null); setShowBetting(false); }} variant="secondary" className="w-full">CANCEL</Button>
                    </div>
                </div>
            )}

            {/* BROADCAST HEADER */}
            <div className="bg-black p-4 border-b-4 border-red-600 flex justify-between items-center z-10 shadow-2xl relative overflow-hidden">
                 <div className="flex flex-col items-center z-10 w-24">
                     <div className="text-[10px] text-gray-500 uppercase tracking-widest">{gameState.identity.schoolName}</div>
                     <div className="text-5xl font-black italic text-red-500 drop-shadow-md">{homeScore}</div>
                 </div>
                 
                 <div className="text-center z-10 flex-grow">
                     <div className="bg-red-600 text-white px-3 py-0.5 text-[10px] font-black italic mb-1 inline-block">LIVE CHAMPIONSHIP</div>
                     <div className="text-4xl text-yellow-400 font-pixel">
                         {isGame ? (
                             phase === 'HALFTIME_SHOW' ? 'HALFTIME' : 
                             phase === 'BATTLE_ACTIVE' ? 'STAND BATTLE' :
                             phase === 'MARCH_IN' ? 'PRE-GAME SHOW' :
                             phase === 'MARCH_OUT' ? 'POST-GAME SHOW' :
                             `Q${quarter} ${formatTime(gameSeconds)}`
                         ) : (
                             isConcert ? "ON STAGE" : isBattle ? "BATTLE OF THE BANDS" : "PARADE ROUTE"
                         )}
                     </div>
                     <div className="text-xs text-blue-300 font-bold uppercase mt-1 tracking-widest flex items-center justify-center gap-2">
                         {weather === 'RAIN' && <span>🌧️ RAINING</span>}
                         {weather === 'SNOW' && <span>❄️ SNOWING</span>}
                         {weather === 'NIGHT' && <span>🌙 NIGHT GAME</span>}
                     </div>
                     
                     {/* Betting Button */}
                     {!gameState.activeBet && (phase === 'MARCH_IN' || (quarter === 1 && phase === 'GAME_ACTIVE')) && (
                         <button 
                            onClick={() => setShowBetting(true)}
                            className="mt-2 bg-yellow-600 hover:bg-yellow-500 text-black text-[10px] font-black px-3 py-1 uppercase tracking-widest border border-yellow-400 animate-pulse"
                         >
                             🎲 Place Bet
                         </button>
                     )}
                     {gameState.activeBet && (
                         <div className="mt-2 text-[10px] text-green-400 font-bold uppercase tracking-widest border border-green-500 px-2 inline-block">
                             Active Bet: {gameState.activeBet.amount} {gameState.activeBet.type}
                         </div>
                     )}

                     {isGame && (
                         <div className="flex justify-center gap-4 text-xs font-bold text-gray-300 mt-1">
                             <span className={possession === 'HOME' ? 'text-yellow-400' : 'text-gray-600'}>{isBasketball ? '🏀' : '🏈'} HOME</span>
                             {!isBasketball && (
                                 <>
                                     <span>DOWN: {down} & {yardsToGo}</span>
                                     <span>BALL ON: {ballOn > 50 ? `OPP ${100-ballOn}` : `OWN ${ballOn}`}</span>
                                 </>
                             )}
                             <span className={possession === 'AWAY' ? 'text-yellow-400' : 'text-gray-600'}>AWAY {isBasketball ? '🏀' : '🏈'}</span>
                         </div>
                     )}
                 </div>

                 <div className="flex flex-col items-center z-10 w-24">
                     <div className="text-[10px] text-gray-500 uppercase tracking-widest" style={{ color: opponentData.identity.primaryColor }}>{isGame ? opponentData.identity.schoolName : "AUDIENCE"}</div>
                     <div className="text-5xl font-black italic text-gray-400 drop-shadow-md">{awayScore}</div>
                 </div>
            </div>

            {/* MAIN ENVIRONMENT */}
            <div className="flex-grow relative bg-[#2e7d32] overflow-hidden flex flex-col items-center justify-center">
                 {weather === 'RAIN' && <div className="rain-overlay"></div>}
                 {weather === 'SNOW' && <div className="snow-overlay"></div>}
                 {weather === 'NIGHT' && <div className="absolute inset-0 bg-blue-900/40 mix-blend-multiply pointer-events-none z-30"></div>}

                 {(phase === 'MARCH_IN' || phase === 'MARCH_OUT') && (
                     <div className="absolute inset-0 z-50">
                         <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 px-4 py-2 text-yellow-400 font-black uppercase text-xl z-20 border-2 border-yellow-500">
                             {phase === 'MARCH_IN' ? 'MARCHING IN' : 'MARCHING OUT'}
                         </div>
                         <RhythmGame
                            difficulty="easy"
                            skill={(gameState as any).stats?.skill || gameState.career?.skill || 50}
                            onComplete={handleRhythmComplete}
                            uniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]}
                            dmUniform={dmUniform}
                            majoretteUniform={majoretteUniform}
                            guardUniform={guardUniform}
                            members={activeMembers}
                            environment="STADIUM"
                            logoGrid={gameState.identity.bandLogo}
                            logoText={gameState.identity.bandLogoText}
                            tuneType="CADENCE"
                            allowedCategories={['CADENCE']}
                            musicLibrary={gameState.musicLibrary}
                            instrumentDesigns={gameState.instrumentDesigns}
                            gameState={gameState}
                            director={gameState.director}
                            isMarching={true}
                            isMarchingOut={phase === 'MARCH_OUT'}
                         />
                     </div>
                 )}

                 {standBattleState === 'CHALLENGE_PENDING' && renderChallengeOverlay()}

                 {standBattleState === 'WATCHING_OTHER_BANDS' && bandsToWatch[currentBandIndex] && (
                     <div className="absolute inset-0 z-50 bg-black animate-fade-in">
                        <RhythmGame 
                            key={`watch-band-${currentBandIndex}`}
                            difficulty={'medium'} 
                            skill={50}
                            
                            onComplete={() => {
                                if (currentBandIndex < bandsToWatch.length - 1) {
                                    setCurrentBandIndex(prev => prev + 1);
                                } else {
                                    setStandBattleState('NONE');
                                    setPhase('BATTLE_ACTIVE');
                                }
                            }} 
                            uniform={{ id: 'temp', name: 'Temp', jacketColor: bandsToWatch[currentBandIndex]?.primaryColor || '#000', pantsColor: bandsToWatch[currentBandIndex]?.secondaryColor || '#fff', hatColor: bandsToWatch[currentBandIndex]?.primaryColor || '#000', plumeColor: bandsToWatch[currentBandIndex]?.secondaryColor || '#fff', accentColor: bandsToWatch[currentBandIndex]?.secondaryColor || '#fff', hatStyle: 'shako', jacketStyle: 'classic', pantsStyle: 'regular', isDrumMajor: false }} 
                            members={opponentWatchMembers50} 
                            environment={'ARENA'}
                            logoGrid={bandsToWatch[currentBandIndex]?.schoolLogo}
                            logoText={bandsToWatch[currentBandIndex]?.schoolName}
                            inputMode={gameState.settings.inputMode}
                            tuneType={'STAND'}
                            allowedCategories={['HYPE', 'CADENCE', 'CALLOUT']}
                            musicLibrary={gameState.musicLibrary}
                            autoPlay={true}
                            gameState={gameState}
                         />
                         <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 px-4 py-2 text-yellow-400 font-black uppercase text-xl z-[60] border-2 border-yellow-500 text-center">
                             WATCHING: {bandsToWatch[currentBandIndex]?.schoolName}
                             <div className="text-sm text-gray-400">Band {currentBandIndex + 1} of {bandsToWatch.length}</div>
                         </div>
                         <Button 
                            onClick={() => {
                                setStandBattleState('NONE');
                                setPhase('BATTLE_ACTIVE');
                            }}
                            className="absolute bottom-4 right-4 z-[60] bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 border-2 border-white shadow-[4px_4px_0_0_#000]"
                         >
                             SKIP TO MY TURN
                         </Button>
                     </div>
                 )}

                 {standBattleState === 'WATCHING_FINAL_BATTLE' && bandsToWatch[0] && (
                     <div className="absolute inset-0 z-50 bg-black animate-fade-in">
                        <RhythmGame 
                            difficulty={'medium'} 
                            skill={75}
                            onComplete={() => {
                                setStandBattleState('NONE');
                                setPhase('RESULTS');
                                setGameResult(homeScore > awayScore ? 'WIN' : 'LOSS');
                            }} 
                            uniform={{ id: 'temp', name: 'Temp', jacketColor: bandsToWatch[0]?.primaryColor || '#000', pantsColor: bandsToWatch[0]?.secondaryColor || '#fff', hatColor: bandsToWatch[0]?.primaryColor || '#000', plumeColor: bandsToWatch[0]?.secondaryColor || '#fff', accentColor: bandsToWatch[0]?.secondaryColor || '#fff', hatStyle: 'shako', jacketStyle: 'classic', pantsStyle: 'regular', isDrumMajor: false }} 
                            members={opponentWatchMembers75} 
                            environment={'ARENA'}
                            logoGrid={bandsToWatch[0]?.logo}
                            logoText={bandsToWatch[0]?.schoolName}
                            inputMode={gameState.settings.inputMode}
                            tuneType={'STAND'}
                            allowedCategories={['HYPE', 'CADENCE', 'CALLOUT']}
                            musicLibrary={gameState.musicLibrary}
                            autoPlay={true}
                            gameState={gameState}
                         />
                         <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 px-4 py-2 text-yellow-400 font-black uppercase text-xl z-[60] border-2 border-yellow-500 text-center">
                             FINAL BATTLE: {bandsToWatch[0]?.schoolName}
                         </div>
                         <Button 
                            onClick={() => {
                                setStandBattleState('NONE');
                                setPhase('RESULTS');
                                setGameResult(homeScore > awayScore ? 'WIN' : 'LOSS');
                            }}
                            className="absolute bottom-4 right-4 z-[60] bg-red-600 hover:bg-red-500 text-white font-bold py-2 px-4 border-2 border-white shadow-[4px_4px_0_0_#000]"
                         >
                             FINISH EVENT
                         </Button>
                     </div>
                 )}

                 {phase === 'BATTLE_ACTIVE' && standBattleState !== 'WATCHING_OTHER_BANDS' && standBattleState !== 'WATCHING_FINAL_BATTLE' && (
                     <div className="absolute inset-0 z-50">
                         <StandBattle 
                            onWin={handleBattleWin}
                            onLose={handleBattleLose}
                            playerUniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]}
                            dmUniform={dmUniform}
                            majoretteUniform={majoretteUniform}
                            guardUniform={guardUniform}
                            directorTrait={gameState.director.trait}
                            identity={gameState.identity}
                            opponentName={opponentData.identity.schoolName}
                            members={activeMembers}
                            gameState={gameState}
                            setGameState={setGameState}
                            battleType={battleType}
                         />
                     </div>
                 )}

                 {isParade ? (
                    <div className="w-full h-full bg-[#333] relative overflow-hidden flex flex-col justify-center">
                        <div className="flex gap-40 absolute w-[2000px] h-2 top-1/2 -translate-y-1/2" style={{ transform: `translateX(-${paradeScroll}px)` }}>
                            {[...Array(20)].map((_, i) => <div key={i} className="w-20 h-full bg-yellow-500 opacity-50 shadow-[0_0_10px_yellow]"></div>)}
                        </div>
                        <div className="z-20 flex gap-12 justify-center items-center scale-150">
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={dmUniform} appearance={gameState.director.appearance} isPlaying={true} maceConfig={gameState.instrumentDesigns.mace} bandIdentity={gameState.identity} />
                            <BandMemberVisual instrument={InstrumentType.SNARE} uniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]} appearance={staticFallbackAppearance} isPlaying={true} instrumentConfig={gameState.instrumentDesigns.percussion} bandIdentity={gameState.identity} />
                        </div>
                    </div>
                 ) : isConcert ? (
                    <div className="w-full h-full bg-[#111] flex items-center justify-center relative">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.1),_transparent)]"></div>
                        <div className="grid gap-4 scale-75" style={{ gridTemplateColumns: `repeat(10, 1fr)` }}>
                            {activeMembers.slice(0, 50).map(m => (
                                <BandMemberVisual 
                                    key={m.id} 
                                    instrument={m.instrument} 
                                    uniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]} 
                                    appearance={m.appearance} 
                                    isPlaying={phase === 'GAME_ACTIVE' && isPlayingTune} 
                                    instrumentConfig={m.instrument.includes('BRASS') ? gameState.instrumentDesigns.brass : m.instrument.includes('WOOD') ? gameState.instrumentDesigns.woodwind : gameState.instrumentDesigns.percussion}
                                />
                            ))}
                        </div>
                    </div>
                 ) : (
                     <div className="w-full h-full relative flex flex-col justify-between select-none overflow-hidden bg-[#102d15]">
                          {/* ========================================================================= */}
                          {/* 1. VISITOR STANDS ACROSS THE FIELD (THE OPPONENT MARCHING BAND)           */}
                          {/* ========================================================================= */}
                          {isGame && (
                              <div className="w-full bg-gradient-to-b from-[#18181b] via-[#242427] to-[#18181b] border-b-2 border-yellow-500/60 px-2 py-1.5 flex items-center justify-between relative shadow-lg z-20 overflow-hidden flex-shrink-0">
                                  {/* Bleacher Riser Tread Lines */}
                                  <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent_0,transparent_16px,rgba(255,255,255,0.06)_16px,rgba(255,255,255,0.06)_18px)] pointer-events-none"></div>

                                  {/* Left: Visiting Student Section & Alumni Crowd */}
                                  <div className="hidden sm:flex items-center gap-2 z-10 pl-2">
                                      <div className="flex flex-col">
                                          <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest px-2 py-0.5 rounded bg-black/60 border border-gray-700">
                                              VISITORS STANDS
                                          </span>
                                          <div className="flex gap-1 mt-1">
                                              {[...Array(6)].map((_, i) => (
                                                  <div key={i} className="flex flex-col items-center animate-bounce" style={{ animationDelay: `${i * 0.15}s` }}>
                                                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: opponentData.identity.primaryColor }}></div>
                                                      <div className="w-3 h-2 rounded-t-sm" style={{ backgroundColor: opponentData.identity.secondaryColor }}></div>
                                                  </div>
                                              ))}
                                          </div>
                                      </div>
                                  </div>

                                  {/* Center: OPPONENT MARCHING BAND (ACROSS FROM OUR BAND) */}
                                  <div className="flex flex-col items-center flex-grow max-w-4xl z-10 mx-auto px-1">
                                      {/* Opponent Band Header Banner */}
                                      <div className="flex items-center gap-2 mb-1">
                                          <div 
                                              className="px-3 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black tracking-widest uppercase border flex items-center gap-1.5 shadow-md"
                                              style={{ 
                                                  backgroundColor: opponentData.identity.primaryColor,
                                                  borderColor: opponentData.identity.secondaryColor,
                                                  color: '#ffffff'
                                              }}
                                          >
                                              <span className="animate-pulse">🚩</span>
                                              <span>{opponentData.identity.schoolName.toUpperCase()} MARCHING BAND</span>
                                              <span className="text-[8px] opacity-80 font-mono hidden md:inline">({opponentData.identity.mascot.toUpperCase()})</span>
                                          </div>
                                          
                                          {/* Live Opponent Reaction Bubble */}
                                          {(possession === 'AWAY' || awayScore > homeScore || standBattleState === 'CHALLENGE_PENDING') && (
                                              <div className="flex items-center gap-1 bg-yellow-400 text-black font-black text-[8px] sm:text-[9px] px-2 py-0.5 rounded-full border border-black shadow animate-pulse">
                                                  <span>🎺</span>
                                                  <span>RIVAL HORNS UP!</span>
                                              </div>
                                          )}
                                      </div>

                                      {/* Opponent Band Members Lineup */}
                                      <div className="flex items-end justify-center gap-1 sm:gap-2 overflow-x-auto max-w-full py-0.5">
                                          {opponentStandMembers.map((m, idx) => {
                                              const isOpponentActive = (possession === 'AWAY' && isGame) || (phase === 'GAME_ACTIVE' && Math.sin(gameSeconds * 0.2 + idx) > 0);
                                              return (
                                                  <div 
                                                      key={m.id} 
                                                      className={`relative flex flex-col items-center transition-transform ${
                                                          isOpponentActive ? 'animate-bounce' : ''
                                                      }`}
                                                      style={{ animationDuration: `${0.8 + (idx % 3) * 0.2}s` }}
                                                  >
                                                      {m.isDM && (
                                                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[7px] font-black px-1 rounded uppercase tracking-tighter shadow">
                                                              DM
                                                          </div>
                                                      )}
                                                      <BandMemberVisual 
                                                          instrument={m.instrument}
                                                          uniform={m.isDM ? { ...opponentData.uniform, isDrumMajor: true } : opponentData.uniform}
                                                          appearance={m.appearance}
                                                          inStands={true}
                                                          scale={0.40}
                                                          isPlaying={isOpponentActive}
                                                      />
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  </div>

                                  {/* Right: Visiting School Mascot & Repertoire Tag */}
                                  <div className="hidden lg:flex items-center gap-2 z-10 pr-2">
                                      <div className="bg-black/70 border border-gray-700 rounded px-2 py-1 text-center">
                                          <div className="text-[7px] font-mono text-gray-400 uppercase">AWAY REPERTOIRE</div>
                                          <div className="text-[9px] font-black text-yellow-400 truncate max-w-[120px]">
                                              {opponentData.identity.schoolName} Battle Hits
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          )}

                          {/* ========================================================================= */}
                          {/* 2. THE UN-GLITCHED FOOTBALL FIELD & COURT (CENTER GRIDIRON)               */}
                          {/* ========================================================================= */}
                          <div className="relative flex-grow w-full overflow-hidden border-y-2 border-yellow-400/80 shadow-2xl min-h-[280px] sm:min-h-[320px] flex items-center justify-center">
                              {/* STADIUM FIELD BACKGROUND */}
                              <div 
                                  className="absolute inset-0 overflow-hidden" 
                                  style={isBasketball ? {
                                      backgroundColor: '#d9a05b',
                                      backgroundImage: 'linear-gradient(90deg, transparent 49.5%, white 49.5%, white 50.5%, transparent 50.5%), radial-gradient(circle at 50% 50%, transparent 10%, white 10%, white 11%, transparent 11%)',
                                      backgroundSize: '100% 100%, 100px 100px'
                                  } : { 
                                      // 5-Yard Alternating Mowed Lawnmower Turf Stripes
                                      backgroundImage: 'repeating-linear-gradient(90deg, #1b5e20 0%, #1b5e20 4.166%, #2e7d32 4.166%, #2e7d32 8.333%)', 
                                      backgroundSize: '100% 100%' 
                                  }}
                              >
                                  {/* STADIUM FLOODLIGHT BEAMS */}
                                  {!isBasketball && (
                                      <>
                                          <div className="absolute top-0 left-12 w-80 h-full bg-gradient-to-b from-white/10 via-yellow-100/5 to-transparent pointer-events-none transform -skew-x-12 z-0"></div>
                                          <div className="absolute top-0 right-12 w-80 h-full bg-gradient-to-b from-white/10 via-yellow-100/5 to-transparent pointer-events-none transform skew-x-12 z-0"></div>
                                      </>
                                  )}

                                  {/* ================= PAINTED ENDZONES ================= */}
                                  {/* Left Endzone (Home Team: 0% to 10%) */}
                                  <div 
                                      className={`absolute left-0 top-0 bottom-0 ${isBasketball ? 'w-[15%]' : 'w-[10%]'} flex items-center justify-center border-r-4 border-white shadow-2xl overflow-hidden z-10`} 
                                      style={{ backgroundColor: gameState.identity.primaryColor }}
                                  >
                                      <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,rgba(255,255,255,0.15)_10px,rgba(255,255,255,0.15)_20px)]"></div>
                                      
                                      <div className="flex flex-col items-center justify-center -rotate-90 z-10 whitespace-nowrap">
                                          <span className="text-white font-black text-xl sm:text-2xl tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                                              {gameState.identity.schoolName.toUpperCase()}
                                          </span>
                                          <span className="text-yellow-300 font-pixel text-xs tracking-wider opacity-90 drop-shadow">
                                              HOME
                                          </span>
                                      </div>

                                      {/* Yellow Goalpost (Home / Left) */}
                                      {!isBasketball && (
                                          <div className="absolute left-1 top-1/2 -translate-y-1/2 flex items-center z-20 pointer-events-none">
                                              <div className="w-2.5 h-10 bg-yellow-400 border border-black shadow"></div>
                                              <div className="relative flex flex-col justify-between h-36 -ml-1">
                                                  <div className="w-1.5 h-16 bg-yellow-400 border border-black shadow">
                                                      <div className="w-3 h-1 bg-red-600 animate-pulse"></div>
                                                  </div>
                                                  <div className="w-10 h-2 bg-yellow-400 border border-black shadow -ml-5"></div>
                                                  <div className="w-1.5 h-16 bg-yellow-400 border border-black shadow">
                                                      <div className="w-3 h-1 bg-red-600 animate-pulse"></div>
                                                  </div>
                                              </div>
                                          </div>
                                      )}
                                  </div>

                                  {/* Right Endzone (Away Team: 90% to 100%) */}
                                  <div 
                                      className={`absolute right-0 top-0 bottom-0 ${isBasketball ? 'w-[15%]' : 'w-[10%]'} flex items-center justify-center border-l-4 border-white shadow-2xl overflow-hidden z-10`} 
                                      style={{ backgroundColor: opponentData.identity.primaryColor }}
                                  >
                                      <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,transparent,transparent_10px,rgba(255,255,255,0.15)_10px,rgba(255,255,255,0.15)_20px)]"></div>
                                      <div className="flex flex-col items-center justify-center rotate-90 z-10 whitespace-nowrap">
                                          <span className="text-white font-black text-xl sm:text-2xl tracking-widest uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                                              {opponentData.identity.schoolName.toUpperCase()}
                                          </span>
                                          <span className="text-yellow-300 font-pixel text-xs tracking-wider opacity-90 drop-shadow">
                                              {opponentData.identity.mascot.toUpperCase()}
                                          </span>
                                      </div>

                                      {/* Yellow Goalpost (Away / Right) */}
                                      {!isBasketball && (
                                          <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center z-20 pointer-events-none rotate-180">
                                              <div className="w-2.5 h-10 bg-yellow-400 border border-black shadow"></div>
                                              <div className="relative flex flex-col justify-between h-36 -ml-1">
                                                  <div className="w-1.5 h-16 bg-yellow-400 border border-black shadow">
                                                      <div className="w-3 h-1 bg-red-600 animate-pulse"></div>
                                                  </div>
                                                  <div className="w-10 h-2 bg-yellow-400 border border-black shadow -ml-5"></div>
                                                  <div className="w-1.5 h-16 bg-yellow-400 border border-black shadow">
                                                      <div className="w-3 h-1 bg-red-600 animate-pulse"></div>
                                                  </div>
                                              </div>
                                          </div>
                                      )}
                                  </div>

                                  {/* ================= GRIDIRON YARD LINES & NUMBER MARKINGS ================= */}
                                  {!isBasketball && (
                                      <>
                                          {/* Boundary Out-of-Bounds Lines */}
                                          <div className="absolute top-0 left-[10%] right-[10%] h-1 bg-white opacity-95"></div>
                                          <div className="absolute bottom-0 left-[10%] right-[10%] h-1 bg-white opacity-95"></div>

                                          {/* 10-Yard Major Field Lines */}
                                          {[
                                              { pct: 10, isGoal: true },
                                              { pct: 18, isGoal: false },
                                              { pct: 26, isGoal: false },
                                              { pct: 34, isGoal: false },
                                              { pct: 42, isGoal: false },
                                              { pct: 50, is50: true },
                                              { pct: 58, isGoal: false },
                                              { pct: 66, isGoal: false },
                                              { pct: 74, isGoal: false },
                                              { pct: 82, isGoal: false },
                                              { pct: 90, isGoal: true },
                                          ].map((line, idx) => (
                                              <div 
                                                  key={`major-yardline-${idx}`} 
                                                  className={`absolute top-0 bottom-0 pointer-events-none ${
                                                      line.is50 
                                                          ? 'w-1.5 bg-white opacity-100 shadow-[0_0_10px_white]' 
                                                          : line.isGoal 
                                                              ? 'w-1 bg-white opacity-100' 
                                                              : 'w-0.5 bg-white/70'
                                                  }`}
                                                  style={{ left: `${line.pct}%` }}
                                              ></div>
                                          ))}

                                          {/* 5-Yard Intermediate Dashed Lines */}
                                          {[14, 22, 30, 38, 46, 54, 62, 70, 78, 86].map((tickPct, idx) => (
                                              <div 
                                                  key={`intermediate-line-${idx}`}
                                                  className="absolute top-0 bottom-0 w-0.5 bg-white/35 pointer-events-none"
                                                  style={{ left: `${tickPct}%` }}
                                              ></div>
                                          ))}

                                          {/* Painted Yard Numbers (10 to 50 with Directional Arrows) */}
                                          {[
                                              { pct: 18, num: '10', arrow: 'left' },
                                              { pct: 26, num: '20', arrow: 'left' },
                                              { pct: 34, num: '30', arrow: 'left' },
                                              { pct: 42, num: '40', arrow: 'left' },
                                              { pct: 50, num: '50', arrow: 'none' },
                                              { pct: 58, num: '40', arrow: 'right' },
                                              { pct: 66, num: '30', arrow: 'right' },
                                              { pct: 74, num: '20', arrow: 'right' },
                                              { pct: 82, num: '10', arrow: 'right' },
                                          ].map((item, idx) => (
                                              <div key={`yard-nums-${idx}`}>
                                                  {/* Top sideline yard number */}
                                                  <div 
                                                      className="absolute top-6 pointer-events-none text-white/95 font-black text-xs sm:text-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] tracking-tighter flex items-center gap-0.5 z-10"
                                                      style={{ left: `${item.pct}%`, transform: 'translateX(-50%)' }}
                                                  >
                                                      {item.arrow === 'left' && <span className="text-[10px] text-white/80">◄</span>}
                                                      <span>{item.num}</span>
                                                      {item.arrow === 'right' && <span className="text-[10px] text-white/80">►</span>}
                                                  </div>
                                                  {/* Bottom sideline yard number (mirrored/flipped for opposite sideline perspective) */}
                                                  <div 
                                                      className="absolute bottom-6 pointer-events-none text-white/95 font-black text-xs sm:text-sm drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] tracking-tighter flex items-center gap-0.5 z-10 rotate-180"
                                                      style={{ left: `${item.pct}%`, transform: 'translateX(-50%) rotate(180deg)' }}
                                                  >
                                                      {item.arrow === 'left' && <span className="text-[10px] text-white/80">◄</span>}
                                                      <span>{item.num}</span>
                                                      {item.arrow === 'right' && <span className="text-[10px] text-white/80">►</span>}
                                                  </div>
                                              </div>
                                          ))}

                                          {/* Center Hash Marks */}
                                          <div className="absolute inset-x-[10%] top-[40%] h-0.5 bg-[repeating-linear-gradient(90deg,white_0,white_4px,transparent_4px,transparent_16px)] opacity-60 pointer-events-none"></div>
                                          <div className="absolute inset-x-[10%] top-[60%] h-0.5 bg-[repeating-linear-gradient(90deg,white_0,white_4px,transparent_4px,transparent_16px)] opacity-60 pointer-events-none"></div>

                                          {/* Sideline Benches & Equipment */}
                                          <div className="absolute top-1 left-[14%] right-[14%] flex justify-between pointer-events-none z-10 opacity-80">
                                              <div className="flex gap-2 items-center bg-gray-900/70 px-2.5 py-0.5 rounded border border-gray-700 text-[8px] text-gray-300 font-bold">
                                                  <span>🧢 COACH REED</span>
                                                  <span>📋 PLAYBOOK</span>
                                                  <div className="w-2.5 h-2.5 bg-orange-500 rounded-full border border-black" title="Gatorade"></div>
                                              </div>
                                              <div className="flex gap-2 items-center bg-gray-900/70 px-2.5 py-0.5 rounded border border-gray-700 text-[8px] text-gray-300 font-bold">
                                                  <div className="w-2.5 h-2.5 bg-orange-500 rounded-full border border-black" title="Gatorade"></div>
                                                  <span>🔶 CHAIN CREW</span>
                                                  <span>🧢 RIVAL COACH</span>
                                              </div>
                                          </div>
                                      </>
                                  )}

                                  {/* Midfield Center Logo (50-Yard Line) */}
                                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-4 border-white flex items-center justify-center opacity-85 shadow-2xl overflow-hidden z-10" style={{ backgroundColor: currentEvent.isHome !== false ? gameState.identity.secondaryColor : opponentData.identity.secondaryColor }}>
                                      <div className="grid gap-0 w-20 h-20" style={{ gridTemplateColumns: `repeat(${Math.sqrt((currentEvent.isHome !== false ? gameState.identity.schoolLogo : opponentData.identity.logo)?.length || 100)}, 1fr)` }}>
                                          {(currentEvent.isHome !== false ? gameState.identity.schoolLogo : opponentData.identity.logo)?.map((c, i) => (
                                              <div key={i} style={{ backgroundColor: c }}></div>
                                          ))}
                                      </div>
                                  </div>
                              </div>

                              {/* ================= ANNOUNCER BROADCAST BOOTH BANNER ================= */}
                              {isFootball && phase === 'GAME_ACTIVE' && !isPlayingTune && (
                                  <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-40 w-11/12 max-w-xl bg-black/95 border-2 border-yellow-400 rounded-lg p-2 shadow-[0_0_20px_rgba(234,179,8,0.4)] flex items-center gap-2.5 animate-fade-in pointer-events-none">
                                      {/* Announcer Animated Portrait Avatar */}
                                      <div className="relative flex-shrink-0 flex flex-col items-center">
                                          <div className="w-10 h-10 bg-gradient-to-b from-blue-900 to-black rounded-lg border-2 border-yellow-400 overflow-hidden flex flex-col items-center justify-end shadow">
                                              <div className="relative w-6 h-6 bg-[#dca586] rounded-full border border-black flex flex-col items-center justify-center -mb-1">
                                                  <div className="absolute -top-1 w-7 h-2 bg-black rounded-full border border-gray-400"></div>
                                                  <div className="flex gap-1.5 mb-0.5">
                                                      <div className="w-1 h-1 bg-black rounded-full"></div>
                                                      <div className="w-1 h-1 bg-black rounded-full"></div>
                                                  </div>
                                                  {/* Talking Animated Mouth */}
                                                  <div 
                                                      className={`transition-all ${
                                                          announcerMouthOpen 
                                                              ? 'w-2.5 h-2 bg-red-800 rounded-full border border-black animate-pulse' 
                                                              : 'w-2 h-0.5 bg-black'
                                                      }`}
                                                  ></div>
                                              </div>
                                              <div className="w-full h-3.5 bg-blue-800 border-t border-black flex items-center justify-center">
                                                  <div className="w-1.5 h-full bg-red-600"></div>
                                              </div>
                                          </div>
                                          {/* Desk Broadcast Microphone */}
                                          <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-gray-200 rounded-full border border-black flex items-center justify-center">
                                              <div className={`w-1.5 h-1.5 rounded-full ${isAnnouncerSpeaking ? 'bg-red-500 animate-ping' : 'bg-gray-600'}`}></div>
                                          </div>
                                      </div>

                                      {/* Announcer Commentary Details */}
                                      <div className="flex-grow overflow-hidden">
                                          <div className="flex items-center justify-between border-b border-yellow-400/30 pb-0.5 mb-0.5">
                                              <div className="flex items-center gap-2">
                                                  <span className="bg-red-600 text-white font-black text-[8px] px-1.5 py-0.2 rounded uppercase tracking-wider">
                                                      🎙️ {announcerSpeaker === 'CHUCK' ? "CHUCK PATTERSON" : "COACH REED"}
                                                  </span>
                                                  <span className="text-[8px] text-yellow-400 font-bold uppercase tracking-widest hidden sm:inline">
                                                      STADIUM BOOTH
                                                  </span>
                                              </div>
                                              {/* Live Waveform Indicator */}
                                              <div className="flex gap-0.5 items-end h-2.5">
                                                  <div className={`w-0.5 bg-yellow-400 ${isAnnouncerSpeaking ? 'animate-[bounce_0.3s_infinite_0.1s]' : 'h-1'}`}></div>
                                                  <div className={`w-0.5 bg-yellow-400 ${isAnnouncerSpeaking ? 'animate-[bounce_0.3s_infinite_0.2s]' : 'h-2'}`}></div>
                                                  <div className={`w-0.5 bg-yellow-400 ${isAnnouncerSpeaking ? 'animate-[bounce_0.3s_infinite_0.3s]' : 'h-1.5'}`}></div>
                                                  <div className={`w-0.5 bg-yellow-400 ${isAnnouncerSpeaking ? 'animate-[bounce_0.3s_infinite_0.4s]' : 'h-2'}`}></div>
                                              </div>
                                          </div>
                                          <div className="text-white text-xs font-bold font-mono tracking-wide leading-tight drop-shadow truncate">
                                              "{announcerCommentary}"
                                          </div>
                                      </div>
                                  </div>
                              )}

                              {/* Line of Scrimmage (Blue) & First Down Line (Yellow) */}
                              {isFootball && phase === 'GAME_ACTIVE' && (
                                  <>
                                      <div className="absolute h-full w-1.5 bg-blue-500 opacity-80 z-20 shadow-[0_0_10px_#3b82f6]" style={{ left: `${Math.max(10, Math.min(90, ballOn))}%` }}></div>
                                      <div className="absolute h-full w-1.5 bg-yellow-400 opacity-90 z-20 shadow-[0_0_10px_#eab308]" style={{ left: `${Math.max(10, Math.min(90, ballOn + (possession==='HOME'?yardsToGo:-yardsToGo)))}%` }}></div>
                                  </>
                              )}

                              {/* TACKLE IMPACT POPUP / SACK SHOCKWAVE */}
                              {tackleImpact?.active && (
                                  <div 
                                      className="absolute z-50 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-bounce"
                                      style={{ left: `${tackleImpact.x}%`, top: `${tackleImpact.y}%` }}
                                  >
                                      <div className="bg-red-600 text-white font-black text-sm px-3 py-1 rounded-full border-2 border-yellow-300 shadow-[0_0_20px_rgba(239,68,68,0.9)]">
                                          {tackleImpact.text}
                                      </div>
                                  </div>
                              )}

                              {/* TOUCHDOWN FULL STADIUM OVERLAY CELEBRATION */}
                              {touchdownCelebration && (
                                  <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center bg-black/40 backdrop-blur-[1px]">
                                      <div className="text-center animate-bounce-in">
                                          <div className="text-5xl sm:text-6xl font-black text-yellow-400 italic tracking-tighter drop-shadow-[0_0_30px_rgba(234,179,8,1)] animate-pulse">
                                              TOUCHDOWN!
                                          </div>
                                          <div className="text-lg sm:text-xl text-white font-pixel uppercase tracking-widest mt-2 drop-shadow-md">
                                              🙌 SIX POINTS ON THE BOARD 🙌
                                          </div>
                                      </div>
                                  </div>
                              )}

                              {/* ================= CHEERLEADERS (Dynamic Routines, Kicks, Megaphones, Signs) ================= */}
                              {isGame && phase === 'GAME_ACTIVE' && (
                                  <>
                                      {/* Top Sideline: Away Cheer Squad */}
                                      {[1, 2, 3, 4, 5, 6].map(i => (
                                          <div key={`cheer-top-${i}`} className="absolute top-2 z-30 pointer-events-none" style={{ left: `${16 + i * 11}%` }}>
                                              <Cheerleader 
                                                  color={opponentData.identity.primaryColor} 
                                                  skirtColor={opponentData.identity.secondaryColor} 
                                                  isAlternate={true} 
                                                  id={i} 
                                                  routineIndex={cheerRoutineIndex}
                                                  momentum={100 - momentum}
                                                  isHomeTeam={false}
                                              />
                                          </div>
                                      ))}
                                      {/* Bottom Sideline: Home Cheer Squad */}
                                      {[1, 2, 3, 4, 5, 6].map(i => (
                                          <div key={`cheer-bot-${i}`} className="absolute bottom-2 z-30 pointer-events-none" style={{ left: `${16 + i * 11}%` }}>
                                              <Cheerleader 
                                                  color={gameState.identity.primaryColor} 
                                                  skirtColor={gameState.identity.secondaryColor} 
                                                  isAlternate={false} 
                                                  id={i} 
                                                  routineIndex={cheerRoutineIndex}
                                                  momentum={momentum}
                                                  isHomeTeam={true}
                                              />
                                          </div>
                                      ))}
                                  </>
                              )}

                              {/* ================= FOOTBALL PLAYERS (Authentic 16-Bit Gridiron Sprites) ================= */}
                              {isGame && phase !== 'HALFTIME_SHOW' && phase !== 'BATTLE_ACTIVE' && standBattleState === 'NONE' && phase !== 'MARCH_IN' && phase !== 'MARCH_OUT' && players.map(p => (
                                  <div 
                                      key={p.id} 
                                      className="absolute transition-all ease-in-out pointer-events-none" 
                                      style={{ 
                                          left: `${p.x}%`, 
                                          top: `${p.y}%`, 
                                          transitionDuration: `${1800/simSpeed}ms`,
                                          zIndex: p.possession ? 40 : 25 
                                      }}
                                  >
                                      <GamePlayer 
                                         id={p.id}
                                         color={p.team === 'HOME' ? gameState.identity.primaryColor : opponentData.identity.primaryColor} 
                                         team={p.team} 
                                         possession={p.possession} 
                                         isBasketball={isBasketball}
                                         isAlternate={p.team === 'AWAY'}
                                         isTouchdown={touchdownCelebration}
                                      />
                                  </div>
                              ))}

                              {/* HALFTIME SHOW VISUALIZATION */}
                              {phase === 'HALFTIME_SHOW' && !isWatchingOpponent && hasFieldShow && (
                                  <div className="absolute inset-0 z-30 pointer-events-none">
                                      <div className="absolute top-4 right-4 bg-black/80 p-2 text-white text-xs border border-white">
                                          DRILL SET: {activeDrill.frames[drillFrameIndex]?.name || `Set ${drillFrameIndex + 1}`}
                                      </div>
                                      <div className="relative w-full h-full flex items-center justify-center">
                                          <div className="relative" style={{ width: '500px', height: '500px' }}>
                                              {activeDrill.frames[drillFrameIndex].points.map((p, i) => {
                                                  const member = activeMembers.find(m => m.id === p.memberId);
                                                  const left = (p.x / (GRID_SIZE - 1)) * 100;
                                                  const top = (p.y / (GRID_SIZE - 1)) * 100;
                                                  
                                                  return (
                                                      <div 
                                                          key={p.id}
                                                          className="absolute transition-all duration-[3000ms] ease-in-out"
                                                          style={{ 
                                                              left: `${left}%`, 
                                                              top: `${top}%`,
                                                              transform: 'translate(-50%, -50%)'
                                                          }}
                                                      >
                                                          <BandMemberVisual 
                                                              instrument={member ? member.instrument : InstrumentType.TRUMPET} 
                                                              uniform={member?.instrument === InstrumentType.MACE ? dmUniform : member?.instrument === InstrumentType.MAJORETTE ? majoretteUniform : member?.instrument === InstrumentType.GUARD ? guardUniform : gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]} 
                                                              appearance={member ? member.appearance : staticFallbackAppearance} 
                                                              scale={0.5} 
                                                              isPlaying={true}
                                                              maceConfig={gameState.instrumentDesigns.mace}
                                                              instrumentConfig={gameState.instrumentDesigns.brass}
                                                          />
                                                      </div>
                                                  );
                                              })}
                                          </div>
                                      </div>
                                  </div>
                              )}

                              {phase === 'HALFTIME_SHOW' && !isWatchingOpponent && !hasFieldShow && (
                                  <div className="absolute inset-0 flex items-center justify-center z-30">
                                      <div className="grid gap-4 animate-pulse scale-75" style={{ gridTemplateColumns: `repeat(10, 1fr)` }}>
                                          {activeMembers.slice(0, 50).map(m => (
                                              <BandMemberVisual 
                                                 key={m.id} 
                                                 instrument={m.instrument} 
                                                 uniform={m.instrument === InstrumentType.MACE ? dmUniform : m.instrument === InstrumentType.MAJORETTE ? majoretteUniform : m.instrument === InstrumentType.GUARD ? guardUniform : gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]} 
                                                 appearance={m.appearance} 
                                                 scale={1.2} 
                                                 maceConfig={gameState.instrumentDesigns.mace}
                                              />
                                          ))}
                                      </div>
                                  </div>
                              )}

                              {isWatchingOpponent && (
                                  <div className="absolute inset-0 z-40 bg-black flex flex-col">
                                      <RhythmGame 
                                          difficulty="medium"
                                          onComplete={() => {}} 
                                          uniform={opponentData.uniform}
                                          tuneType="SHOW"
                                          environment="STADIUM"
                                          logoText={opponentData.identity.schoolName}
                                          gameState={gameState}
                                          musicLibrary={gameState?.musicLibrary}
                                          director={undefined} 
                                          isMarching={true}
                                          members={opponentWatchMembers75}
                                          autoPlay={true}
                                      />
                                      <div className="absolute top-10 left-0 right-0 flex flex-col items-center pointer-events-none z-50">
                                          <h2 className="text-3xl text-white font-pixel mb-4 text-center bg-black/50 px-4 py-2 rounded">OPPONENT PERFORMING...</h2>
                                      </div>
                                      <div className="absolute inset-0 z-[60]"></div>
                                  </div>
                              )}

                              {isCareerMode && isGame && phase === 'GAME_ACTIVE' && careerDirectorTune?.isReady && (
                                  <div className="absolute top-12 left-1/2 -translate-x-1/2 z-40 bg-gradient-to-r from-yellow-500 via-amber-400 to-yellow-500 text-black px-6 py-2 rounded-full border-2 border-white shadow-[0_0_25px_rgba(234,179,8,0.8)] font-black text-xs sm:text-sm animate-bounce flex items-center gap-2 pointer-events-none">
                                      <span>📢</span>
                                      <span>DIRECTOR'S COMMAND: {schoolDirectorName.toUpperCase()} SIGNALS "{careerDirectorTune.track.title.toUpperCase()}"!</span>
                                  </div>
                              )}
                          </div>

                          {/* ========================================================================= */}
                          {/* 3. HOME STANDS IN FRONT (OUR OWN MARCHING BAND)                           */}
                          {/* ========================================================================= */}
                          {isGame && (
                              <div className="w-full bg-gradient-to-t from-[#18181b] via-[#242427] to-[#18181b] border-t-2 border-yellow-500/60 px-2 py-1.5 flex items-center justify-between relative shadow-lg z-20 overflow-hidden flex-shrink-0">
                                  {/* Bleacher Riser Tread Lines */}
                                  <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent_0,transparent_16px,rgba(255,255,255,0.06)_16px,rgba(255,255,255,0.06)_18px)] pointer-events-none"></div>

                                  {/* Left: Home Student & Alumni Fan Crowd */}
                                  <div className="hidden sm:flex items-center gap-2 z-10 pl-2">
                                      <div className="flex flex-col">
                                          <div 
                                              className="px-2.5 py-0.5 rounded-full text-[8px] font-black tracking-widest uppercase border shadow flex items-center gap-1"
                                              style={{ 
                                                  backgroundColor: gameState.identity.primaryColor,
                                                  borderColor: gameState.identity.secondaryColor,
                                                  color: '#ffffff'
                                              }}
                                          >
                                              <span>🎺</span>
                                              <span>HOME BLEACHERS</span>
                                          </div>
                                          <div className="flex gap-1 mt-1">
                                              {[...Array(6)].map((_, i) => (
                                                  <div key={i} className="flex flex-col items-center animate-bounce" style={{ animationDelay: `${i * 0.12}s` }}>
                                                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: gameState.identity.primaryColor }}></div>
                                                      <div className="w-3 h-2 rounded-t-sm" style={{ backgroundColor: gameState.identity.secondaryColor }}></div>
                                                  </div>
                                              ))}
                                          </div>
                                      </div>
                                  </div>

                                  {/* Center: OUR MARCHING BAND IN THE STANDS */}
                                  <div className="flex flex-col items-center flex-grow max-w-4xl z-10 mx-auto px-1">
                                      {/* Our Band Header Tag */}
                                      <div className="flex items-center gap-2 mb-1">
                                          <div 
                                              className="px-3 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black tracking-widest uppercase border flex items-center gap-1.5 shadow-md"
                                              style={{ 
                                                  backgroundColor: gameState.identity.primaryColor,
                                                  borderColor: gameState.identity.secondaryColor,
                                                  color: '#ffffff'
                                              }}
                                          >
                                              <span className="text-yellow-300">★</span>
                                              <span>{gameState.bandName || 'OUR MARCHING BAND'}</span>
                                              <span className="text-[8px] opacity-90 font-mono hidden md:inline">({gameState.identity.mascot.toUpperCase()})</span>
                                          </div>
                                          
                                          {/* Stand Tune / Hype Status */}
                                          {(possession === 'HOME' || momentum > 55 || isPlayingTune) && (
                                              <div className="flex items-center gap-1 bg-gradient-to-r from-red-600 to-amber-500 text-white font-black text-[8px] sm:text-[9px] px-2.5 py-0.5 rounded-full border border-yellow-300 shadow animate-pulse">
                                                  <span>🎵</span>
                                                  <span>{isPlayingTune ? "BLASTING TUNE!" : "HORNS UP & JAMMING!"}</span>
                                              </div>
                                          )}
                                      </div>

                                      {/* Our Band Members Lineup */}
                                      <div className="flex items-end justify-center gap-1 sm:gap-2 overflow-x-auto max-w-full py-0.5">
                                          {homeStandMembers.map((m, idx) => {
                                              const isHomeActive = isPlayingTune || (possession === 'HOME' && isGame) || (phase === 'GAME_ACTIVE' && Math.cos(gameSeconds * 0.2 + idx) > 0);
                                              const memberUniform = m.isDM ? dmUniform : m.instrument === InstrumentType.MAJORETTE ? majoretteUniform : (gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]);
                                              return (
                                                  <div 
                                                      key={m.id} 
                                                      className={`relative flex flex-col items-center transition-transform ${
                                                          isHomeActive ? 'animate-bounce' : ''
                                                      }`}
                                                      style={{ animationDuration: `${0.75 + (idx % 3) * 0.2}s` }}
                                                  >
                                                      {m.isDM && (
                                                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-[7px] font-black px-1 rounded uppercase tracking-tighter shadow">
                                                              DM
                                                          </div>
                                                      )}
                                                      <BandMemberVisual 
                                                          instrument={m.instrument}
                                                          uniform={memberUniform}
                                                          appearance={m.isDM ? gameState.director.appearance : m.appearance}
                                                          inStands={true}
                                                          scale={0.40}
                                                          isPlaying={isHomeActive}
                                                          maceConfig={m.isDM ? gameState.instrumentDesigns.mace : undefined}
                                                          instrumentConfig={[InstrumentType.SNARE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.BASS, InstrumentType.CYMBAL].includes(m.instrument) ? gameState.instrumentDesigns.percussion : gameState.instrumentDesigns.brass}
                                                      />
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  </div>

                                  {/* Right: Quick Action Button to Play Stand Tune */}
                                  <div className="hidden sm:flex items-center gap-2 z-10 pr-2">
                                      <button 
                                          onClick={() => {
                                              if (!isPlayingTune && phase === 'GAME_ACTIVE') {
                                                  startShow();
                                              }
                                          }}
                                          disabled={isPlayingTune || phase !== 'GAME_ACTIVE'}
                                          className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black text-[9px] sm:text-[10px] font-black px-2.5 py-1 rounded-lg border border-white shadow flex items-center gap-1 cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                                      >
                                          <span>🎺</span>
                                          <span>CALL TUNE</span>
                                      </button>
                                  </div>
                              </div>
                          )}
                     </div>
                  )}

                 {isPlayingTune && phase !== 'BATTLE_ACTIVE' && phase !== 'MARCH_IN' && phase !== 'MARCH_OUT' && (
                     <div className="absolute inset-0 z-50 bg-black animate-fade-in">
                        <RhythmGame 
                            difficulty={'medium'} 
                            skill={(gameState as any).stats?.skill || gameState.career?.skill || 50}
                            onComplete={handleRhythmComplete} 
                            uniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]} 
                            dmUniform={dmUniform}
                            majoretteUniform={majoretteUniform}
                            guardUniform={guardUniform}
                            members={activeMembers} 
                            environment={isConcert ? 'CONCERT' : isParade ? 'PARADE' : 'STADIUM'}
                            logoGrid={gameState.identity.bandLogo}
                            logoText={gameState.identity.bandLogoText}
                            inputMode={gameState.settings.inputMode}
                            tuneType={tuneType}
                            activeDrill={tuneType === 'FIELD_SHOW' ? activeDrill : undefined}
                            drillFrameIndex={tuneType === 'FIELD_SHOW' ? drillFrameIndex : undefined}
                            allowedCategories={tuneType === 'FIELD_SHOW' ? ['SHOW'] : ['HYPE', 'CADENCE', 'CALLOUT']}
                            musicLibrary={gameState.musicLibrary}
                            instrumentDesigns={gameState.instrumentDesigns}
                            gameState={gameState}
                            director={gameState.director}
                            isMarching={tuneType === 'FIELD_SHOW' || isParade}
                            forceTrack={activeForcedTrack || undefined}
                         />
                     </div>
                 )}

                 {phase === 'RESULTS' && !isPlayingTune && (() => {
                     const isWin = isGame ? (homeScore > awayScore) : true;
                     const agg = rhythmStatsRef.current;
                     const hasRealStats = agg.runs > 0 && agg.totalNotes > 0;
                     const realAccuracy = hasRealStats ? Math.min(1, agg.hitNotes / agg.totalNotes) : (isWin ? 0.88 : 0.65);
                     const realCrowdEnergy = hasRealStats
                         ? Math.round(agg.crowdEnergySum / agg.runs)
                         : (isWin ? Math.min(100, Math.floor(55 + momentum * 0.45)) : Math.max(25, Math.floor(momentum * 0.5)));
                     const isCareerSoloResult = isCareerMode && Boolean(gameState?.career);
                     const careerSection = isCareerSoloResult && gameState?.career
                         ? getSectionDisplayName(gameState, gameState.career.instrument)
                         : undefined;
                     const evalData = evaluatePerformance({
                         score: isCareerSoloResult && hasRealStats ? agg.score : homeScore,
                         opponentScore: isCareerSoloResult ? 0 : awayScore,
                         opponentName: opponentData.identity.schoolName,
                         crowdEnergy: realCrowdEnergy,
                         accuracy: realAccuracy,
                         totalNotes: hasRealStats ? agg.totalNotes : (playedTracks.length || 1) * 60,
                         hitNotes: hasRealStats ? agg.hitNotes : (isWin ? Math.floor((playedTracks.length || 1) * 52) : Math.floor((playedTracks.length || 1) * 38)),
                         maxCombo: hasRealStats ? agg.maxCombo : (isWin ? 32 : 12),
                         perfectHits: hasRealStats ? agg.perfectHits : undefined,
                         greatHits: hasRealStats ? agg.greatHits : undefined,
                         goodHits: hasRealStats ? agg.goodHits : undefined,
                         missCount: hasRealStats ? agg.missCount : undefined,
                         earlyHits: hasRealStats ? agg.earlyHits : undefined,
                         lateHits: hasRealStats ? agg.lateHits : undefined,
                         crankHits: hasRealStats ? agg.crankHits : (isWin ? 10 : 2),
                         directorName: gameState?.director?.name || 'DR. MARCUS PAYNE',
                         directorTitle: schoolDirectorName ? 'DIRECTOR OF BANDS' : 'HEAD BAND DIRECTOR',
                         trackTitle: playedTracks.length > 0 ? playedTracks.map(t => t.title).join(' / ') : (isGame ? 'HALFTIME FIELD SHOW' : 'GAME DAY PERFORMANCE'),
                         performanceType: isCareerSoloResult
                             ? `${(careerSection || 'SECTION').toUpperCase()} GRADE`
                             : (isBattle ? 'STAND BATTLE' : (isConcert ? 'CONCERT FESTIVAL' : (isParade ? 'PARADE SHOWCASE' : 'GAME DAY CLASSIC'))),
                         isCareerSolo: isCareerSoloResult,
                         playerName: gameState?.career?.playerName,
                         sectionName: careerSection
                     });

                     return (
                         <PerformanceGradeOverview
                             data={evalData}
                             onContinue={() => onEndGame(
                                homeScore > awayScore, 
                                currentEvent.id, 
                                { us: homeScore, them: awayScore },
                                {
                                    type: isGame ? 'HALFTIME' : (isBattle ? 'BATTLE' : 'RHYTHM'),
                                    eventId: currentEvent.id,
                                    trackIds: playedTracks.length > 0 ? playedTracks.map(t => t.id) : (playedTracks[0] ? [playedTracks[0].id] : []),
                                    trackId: playedTracks[0]?.id,
                                    scores: { us: homeScore, them: awayScore },
                                    totalDurationSeconds: playedTracks.length > 0 ? playedTracks.reduce((tot, t) => tot + (t.duration ? (parseInt(t.duration.split(':')[0]) * 60 + parseInt(t.duration.split(':')[1] || '0')) : 120), 0) : (playedTracks[0] ? (playedTracks[0].duration ? (parseInt(playedTracks[0].duration.split(':')[0]) * 60 + parseInt(playedTracks[0].duration.split(':')[1] || '0')) : 240) : (isBattle ? 300 : 600))
                                }
                             )}
                             performanceType={isBattle ? 'STAND BATTLE' : (isConcert ? 'CONCERT' : (isParade ? 'PARADE' : 'GAME DAY'))}
                             schoolColors={{
                                 primary: gameState.identity.primaryColor,
                                 secondary: gameState.identity.secondaryColor
                             }}
                         />
                     );
                 })()}
            </div>

            {/* INTERACTION BAR */}
            <div className="bg-black p-4 h-32 flex gap-4 border-t-4 border-gray-800 z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
                 <div className="flex-grow bg-[#050505] p-3 border-2 border-gray-700 overflow-y-auto text-[11px] text-gray-400 custom-scrollbar font-mono leading-relaxed">
                     {eventLog.map((log, i) => <div key={i} className={i === 0 ? "text-white font-bold" : "opacity-60"}>{`> ${log}`}</div>)}
                 </div>
                 <div className="flex gap-2 w-80 relative">
                     {phase !== 'GAME_ACTIVE' && phase !== 'HALFTIME_SHOW' && phase !== 'RESULTS' && phase !== 'CONCERT_WALK' && phase !== 'BATTLE_ACTIVE' && (
                         <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-30 text-xs font-bold text-red-500 border-2 border-red-500">
                             WAITING...
                         </div>
                     )}
                     
                     <Button 
                        onClick={() => { 
                            if (isCareerMode && isGame && phase === 'GAME_ACTIVE') {
                                if (careerDirectorTune?.isReady) {
                                    startShow(careerDirectorTune.track);
                                } else {
                                    addLog(`Looking up at the podium ladder... waiting for ${schoolDirectorName}'s whistle.`);
                                    triggerDirectorCall("Checking podium ladder for the next tune!");
                                }
                                return;
                            }
                            startShow(); 
                        }} 
                        disabled={isPlayingTune || battlePhase === 'OPPONENT' || isWatchingOpponent || phase === 'BATTLE_ACTIVE'} 
                        className={`h-full flex-grow text-xs sm:text-sm border-2 ${
                            isCareerMode && isGame && phase === 'GAME_ACTIVE' && careerDirectorTune?.isReady
                                ? 'bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black border-white animate-pulse font-black shadow-[0_0_15px_rgba(234,179,8,0.7)]'
                                : isGame && phase !== 'HALFTIME_SHOW' 
                                    ? 'bg-blue-900 border-blue-500 hover:bg-blue-800' 
                                    : 'bg-red-700 border-red-500 hover:bg-red-600'
                        }`}
                     >
                         {isBattle ? "START BATTLE" 
                          : isGame ? (
                              phase === 'HALFTIME_SHOW' 
                                  ? (isWatchingOpponent ? "WATCHING..." : (isCareerMode ? `🚩 ${schoolDirectorName.toUpperCase()}: FIELD SHOW` : "PERFORM FIELD SHOW")) 
                                  : (isCareerMode 
                                      ? (careerDirectorTune?.isReady 
                                          ? `🎺 PLAY "${careerDirectorTune.track.title.toUpperCase()}" (DIRECTOR'S CUE)` 
                                          : `⏳ AWAITING ${schoolDirectorName.toUpperCase()}'S CUE...`) 
                                      : "PLAY STAND TUNE")
                            ) 
                          : "PERFORM SHOW"}
                     </Button>
                     {isGame && (
                         <div className="flex flex-col gap-1 flex-1">
                            <div className="flex gap-1">
                                <Button onClick={() => { soundManager.playDefenseChant(); setMomentum(m => Math.min(100, m + 5)); addLog("DEFENSE! DEFENSE!"); }} className="flex-1 text-[9px] bg-blue-900 border-blue-500 px-1" disabled={phase === 'HALFTIME_SHOW' || phase === 'BATTLE_ACTIVE'}>DEFENSE</Button>
                                <Button onClick={() => setSimSpeed(s => s === 1 ? 2 : 1)} className={`w-8 text-[10px] border px-0 ${simSpeed === 2 ? 'bg-green-500 text-black border-white' : 'bg-gray-700 border-gray-500'}`} disabled={phase !== 'GAME_ACTIVE'}>{simSpeed}x</Button>
                            </div>
                            <Button onClick={triggerHypeSong} className="flex-1 text-[10px] bg-yellow-600 border-yellow-400" disabled={phase === 'HALFTIME_SHOW' || phase === 'BATTLE_ACTIVE'}>CHANT / HYPE</Button>
                            <Button onClick={handlePlayerCallout} className="flex-1 text-[10px] bg-red-800 border-red-600 hover:bg-red-700" disabled={phase === 'HALFTIME_SHOW' || standBattleState !== 'NONE' || phase === 'BATTLE_ACTIVE'}>CALLOUT!</Button>
                         </div>
                     )}
                 </div>
                 {gameState.settings.difficulty === 'HACKER' && (
                     <button 
                         onClick={() => setShowHackerMenu(true)}
                         className="bg-green-900 border-2 border-green-500 p-2 text-green-400 shadow-lg hover:bg-green-800 font-mono animate-pulse w-24 flex items-center justify-center text-xs"
                     >
                         👾 HACKER
                     </button>
                 )}
            </div>

            {/* CALLOUT ARSENAL MODAL */}
            {isCalloutModalOpen && (
                <div className="absolute inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                    <div className="bg-gray-950 border-4 border-red-600 max-w-2xl w-full rounded-2xl shadow-[0_0_60px_rgba(220,38,38,0.5)] overflow-hidden flex flex-col max-h-[640px]">
                        <div className="bg-gradient-to-r from-red-950 via-red-900 to-black p-4 border-b-2 border-red-700 flex justify-between items-center">
                            <div>
                                <div className="inline-block bg-yellow-400 text-black px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider mb-1">
                                    BAND WEAPONS & SECTION CHOPS
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider flex items-center gap-2">
                                    <span>📢</span> CHOOSE YOUR CALLOUT WEAPON
                                </h2>
                            </div>
                            <button 
                                onClick={() => setIsCalloutModalOpen(false)}
                                className="text-gray-400 hover:text-white bg-black/50 hover:bg-black w-8 h-8 rounded-full border border-gray-700 flex items-center justify-center font-bold text-lg cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-grow">
                            <p className="text-xs text-gray-400 mb-2 font-mono">
                                Unleash a section feature to boost stadium momentum or issue a challenge to {opponentData.identity.schoolName}:
                            </p>

                            {CALLOUT_OPTIONS.map((callout) => (
                                <div 
                                    key={callout.id}
                                    className="bg-gray-900/90 border-2 border-gray-700 hover:border-red-500 rounded-xl p-3 sm:p-4 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 group"
                                >
                                    <div className="flex items-start gap-3 flex-1">
                                        <div className="text-3xl p-2 bg-black rounded-lg border border-gray-800 group-hover:scale-110 transition-transform">
                                            {callout.icon}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                                                <span className="font-black text-white text-sm sm:text-base uppercase tracking-wide">
                                                    {callout.title}
                                                </span>
                                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${callout.badgeColor}`}>
                                                    {callout.typeBadge}
                                                </span>
                                                <span className="text-[10px] font-mono text-green-400 font-bold">
                                                    +{callout.hypeBonus} MOMENTUM
                                                </span>
                                            </div>
                                            <p className="text-xs text-gray-400 leading-snug">
                                                {callout.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 w-full sm:w-auto mt-2 sm:mt-0">
                                        <button
                                            type="button"
                                            onClick={() => executeCallout(callout, false)}
                                            className="flex-1 sm:flex-none px-3 py-2 bg-yellow-500 hover:bg-yellow-400 text-black font-black text-xs uppercase tracking-wider rounded-lg shadow cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5"
                                        >
                                            <span>🔊</span> BLAST
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => executeCallout(callout, true)}
                                            className="flex-1 sm:flex-none px-3 py-2 bg-red-700 hover:bg-red-600 text-white font-black text-xs uppercase tracking-wider rounded-lg border border-red-500 shadow cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5"
                                            title="Blast callout and issue Stand Battle challenge"
                                        >
                                            <span>⚔️</span> CHALLENGE
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="bg-black/90 p-3 px-6 border-t border-gray-800 flex justify-between items-center text-[11px] text-gray-500 font-mono">
                            <span>Tip: Callouts tilt stadium crowd energy in your favor.</span>
                            <button
                                onClick={() => setIsCalloutModalOpen(false)}
                                className="text-gray-400 hover:text-white uppercase font-bold"
                            >
                                CLOSE
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showHackerMenu && (
                <HackerMenu gameState={gameState} setGameState={setGameState} onClose={() => setShowHackerMenu(false)} />
            )}
        </div>
    );
};
