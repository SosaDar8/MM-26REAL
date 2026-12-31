import {
    collection,
    doc,
    getDocFromServer,
    getDocs,
    limit,
    orderBy,
    query,
    setDoc
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { sizzlbrickAccount } from './sizzlbrickAccount';
import { SCHOOLS_DATA } from '../constants';
import {
    CelebrationPayload,
    CrewReaction,
    GameState,
    MediaPost,
    Message,
    NationalPollEntry,
    School
} from '../types';

enum OperationType {
    CREATE = 'create',
    UPDATE = 'update',
    DELETE = 'delete',
    LIST = 'list',
    GET = 'get',
    WRITE = 'write'
}

interface FirestoreErrorInfo {
    error: string;
    operationType: OperationType;
    path: string | null;
    authInfo: {
        userId?: string | null;
        email?: string | null;
        emailVerified?: boolean | null;
        isAnonymous?: boolean | null;
        tenantId?: string | null;
        providerInfo?: {
            providerId?: string | null;
            email?: string | null;
        }[];
    };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
    const errInfo: FirestoreErrorInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
            userId: auth?.currentUser?.uid,
            email: auth?.currentUser?.email,
            emailVerified: auth?.currentUser?.emailVerified,
            isAnonymous: auth?.currentUser?.isAnonymous,
            tenantId: auth?.currentUser?.tenantId,
            providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
                providerId: provider.providerId,
                email: provider.email
            })) || []
        },
        operationType,
        path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
}

let connectionVerified = false;
export async function testFirestoreConnection(): Promise<void> {
    if (connectionVerified || !db) return;
    connectionVerified = true;
    try {
        await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
            console.warn('Firestore appears offline; running local league simulation.');
        }
    }
}

export interface CrewMemberProfile {
    id: string;
    name: string;
    role: string;
    handle: string;
    avatarColor: string;
    catchphrase: string;
}

export const BAND_CREW_ROSTER: CrewMemberProfile[] = [
    {
        id: 'crew_snare',
        name: 'Jalen "Hands" Brooks',
        role: 'Center Snare Captain',
        handle: '@JalenSnare1',
        avatarColor: '#ef4444',
        catchphrase: 'Zero ticks. Let the battery set the stadium temperature.'
    },
    {
        id: 'crew_majorette',
        name: 'Nia Monroe',
        role: 'Head Majorette Captain',
        handle: '@CaptainNia',
        avatarColor: '#ec4899',
        catchphrase: 'Precision choreography + brass firepower equals undefeated.'
    },
    {
        id: 'crew_tuba',
        name: 'Big Reggie Coleman',
        role: 'Sousaphone Section Leader',
        handle: '@SousaEarthquake',
        avatarColor: '#f59e0b',
        catchphrase: 'If you can’t feel the bassline in the press box, we’re turning up!'
    },
    {
        id: 'crew_trumpet',
        name: 'Marcus Sterling',
        role: 'Lead Scream Trumpet',
        handle: '@HighNoteMarc',
        avatarColor: '#3b82f6',
        catchphrase: 'Double-C on cue — tell the rival section to bring earplugs.'
    },
    {
        id: 'crew_alumni',
        name: 'Mrs. Evelyn Holloway',
        role: 'Alumni Association Chair',
        handle: '@ClassOf94Booster',
        avatarColor: '#10b981',
        catchphrase: 'Alumni chapters across the country are watching & writing checks!'
    },
    {
        id: 'crew_reporter',
        name: 'Tasha Bell',
        role: 'Yard Beat Reporter & DJ',
        handle: '@YardReportTasha',
        avatarColor: '#a855f7',
        catchphrase: 'Live scoreboard updates, bracket flips & post-game headlines!'
    }
];

export const calculatePowerScore = (wins: number, losses: number, fans: number, rep: number, trophiesCount: number = 0): number => {
    return Math.round(wins * 260 - losses * 60 + rep * 38 + Math.sqrt(Math.max(0, fans)) * 18 + trophiesCount * 350);
};

