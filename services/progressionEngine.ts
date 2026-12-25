import { EventType, GamePhase, GameState, Quest, QuestRewardData } from '../types';
import { INITIAL_QUESTS } from '../constants';

export interface EvaluatedQuest extends Quest {
    claimed: boolean;
    canClaim: boolean;
    actionPhase?: GamePhase;
    actionLabel?: string;
}

export interface SponsorContract {
    id: string;
    sponsorName: string;
    title: string;
    description: string;
    current: number;
    target: number;
    completed: boolean;
    claimed: boolean;
    canClaim: boolean;
    rewardSummary: string;
    rewardData: QuestRewardData;
    mode: 'DIRECTOR' | 'CAREER' | 'BOTH';
    badgeIcon: string;
}

export interface DynastyPillar {
    id: string;
    label: string;
    score: number; // 0..100
    detail: string;
}

export interface DynastyTier {
    id: string;
    name: string;
    minScore: number;
    perk: string;
    badge: string;
    color: string;
}

export interface NextMoveSuggestion {
    id: string;
    title: string;
    why: string;
    ctaLabel: string;
    targetPhase?: GamePhase;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface DynastyOverview {
    powerScore: number; // 0..100
    currentTier: DynastyTier;
    nextTier: DynastyTier | null;
    progressToNext: number; // 0..100
    pillars: DynastyPillar[];
    tiers: DynastyTier[];
    nextMoves: NextMoveSuggestion[];
    claimableTotal: number;
    primaryDirective: string;
}

export const DIRECTOR_DYNASTY_TIERS: DynastyTier[] = [
    { id: 'tier_walkon', name: 'Walk-On Program', minScore: 0, perk: 'Building core roster & baseline drill fundamentals', badge: '🥁', color: '#94a3b8' },
    { id: 'tier_contender', name: 'Conference Contender', minScore: 25, perk: 'Stadium crowds & booster grants begin backing your yard', badge: '🎺', color: '#38bdf8' },
    { id: 'tier_headliner', name: 'Classic Headliner', minScore: 50, perk: 'Featured prime-time halftime slots & viral Yard FM buzz', badge: '🔥', color: '#f59e0b' },
    { id: 'tier_dynasty', name: 'National Dynasty', minScore: 72, perk: 'Top-ranked recruiting magnet & championship favorite', badge: '👑', color: '#a855f7' },
    { id: 'tier_immortal', name: 'Hall of Fame Immortal', minScore: 90, perk: 'Permanent museum wing honor & legendary brass legacy', badge: '🏆', color: '#fbbf24' },
];

export const CAREER_LEGACY_TIERS: DynastyTier[] = [
    { id: 'car_walkon', name: 'Freshman Walk-On', minScore: 0, perk: 'Learning pregame fundamentals & section cadence book', badge: '🎒', color: '#94a3b8' },
    { id: 'car_starter', name: 'Verified Yard Starter', minScore: 28, perk: 'Earning Director trust & steady halftime spotlight', badge: '🎵', color: '#38bdf8' },
    { id: 'car_leader', name: 'Section Pacemaker', minScore: 52, perk: 'Setting tempo for the row & dominating 5th Quarter', badge: '⚡', color: '#f59e0b' },
    { id: 'car_captain', name: 'Head Drum Major Tier', minScore: 75, perk: 'Commanding campus respect, GPA honors & mace solos', badge: '🎖️', color: '#a855f7' },
    { id: 'car_legend', name: 'All-American Yard Legend', minScore: 90, perk: 'Immortalized in alumni lore as a collegiate icon', badge: '🏆', color: '#fbbf24' },
];

const QUEST_ACTIONS: Record<string, { phase?: GamePhase; label?: string }> = {
    q1: { phase: GamePhase.HOME, label: 'Schedule' },
    q2: { phase: GamePhase.RECRUITMENT, label: 'Recruit' },
    q3: { phase: GamePhase.HOME, label: 'Perform' },
    q4: { phase: GamePhase.HOME, label: 'Field Show' },
    q5: { phase: GamePhase.MEDIA, label: 'Media' },
    q6: { phase: GamePhase.PRACTICE, label: 'Practice' },
    q7: { phase: GamePhase.EDITOR, label: 'Drill Editor' },
    q8: { phase: GamePhase.VIDEO_APP, label: 'MeTube' },
};

export function evaluateLiveQuests(gameState: GameState): {
    quests: EvaluatedQuest[];
    claimableCount: number;
} {
    const claimedSet = new Set(gameState.claimedQuestIds || []);
    const existingById = new Map((gameState.quests || []).map(q => [q.id, q]));

    const mergedPool: Quest[] = INITIAL_QUESTS.map(base => {
        const saved = existingById.get(base.id);
        return saved
            ? { ...base, ...saved, reward: base.reward, rewardData: saved.rewardData || base.rewardData, description: base.description }
            : { ...base };
    });

    // Include any extra custom/saved quests not in INITIAL_QUESTS
    for (const q of gameState.quests || []) {
        if (!INITIAL_QUESTS.some(b => b.id === q.id)) {
            mergedPool.push(q);
        }
    }

    const completedEvents = (gameState.schedule || []).filter(e => e.completed);
    const wonEvents = completedEvents.filter(e => e.result?.win);
    const nonOgMembers = (gameState.members || []).filter(m => !m.isOG).length;
    const totalMembersAboveStarter = Math.max(0, (gameState.members || []).length - 6);
    const hiredCount = Math.max(nonOgMembers, totalMembersAboveStarter);
    const halftimeShowsFromSchedule = completedEvents.filter(
        e => e.type === EventType.FOOTBALL_GAME || e.type === EventType.HOMECOMING || e.type === EventType.BATTLE
    ).length;
    const maxDrillFrames = Math.max(0, ...(gameState.drills || []).map(d => d.frames?.length || 0));
    const totalPracticeCount =
        (gameState.totalPracticeSessions || 0) +
        (gameState.career?.practiceStats?.totalSessions || 0);
    const hasHighAccuracy =
        (gameState.perfectRhythmSegments || 0) > 0 ||
        Boolean(gameState.achievements?.some(a => a.id === 'a4' && a.unlocked)) ||
        wonEvents.length >= 1 && (completedEvents.some(e => (e.result?.us || 0) >= 85));

    const evaluated: EvaluatedQuest[] = mergedPool
        .filter(q => !q.mode || q.mode === 'BOTH' || q.mode === gameState.mode)
        .map(q => {
            let liveCurrent = q.current || 0;
            switch (q.id) {
                case 'q1':
                    liveCurrent = completedEvents.length;
                    break;
                case 'q2':
                    liveCurrent = hiredCount;
                    break;
                case 'q3':
                    liveCurrent = Math.max(q.completed ? 1 : 0, hasHighAccuracy ? 1 : 0, gameState.perfectRhythmSegments || 0);
                    break;
                case 'q4':
                    liveCurrent = Math.max(gameState.halftimeShowsCompleted || 0, halftimeShowsFromSchedule);
                    break;
                case 'q5':
                    liveCurrent = gameState.fans || 0;
                    break;
                case 'q6':
                    liveCurrent = totalPracticeCount;
                    break;
                case 'q7':
                    liveCurrent = maxDrillFrames;
                    break;
                case 'q8':
                    liveCurrent = (gameState.uploadedVideos || []).length;
                    break;
                case 'q9':
                    liveCurrent = (gameState.career?.rankIndex ?? 0) + 1;
                    break;
                case 'q10':
                    liveCurrent = Math.round(gameState.career?.academics || 0);
                    break;
                default:
                    liveCurrent = q.current || 0;
            }

            const clampedCurrent = Math.min(q.target, Math.max(0, liveCurrent));
            const completed = Boolean(q.completed || clampedCurrent >= q.target);
            const claimed = claimedSet.has(q.id);
            const actionMeta = QUEST_ACTIONS[q.id];

            return {
                ...q,
                current: completed ? q.target : clampedCurrent,
                completed,
                claimed,
                canClaim: completed && !claimed,
                actionPhase: gameState.mode === 'DIRECTOR' ? actionMeta?.phase : undefined,
                actionLabel: gameState.mode === 'DIRECTOR' ? actionMeta?.label : undefined,
            };
        });

    const claimableCount = evaluated.filter(q => q.canClaim).length;
    return { quests: evaluated, claimableCount };
}

export function getSponsorContracts(gameState: GameState): {
    contracts: SponsorContract[];
    claimableCount: number;
} {
    const claimedSet = new Set(gameState.claimedContractIds || []);
    const completedEvents = (gameState.schedule || []).filter(e => e.completed);
    const wins = completedEvents.filter(e => e.result?.win).length;
    const maxDrillFrames = Math.max(0, ...(gameState.drills || []).map(d => d.frames?.length || 0));
    const customGearCount = (gameState.unlockedItems || []).length;
    const careerUnlockedCount = (gameState.career?.unlockedItems || []).length;
    const totalPractice =
        (gameState.totalPracticeSessions || 0) +
        (gameState.career?.practiceStats?.totalSessions || 0);

    const directorContracts: Omit<SponsorContract, 'claimed' | 'canClaim' | 'completed'>[] = [
        {
            id: 'c_stadium_sellout',
            sponsorName: 'Magnolia Sound Audio',
            title: 'Pack the Bowl Guarantee',
            description: 'Grow your program fanbase to 600+ supporters across shows and media.',
            current: Math.min(600, gameState.fans || 0),
            target: 600,
            rewardSummary: '+$1,200 · +8 Rep',
            rewardData: { funds: 1200, rep: 8 },
            mode: 'DIRECTOR',
            badgeIcon: '🏟️',
        },
        {
            id: 'c_win_streak',
            sponsorName: 'Crown Heritage Athletic',
            title: 'Three-Win Showcase Grant',
            description: 'Capture 3 head-to-head victories across Stadium Games or Stand Battles.',
            current: Math.min(3, wins),
            target: 3,
            rewardSummary: '+$1,800 · +150 Fans · +10 Rep',
            rewardData: { funds: 1800, fans: 150, rep: 10 },
            mode: 'DIRECTOR',
            badgeIcon: '⚔️',
        },
        {
            id: 'c_drill_maestro',
            sponsorName: 'Precision Turf Co.',
            title: 'Full Halftime Drill Charter',
            description: 'Choreograph a Drill formation with at least 5 saved field sets.',
            current: Math.min(5, maxDrillFrames),
            target: 5,
            rewardSummary: '+$1,000 · +8 Rep',
            rewardData: { funds: 1000, rep: 8 },
            mode: 'DIRECTOR',
            badgeIcon: '📐',
        },
        {
            id: 'c_drip_endorsement',
            sponsorName: 'Regal Threads Tailoring',
            title: 'Outfit & Decor Endorsement',
            description: 'Unlock 2 items from Booker Store to elevate office and band presentation.',
            current: Math.min(2, customGearCount),
            target: 2,
            rewardSummary: '+$850 · +100 Fans',
            rewardData: { funds: 850, fans: 100 },
            mode: 'DIRECTOR',
            badgeIcon: '🧥',
        },
        {
            id: 'c_season_ironman',
            sponsorName: 'Classic Broadcast Network',
            title: 'Prime-Time Broadcast Bonus',
            description: 'Complete 6 scheduled performances in a season without folding.',
            current: Math.min(6, completedEvents.length),
            target: 6,
            rewardSummary: '+$2,500 · +250 Fans · +15 Rep',
            rewardData: { funds: 2500, fans: 250, rep: 15 },
            mode: 'DIRECTOR',
            badgeIcon: '📺',
        },
    ];

    const careerContracts: Omit<SponsorContract, 'claimed' | 'canClaim' | 'completed'>[] = [
        {
            id: 'cc_deans_honor',
            sponsorName: 'Alumni Scholarship Fund',
            title: 'Academic Excellence Stipend',
            description: 'Maintain 85+ Academics (3.40+ GPA) while keeping up with marching duties.',
            current: Math.min(85, Math.round(gameState.career?.academics || 0)),
            target: 85,
            rewardSummary: '+$250 Wallet · +250 XP',
            rewardData: { wallet: 250, xp: 250, skillPoints: 1 },
            mode: 'CAREER',
            badgeIcon: '🎓',
        },
        {
            id: 'cc_chop_king',
            sponsorName: 'Metro Percussion Works',
            title: 'Woodshead Virtuoso Grant',
            description: 'Complete 5 Practice Pit sessions and build your instrumental chops.',
            current: Math.min(5, totalPractice),
            target: 5,
            rewardSummary: '+$200 Wallet · +2 Skill Pts',
            rewardData: { wallet: 200, skillPoints: 2, xp: 200 },
            mode: 'CAREER',
            badgeIcon: '🥁',
        },
        {
            id: 'cc_campus_icon',
            sponsorName: 'Booker Campus Outfitters',
            title: 'Yard Style Ambassador',
            description: 'Unlock 2 bookstore items and build Director Trust to 75+.',
            current: Math.min(2, careerUnlockedCount),
            target: 2,
            rewardSummary: '+$300 Wallet · +150 XP',
            rewardData: { wallet: 300, xp: 150 },
            mode: 'CAREER',
            badgeIcon: '🛍️',
        },
    ];

    const pool = gameState.mode === 'CAREER' ? careerContracts : directorContracts;
    const contracts: SponsorContract[] = pool.map(c => {
        const completed = c.current >= c.target;
        const claimed = claimedSet.has(c.id);
        return {
            ...c,
            completed,
            claimed,
            canClaim: completed && !claimed,
        };
    });

    return {
        contracts,
        claimableCount: contracts.filter(c => c.canClaim).length,
    };
}

export function getDynastyOverview(gameState: GameState): DynastyOverview {
    const completedEvents = (gameState.schedule || []).filter(e => e.completed);
    const wins = completedEvents.filter(e => e.result?.win).length;
    const { quests, claimableCount: questClaims } = evaluateLiveQuests(gameState);
    const { claimableCount: contractClaims } = getSponsorContracts(gameState);
    const claimableTotal = questClaims + contractClaims;

    if (gameState.mode === 'CAREER' && gameState.career) {
        const c = gameState.career;
        const skillPillar = Math.min(100, Math.round(c.skill || 0));
        const academicPillar = Math.min(100, Math.round(c.academics || 0));
        const rankPillar = Math.min(100, Math.round(((c.rankIndex || 0) + 1) * 16.5));
        const yardPillar = Math.min(100, Math.round(((c.directorTrust || 0) * 0.55) + ((c.sectionHype || 0) * 0.45)));

        const pillars: DynastyPillar[] = [
            { id: 'skill', label: 'Chops & Musicianship', score: skillPillar, detail: `Skill ${c.skill}/100` },
            { id: 'acad', label: 'Classroom Eligibility', score: academicPillar, detail: `${(c.academics / 25).toFixed(2)} GPA` },
            { id: 'rank', label: 'Chair Authority', score: rankPillar, detail: `${c.rank}` },
            { id: 'yard', label: 'Director & Section Trust', score: yardPillar, detail: `Trust ${c.directorTrust}%` },
        ];

        const powerScore = Math.min(100, Math.round((skillPillar * 0.35) + (academicPillar * 0.25) + (rankPillar * 0.2) + (yardPillar * 0.2)));
        let currentTier = CAREER_LEGACY_TIERS[0];
        for (const t of CAREER_LEGACY_TIERS) {
            if (powerScore >= t.minScore) currentTier = t;
        }
        const curIdx = CAREER_LEGACY_TIERS.findIndex(t => t.id === currentTier.id);
        const nextTier = curIdx < CAREER_LEGACY_TIERS.length - 1 ? CAREER_LEGACY_TIERS[curIdx + 1] : null;
        const progressToNext = nextTier
            ? Math.min(100, Math.max(0, Math.round(((powerScore - currentTier.minScore) / (nextTier.minScore - currentTier.minScore)) * 100)))
            : 100;

        const nextMoves: NextMoveSuggestion[] = [];
        if (claimableTotal > 0) {
            nextMoves.push({
                id: 'nm_claim',
                title: `Claim ${claimableTotal} Completed Objective${claimableTotal > 1 ? 's' : ''}`,
                why: 'Instant cash, XP & skill points are waiting in your Objectives log.',
                ctaLabel: 'Open Objectives',
                targetPhase: GamePhase.QUESTS,
                priority: 'HIGH',
            });
        }
        if ((c.academics || 0) < 55) {
            nextMoves.push({
                id: 'nm_gpa',
                title: 'Restore Eligibility Above 2.20 GPA',
                why: 'Low grades risk game-day suspension by the Band Director.',
                ctaLabel: 'Study Hall',
                priority: 'HIGH',
            });
        }
        if ((c.skill || 0) < 80) {
            nextMoves.push({
                id: 'nm_practice',
                title: 'Hit the Practice Pit for Chair Ups',
                why: 'Higher chop ratings unlock P1 Starter, Section Leader & Drum Major duels.',
                ctaLabel: 'Practice Pit',
                priority: 'MEDIUM',
            });
        }
        const nextEv = (gameState.schedule || []).find(e => !e.completed);
        if (nextEv) {
            nextMoves.push({
                id: 'nm_game',
                title: `Suit Up: ${nextEv.name}`,
                why: 'Game days multiply XP, campus clout, and National Poll standings.',
                ctaLabel: 'Gameday',
                priority: 'MEDIUM',
            });
        }

        const primaryDirective = claimableTotal > 0
            ? `${claimableTotal} Objective reward${claimableTotal > 1 ? 's' : ''} ready to claim`
            : nextTier
                ? `Push Power Index to ${nextTier.minScore} to reach ${nextTier.name}`
                : 'Maintain All-American Yard Legend standard';

        return {
            powerScore,
            currentTier,
            nextTier,
            progressToNext,
            pillars,
            tiers: CAREER_LEGACY_TIERS,
            nextMoves: nextMoves.slice(0, 3),
            claimableTotal,
            primaryDirective,
        };
    }

    // DIRECTOR MODE
    const members = gameState.members || [];
    const avgSkill = members.length
        ? members.reduce((sum, m) => sum + ((m.marchSkill + m.playSkill + m.showmanship) / 3), 0) / members.length
        : 50;
    const rosterFactor = Math.min(100, Math.round(avgSkill * 0.75 + Math.min(25, members.length * 1.8)));
    const maxFrames = Math.max(1, ...(gameState.drills || []).map(d => d.frames?.length || 1));
    const prepScore = Math.min(
        100,
        Math.round(
            Math.min(40, maxFrames * 10) +
            Math.min(35, (gameState.totalPracticeSessions || 0) * 12) +
            Math.min(25, ((gameState.musicLibrary || []).filter(t => t.isCustom).length + (gameState.staff || []).length) * 8)
        )
    );
    const cloutScore = Math.min(
        100,
        Math.round(
            Math.min(55, (gameState.fans || 0) / 25) +
            Math.min(25, (gameState.uploadedVideos || []).length * 8) +
            Math.min(20, (gameState.reputation || 0) * 0.25)
        )
    );
    const hardwareScore = Math.min(
        100,
        Math.round(
            Math.min(55, wins * 12) +
            Math.min(25, (gameState.trophies || []).length * 12) +
            Math.min(20, (gameState.reputation || 0) * 0.2)
        )
    );

    const pillars: DynastyPillar[] = [
        { id: 'roster', label: 'Roster & Sound Power', score: rosterFactor, detail: `${members.length} Marchers · Avg ${Math.round(avgSkill)}` },
        { id: 'prep', label: 'Drill & Rehearsal Depth', score: prepScore, detail: `${maxFrames} Drill Sets · ${gameState.totalPracticeSessions || 0} Practices` },
        { id: 'clout', label: 'Yard Reach & Fanbase', score: cloutScore, detail: `${(gameState.fans || 0).toLocaleString()} Fans · ${(gameState.uploadedVideos || []).length} Videos` },
        { id: 'wins', label: 'Wins & Hardware', score: hardwareScore, detail: `${wins} Wins · ${(gameState.trophies || []).length} Trophies` },
    ];

    const powerScore = Math.min(
        100,
        Math.round((rosterFactor * 0.30) + (prepScore * 0.20) + (cloutScore * 0.25) + (hardwareScore * 0.25))
    );

    let currentTier = DIRECTOR_DYNASTY_TIERS[0];
    for (const t of DIRECTOR_DYNASTY_TIERS) {
        if (powerScore >= t.minScore) currentTier = t;
    }
    const curIdx = DIRECTOR_DYNASTY_TIERS.findIndex(t => t.id === currentTier.id);
    const nextTier = curIdx < DIRECTOR_DYNASTY_TIERS.length - 1 ? DIRECTOR_DYNASTY_TIERS[curIdx + 1] : null;
    const progressToNext = nextTier
        ? Math.min(100, Math.max(0, Math.round(((powerScore - currentTier.minScore) / (nextTier.minScore - currentTier.minScore)) * 100)))
        : 100;

    const nextMoves: NextMoveSuggestion[] = [];
    if (claimableTotal > 0) {
        nextMoves.push({
            id: 'dir_claim',
            title: `Claim ${claimableTotal} Ready Payout${claimableTotal > 1 ? 's' : ''}`,
            why: 'Completed quests & sponsor contracts hold instant budget & reputation boosts.',
            ctaLabel: 'Claim Rewards',
            targetPhase: GamePhase.QUESTS,
            priority: 'HIGH',
        });
    }
    const nextEvent = (gameState.schedule || []).sort((a, b) => a.date - b.date).find(e => !e.completed);
    if (nextEvent) {
        nextMoves.push({
            id: 'dir_event',
            title: `Next Show: ${nextEvent.name}`,
            why: 'Winning scheduled games advances season milestones, trophies, and National Poll rank.',
            ctaLabel: 'Open Schedule',
            targetPhase: GamePhase.HOME,
            priority: 'HIGH',
        });
    } else {
        nextMoves.push({
            id: 'dir_board',
            title: 'Attend Year-End Board Meeting',
            why: 'All season shows complete—cash in your program bonus and unlock next year.',
            ctaLabel: 'Board Review',
            targetPhase: GamePhase.SEASON_END,
            priority: 'HIGH',
        });
    }
    if (maxFrames < 3) {
        nextMoves.push({
            id: 'dir_drill',
            title: 'Expand Halftime Drill to 3+ Sets',
            why: 'Adds formation variety on Game Day and completes Blueprint Architect.',
            ctaLabel: 'Drill Editor',
            targetPhase: GamePhase.EDITOR,
            priority: 'MEDIUM',
        });
    }
    if (members.length < 8) {
        nextMoves.push({
            id: 'dir_recruit',
            title: 'Recruit 2+ Section Reinforcements',
            why: 'Larger ensembles produce louder wall-of-sound brass and higher judge scores.',
            ctaLabel: 'Recruiting',
            targetPhase: GamePhase.RECRUITMENT,
            priority: 'MEDIUM',
        });
    }
    if ((gameState.totalPracticeSessions || 0) < 3) {
        nextMoves.push({
            id: 'dir_prac',
            title: 'Run Full Ensemble Practice',
            why: 'Raises march/play skill permanently and charges Woodshedding objective.',
            ctaLabel: 'Practice Room',
            targetPhase: GamePhase.PRACTICE,
            priority: 'LOW',
        });
    }

    const activeUnfinishedQuest = quests.find(q => !q.completed);
    const primaryDirective = claimableTotal > 0
        ? `${claimableTotal} Reward${claimableTotal > 1 ? 's' : ''} ready in Mission Control`
        : activeUnfinishedQuest
            ? `${activeUnfinishedQuest.title} (${activeUnfinishedQuest.current}/${activeUnfinishedQuest.target})`
            : nextTier
                ? `Reach Power ${nextTier.minScore} for ${nextTier.name}`
                : 'Defend Hall of Fame Dynasty crown';

    return {
        powerScore,
        currentTier,
        nextTier,
        progressToNext,
        pillars,
        tiers: DIRECTOR_DYNASTY_TIERS,
        nextMoves: nextMoves.slice(0, 3),
        claimableTotal,
        primaryDirective,
    };
}
