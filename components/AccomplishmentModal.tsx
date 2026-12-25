import React from 'react';
import { CelebrationPayload } from '../types';
import { Button } from './Button';

interface AccomplishmentModalProps {
    celebration: CelebrationPayload | null;
    bandName: string;
    onClose: () => void;
    onOpenLeague?: () => void;
    onTuneRadio?: () => void;
}

export const AccomplishmentModal: React.FC<AccomplishmentModalProps> = ({
    celebration,
    bandName,
    onClose,
    onOpenLeague,
    onTuneRadio
}) => {
    if (!celebration) return null;

    const improvedRank = typeof celebration.oldRank === 'number' && typeof celebration.newRank === 'number'
        ? celebration.oldRank - celebration.newRank
        : 0;

    return (
        <div className="fixed inset-0 z-[150] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div
                className="w-full max-w-2xl border-4 p-6 sm:p-8 shadow-2xl relative overflow-hidden"
                style={{
                    backgroundColor: 'var(--ui-panel, #0f172a)',
                    borderColor: 'var(--ui-border, #facc15)',
                    color: 'var(--ui-text, #f8fafc)',
                    borderRadius: 'var(--ui-panel-radius, 16px)'
                }}
            >
                <div className="flex flex-col items-center text-center mb-6">
                    <div className="text-6xl mb-3 animate-bounce">{celebration.badgeIcon}</div>
                    <div className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: 'var(--ui-secondary, #fbbf24)' }}>
                        {bandName} &middot; Campus &amp; National Spotlight
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black uppercase leading-tight">
                        {celebration.title}
                    </h2>
                    <p className="text-sm mt-2 max-w-lg" style={{ color: 'var(--ui-muted, #cbd5e1)' }}>
                        {celebration.subtitle}
                    </p>
                </div>

                {/* National Ranking Movement & Tangible Reward Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 text-center">
                    <div className="p-3 bg-black/40 border border-white/15 rounded-lg">
                        <div className="text-[10px] uppercase opacity-70">National Poll</div>
                        <div className="text-xl font-black tabular-nums" style={{ color: 'var(--ui-secondary, #facc15)' }}>
                            #{celebration.newRank || 1}
                            {improvedRank > 0 && (
                                <span className="ml-1.5 text-xs text-emerald-400">▲{improvedRank}</span>
                            )}
                        </div>
                    </div>
                    {celebration.statsDelta?.funds !== undefined && celebration.statsDelta.funds !== 0 && (
                        <div className="p-3 bg-black/40 border border-white/15 rounded-lg">
                            <div className="text-[10px] uppercase opacity-70">Payout</div>
                            <div className="text-xl font-black tabular-nums text-emerald-400">
                                +${celebration.statsDelta.funds}
                            </div>
                        </div>
                    )}
                    {celebration.statsDelta?.fans !== undefined && celebration.statsDelta.fans !== 0 && (
                        <div className="p-3 bg-black/40 border border-white/15 rounded-lg">
                            <div className="text-[10px] uppercase opacity-70">New Fans</div>
                            <div className="text-xl font-black tabular-nums text-pink-400">
                                +{celebration.statsDelta.fans}
                            </div>
                        </div>
                    )}
                    {celebration.statsDelta?.rep !== undefined && celebration.statsDelta.rep !== 0 && (
                        <div className="p-3 bg-black/40 border border-white/15 rounded-lg">
                            <div className="text-[10px] uppercase opacity-70">Prestige</div>
                            <div className="text-xl font-black tabular-nums text-cyan-400">
                                +{celebration.statsDelta.rep} Rep
                            </div>
                        </div>
                    )}
                </div>

                {/* Yard FM Radio Broadcast Callout */}
                <div className="p-3.5 mb-5 bg-black/50 border border-purple-500/40 rounded-lg text-xs">
                    <div className="font-black text-purple-300 uppercase mb-1">📻 Yard FM On-Air Mention</div>
                    <p className="leading-relaxed">{celebration.radioShoutout}</p>
                </div>

                {/* Crew & Bandmate Reactions */}
                <div className="space-y-2.5 mb-6 max-h-48 overflow-y-auto pr-1">
                    <div className="text-xs font-black uppercase tracking-wider opacity-75">
                        Locker Room, Bandmates &amp; Alumni Reactions
                    </div>
                    {celebration.crewReactions.map(cr => (
                        <div
                            key={cr.id}
                            className="p-3 bg-black/35 border border-white/10 rounded-lg flex items-start gap-3 text-xs"
                        >
                            <div
                                className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-black text-black"
                                style={{ backgroundColor: cr.avatarColor }}
                            >
                                {cr.senderName.charAt(0)}
                            </div>
                            <div className="min-w-0 flex-grow">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold truncate">
                                        {cr.senderName} <span className="opacity-65 font-normal">&middot; {cr.role}</span>
                                    </span>
                                    <span className="text-[10px] opacity-60 shrink-0">{cr.timestamp}</span>
                                </div>
                                <p className="mt-1 leading-relaxed opacity-90">{cr.message}</p>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2">
                    {onOpenLeague && (
                        <Button onClick={() => { onClose(); onOpenLeague(); }} variant="secondary" className="flex-1 text-xs whitespace-nowrap">
                            🏆 VIEW NATIONAL POLL
                        </Button>
                    )}
                    {onTuneRadio && (
                        <Button onClick={() => { onClose(); onTuneRadio(); }} variant="secondary" className="flex-1 text-xs whitespace-nowrap">
                            📻 LISTEN ON RADIO
                        </Button>
                    )}
                    <Button onClick={onClose} variant="success" className="flex-1 text-xs font-black whitespace-nowrap">
                        🎉 CELEBRATE &amp; CONTINUE
                    </Button>
                </div>
            </div>
        </div>
    );
};