export const computePlayerPollEntry = (gameState: GameState): NationalPollEntry => {
    const schedule = gameState.schedule || [];
    const wins = schedule.filter(e => e.completed && e.result?.win).length;
    const losses = schedule.filter(e => e.completed && e.result && !e.result.win).length;
    const trophiesCount = gameState.trophies?.length || 0;
    const isCareer = gameState.mode === 'CAREER' && gameState.career;
    const school = gameState.identity?.schoolName || 'Yard State';
    const bandName = gameState.bandName || gameState.identity?.bandName || `${school} Marching Pride`;
    const careerBonusRep = isCareer ? Math.round((gameState.career!.skill + gameState.career!.directorTrust) / 4) : 0;
    const effectiveRep = Math.min(100, (gameState.reputation || 0) + careerBonusRep);
    const powerScore = Math.max(450, calculatePowerScore(wins, losses, gameState.fans || 0, effectiveRep, trophiesCount));

    return {
        id: 'player_band',
        bandName,
        schoolName: school,
        directorName: isCareer ? `${gameState.career!.playerName} (${gameState.career!.rank})` : (gameState.director?.name || 'Director'),
        mascot: gameState.identity?.mascot || 'Tigers',
        style: gameState.style || 'SHOW',
        primaryColor: gameState.identity?.primaryColor || '#ef4444',
        secondaryColor: gameState.identity?.secondaryColor || '#facc15',
        wins,
        losses,
        fans: gameState.fans || 100,
        reputation: effectiveRep,
        powerScore,
        lastRank: gameState.lastPollRank || 12,
        isPlayer: true,
        trophiesCount,
        latestHeadline: wins > 0
            ? `On a tear (${wins}-${losses}) with ${trophiesCount} trophy case highlight(s)`
            : `Preseason darkhorse preparing for breakout campaign`
    };
};

export const buildInitialNationalPoll = (gameState: GameState): NationalPollEntry[] => {
    const npcSchools: School[] = SCHOOLS_DATA.filter(
        s => s.name.toLowerCase() !== (gameState.identity?.schoolName || '').toLowerCase()
    ).slice(0, 15);

    const npcEntries: NationalPollEntry[] = npcSchools.map((s, idx) => {
        const tier = s.prestige || (4 - Math.floor(idx / 4));
        const wins = Math.max(0, Math.min(8, tier + (idx % 3 === 0 ? 1 : 0)));
        const losses = Math.max(0, 5 - tier - (idx % 2));
        const fans = Math.round((tier * 2400) + (15 - idx) * 650);
        const rep = Math.min(98, 42 + tier * 10 + ((idx * 7) % 11));
        const trophiesCount = tier >= 5 ? 2 : tier >= 4 ? 1 : 0;
        return {
            id: `npc_${s.id}`,
            bandName: s.bandName || `${s.name} Sound`,
            schoolName: s.name,
            directorName: s.directorName || 'Program Director',
            mascot: s.mascot || 'Wildcats',
            style: s.style || 'SHOW',
            primaryColor: s.colors?.[0] || '#2563eb',
            secondaryColor: s.colors?.[1] || '#facc15',
            wins,
            losses,
            fans,
            reputation: rep,
            powerScore: calculatePowerScore(wins, losses, fans, rep, trophiesCount),
            lastRank: idx + 1,
            trophiesCount,
            latestHeadline: `${s.bandName || s.name} prepping high-tempo show charts`
        };
    });

    const playerEntry = computePlayerPollEntry(gameState);
    const merged = [...npcEntries, playerEntry].sort((a, b) => b.powerScore - a.powerScore);
    return merged.map((entry, idx) => ({
        ...entry,
        lastRank: idx + 1
    }));
};

export const getSortedNationalPoll = (gameState: GameState): NationalPollEntry[] => {
    const basePoll = (gameState.nationalPoll && gameState.nationalPoll.length > 0)
        ? gameState.nationalPoll
        : buildInitialNationalPoll(gameState);
    const playerUpdated = computePlayerPollEntry(gameState);
    const withoutPlayer = basePoll.filter(e => !e.isPlayer && e.id !== 'player_band');
    const combined = [...withoutPlayer, playerUpdated];
    combined.sort((a, b) => b.powerScore - a.powerScore);
    return combined;
};

export const getPlayerRankFromPoll = (gameState: GameState): number => {
    const poll = getSortedNationalPoll(gameState);
    const idx = poll.findIndex(e => e.isPlayer || e.id === 'player_band');
    return idx >= 0 ? idx + 1 : 12;
};

