import {
    GameState,
    MusicTrack,
    RadioBroadcastItem,
    RadioStationId
} from '../types';
import { getPlayerRankFromPoll } from './worldSimEngine';
import { INITIAL_TRACKS } from '../constants';

export interface RadioStationInfo {
    id: RadioStationId;
    dial: string;
    name: string;
    djName: string;
    tagline: string;
    accentColor: string;
    vibe: string;
}

export const RADIO_STATIONS: RadioStationInfo[] = [
    {
        id: 'FM_98_7',
        dial: '98.7 FM',
        name: 'Fifth Quarter Jamz',
        djName: 'DJ Tone "BoomBox" Jackson',
        tagline: 'HBCU Stadium Staples, Hip-Hop Brass & Stand Tune Bangers',
        accentColor: '#f59e0b',
        vibe: 'HYPE / STADIUM'
    },
    {
        id: 'FM_101_3',
        dial: '101.3 FM',
        name: 'Battery & Cadence Pit',
        djName: 'Center Snare Maya',
        tagline: 'Pure Drumline Cadences, Rimshots & High-Tension Grooves',
        accentColor: '#ef4444',
        vibe: 'DRUMLINE / CADENCE'
    },
    {
        id: 'FM_88_5',
        dial: '88.5 FM',
        name: 'Brass House & Originals',
        djName: 'Prof. Solomon Vance',
        tagline: 'Tuba Breaks, Fight Anthems & Your Custom Band Studio Charts',
        accentColor: '#38bdf8',
        vibe: 'SHOW / ORIGINALS'
    },
    {
        id: 'FM_104_1',
        dial: '104.1 FM',
        name: 'Yard Talk & Live Poll',
        djName: 'Tasha Bell & DJ Quickstep',
        tagline: 'National Top 15 Debate, Campus Call-Ins & Player Shoutouts',
        accentColor: '#a855f7',
        vibe: 'TALK / HIGHLIGHTS'
    },
    {
        id: 'FM_106_5',
        dial: '106.5 FM',
        name: 'The Quad & Campus Wave',
        djName: 'DJ Mecca & Coach Hayes',
        tagline: 'Actual Hit Songs, Hip-Hop Classics & College/Band Sports Podcasts',
        accentColor: '#10b981',
        vibe: 'HITS & PODCASTS'
    }
];

export const getStationInfo = (stationId: RadioStationId): RadioStationInfo => {
    return RADIO_STATIONS.find(s => s.id === stationId) || RADIO_STATIONS[0];
};

export const getTracksForStation = (stationId: RadioStationId, musicLibrary: MusicTrack[]): MusicTrack[] => {
    if (stationId === 'FM_106_5') {
        // ONLY actual commercial hip-hop, R&B hit songs and podcasts. ABSOLUTELY NO BAND MARCHING SONGS OR CADENCES!
        const campusTracks = (musicLibrary || []).filter(t => 
            t.id.startsWith('t_hit_') || 
            t.id.startsWith('t_pod_') ||
            (t.isSecret && !t.id.includes('cad') && !t.id.includes('tuba') && !t.id.includes('hype_') && !t.id.includes('fight') && !t.id.includes('callout'))
        );
        if (campusTracks.length > 0) return campusTracks;
        // Guaranteed fallback: return all hit songs and podcasts from INITIAL_TRACKS
        return INITIAL_TRACKS.filter(t => t.id.startsWith('t_hit_') || t.id.startsWith('t_pod_'));
    }

    const playable = (musicLibrary || []).filter(t => (t.sequence && t.sequence.length > 0) || (t.audioUrl && t.audioUrl.trim() !== '') || (t.lyrics && t.lyrics.trim() !== ''));
    if (playable.length === 0) return [];

    if (stationId === 'FM_98_7') {
        const prioritizedIds = new Set([
            't_hype_big_ballin',
            't_hype_1',
            't_hype_2',
            't_hype_sangria_wine',
            't_hype_danger',
            't_hype_get_ready',
            't_hype_stacks',
            't_hype_jsu',
            't_hype_3',
            't_hype_4'
        ]);
        const primary = playable.filter(t => prioritizedIds.has(t.id) || t.category === 'HYPE');
        return primary.length > 0 ? primary : playable;
    }

    if (stationId === 'FM_101_3') {
        const cadences = playable.filter(t => t.category === 'CADENCE' || t.id.includes('cad'));
        return cadences.length > 0 ? cadences : playable;
    }

    if (stationId === 'FM_88_5') {
        const customAndShow = playable.filter(t => t.isCustom || t.category === 'SHOW' || t.id.includes('tuba'));
        return customAndShow.length > 0 ? customAndShow : playable;
    }

    // FM_104_1 Yard Talk mixes showstoppers + top anthems + custom user songs
    const showcase = playable.filter(t => t.isCustom || t.category === 'HYPE' || t.category === 'SHOW');
    return showcase.length > 0 ? showcase : playable;
};

