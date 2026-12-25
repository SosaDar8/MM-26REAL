import React, { useEffect, useState } from 'react';
import { BandStyle, CrewReaction, GameState, NationalPollEntry } from '../types';
import {
    BAND_CREW_ROSTER,
    fetchCommunityPollPeers,
    getPlayerRankFromPoll,
    getSortedNationalPoll,
    syncMyBandToCommunityPoll
} from '../services/worldSimEngine';
import { auth } from '../firebase';
import { Button } from './Button';

interface NationalLeagueModalProps {
    isOpen: boolean;
    onClose: () => void;
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    onCalloutRival?: (rival: NationalPollEntry) => void;
}

export const NationalLeagueModal: React.FC<NationalLeagueModalProps> = ({
    isOpen,
    onClose,
    gameState,
    setGameState,
    onCalloutRival
}) => {
    const [activeTab, setActiveTab] = useState<'POLL' | 'CREW' | 'LEGACY'>('POLL');
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState<string | null>(null);
    const [pepNote, setPepNote] = useState('');

    const sortedPoll = getSortedNationalPoll(gameState);
    const playerRank = getPlayerRankFromPoll(gameState);
    const unlockedAchievements = (gameState.achievements || []).filter(a => a.unlocked);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        (async () => {
            const merged = await fetchCommunityPollPeers(sortedPoll);
            if (!cancelled && merged.length > 0) {
                setGameState(prev => ({
                    ...prev,
                    nationalPoll: merged
                }));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSyncCloudPoll = async () => {
        setIsSyncing(true);
        setSyncStatus(null);
        try {
            const res = await syncMyBandToCommunityPoll(
                gameState,
                `Ranked #${playerRank} · ${unlockedAchievements.length} Achievements · ${gameState.trophies?.length || 0} Trophies`
            );
            if (res.ok) {
                const merged = await fetchCommunityPollPeers(sortedPoll);
                setGameState(prev => ({ ...prev, nationalPoll: merged }));
                setSyncStatus('Synced live! Other players in the Yard Community can see your band & accomplishments.');
            } else {
                setSyncStatus(res.reason || 'Sign in from the Title Screen Profile Menu to sync to the live leaderboard.');
            }
        } catch (err) {
            setSyncStatus('Could not reach cloud leaderboard; your local Yard League progress is saved.');
        } finally {
            setIsSyncing(false);
        }
    };

    const handleRallyCrew = (e: React.FormEvent) => {
        e.preventDefault();
        const messageText = pepNote.trim() || 'Everybody lock in before our next kickoff — we are coming for #1!';
        const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const captain = BAND_CREW_ROSTER[Math.floor(Math.random() * 4)];
        const newReactions: CrewReaction[] = [
            {
                id: `rally-you-${Date.now()}`,
                senderName: gameState.mode === 'CAREER' && gameState.career ? gameState.career.playerName : (gameState.director?.name || 'Director'),
                role: gameState.mode === 'CAREER' ? (gameState.career?.rank || 'Band Member') : 'Director of Bands',
                handle: '@You',
                avatarColor: gameState.identity?.primaryColor || '#eab308',
                message: messageText,
                timestamp: now,
                badge: 'LOCKER ROOM'
            },
            {
                id: `rally-cap-${Date.now() + 1}`,
                senderName: captain.name,
                role: captain.role,
                handle: captain.handle,
                avatarColor: captain.avatarColor,
                message: `Copy that!! Section leaders just called an extra sectional hype circle. (+Morale & Section Chemistry boosted!)`,
                timestamp: now,
                badge: 'FIRED UP'
            }
        ];

        setGameState(prev => ({
            ...prev,
            members: prev.members.map(m => ({ ...m, chemistry: Math.min(100, (m.chemistry || 70) + 4) })),
            crewActivity: [...newReactions, ...(prev.crewActivity || [])].slice(0, 20),
            career: prev.career ? {
                ...prev.career,
                sectionHype: Math.min(100, (prev.career.sectionHype || 50) + 8)
            } : undefined
        }));
        setPepNote('');
        setSyncStatus('Locker room fired up! Team chemistry & section hype boosted.');
        setTimeout(() => setSyncStatus(null), 3500);
    };

    const handleRivalCallout = (entry: NationalPollEntry) => {
        if (onCalloutRival) onCalloutRival(entry);
        const sender = gameState.bandName || gameState.identity?.bandName || 'Our Band';
        setGameState(prev => ({
            ...prev,
            fans: prev.fans + 35,
            mediaFeed: [
                {
                    id: `callout-${Date.now()}`,
                    author: sender,
                    handle: `@${sender.replace(/\s+/g, '')}`,
                    content: `Public notice to #${sortedPoll.findIndex(p => p.id === entry.id) + 1} ${entry.bandName} (${entry.schoolName}): See us on the 50-yard line! We are coming for your spot in the Yard Poll. 🔥🥁`,
                    likes: 210,
                    shares: 65,
                    timestamp: 'Just now',
                    type: 'SOCIAL',
                    sentiment: 'NEUTRAL',
                    avatarColor: gameState.identity?.primaryColor || '#ef4444'
                },
                {
                    id: `callout-reply-${Date.now() + 1}`,
                    author: entry.directorName,
                    handle: `@${entry.schoolName.replace(/\s+/g, '')}Band`,
                    content: `Bold words from #${playerRank} ${sender}... Hope your hornline brings oxygen masks when we meet. 👀`,
                    likes: 175,
                    timestamp: 'Just now',
                    type: 'RIVAL',
                    sentiment: 'NEGATIVE',
                    avatarColor: entry.primaryColor
                },
                ...prev.mediaFeed
            ]
        }));
        setSyncStatus(`Called out ${entry.bandName}! +35 Fans gained from viral rivalry buzz.`);
        setTimeout(() => setSyncStatus(null), 4000);
    };

    return (
        <div className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div
                className="w-full max-w-5xl max-h-[90vh] flex flex-col border-4 overflow-hidden shadow-2xl"
                style={{
                    backgroundColor: 'var(--ui-bg, #090d16)',
                    borderColor: 'var(--ui-border, #facc15)',
                    color: 'var(--ui-text, #f8fafc)',
                    borderRadius: 'var(--ui-panel-radius, 12px)'
                }}
            >
                {/* Header */}
                <div
                    className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/15 shrink-0"
                    style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                >
                    <div>
                        <h2 className="text-xl sm:text-2xl font-black uppercase">
                            National Yard Poll &amp; Band Crew Network
                        </h2>
                        <p className="text-xs" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                            Your Live National Rank: <strong className="text-amber-400">#{playerRank}</strong> of {sortedPoll.length} Programs &middot; Active Bandmates, Boosters &amp; Live Online Rivals
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            onClick={handleSyncCloudPoll}
                            disabled={isSyncing}
                            variant="primary"
                            className="!py-2 !px-3 text-xs whitespace-nowrap"
                        >
                            {isSyncing ? 'SYNCING...' : (auth?.currentUser ? '☁️ SYNC BAND TO CLOUD POLL' : '☁️ PUBLISH ONLINE')}
                        </Button>
                        <Button onClick={onClose} variant="secondary" className="!py-2 !px-4 text-xs whitespace-nowrap">
                            CLOSE
                        </Button>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <div className="flex border-b border-white/15 shrink-0" style={{ backgroundColor: 'var(--ui-subtle, #060911)' }}>
                    {[
                        { id: 'POLL', label: `🏆 National Poll (#${playerRank})` },
                        { id: 'CREW', label: '🤝 Bandmates & Crew Chat' },
                        { id: 'LEGACY', label: `🎖️ Accomplishments (${unlockedAchievements.length + (gameState.trophies?.length || 0)})` }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex-1 py-3 px-4 text-xs font-black uppercase whitespace-nowrap cursor-pointer transition-colors ${
                                activeTab === tab.id ? 'border-b-4' : 'opacity-65 hover:opacity-100'
                            }`}
                            style={{
                                borderColor: activeTab === tab.id ? 'var(--ui-accent, #facc15)' : 'transparent',
                                backgroundColor: activeTab === tab.id ? 'var(--ui-panel, #111827)' : 'transparent'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {syncStatus && (
                    <div className="px-6 py-2 bg-emerald-950/90 border-b border-emerald-500/40 text-xs font-bold text-emerald-300 shrink-0">
                        {syncStatus}
                    </div>
                )}

                {/* Body */}
                <div className="flex-grow overflow-y-auto p-5">
                    {activeTab === 'POLL' && (
                        <div className="space-y-2">
                            {sortedPoll.map((entry, index) => {
                                const rank = index + 1;
                                const delta = (entry.lastRank || rank) - rank;
                                const isPlayer = Boolean(entry.isPlayer);
                                return (
                                    <div
                                        key={entry.id}
                                        className={`p-3 border rounded-lg flex flex-wrap items-center justify-between gap-3 transition-colors ${
                                            isPlayer ? 'border-2' : 'border-white/10'
                                        }`}
                                        style={{
                                            backgroundColor: isPlayer ? 'rgba(250, 204, 21, 0.12)' : 'var(--ui-panel, #111827)',
                                            borderColor: isPlayer ? 'var(--ui-accent, #facc15)' : undefined
                                        }}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 text-center shrink-0">
                                                <div className="text-lg font-black tabular-nums">#{rank}</div>
                                                {delta > 0 && <div className="text-[10px] font-bold text-emerald-400">▲{delta}</div>}
                                                {delta < 0 && <div className="text-[10px] font-bold text-red-400">▼{Math.abs(delta)}</div>}
                                                {delta === 0 && <div className="text-[10px] opacity-40">&bull;</div>}
                                            </div>

                                            <div
                                                className="w-4 h-10 rounded shrink-0 border border-white/25"
                                                style={{ background: `linear-gradient(180deg, ${entry.primaryColor} 50%, ${entry.secondaryColor} 50%)` }}
                                            />

                                            <div className="min-w-0">
                                                <div className="font-black text-sm truncate flex items-center gap-2">
                                                    <span>{entry.bandName}</span>
                                                    {isPlayer && <span className="text-[10px] text-amber-300 font-black uppercase">★ YOUR BAND</span>}
                                                    {entry.isCommunityReal && <span className="text-[10px] text-cyan-300 font-bold uppercase">🌐 Online Player</span>}
                                                </div>
                                                <div className="text-[11px]" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                                    {entry.schoolName} &middot; Dir. {entry.directorName} &middot; {entry.style === BandStyle.SHOW ? 'Show Style' : entry.style}
                                                </div>
                                                {entry.latestHeadline && (
                                                    <div className="text-[10px] opacity-75 truncate mt-0.5">{entry.latestHeadline}</div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-4 shrink-0 ml-auto">
                                            <div className="text-right tabular-nums text-xs">
                                                <div className="font-black">{entry.wins}-{entry.losses} Record</div>
                                                <div style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                                    {entry.fans.toLocaleString()} Fans &middot; {entry.powerScore} Pts
                                                </div>
                                            </div>
                                            {!isPlayer && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRivalCallout(entry)}
                                                    className="px-3 py-1.5 text-[11px] font-black uppercase bg-red-700/80 hover:bg-red-600 text-white border border-red-400/50 rounded cursor-pointer whitespace-nowrap"
                                                >
                                                    📣 CALL OUT
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {activeTab === 'CREW' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Left: Active Crew Directory */}
                            <div className="lg:col-span-5 space-y-2.5">
                                <h3 className="text-xs font-black uppercase tracking-wider opacity-75">
                                    Active Captains, Alumni &amp; Beat Reporters
                                </h3>
                                {BAND_CREW_ROSTER.map(member => (
                                    <div
                                        key={member.id}
                                        className="p-3 border border-white/15 rounded-lg flex items-start gap-3"
                                        style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                                    >
                                        <div
                                            className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-black text-black text-sm"
                                            style={{ backgroundColor: member.avatarColor }}
                                        >
                                            {member.name.charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="font-bold text-xs">{member.name}</div>
                                            <div className="text-[10px]" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                                {member.role} &middot; {member.handle}
                                            </div>
                                            <p className="text-[11px] opacity-85 mt-1">"{member.catchphrase}"</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Right: Locker Room Hype & Live Feed */}
                            <div className="lg:col-span-7 flex flex-col gap-4">
                                <form
                                    onSubmit={handleRallyCrew}
                                    className="p-4 border border-white/15 rounded-lg space-y-3"
                                    style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                                >
                                    <div className="text-xs font-black uppercase">Speak to Your Band Locker Room</div>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            maxLength={140}
                                            value={pepNote}
                                            onChange={(e) => setPepNote(e.target.value)}
                                            placeholder="Drop a message to your captains & section mates..."
                                            className="flex-1 bg-black/50 border border-white/20 px-3 py-2 text-xs text-white rounded outline-none"
                                        />
                                        <Button type="submit" variant="success" className="!py-2 !px-4 text-xs whitespace-nowrap">
                                            🔥 RALLY CREW
                                        </Button>
                                    </div>
                                </form>

                                <div
                                    className="p-4 border border-white/15 rounded-lg flex-grow space-y-2.5 max-h-96 overflow-y-auto"
                                    style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                                >
                                    <div className="text-xs font-black uppercase opacity-75">Recent Bandmate &amp; Alumni Reactions</div>
                                    {(gameState.crewActivity && gameState.crewActivity.length > 0) ? (
                                        gameState.crewActivity.map(act => (
                                            <div key={act.id} className="p-3 bg-black/40 border border-white/10 rounded text-xs">
                                                <div className="flex items-center justify-between gap-2 font-bold mb-1">
                                                    <span>{act.senderName} <span className="opacity-60 font-normal">&middot; {act.role}</span></span>
                                                    <span className="text-[10px] opacity-60">{act.timestamp}</span>
                                                </div>
                                                <p className="opacity-90 leading-relaxed">{act.message}</p>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-xs opacity-70 py-8 text-center">
                                            Send a rally message or finish your next event — your captains, section leaders &amp; alumni boosters will light up the locker room chat!
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'LEGACY' && (
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-4 border border-white/15 rounded-lg text-center" style={{ backgroundColor: 'var(--ui-panel, #111827)' }}>
                                    <div className="text-[11px] opacity-70 uppercase">Current Poll Rank</div>
                                    <div className="text-3xl font-black tabular-nums text-amber-400">#{playerRank}</div>
                                </div>
                                <div className="p-4 border border-white/15 rounded-lg text-center" style={{ backgroundColor: 'var(--ui-panel, #111827)' }}>
                                    <div className="text-[11px] opacity-70 uppercase">Trophies Won</div>
                                    <div className="text-3xl font-black tabular-nums text-emerald-400">{gameState.trophies?.length || 0}</div>
                                </div>
                                <div className="p-4 border border-white/15 rounded-lg text-center" style={{ backgroundColor: 'var(--ui-panel, #111827)' }}>
                                    <div className="text-[11px] opacity-70 uppercase">Achievements</div>
                                    <div className="text-3xl font-black tabular-nums text-cyan-400">{unlockedAchievements.length}</div>
                                </div>
                                <div className="p-4 border border-white/15 rounded-lg text-center" style={{ backgroundColor: 'var(--ui-panel, #111827)' }}>
                                    <div className="text-[11px] opacity-70 uppercase">Yard Followers</div>
                                    <div className="text-3xl font-black tabular-nums text-pink-400">{gameState.fans.toLocaleString()}</div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {(gameState.achievements || []).map(ach => (
                                    <div
                                        key={ach.id}
                                        className={`p-4 border rounded-lg flex items-center gap-3 ${ach.unlocked ? 'border-amber-400/70' : 'border-white/10 opacity-45 grayscale'}`}
                                        style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                                    >
                                        <span className="text-3xl shrink-0">{ach.icon}</span>
                                        <div className="min-w-0">
                                            <div className="font-bold text-xs truncate">{ach.name}</div>
                                            <div className="text-[11px] opacity-75">{ach.description}</div>
                                            {ach.unlocked && <div className="text-[10px] text-emerald-400 font-bold mt-1">✓ Celebrated {ach.dateUnlocked || ''}</div>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