export const advanceLeagueWeek = (
    currentPoll: NationalPollEntry[] | undefined,
    gameState: GameState,
    playerWon?: boolean
): NationalPollEntry[] => {
    const existing = (currentPoll && currentPoll.length > 0)
        ? currentPoll
        : buildInitialNationalPoll(gameState);

    // Record previous rank for arrow delta comparisons
    const sortedBefore = [...existing].sort((a, b) => b.powerScore - a.powerScore);
    const prevRankMap = new Map<string, number>();
    sortedBefore.forEach((entry, idx) => prevRankMap.set(entry.id, idx + 1));

    const updatedNpc = existing
        .filter(e => !e.isPlayer && e.id !== 'player_band')
        .map(entry => {
            if (entry.isCommunityReal) {
                return { ...entry, lastRank: prevRankMap.get(entry.id) || entry.lastRank };
            }
            const wonNpcGame = Math.random() < (0.42 + (entry.reputation / 240));
            const newWins = entry.wins + (wonNpcGame ? 1 : 0);
            const newLosses = entry.losses + (wonNpcGame ? 0 : 1);
            const fanDelta = wonNpcGame ? Math.floor(Math.random() * 450) + 120 : -Math.floor(Math.random() * 110);
            const repDelta = wonNpcGame ? 2 : -1;
            const newFans = Math.max(150, entry.fans + fanDelta);
            const newRep = Math.max(15, Math.min(99, entry.reputation + repDelta));
            return {
                ...entry,
                wins: newWins,
                losses: newLosses,
                fans: newFans,
                reputation: newRep,
                powerScore: calculatePowerScore(newWins, newLosses, newFans, newRep, entry.trophiesCount || 0),
                lastRank: prevRankMap.get(entry.id) || entry.lastRank,
                latestHeadline: wonNpcGame
                    ? `Just clinched a ${newWins}-${newLosses} showcase victory!`
                    : `Stumbled in fifth-quarter duel (${newWins}-${newLosses})`
            };
        });

    const playerEntry: NationalPollEntry = {
        ...computePlayerPollEntry(gameState),
        lastRank: prevRankMap.get('player_band') || gameState.lastPollRank || 12,
        latestHeadline: playerWon === true
            ? `Statement win puts the whole league on notice!`
            : playerWon === false
                ? `Looking for immediate bounce-back next week`
                : `Climbing the Yard Poll rankings`
    };

    return [...updatedNpc, playerEntry].sort((a, b) => b.powerScore - a.powerScore);
};

export const fetchCommunityPollPeers = async (currentPoll: NationalPollEntry[]): Promise<NationalPollEntry[]> => {
    if (!db) return currentPoll;
    try {
        await testFirestoreConnection();
        const path = 'community_bands';
        const q = query(collection(db, path), orderBy('reputation', 'desc'), limit(12));
        const snapshot = await getDocs(q);
        const peers: NationalPollEntry[] = [];
        snapshot.forEach(docSnap => {
            const data: any = docSnap.data();
            let parsedMeta: any = {};
            try {
                parsedMeta = typeof data.bandData === 'string' ? JSON.parse(data.bandData) : (data.bandData || {});
            } catch {
                parsedMeta = {};
            }
            // Do not duplicate the current logged-in user's band if already tracked as player_band
            if (auth?.currentUser?.uid && data.uid === auth.currentUser.uid) return;

            const wins = typeof parsedMeta.wins === 'number' ? parsedMeta.wins : 3;
            const losses = typeof parsedMeta.losses === 'number' ? parsedMeta.losses : 1;
            const trophiesCount = typeof parsedMeta.trophiesCount === 'number' ? parsedMeta.trophiesCount : 1;
            const fans = Number(data.fans) || 2500;
            const rep = Number(data.reputation) || 65;

            peers.push({
                id: `community_${docSnap.id}`,
                bandName: data.bandName || 'Community Marching Band',
                schoolName: parsedMeta.identity?.schoolName || 'Yard League Member',
                directorName: data.directorName || 'Community Director',
                mascot: parsedMeta.identity?.mascot || 'Sound',
                style: data.style || 'SHOW',
                primaryColor: parsedMeta.identity?.primaryColor || '#38bdf8',
                secondaryColor: parsedMeta.identity?.secondaryColor || '#facc15',
                wins,
                losses,
                fans,
                reputation: rep,
                powerScore: calculatePowerScore(wins, losses, fans, rep, trophiesCount),
                lastRank: 5,
                isCommunityReal: true,
                trophiesCount,
                latestHeadline: parsedMeta.latestAccomplishment || 'Verified Online Player Band'
            });
        });

        const baseWithoutOldCommunity = currentPoll.filter(p => !p.isCommunityReal);
        return [...baseWithoutOldCommunity, ...peers].sort((a, b) => b.powerScore - a.powerScore);
    } catch (error) {
        if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
            handleFirestoreError(error, OperationType.LIST, 'community_bands');
        }
        console.warn('Could not load Firestore community bands, keeping NPC poll:', error);
        return currentPoll;
    }
};

