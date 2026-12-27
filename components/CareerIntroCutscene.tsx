import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Appearance, CareerState, GameState, InstrumentType, Uniform, CampusLocationId } from '../types';
import { DEFAULT_UNIFORMS, getSectionDisplayName } from '../constants';
import { BandMemberVisual } from './BandMemberVisual';
import { soundManager } from '../services/soundManager';

export type CareerStartTab = 'DORM' | 'MAP' | 'PRACTICE' | 'SECTION';

export interface CareerIntroResult {
    updates: Partial<CareerState>;
    destinationTab: CareerStartTab;
    destinationLocation: CampusLocationId;
    summaryText: string;
}

export interface CareerIntroRewards {
    skill?: number;
    xp?: number;
    wallet?: number;
    energy?: number;
    academics?: number;
    directorTrust?: number;
    sectionHype?: number;
}

interface CareerIntroCutsceneProps {
    gameState?: GameState;
    career: CareerState;
    mode?: 'FULL_INTRO' | 'POST_SCHOOL_INTRO' | 'FAMILY_ASK' | 'BAND_CAMP_ONLY';
    careerPath?: 'HS' | 'COLLEGE';
    onFamilyAskComplete?: (earned: Required<CareerIntroRewards>) => void;
    onComplete: (result: CareerIntroResult) => void;
}

type ChapterId = 'HOME' | 'MOVE_IN' | 'BAND_CAMP' | 'SEND_OFF';

type DeltaRewards = CareerIntroRewards;

interface ChoiceOption {
    id: string;
    label: string;
    subtext: string;
    icon: string;
    replySpeaker: string;
    replyLine: string;
    rewards: DeltaRewards;
}

interface SceneStep {
    id: string;
    chapter: ChapterId;
    speaker: string;
    role: string;
    text: string;
    activeActor: 'PLAYER' | 'MOM' | 'DAD' | 'SISTER' | 'NANA' | 'JAY' | 'MIKE' | 'DIRECTOR' | 'FAMILY';
    banner?: string;
    rewards?: DeltaRewards;
    choices?: ChoiceOption[];
    isDrill?: boolean;
    isDestinationPicker?: boolean;
}

const outfitToUniform = (
    outfit: CareerState['casualOutfit'] | undefined,
    fallbackColor: string,
    secondaryColor: string,
    id: string
): Uniform => {
    const topColor = outfit?.topColor || fallbackColor;
    const pantsColor = outfit?.bottomColor || '#1e293b';
    const accent = outfit?.accentColor || outfit?.secondaryColor || secondaryColor;
    let jacketStyle: Uniform['jacketStyle'] = 'tshirt';
    if (outfit?.topId === 'top_hoodie') jacketStyle = 'hoodie';
    else if (outfit?.topId === 'top_varsity') jacketStyle = 'varsity';
    else if (outfit?.topId === 'top_suit') jacketStyle = 'suit';
    else if (outfit?.topId === 'top_windbreaker') jacketStyle = 'windbreaker';
    else if (outfit?.topId === 'top_polo') jacketStyle = 'polo';
    else if (outfit?.topId === 'top_hbcu') jacketStyle = 'hbcu_heritage';
    else if (outfit?.topId?.startsWith('top_greek_')) jacketStyle = 'frat_jacket';

    let hatStyle: Uniform['hatStyle'] = 'none';
    if (outfit?.hatId === 'hat_cap') hatStyle = 'cap';
    else if (outfit?.hatId === 'hat_beanie') hatStyle = 'beret';
    else if (outfit?.hatId === 'hat_bucket') hatStyle = 'bucket';
    else if (outfit?.hatId === 'hat_fedora') hatStyle = 'fedora';

    return {
        id,
        name: id,
        jacketColor: topColor,
        pantsColor,
        hatColor: outfit?.hatColor || topColor,
        plumeColor: 'transparent',
        accentColor: accent,
        hatStyle,
        jacketStyle,
        pantsStyle: outfit?.bottomId === 'bot_shorts' ? 'shorts' : outfit?.bottomId === 'bot_slacks' ? 'slacks' : 'regular',
    };
};

const formatRewards = (r: DeltaRewards): string => {
    const parts: string[] = [];
    if (r.skill) parts.push(`${r.skill > 0 ? '+' : ''}${r.skill} Skill`);
    if (r.xp) parts.push(`+${r.xp} XP`);
    if (r.wallet) parts.push(`+$${r.wallet}`);
    if (r.directorTrust) parts.push(`${r.directorTrust > 0 ? '+' : ''}${r.directorTrust} Trust`);
    if (r.sectionHype) parts.push(`+${r.sectionHype} Hype`);
    if (r.academics) parts.push(`+${r.academics} GPA`);
    if (r.energy) parts.push(`${r.energy > 0 ? '+' : ''}${r.energy} Energy`);
    return parts.join(' • ');
};