export const generateDjBroadcast = (
    stationId: RadioStationId,
    gameState: GameState,
    currentTrack?: MusicTrack | null,
    userDedication?: string
): RadioBroadcastItem => {
    const station = getStationInfo(stationId);
    const bandName = gameState.bandName || gameState.identity?.bandName || 'The Marching Pride';
    const schoolName = gameState.identity?.schoolName || 'Yard State';
    const rank = getPlayerRankFromPoll(gameState);
    const wins = gameState.schedule.filter(e => e.completed && e.result?.win).length;
    const losses = gameState.schedule.filter(e => e.completed && e.result && !e.result.win).length;
    const trophies = gameState.trophies?.length || 0;
    const trackName = currentTrack?.title || 'Fifth Quarter Heat';

    if (userDedication && userDedication.trim()) {
        const sender = gameState.mode === 'CAREER'
            ? (gameState.career?.playerName || 'Campus Caller')
            : (gameState.director?.name || bandName);
        return {
            id: `rad-${Date.now()}-${Math.random()}`,
            stationId,
            djName: station.djName,
            callerName: sender,
            trackTitle: trackName,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isPlayerHighlight: true,
            message: `LIVE DEDICATION from ${sender} (${schoolName}): "${userDedication.trim()}" — Spinning "${trackName}" nationwide on ${station.dial}!`
        };
    }

    const linesByStation: Record<RadioStationId, string[]> = {
        FM_98_7: [
            `Locked into 98.7 Fifth Quarter Jamz! Right now ${bandName} out of ${schoolName} is sitting #${rank} in the National Yard Poll (${wins}-${losses}). Keep cranking up the yard with "${trackName}"!`,
            `Studio lines blowing up from the East Bleachers! Fans calling in requesting "${trackName}" after seeing ${bandName} tear down halftime!`,
            `You already know what time it is — ${bandName} has ${gameState.fans.toLocaleString()} fans screaming on Yard Social. Turn your speakers UP for "${trackName}"!`
        ],
        FM_101_3: [
            `Stick height check! Center Snare Maya here on 101.3. That Battery out at ${schoolName} is turning heads nationwide right now. Dropping "${trackName}" next!`,
            `Clean accents, zero ticks! If your drumline isn't hitting the practice pad to "${trackName}", ${bandName} is gonna lap you by Saturday.`,
            `Shoutout to every snare, tenor, bass & cymbal player grinding late after rehearsal — "${trackName}" is dedicated to your section!`
        ],
        FM_88_5: [
            `Warm greetings across the airwaves on 88.5 Brass House. We're spinning "${trackName}" (${currentTrack?.bpm || 120} BPM) — pure brass resonance and sousaphone chest punch.`,
            currentTrack?.isCustom
                ? `WORLD PREMIERE! Spinning original arrangement "${trackName}" straight out of ${bandName}'s Laptop Band Studio!`
                : `Classic arrangement alert: "${trackName}". Remember, directors sitting at #${rank} like ${gameState.director?.name || 'you'} can drop original charts anytime from your Laptop!`,
            `${trophies > 0 ? `${trophies} trophy already in the case at ${schoolName}!` : `Hungry for silverware at ${schoolName}!`} Let "${trackName}" rattle the stands.`
        ],
        FM_104_1: [
            `YARD TALK LIVE: Are we sleeping on ${bandName}? At #${rank} with ${gameState.reputation}/100 rep, callers say they're a legit Top-3 threat! Sound off while we roll "${trackName}".`,
            gameState.mode === 'CAREER' && gameState.career
                ? `CAMPUS SPOTLIGHT: Rising star ${gameState.career.playerName} (${gameState.career.rank} · ${gameState.career.instrument}) making major noise at ${schoolName}!`
                : `CALLER LINE 2 ("Big Reggie"): "Man, ${bandName}'s low brass had my whole living room shaking!" Spinning "${trackName}" while polls update.`,
            `BREAKING BUZZ: Rival programs are watching the #${rank} spot closely. Keep racking wins and trophies to lock in the National Yard Crown!`
        ],
        FM_106_5: [
            `PODCAST HOUR ON THE QUAD: "Welcome back to The Fifth Quarter Roundtable with DJ Mecca and Coach Hayes! Today we're breaking down ${schoolName}'s legendary halftime adjustments and why ${bandName} is dominating the SEC/SWAC polls at #${rank}!"`,
            `STUDENT LIFE & TAILGATE TALK: "Coach Hayes here: If you ain't on the Yard by 8 AM for the tailgate food and section warmups, you missing college history! Now back to the music with "${trackName}"."`,
            `CAMPUS SPORTS DEBATE: "Caller from the dorms says ${bandName}'s trumpet section has the loudest sound in college sports. Let's debate that while we spin "${trackName}"!"`,
            `HIT SONG BREAK: Bringing you the hottest hip-hop & R&B crossover hits right before ${bandName}'s next stand battle. You're locked into 106.5 The Quad!`
        ]
    };

    const pool = linesByStation[stationId];
    return {
        id: `rad-${Date.now()}-${Math.random()}`,
        stationId,
        djName: station.djName,
        trackTitle: trackName,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isPlayerHighlight: true,
        message: pool[Math.floor(Math.random() * pool.length)]
    };
};