export const syncMyBandToCommunityPoll = async (
    gameState: GameState,
    latestAccomplishment?: string
): Promise<{ ok: boolean; reason?: string }> => {
    if (!db || !auth?.currentUser) {
        return { ok: false, reason: 'Sign in with Google or Profile account on the Title Screen to publish live!' };
    }
    const uid = auth.currentUser.uid;
    const path = `community_bands/${uid}`;
    const wins = gameState.schedule.filter(e => e.completed && e.result?.win).length;
    const losses = gameState.schedule.filter(e => e.completed && e.result && !e.result.win).length;
    const trophiesCount = gameState.trophies?.length || 0;

    const bandDataPayload = JSON.stringify({
        identity: {
            schoolName: (gameState.identity?.schoolName || 'Yard State').slice(0, 60),
            mascot: (gameState.identity?.mascot || 'Tigers').slice(0, 40),
            primaryColor: gameState.identity?.primaryColor || '#ef4444',
            secondaryColor: gameState.identity?.secondaryColor || '#ffffff'
        },
        wins,
        losses,
        trophiesCount,
        latestAccomplishment: (latestAccomplishment || `Ranked #${getPlayerRankFromPoll(gameState)} in National Yard Poll`).slice(0, 140),
        members: (gameState.members || []).slice(0, 8).map(m => ({ appearance: m.appearance }))
    });

    const sb = sizzlbrickAccount.getSnapshot();
    const docPayload = {
        uid,
        username: sb.username || undefined,
        photoURL: sb.photoURL || undefined,
        bandName: (gameState.bandName || gameState.identity?.bandName || 'My Marching Band').slice(0, 80),
        directorName: (
            gameState.mode === 'CAREER' && gameState.career
                ? gameState.career.playerName
                : (gameState.director?.name || sb.displayName || auth.currentUser.displayName || 'Director')
        ).slice(0, 80),
        style: String(gameState.style || 'SHOW'),
        reputation: Math.round(gameState.reputation || 0),
        fans: Math.round(gameState.fans || 0),
        bandData: bandDataPayload,
        updatedAt: Date.now()
    };

    try {
        await setDoc(doc(db, 'community_bands', uid), docPayload);
        return { ok: true };
    } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
    }
};

export const generateCrewReactionsForEvent = (
    gameState: GameState,
    eventLabel: string,
    category: CelebrationPayload['category'],
    newRank: number,
    oldRank: number
): CrewReaction[] => {
    const bandName = gameState.bandName || gameState.identity?.bandName || 'the band';
    const playerLead = gameState.mode === 'CAREER' && gameState.career
        ? gameState.career.playerName
        : (gameState.director?.name || 'Director');
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const rankJump = oldRank > newRank ? `We jumped to #${newRank} in the nation!` : `Holding down #${newRank} nationwide!`;

    const pool: CrewReaction[] = [
        {
            id: `cr-${Date.now()}-1`,
            senderName: BAND_CREW_ROSTER[0].name,
            role: BAND_CREW_ROSTER[0].role,
            handle: BAND_CREW_ROSTER[0].handle,
            avatarColor: BAND_CREW_ROSTER[0].avatarColor,
            badge: category === 'WIN' ? 'DRUMLINE HYPED' : 'PROUD',
            timestamp: now,
            message: category === 'RANK_UP'
                ? `${playerLead}, watching you take ${eventLabel} had the entire snare line jumping on chairs! Earned every spot!`
                : `Tunnel was shaking after "${eventLabel}"! Snares locked in for ${bandName}. ${rankJump}`
        },
        {
            id: `cr-${Date.now()}-2`,
            senderName: BAND_CREW_ROSTER[2].name,
            role: BAND_CREW_ROSTER[2].role,
            handle: BAND_CREW_ROSTER[2].handle,
            avatarColor: BAND_CREW_ROSTER[2].avatarColor,
            badge: 'LOW BRASS',
            timestamp: now,
            message: `Tuba section just replayed our highlights in the band hall! "${eventLabel}" proves nobody touches ${bandName}'s sound.`
        },
        {
            id: `cr-${Date.now()}-3`,
            senderName: BAND_CREW_ROSTER[4].name,
            role: BAND_CREW_ROSTER[4].role,
            handle: BAND_CREW_ROSTER[4].handle,
            avatarColor: BAND_CREW_ROSTER[4].avatarColor,
            badge: 'ALUMNI PRIDE',
            timestamp: now,
            message: `The Alumni Booster group chat is exploding over "${eventLabel}"! Passing the collection hat at the next tailgate for ${bandName}!`
        },
        {
            id: `cr-${Date.now()}-4`,
            senderName: BAND_CREW_ROSTER[1].name,
            role: BAND_CREW_ROSTER[1].role,
            handle: BAND_CREW_ROSTER[1].handle,
            avatarColor: BAND_CREW_ROSTER[1].avatarColor,
            badge: 'CAPT. CO-SIGN',
            timestamp: now,
            message: `Stand energy tonight was unreal — every freshman and vet came up to thank ${playerLead} after "${eventLabel}".`
        }
    ];

    return pool.slice(0, 3);
};