export const CareerIntroCutscene: React.FC<CareerIntroCutsceneProps> = ({
    gameState,
    career,
    mode = 'FULL_INTRO',
    careerPath = 'COLLEGE',
    onFamilyAskComplete,
    onComplete,
}) => {
    const isFamilyAsk = mode === 'FAMILY_ASK';
    const schoolWord = careerPath === 'HS' ? 'high school' : 'college';
    const schoolWordTitle = careerPath === 'HS' ? 'High School' : 'College';
    const schoolName = gameState?.identity?.schoolName || (isFamilyAsk ? schoolWord : 'Campus');
    const bandName = gameState?.bandName || `${schoolName} Band`;
    const directorName = gameState?.director?.name || gameState?.identity?.directorName || 'Dr. Taylor';
    const primaryColor = gameState?.identity?.primaryColor || '#1e3a8a';
    const secondaryColor = gameState?.identity?.secondaryColor || '#f59e0b';
    const sectionName = gameState ? getSectionDisplayName(gameState, career.instrument) : `${career.instrument} Section`;
    const playerName = career.playerName || 'Rookie';
    const instrumentLabel = career.instrument;

    // Family & cast appearances anchored to the player's appearance so they feel like family
    const castAppearances = useMemo(() => {
        const baseSkin = career.playerAppearance?.skinColor || '#8d5524';
        const baseHair = career.playerAppearance?.hairColor || '#1a110b';
        const playerApp: Appearance = {
            ...career.playerAppearance,
            skinColor: baseSkin,
            hairColor: baseHair,
        };
        const momApp: Appearance = {
            skinColor: baseSkin,
            hairColor: baseHair,
            hairStyle: 2,
            bodyType: 'average',
            accessoryId: 0,
            height: 0.96,
        };
        const dadApp: Appearance = {
            skinColor: baseSkin,
            hairColor: baseHair,
            hairStyle: 1,
            bodyType: 'heavy',
            accessoryId: 1,
            height: 1.07,
        };
        const sisterApp: Appearance = {
            skinColor: baseSkin,
            hairColor: baseHair,
            hairStyle: 3,
            bodyType: 'slim',
            accessoryId: 0,
            height: 0.86,
        };
        const nanaApp: Appearance = {
            skinColor: baseSkin,
            hairColor: '#cbd5e1',
            hairStyle: 2,
            bodyType: 'average',
            accessoryId: 1,
            height: 0.92,
        };
        const jayApp: Appearance = {
            skinColor: '#a66a38',
            hairColor: '#1a110b',
            hairStyle: 4,
            bodyType: 'slim',
            accessoryId: 0,
            height: 1.0,
        };
        const mikeApp: Appearance = {
            skinColor: '#5c3317',
            hairColor: '#0f0b08',
            hairStyle: 1,
            bodyType: 'average',
            accessoryId: 0,
            height: 1.05,
        };
        const directorApp: Appearance = gameState?.director?.appearance || {
            skinColor: '#5D4037',
            hairColor: '#000000',
            hairStyle: 1,
            bodyType: 'average',
            accessoryId: 1,
            height: 1.05,
        };
        return { playerApp, momApp, dadApp, sisterApp, nanaApp, jayApp, mikeApp, directorApp };
    }, [career.playerAppearance, gameState?.director?.appearance]);

    // Uniforms / outfits for cast
    const uniforms = useMemo(() => {
        const bandUniform = gameState?.uniforms?.[0] || DEFAULT_UNIFORMS[0];
        const playerCasual = outfitToUniform(career.casualOutfit, primaryColor, secondaryColor, 'intro_player_casual');
        const momOutfit: Uniform = {
            id: 'intro_mom', name: 'Mom', jacketColor: '#7c3aed', pantsColor: '#1e293b',
            hatColor: '#7c3aed', plumeColor: 'transparent', accentColor: '#f9a8d4',
            hatStyle: 'none', jacketStyle: 'sweater', pantsStyle: 'slacks',
        };
        const dadOutfit: Uniform = {
            id: 'intro_dad', name: 'Dad', jacketColor: primaryColor, pantsColor: '#334155',
            hatColor: primaryColor, plumeColor: 'transparent', accentColor: secondaryColor,
            hatStyle: 'cap', jacketStyle: 'polo', pantsStyle: 'regular',
        };
        const sisterOutfit: Uniform = {
            id: 'intro_sister', name: 'Maya', jacketColor: '#ec4899', pantsColor: '#1e3a8a',
            hatColor: '#ec4899', plumeColor: 'transparent', accentColor: '#fde047',
            hatStyle: 'none', jacketStyle: 'hoodie', pantsStyle: 'regular',
        };
        const nanaOutfit: Uniform = {
            id: 'intro_nana', name: 'Nana', jacketColor: '#0f766e', pantsColor: '#1f2937',
            hatColor: '#0f766e', plumeColor: 'transparent', accentColor: '#fde68a',
            hatStyle: 'none', jacketStyle: 'sweater', pantsStyle: 'slacks',
        };
        const jayOutfit: Uniform = {
            id: 'intro_jay', name: 'Jay', jacketColor: secondaryColor, pantsColor: '#0f172a',
            hatColor: primaryColor, plumeColor: 'transparent', accentColor: '#ffffff',
            hatStyle: 'cap', jacketStyle: 'hoodie', pantsStyle: 'regular',
        };
        const directorOutfit: Uniform = {
            id: 'intro_dir', name: 'Director', jacketColor: primaryColor, pantsColor: '#0f172a',
            hatColor: primaryColor, plumeColor: 'transparent', accentColor: secondaryColor,
            hatStyle: 'fedora', jacketStyle: 'suit', pantsStyle: 'slacks',
        };
        return { bandUniform, playerCasual, momOutfit, dadOutfit, sisterOutfit, nanaOutfit, jayOutfit, directorOutfit };
    }, [gameState?.uniforms, career.casualOutfit, primaryColor, secondaryColor]);

    // Build all story steps
    const steps: SceneStep[] = useMemo(() => {
        const homeSteps: SceneStep[] = [
            {
                id: 'home_1',
                chapter: 'HOME',
                speaker: 'Narrator',
                role: 'Move-In Morning • 7:15 AM',
                text: `The trunk is packed tight with suitcases, snacks, extra socks, and your polished ${instrumentLabel} case. Your whole family came outside on the porch to send you off to ${isFamilyAsk ? schoolWord : schoolName}!`,
                activeActor: 'FAMILY',
                banner: 'PACKING UP AT HOME',
            },
            {
                id: 'home_2',
                chapter: 'HOME',
                speaker: 'Mom',
                role: 'Proud Mom',
                text: `"${playerName}, baby, wait — do you have your charger, your shower shoes, and that Tupperware of leftovers? Promise me you'll eat real food and call me every Sunday!"`,
                activeActor: 'MOM',
            },
            {
                id: 'home_3',
                chapter: 'HOME',
                speaker: 'Dad',
                role: 'Band Dad',
                text: `"I loaded two cases of water and a spare towel into the backseat. Remember what I taught you — keep your shoulders back, respect your section leader, and let that ${instrumentLabel} talk!"`,
                activeActor: 'DAD',
            },
            {
                id: 'home_4',
                chapter: 'HOME',
                speaker: 'Maya',
                role: 'Little Sister',
                text: `"So now that you're leaving for ${isFamilyAsk ? schoolWord : schoolName}... I officially get your room and your big mirror, right? Also send me clips when y'all pack out the stadium!"`,
                activeActor: 'SISTER',
            },
            {
                id: 'home_5',
                chapter: 'HOME',
                speaker: 'Nana',
                role: 'Grandma',
                text: `"Come here and give Nana a hug. Here's a little folded bill for snacks and laundry — don't let nobody take your spot on that yard!"`,
                activeActor: 'NANA',
                rewards: { wallet: 40 },
            },
            {
                id: 'home_choice',
                chapter: 'HOME',
                speaker: 'Whole Family',
                role: 'Front Porch Send-Off',
                text: `"Alright, ${playerName} — car's warmed up! What do you say before we hit the road?"`,
                activeActor: 'FAMILY',
                choices: [
                    {
                        id: 'hug',
                        label: 'Group hug! I’m gonna make y’all proud.',
                        subtext: '+15 Energy • +10 Hype • +25 XP',
                        icon: '🤗',
                        replySpeaker: 'Mom & Dad',
                        replyLine: `"Aww, bring it in everybody! We'll be in the front row screaming your name every weekend!"`,
                        rewards: { energy: 15, sectionHype: 10, xp: 25 },
                    },
                    {
                        id: 'lock_in',
                        label: 'I’m locked in — I’m coming for 1st Chair.',
                        subtext: '+4 Skill • +6 Trust • +25 XP',
                        icon: '🔥',
                        replySpeaker: 'Dad',
                        replyLine: `"THAT'S my kid right there! Go earn that spot and handle your grades too!"`,
                        rewards: { skill: 4, directorTrust: 6, xp: 25 },
                    },
                    {
                        id: 'maya_joke',
                        label: 'Maya, touch my room and you’re grounded!',
                        subtext: '+$25 Cash • +5 Energy • +25 XP',
                        icon: '😂',
                        replySpeaker: 'Nana',
                        replyLine: `"Ha! Leave your brother/sister's posters alone, Maya — here's an extra $25 for the laugh, ${playerName}!"`,
                        rewards: { wallet: 25, energy: 5, xp: 25 },
                    },
                ],
            },
        ];

        const moveInSteps: SceneStep[] = [
            {
                id: 'move_1',
                chapter: 'MOVE_IN',
                speaker: 'Narrator',
                role: `${schoolName} • Move-In Day`,
                text: `You roll onto campus and hear bass drums echoing off the brick buildings. Welcome home — this is ${bandName} territory!`,
                activeActor: 'FAMILY',
                banner: 'ARRIVING ON CAMPUS',
            },
            {
                id: 'move_2',
                chapter: 'MOVE_IN',
                speaker: 'Dad',
                role: 'Exhausted Mover',
                text: `"Why is your room up four flights of stairs with ZERO elevators?! Consider carrying that storage tub your first Band Camp workout!"`,
                activeActor: 'DAD',
            },
            {
                id: 'move_3',
                chapter: 'MOVE_IN',
                speaker: 'Mom',
                role: 'Room Decorator',
                text: `"Let me wipe this desk down real quick and hang up your clothes. Look how nice this place looks already — we're so proud of you, baby."`,
                activeActor: 'MOM',
            },
            {
                id: 'move_4',
                chapter: 'MOVE_IN',
                speaker: 'Jay',
                role: `Your Roommate • ${sectionName}`,
                text: `"Yo! You must be ${playerName}! I'm Jay, we're in the same section. Drop your bags fast — ${directorName} blows the first Band Camp whistle at dawn!"`,
                activeActor: 'JAY',
            },
            {
                id: 'move_choice',
                chapter: 'MOVE_IN',
                speaker: 'Mom',
                role: 'Unpacking Your Room',
                text: `"We've got time for ONE thing before we walk you over to Band Camp check-in. What are you setting up first?"`,
                activeActor: 'PLAYER',
                choices: [
                    {
                        id: 'polish_horn',
                        label: `Polish my ${instrumentLabel} & prep uniform`,
                        subtext: '+4 Skill • +5 Trust',
                        icon: '✨',
                        replySpeaker: 'Jay',
                        replyLine: `"Oh yeah, you came ready to work! ${directorName} is gonna respect that immediately."`,
                        rewards: { skill: 4, directorTrust: 5 },
                    },
                    {
                        id: 'speaker',
                        label: 'Hook up the speaker & meet the hall',
                        subtext: '+12 Hype • +10 Energy',
                        icon: '🔊',
                        replySpeaker: 'Maya',
                        replyLine: `"Okay DJ! Half the hallway already pulled up smiling — you're gonna run this floor!"`,
                        rewards: { sectionHype: 12, energy: 10 },
                    },
                    {
                        id: 'desk_setup',
                        label: 'Organize desk & meal-prep stash',
                        subtext: '+8 Academics • +15 Energy',
                        icon: '📚',
                        replySpeaker: 'Mom',
                        replyLine: `"That's so smart! Keep your GPA high and your snacks stocked and you'll cruise through Week 1."`,
                        rewards: { academics: 8, energy: 15 },
                    },
                ],
            },
            {
                id: 'move_bye',
                chapter: 'MOVE_IN',
                speaker: 'Dad',
                role: 'Heading to Check-In',
                text: `"We're grabbing lunch on campus while you knock out Band Camp check-in — once you wrap up, text us where you wanna go first before we hit the highway!"`,
                activeActor: 'FAMILY',
            },
        ];

        const bandCampSteps: SceneStep[] = [
            {
                id: 'camp_1',
                chapter: 'BAND_CAMP',
                speaker: 'Narrator',
                role: 'Pre-Season Band Camp • 6:00 AM',
                text: `TWEET! TWEET! Morning dew shines on the turf as the entire ${bandName} snaps to attention in rows. Pre-Season Band Camp has officially started!`,
                activeActor: 'DIRECTOR',
                banner: 'PRE-SEASON BAND CAMP',
            },
            {
                id: 'camp_2',
                chapter: 'BAND_CAMP',
                speaker: directorName,
                role: 'Director of Bands',
                text: `"Welcome to ${schoolName}! Talent got your name on my list. Discipline, hustle, and heart keep you on this field. ${playerName}, show me how hungry you are!"`,
                activeActor: 'DIRECTOR',
            },
            {
                id: 'camp_3',
                chapter: 'BAND_CAMP',
                speaker: 'Mike',
                role: `Section Leader • ${sectionName}`,
                text: `"Fall in behind me, rook! Knees high, eyes off the ground, and lock right into my tempo. Nobody misses a count-off in ${sectionName}!"`,
                activeActor: 'MIKE',
            },
            {
                id: 'camp_choice_1',
                chapter: 'BAND_CAMP',
                speaker: directorName,
                role: 'Morning Conditioning',
                text: `"Sun's coming up and we're running one more set of high-step fundamentals! What's your move?"`,
                activeActor: 'DIRECTOR',
                choices: [
                    {
                        id: 'lead_pack',
                        label: 'Sprint to the front & call the count',
                        subtext: '+5 Skill • +10 Trust • -8 Energy',
                        icon: '🏃',
                        replySpeaker: directorName,
                        replyLine: `"I see you, ${playerName}! That's the leadership I want driving ${sectionName} all season!"`,
                        rewards: { skill: 5, directorTrust: 10, energy: -8 },
                    },
                    {
                        id: 'hype_rookies',
                        label: 'Hype up the rookies struggling next to you',
                        subtext: '+12 Hype • +40 XP • -4 Energy',
                        icon: '🙌',
                        replySpeaker: 'Mike',
                        replyLine: `"Respect! Real section chemistry wins battles — the whole line just woke up!"`,
                        rewards: { sectionHype: 12, xp: 40, energy: -4 },
                    },
                    {
                        id: 'clean_form',
                        label: 'Keep textbook posture & save your legs',
                        subtext: '+3 Skill • +5 Energy • +25 XP',
                        icon: '🎯',
                        replySpeaker: 'Jay',
                        replyLine: `"Smooth move — still looking crisp on the last rep while everybody else is gassed!"`,
                        rewards: { skill: 3, energy: 5, xp: 25 },
                    },
                ],
            },
            {
                id: 'camp_drill',
                chapter: 'BAND_CAMP',
                speaker: directorName,
                role: 'Interactive Cadence Check',
                text: `"Stop right there! Let me check your timing, ${playerName}. Hit SNAP! (or press SPACE) when the pulse crosses the golden zone — 4 counts!"`,
                activeActor: 'DIRECTOR',
                banner: 'INTERACTIVE BAND CAMP DRILL',
                isDrill: true,
            },
            {
                id: 'camp_choice_2',
                chapter: 'BAND_CAMP',
                speaker: 'Mike',
                role: 'Stadium Lights • Camp Finale',
                text: `"Last night of Band Camp under the lights! You survived the heat — how are you closing out camp before classes start?"`,
                activeActor: 'MIKE',
                choices: [
                    {
                        id: 'call_cadence',
                        label: 'Step up & call the section cadence',
                        subtext: '+10 Hype • +8 Trust • +40 XP',
                        icon: '🥁',
                        replySpeaker: 'Mike',
                        replyLine: `"OH YEAH! The whole band just turned around clapping — you're built for Friday & Saturday nights!"`,
                        rewards: { sectionHype: 10, directorTrust: 8, xp: 40 },
                    },
                    {
                        id: 'extra_reps',
                        label: 'Run extra chops reps with Mike & Jay',
                        subtext: '+6 Skill • +30 XP',
                        icon: '🎵',
                        replySpeaker: 'Jay',
                        replyLine: `"My hands are tired but we sounded SO clean! 1st Chair competition is gonna be crazy."`,
                        rewards: { skill: 6, xp: 30 },
                    },
                    {
                        id: 'study_drill',
                        label: 'Review halftime drill sheets early',
                        subtext: '+10 Academics • +5 Trust',
                        icon: '📋',
                        replySpeaker: directorName,
                        replyLine: `"Smart player. Knows the music AND the coordinates before Week 1 even drops."`,
                        rewards: { academics: 10, directorTrust: 5 },
                    },
                ],
            },
        ];

        const sendOffSteps: SceneStep[] = [
            {
                id: 'sendoff_1',
                chapter: 'SEND_OFF',
                speaker: 'Mom',
                role: 'Before Heading Home',
                text: `"${playerName}, you crushed Band Camp!! Look at you shining in that ${schoolName} gear. Before your dad pulls the car out — where do you wanna go first?"`,
                activeActor: 'FAMILY',
                banner: 'FAMILY SEND-OFF',
                isDestinationPicker: true,
            },
        ];

        const homeAskSchoolStep: SceneStep = {
            id: 'home_ask_school',
            chapter: 'HOME',
            speaker: 'Mom & Dad',
            role: 'One Big Question',
            text: `"Before we grab the keys and load that last box — tell us! Which ${schoolWord} are you going to?!"`,
            activeActor: 'FAMILY',
            banner: `PICK YOUR ${schoolWordTitle.toUpperCase()}`,
        };

        if (mode === 'BAND_CAMP_ONLY') {
            return bandCampSteps;
        }
        if (mode === 'FAMILY_ASK') {
            return [...homeSteps, homeAskSchoolStep];
        }
        if (mode === 'POST_SCHOOL_INTRO') {
            return [...moveInSteps, ...bandCampSteps, ...sendOffSteps];
        }
        return [...homeSteps, ...moveInSteps, ...bandCampSteps, ...sendOffSteps];
    }, [mode, isFamilyAsk, schoolWord, schoolWordTitle, schoolName, bandName, directorName, sectionName, playerName, instrumentLabel]);

    const [stepIndex, setStepIndex] = useState(0);
    const [earned, setEarned] = useState<Required<DeltaRewards>>({
        skill: 0,
        xp: 0,
        wallet: 0,
        energy: 0,
        academics: 0,
        directorTrust: 0,
        sectionHype: 0,
    });
    const [choiceReply, setChoiceReply] = useState<{ speaker: string; text: string; rewardLabel: string } | null>(null);
    const [claimedStepIds, setClaimedStepIds] = useState<Set<string>>(() => new Set());

    // Interactive Band Camp Timing Drill State
    const [drillStarted, setDrillStarted] = useState(false);
    const [drillRound, setDrillRound] = useState(0); // 0..4
    const [drillScore, setDrillScore] = useState(0);
    const [drillCursor, setDrillCursor] = useState(0); // 0..100
    const [drillFeedback, setDrillFeedback] = useState<string | null>(null);
    const [drillDone, setDrillDone] = useState(false);
    const drillDirRef = useRef<1 | -1>(1);
    const drillCursorRef = useRef(0);
    const drillRafRef = useRef<number | null>(null);
    const drillLastTsRef = useRef<number | null>(null);

    const currentStep = steps[stepIndex];

    const addRewards = (delta: DeltaRewards) => {
        setEarned(prev => ({
            skill: prev.skill + (delta.skill || 0),
            xp: prev.xp + (delta.xp || 0),
            wallet: prev.wallet + (delta.wallet || 0),
            energy: prev.energy + (delta.energy || 0),
            academics: prev.academics + (delta.academics || 0),
            directorTrust: prev.directorTrust + (delta.directorTrust || 0),
            sectionHype: prev.sectionHype + (delta.sectionHype || 0),
        }));
    };

    // Grant automatic step rewards once per step (e.g. Nana's $40)
    useEffect(() => {
        if (!currentStep?.rewards) return;
        if (claimedStepIds.has(currentStep.id)) return;
        addRewards(currentStep.rewards);
        setClaimedStepIds(prev => {
            const next = new Set(prev);
            next.add(currentStep.id);
            return next;
        });
        soundManager.playSuccess();
    }, [currentStep?.id]);

    // Animated cursor for the Band Camp Timing Drill
    useEffect(() => {
        if (!currentStep?.isDrill || !drillStarted || drillDone) {
            if (drillRafRef.current) cancelAnimationFrame(drillRafRef.current);
            drillLastTsRef.current = null;
            return;
        }
        const speed = 78 + drillRound * 10; // slightly faster each count
        const tick = (ts: number) => {
            if (drillLastTsRef.current === null) drillLastTsRef.current = ts;
            const dt = (ts - drillLastTsRef.current) / 1000;
            drillLastTsRef.current = ts;

            let next = drillCursorRef.current + drillDirRef.current * speed * dt;
            if (next >= 100) {
                next = 100;
                drillDirRef.current = -1;
            } else if (next <= 0) {
                next = 0;
                drillDirRef.current = 1;
            }
            drillCursorRef.current = next;
            setDrillCursor(next);
            drillRafRef.current = requestAnimationFrame(tick);
        };
        drillRafRef.current = requestAnimationFrame(tick);
        return () => {
            if (drillRafRef.current) cancelAnimationFrame(drillRafRef.current);
        };
    }, [currentStep?.isDrill, drillStarted, drillDone, drillRound]);

    const handleDrillTap = () => {
        if (!drillStarted || drillDone) return;
        const pos = drillCursorRef.current;
        const dist = Math.abs(pos - 50);
        let hitPoints = 0;
        if (dist <= 11) {
            hitPoints = 1;
            setDrillFeedback('🔥 PERFECT SNAP!');
            soundManager.playOrchestraHit();
        } else if (dist <= 22) {
            hitPoints = 1;
            setDrillFeedback('✨ SOLID COUNT!');
            soundManager.playDrumHit();
        } else {
            hitPoints = 0;
            setDrillFeedback('⚠️ OFF BEAT — STAY LOCKED!');
            soundManager.playClick();
        }

        const nextScore = drillScore + hitPoints;
        const nextRound = drillRound + 1;
        setDrillScore(nextScore);
        setDrillRound(nextRound);

        if (nextRound >= 4) {
            setDrillDone(true);
            setDrillStarted(false);
            const bonus: DeltaRewards =
                nextScore === 4
                    ? { skill: 8, directorTrust: 12, sectionHype: 10, xp: 60 }
                    : nextScore >= 2
                        ? { skill: 5, directorTrust: 7, sectionHype: 6, xp: 40 }
                        : { skill: 2, directorTrust: 2, xp: 20 };
            addRewards(bonus);
            soundManager.playTrophyFanfare();
        }
    };

    // Allow SPACE key during the interactive drill
    useEffect(() => {
        if (!currentStep?.isDrill || !drillStarted || drillDone) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.code === 'Space' && !e.repeat) {
                e.preventDefault();
                handleDrillTap();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [currentStep?.isDrill, drillStarted, drillDone, drillRound, drillScore]);

    const handleSelectChoice = (choice: ChoiceOption) => {
        addRewards(choice.rewards);
        setChoiceReply({
            speaker: choice.replySpeaker,
            text: choice.replyLine,
            rewardLabel: formatRewards(choice.rewards),
        });
        soundManager.playClick();
    };

    const finishCutscene = (destinationTab: CareerStartTab = 'DORM') => {
        if (mode === 'FAMILY_ASK') {
            soundManager.playSuccess();
            onFamilyAskComplete?.(earned);
            return;
        }
        const locationMap: Record<CareerStartTab, CampusLocationId> = {
            DORM: 'DORM',
            MAP: 'STUDENT_UNION',
            PRACTICE: 'BAND_HALL',
            SECTION: 'BAND_HALL',
        };
        const destLoc = locationMap[destinationTab];
        const summaryRewards = formatRewards(earned);
        const newHistoryEntry =
            mode === 'BAND_CAMP_ONLY'
                ? `Completed Pre-Season Band Camp (${drillScore}/4 on the horn-snap drill).`
                : `Moved into ${schoolName} with family & completed Pre-Season Band Camp (${drillScore}/4 drill).`;

        const updates: Partial<CareerState> = {
            hasCompletedOnboarding: true,
            hasCompletedBandCamp: true,
            startingHubTab: destinationTab,
            currentLocation: destLoc,
            skill: Math.max(0, Math.min(100, (career.skill || 0) + earned.skill)),
            xp: (career.xp || 0) + earned.xp,
            wallet: Math.max(0, (career.wallet || 0) + earned.wallet),
            energy: Math.max(25, Math.min(100, (career.energy || 100) + earned.energy)),
            academics: Math.max(0, Math.min(100, (career.academics || 85) + earned.academics)),
            directorTrust: Math.max(0, Math.min(100, (career.directorTrust || 50) + earned.directorTrust)),
            sectionHype: Math.max(0, Math.min(100, (career.sectionHype || 50) + earned.sectionHype)),
            history: [newHistoryEntry, ...(career.history || [])],
        };

        if (earned.wallet > 0) {
            updates.transactions = [
                {
                    id: `tx-family-${Date.now()}`,
                    date: 'Move-In Day',
                    type: 'INCOME',
                    category: 'PERFORMANCE',
                    amount: earned.wallet,
                    description: 'Family Move-In Gift (Nana & Fam)',
                },
                ...(career.transactions || []),
            ];
        }

        soundManager.playSuccess();
        onComplete({
            updates,
            destinationTab,
            destinationLocation: destLoc,
            summaryText: summaryRewards
                ? `Welcome to ${schoolName}! Earned: ${summaryRewards}`
                : `Welcome to ${schoolName}!`,
        });
    };

    const handleNext = () => {
        soundManager.playClick();
        setChoiceReply(null);
        if (stepIndex + 1 < steps.length) {
            setStepIndex(prev => prev + 1);
        } else {
            finishCutscene('DORM');
        }
    };

    // Chapter progress display
    const chapters: { id: ChapterId; label: string; icon: string }[] =
        mode === 'BAND_CAMP_ONLY'
            ? [{ id: 'BAND_CAMP', label: 'Band Camp', icon: '🎺' }]
            : mode === 'FAMILY_ASK'
                ? [{ id: 'HOME', label: 'Leaving Home', icon: '🏡' }]
                : mode === 'POST_SCHOOL_INTRO'
                    ? [
                          { id: 'MOVE_IN', label: 'Move-In', icon: '📦' },
                          { id: 'BAND_CAMP', label: 'Band Camp', icon: '🎺' },
                          { id: 'SEND_OFF', label: 'Campus', icon: '🎓' },
                      ]
                    : [
                          { id: 'HOME', label: 'Home', icon: '🏡' },
                          { id: 'MOVE_IN', label: 'Move-In', icon: '📦' },
                          { id: 'BAND_CAMP', label: 'Band Camp', icon: '🎺' },
                          { id: 'SEND_OFF', label: 'Campus', icon: '🎓' },
                      ];

    // Background styling by chapter
    const getSceneBg = () => {
        switch (currentStep.chapter) {
            case 'HOME':
                return 'from-orange-950 via-amber-900 to-slate-950';
            case 'MOVE_IN':
                return 'from-sky-950 via-slate-900 to-slate-950';
            case 'BAND_CAMP':
                return 'from-emerald-950 via-slate-900 to-amber-950';
            case 'SEND_OFF':
            default:
                return 'from-indigo-950 via-slate-900 to-amber-950';
        }
    };

    const activeActor = currentStep.activeActor;
    const isBandCamp = currentStep.chapter === 'BAND_CAMP';

    const actorClass = (actor: SceneStep['activeActor']) =>
        activeActor === actor || activeActor === 'FAMILY'
            ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(251,191,36,0.55)] z-20'
            : 'scale-90 opacity-60 z-10';

    const rewardSummaryBadge = formatRewards(earned);

    return (
        <div className="fixed inset-0 z-[120] bg-black flex flex-col font-mono text-white overflow-hidden">
            {/* Top Header & Chapter Progress */}
            <div className="bg-slate-950/95 border-b-2 border-yellow-500/60 px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto min-w-0">
                    {chapters.map((ch, idx) => {
                        const isActive = currentStep.chapter === ch.id;
                        const activeChIdx = chapters.findIndex(c => c.id === currentStep.chapter);
                        const isDone = idx < activeChIdx;
                        return (
                            <div
                                key={ch.id}
                                className={`px-2 py-0.5 text-[10px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1 whitespace-nowrap border ${
                                    isActive
                                        ? 'bg-yellow-400 text-black border-white'
                                        : isDone
                                            ? 'bg-emerald-900/70 text-emerald-300 border-emerald-500/50'
                                            : 'bg-slate-900 text-gray-500 border-slate-700'
                                }`}
                            >
                                <span>{ch.icon}</span>
                                <span>{ch.label}</span>
                            </div>
                        );
                    })}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {rewardSummaryBadge && (
                        <span className="hidden md:inline-block text-[10px] font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 px-2 py-0.5">
                            {rewardSummaryBadge}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => finishCutscene('DORM')}
                        className="text-[10px] sm:text-xs font-bold uppercase text-gray-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1 cursor-pointer"
                    >
                        Skip ▸
                    </button>
                </div>
            </div>

            {/* Scene Stage */}
            <div className={`relative flex-1 min-h-0 flex flex-col justify-between bg-gradient-to-b ${getSceneBg()} overflow-hidden`}>
                {/* Environmental Backdrop Accents */}
                <div
                    className="absolute inset-0 opacity-20 pointer-events-none"
                    style={{
                        backgroundImage: isBandCamp
                            ? 'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0, rgba(255,255,255,0.22) 2px, transparent 2px, transparent 70px)'
                            : `radial-gradient(circle at 50% 28%, ${secondaryColor}66 0%, transparent 60%)`,
                    }}
                />
                {isBandCamp && (
                    <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-emerald-900/70 to-transparent pointer-events-none" />
                )}

                {/* Scene Title Pill */}
                <div className="relative z-20 flex flex-col items-center pt-3 sm:pt-5 px-3">
                    {currentStep.banner && (
                        <div
                            className="px-3 py-1 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] border-2 shadow-lg mb-1"
                            style={{ backgroundColor: primaryColor, borderColor: secondaryColor, color: '#fff' }}
                        >
                            {currentStep.banner}
                        </div>
                    )}
                    <div className="text-[11px] sm:text-xs text-gray-300 font-bold uppercase tracking-wider text-center">
                        {currentStep.role}
                    </div>
                </div>

                {/* Cast Lineup Stage */}
                <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center px-2 pb-2 sm:pb-4 overflow-hidden">
                    {currentStep.chapter === 'HOME' || currentStep.chapter === 'SEND_OFF' ? (
                        <div className="flex items-end justify-center gap-0.5 sm:gap-4 max-w-full">
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('NANA')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.nanaOutfit} appearance={castAppearances.nanaApp} scale={0.72} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">NANA</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('MOM')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.momOutfit} appearance={castAppearances.momApp} scale={0.78} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">MOM</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('PLAYER')}`}>
                                <BandMemberVisual
                                    instrument={career.instrument}
                                    showInstrument={currentStep.chapter === 'SEND_OFF'}
                                    uniform={currentStep.chapter === 'SEND_OFF' ? uniforms.bandUniform : uniforms.playerCasual}
                                    appearance={castAppearances.playerApp}
                                    scale={0.86}
                                    isPlaying={currentStep.chapter === 'SEND_OFF'}
                                    bandIdentity={gameState?.identity}
                                />
                                <span className="text-[9px] sm:text-[10px] font-black bg-yellow-400 text-black px-1.5 py-0.5 border border-white mt-0.5">YOU</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('DAD')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.dadOutfit} appearance={castAppearances.dadApp} scale={0.8} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">DAD</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('SISTER')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.sisterOutfit} appearance={castAppearances.sisterApp} scale={0.7} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">MAYA</span>
                            </div>
                        </div>
                    ) : currentStep.chapter === 'MOVE_IN' ? (
                        <div className="flex items-end justify-center gap-1 sm:gap-5 max-w-full">
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('MOM')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.momOutfit} appearance={castAppearances.momApp} scale={0.78} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">MOM</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('DAD')}`}>
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} showInstrument={false} uniform={uniforms.dadOutfit} appearance={castAppearances.dadApp} scale={0.8} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-black/75 px-1.5 py-0.5 border border-white/20 mt-0.5">DAD</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('PLAYER')}`}>
                                <BandMemberVisual instrument={career.instrument} showInstrument={false} uniform={uniforms.playerCasual} appearance={castAppearances.playerApp} scale={0.88} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-yellow-400 text-black px-1.5 py-0.5 border border-white mt-0.5">YOU</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('JAY')}`}>
                                <BandMemberVisual instrument={career.instrument} showInstrument={false} uniform={uniforms.jayOutfit} appearance={castAppearances.jayApp} scale={0.82} isPlaying={false} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-emerald-500 text-black px-1.5 py-0.5 border border-white/40 mt-0.5">JAY</span>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-end justify-center gap-2 sm:gap-7 max-w-full">
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('MIKE')}`}>
                                <BandMemberVisual instrument={career.instrument} uniform={uniforms.bandUniform} appearance={castAppearances.mikeApp} scale={0.86} isPlaying={activeActor === 'MIKE' || drillStarted} bandIdentity={gameState?.identity} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-blue-600 text-white px-1.5 py-0.5 border border-white/30 mt-0.5">MIKE (SL)</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('PLAYER')}`}>
                                <BandMemberVisual instrument={career.instrument} uniform={uniforms.bandUniform} appearance={castAppearances.playerApp} scale={0.94} isPlaying={drillStarted || drillDone} isCranking={drillDone && drillScore >= 3} bandIdentity={gameState?.identity} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-yellow-400 text-black px-1.5 py-0.5 border border-white mt-0.5">YOU</span>
                            </div>
                            <div className={`flex flex-col items-center transition-all duration-300 ${actorClass('DIRECTOR')}`}>
                                <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={uniforms.directorOutfit} appearance={castAppearances.directorApp} scale={0.9} isPlaying={drillStarted} />
                                <span className="text-[9px] sm:text-[10px] font-black bg-amber-600 text-black px-1.5 py-0.5 border border-white/30 mt-0.5">DIRECTOR</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Bottom Dialogue / Interaction Box */}
                <div className="relative z-30 bg-slate-950/95 border-t-4 border-yellow-400 p-3 sm:p-5 max-h-[58vh] overflow-y-auto shrink-0 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
                    <div className="max-w-3xl mx-auto">
                        {/* Speaker Header */}
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                                className="px-2.5 py-0.5 text-[11px] sm:text-xs font-black uppercase tracking-wider border border-white/40"
                                style={{ backgroundColor: choiceReply ? '#10b981' : secondaryColor, color: '#000' }}
                            >
                                {choiceReply ? choiceReply.speaker : currentStep.speaker}
                            </span>
                            {currentStep.rewards && (
                                <span className="text-[11px] font-black text-emerald-400">
                                    {formatRewards(currentStep.rewards)}
                                </span>
                            )}
                            {choiceReply && (
                                <span className="text-[11px] font-black text-emerald-400">
                                    {choiceReply.rewardLabel}
                                </span>
                            )}
                        </div>

                        {/* Dialogue Text */}
                        <p className="text-xs sm:text-base text-gray-100 leading-relaxed mb-3">
                            {choiceReply ? choiceReply.text : currentStep.text}
                        </p>

                        {/* INTERACTIVE: Destination Picker ("Where do you wanna go?") */}
                        {currentStep.isDestinationPicker ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {([
                                    { tab: 'DORM' as CareerStartTab, icon: '🏠', title: 'Dorm Room', desc: 'Unpack the rest, change outfits & relax.' },
                                    { tab: 'MAP' as CareerStartTab, icon: '🗺️', title: 'Campus Map', desc: 'Explore the quad, dining hall & Greek Row.' },
                                    { tab: 'PRACTICE' as CareerStartTab, icon: '🎵', title: 'Practice Pit', desc: 'Keep your Band Camp chops sharp.' },
                                    { tab: 'SECTION' as CareerStartTab, icon: '📈', title: `${sectionName} Crew`, desc: 'Check the chair ladder & link with Mike & Jay.' },
                                ]).map(dest => (
                                    <button
                                        key={dest.tab}
                                        type="button"
                                        onClick={() => finishCutscene(dest.tab)}
                                        className="text-left p-3 bg-slate-900 hover:bg-slate-800 border-2 border-yellow-500/50 hover:border-yellow-400 transition-all flex items-center gap-3 cursor-pointer active:scale-[0.98]"
                                    >
                                        <span className="text-2xl shrink-0">{dest.icon}</span>
                                        <div className="min-w-0">
                                            <div className="text-xs sm:text-sm font-black text-yellow-300 uppercase">{dest.title}</div>
                                            <div className="text-[10px] sm:text-xs text-gray-300 leading-snug">{dest.desc}</div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        ) : currentStep.isDrill ? (
                            /* INTERACTIVE: Band Camp 4-Count Horn-Snap Timing Drill */
                            <div className="bg-slate-900 border-2 border-emerald-500/60 p-3 sm:p-4">
                                <div className="flex items-center justify-between text-[11px] font-black uppercase mb-2">
                                    <span className="text-emerald-300">
                                        {drillDone ? `DRILL COMPLETE: ${drillScore}/4 HITS` : `COUNT ${Math.min(4, drillRound + 1)} OF 4`}
                                    </span>
                                    <span className="text-yellow-300">SCORE: {drillScore}/4</span>
                                </div>

                                {/* Moving Tempo Bar */}
                                <div className="relative h-8 bg-black border-2 border-white/60 overflow-hidden mb-3">
                                    {/* Golden Target Window */}
                                    <div className="absolute top-0 bottom-0 left-[28%] right-[28%] bg-emerald-500/25 border-x border-emerald-400/60" />
                                    <div className="absolute top-0 bottom-0 left-[39%] right-[39%] bg-yellow-400/45 border-x-2 border-yellow-300" />
                                    {/* Beat Cursor */}
                                    <div
                                        className="absolute top-0 bottom-0 w-3 -ml-1.5 bg-white shadow-[0_0_12px_#fff]"
                                        style={{ left: `${drillCursor}%` }}
                                    />
                                </div>

                                {drillFeedback && (
                                    <div className="text-center text-xs sm:text-sm font-black text-yellow-300 mb-2">
                                        {drillFeedback}
                                    </div>
                                )}

                                {!drillStarted && !drillDone && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            soundManager.playWhistle();
                                            setDrillFeedback(null);
                                            setDrillRound(0);
                                            setDrillScore(0);
                                            drillCursorRef.current = 0;
                                            drillDirRef.current = 1;
                                            setDrillStarted(true);
                                        }}
                                        className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm uppercase border-2 border-white cursor-pointer"
                                    >
                                        🎺 Start 4-Count Drill
                                    </button>
                                )}

                                {drillStarted && !drillDone && (
                                    <button
                                        type="button"
                                        onClick={handleDrillTap}
                                        className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-black font-black text-base uppercase border-2 border-white cursor-pointer"
                                    >
                                        ⚡ SNAP! (Tap or Space)
                                    </button>
                                )}

                                {drillDone && (
                                    <div className="space-y-2">
                                        <p className="text-xs text-emerald-300 font-bold text-center">
                                            {drillScore === 4
                                                ? `${directorName}: "PERFECT 4/4! That freshman's got serious chops!"`
                                                : drillScore >= 2
                                                    ? `${directorName}: "Solid ${drillScore}/4! You're already locking into our tempo."`
                                                    : `${directorName}: "Good first rep — keep practicing the count-off and you'll nail it!"`}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={handleNext}
                                            className="w-full py-2.5 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm uppercase border-2 border-white cursor-pointer"
                                        >
                                            Continue Camp ➔
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : currentStep.choices && !choiceReply ? (
                            /* INTERACTIVE: Dialogue Choice Buttons */
                            <div className="grid grid-cols-1 gap-2">
                                {currentStep.choices.map(choice => (
                                    <button
                                        key={choice.id}
                                        type="button"
                                        onClick={() => handleSelectChoice(choice)}
                                        className="text-left p-2.5 sm:p-3 bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 hover:border-yellow-400 transition-all flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99]"
                                    >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <span className="text-lg shrink-0">{choice.icon}</span>
                                            <span className="text-xs sm:text-sm font-bold text-white leading-snug">{choice.label}</span>
                                        </div>
                                        <span className="text-[10px] font-mono text-emerald-300 shrink-0 text-right">{choice.subtext}</span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            /* STANDARD: Continue Button */
                            <div className="flex items-center justify-between gap-3">
                                <div className="text-[10px] text-gray-400 font-mono truncate">
                                    {rewardSummaryBadge || `Step ${stepIndex + 1} / ${steps.length}`}
                                </div>
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="px-6 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs sm:text-sm uppercase border-2 border-white shadow-[3px_3px_0_0_#000] cursor-pointer active:translate-y-0.5 shrink-0"
                                >
                                    {stepIndex + 1 < steps.length
                                        ? 'Next ➔'
                                        : mode === 'FAMILY_ASK'
                                            ? `Pick My ${schoolWordTitle} ➔`
                                            : 'Finish Camp ➔'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