export const generateAccomplishmentCelebration = (
    gameState: GameState,
    params: {
        title: string;
        subtitle: string;
        category: CelebrationPayload['category'];
        badgeIcon: string;
        statsDelta?: { funds?: number; fans?: number; rep?: number; xp?: number };
        oldRank?: number;
        newRank?: number;
    }
): {
    celebration: CelebrationPayload;
    newMessages: Message[];
    newMediaPosts: MediaPost[];
} => {
    const bandName = gameState.bandName || gameState.identity?.bandName || 'Our Band';
    const schoolName = gameState.identity?.schoolName || 'Campus';
    const oldRank = params.oldRank ?? getPlayerRankFromPoll(gameState);
    const newRank = params.newRank ?? getPlayerRankFromPoll(gameState);

    const crewReactions = generateCrewReactionsForEvent(
        gameState,
        params.title,
        params.category,
        newRank,
        oldRank
    );

    const radioShoutout = oldRank > newRank
        ? `BREAKING ON 98.7 YARD FM: ${bandName} claims "${params.title}" and Rockets #${oldRank} -> #${newRank} in the National Yard Poll!`
        : `ON-AIR SPOTLIGHT ON YARD FM: Congratulations to ${bandName} (${schoolName}) on "${params.title}" — holding #${newRank} nationally!`;

    const celebration: CelebrationPayload = {
        id: `cel-${Date.now()}-${Math.random()}`,
        title: params.title,
        subtitle: params.subtitle,
        category: params.category,
        badgeIcon: params.badgeIcon,
        statsDelta: params.statsDelta,
        oldRank,
        newRank,
        radioShoutout,
        crewReactions
    };

    const newMessages: Message[] = [
        {
            id: `crew-msg-${Date.now()}`,
            contactId: 'crew_captain',
            sender: `${crewReactions[0].senderName} (${crewReactions[0].role})`,
            text: `${crewReactions[0].message}\n\n${crewReactions[1].senderName}: ${crewReactions[1].message}`,
            timestamp: 'Just now',
            read: false,
            type: 'TEXT'
        }
    ];

    const newMediaPosts: MediaPost[] = [
        {
            id: `post-cel-${Date.now()}-1`,
            author: 'Yard FM & Scoreboard',
            handle: '@YardFM987',
            content: `${params.badgeIcon} ${radioShoutout}`,
            likes: 450 + Math.floor(Math.random() * 600),
            shares: 120 + Math.floor(Math.random() * 180),
            timestamp: 'Just now',
            type: 'NEWS',
            sentiment: 'POSITIVE',
            avatarColor: '#a855f7'
        },
        {
            id: `post-cel-${Date.now()}-2`,
            author: crewReactions[2].senderName,
            handle: crewReactions[2].handle,
            content: crewReactions[2].message,
            likes: 185 + Math.floor(Math.random() * 200),
            shares: 45,
            timestamp: 'Just now',
            type: 'FAN_REACTION',
            sentiment: 'POSITIVE',
            avatarColor: crewReactions[2].avatarColor
        }
    ];

    return { celebration, newMessages, newMediaPosts };
};
