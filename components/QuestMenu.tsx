import React, { useState } from 'react';
import { GamePhase, GameState } from '../types';
import { Button } from './Button';
import {
    evaluateLiveQuests,
    getDynastyOverview,
    getSponsorContracts,
    EvaluatedQuest,
    SponsorContract,
} from '../services/progressionEngine';
import { soundManager } from '../services/soundManager';

interface QuestMenuProps {
    gameState: GameState;
    onBack: () => void;
    onClaimQuest: (questId: string) => void;
    onClaimContract: (contractId: string) => void;
    onNavigate?: (phase: GamePhase) => void;
}

export const QuestMenu: React.FC<QuestMenuProps> = ({
    gameState,
    onBack,
    onClaimQuest,
    onClaimContract,
    onNavigate,
}) => {
    const [activeTab, setActiveTab] = useState<'QUESTS' | 'CONTRACTS' | 'DYNASTY'>('QUESTS');
    const [claimBanner, setClaimBanner] = useState<string | null>(null);

    const dynasty = getDynastyOverview(gameState);
    const { quests, claimableCount: questClaims } = evaluateLiveQuests(gameState);
    const { contracts, claimableCount: contractClaims } = getSponsorContracts(gameState);

    const triggerBanner = (msg: string) => {
        setClaimBanner(msg);
        soundManager.playSuccess();
        setTimeout(() => setClaimBanner(curr => (curr === msg ? null : curr)), 3200);
    };

    const handleClaimQuestClick = (quest: EvaluatedQuest) => {
        if (!quest.canClaim) return;
        onClaimQuest(quest.id);
        triggerBanner(`Objective Cleared: ${quest.title} · ${quest.reward}`);
    };

    const handleClaimContractClick = (contract: SponsorContract) => {
        if (!contract.canClaim) return;
        onClaimContract(contract.id);
        triggerBanner(`Contract Paid: ${contract.title} · ${contract.rewardSummary}`);
    };

    const dailyQuests = quests.filter(q => q.type === 'DAILY');
    const seasonAndCareerQuests = quests.filter(q => q.type === 'SEASON' || q.type === 'CAREER');

    const renderQuestCard = (quest: EvaluatedQuest) => {
        const progress = Math.min(100, Math.round((quest.current / Math.max(1, quest.target)) * 100));
        return (
            <div
                key={quest.id}
                className={`p-4 rounded-xl border-2 transition-all ${
                    quest.claimed
                        ? 'bg-slate-900/50 border-slate-800 opacity-65'
                        : quest.canClaim
                            ? 'bg-emerald-950/35 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.18)]'
                            : 'bg-slate-900 border-slate-700'
                }`}
            >
                <div className="flex justify-between items-start gap-3 mb-1.5">
                    <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                            {quest.type} OBJECTIVE
                        </span>
                        <h3 className={`font-black text-base ${quest.claimed ? 'text-emerald-300 line-through' : 'text-white'}`}>
                            {quest.title}
                        </h3>
                    </div>
                    <span className="text-xs font-mono font-bold text-amber-300 shrink-0 text-right">
                        {quest.reward}
                    </span>
                </div>

                <p className="text-slate-300 text-xs mb-3 leading-relaxed">{quest.description}</p>

                <div className="w-full bg-black h-2.5 rounded-full overflow-hidden border border-slate-800 mb-3">
                    <div
                        className={`h-full transition-all duration-300 ${quest.completed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="flex justify-between items-center gap-2 text-xs">
                    <span className="font-mono text-slate-400 tabular-nums">
                        Progress: <strong className="text-white">{quest.current} / {quest.target}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                        {!quest.completed && quest.actionPhase && onNavigate && (
                            <button
                                type="button"
                                onClick={() => onNavigate(quest.actionPhase!)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded text-[11px] font-bold cursor-pointer"
                            >
                                Go: {quest.actionLabel} &rarr;
                            </button>
                        )}
                        {quest.canClaim ? (
                            <button
                                type="button"
                                onClick={() => handleClaimQuestClick(quest)}
                                className="px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-black rounded text-xs uppercase tracking-wide cursor-pointer shadow"
                            >
                                Claim Reward
                            </button>
                        ) : quest.claimed ? (
                            <span className="text-emerald-400 font-bold text-xs uppercase">Claimed ✓</span>
                        ) : (
                            <span className="text-slate-500 font-mono text-[11px]">Active</span>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="h-full bg-slate-950 text-white flex flex-col overflow-hidden">
            {/* Top Bar */}
            <header className="px-6 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
                <div>
                    <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
                        {gameState.mode === 'CAREER' ? 'Student Legacy & Eligibility Path' : 'Program Purpose & Championship Roadmap'}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                        {gameState.mode === 'CAREER' ? 'PERSONAL GOALS & LEGACY' : 'MISSION CONTROL & DYNASTY'}
                    </h1>
                </div>
                <Button onClick={onBack} variant="secondary">BACK TO HUB</Button>
            </header>

            <div className="flex-grow overflow-y-auto p-6 space-y-6">
                {claimBanner && (
                    <div className="p-3.5 rounded-xl bg-emerald-950 border-2 border-emerald-400 text-emerald-100 text-sm font-bold flex items-center justify-between shadow-lg">
                        <span>🏆 {claimBanner}</span>
                        <button onClick={() => setClaimBanner(null)} className="text-emerald-300 hover:text-white text-xs font-black cursor-pointer">DISMISS</button>
                    </div>
                )}

                {/* Dynasty Tier Hero Card */}
                <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/35 border-2 border-amber-500/40 rounded-2xl p-5 shadow-xl">
                    <div className="flex flex-col lg:flex-row justify-between gap-5 lg:items-center">
                        <div className="flex items-start gap-4">
                            <div className="w-14 h-14 rounded-xl bg-black/60 border border-amber-400/50 flex items-center justify-center text-3xl shrink-0">
                                {dynasty.currentTier.badge}
                            </div>
                            <div>
                                <div className="text-xs font-mono uppercase tracking-widest text-amber-300">
                                    {gameState.mode === 'CAREER' ? 'Current Player Standing' : 'Current Program Tier'}
                                </div>
                                <div className="text-2xl font-black text-white flex items-center gap-3 flex-wrap">
                                    <span>{dynasty.currentTier.name}</span>
                                    <span className="text-sm font-mono text-amber-300 tabular-nums">
                                        {dynasty.powerScore} / 100 POWER
                                    </span>
                                </div>
                                <p className="text-xs text-slate-300 mt-1">{dynasty.currentTier.perk}</p>
                            </div>
                        </div>

                        <div className="w-full lg:w-80 space-y-1.5">
                            <div className="flex justify-between text-xs font-mono">
                                <span className="text-slate-400">
                                    {dynasty.nextTier ? `Next Tier: ${dynasty.nextTier.name} (${dynasty.nextTier.minScore})` : 'Maximum Legacy Unlocked'}
                                </span>
                                <span className="text-amber-300 font-bold tabular-nums">{dynasty.progressToNext}%</span>
                            </div>
                            <div className="w-full h-3 bg-black rounded-full overflow-hidden border border-slate-700">
                                <div
                                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 transition-all duration-500"
                                    style={{ width: `${dynasty.progressToNext}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 4 Pillar Metrics */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800/90">
                        {dynasty.pillars.map(p => (
                            <div key={p.id} className="bg-black/45 border border-slate-800 rounded-lg p-3">
                                <div className="flex justify-between items-center text-[11px] font-bold text-slate-400 mb-1">
                                    <span className="truncate">{p.label}</span>
                                    <span className="font-mono text-white tabular-nums">{p.score}</span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-1.5">
                                    <div className="h-full bg-cyan-400" style={{ width: `${p.score}%` }} />
                                </div>
                                <div className="text-[11px] font-mono text-slate-300 truncate">{p.detail}</div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Tabs */}
                <div className="flex gap-2 border-b border-slate-800 pb-3 flex-wrap">
                    <button
                        type="button"
                        onClick={() => setActiveTab('QUESTS')}
                        className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer transition-colors ${
                            activeTab === 'QUESTS'
                                ? 'bg-amber-400 text-black'
                                : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                        }`}
                    >
                        Active Quests {questClaims > 0 ? `(${questClaims} Ready)` : ''}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('CONTRACTS')}
                        className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer transition-colors ${
                            activeTab === 'CONTRACTS'
                                ? 'bg-amber-400 text-black'
                                : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                        }`}
                    >
                        Sponsor Contracts {contractClaims > 0 ? `(${contractClaims} Ready)` : ''}
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('DYNASTY')}
                        className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider cursor-pointer transition-colors ${
                            activeTab === 'DYNASTY'
                                ? 'bg-amber-400 text-black'
                                : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                        }`}
                    >
                        Dynasty Roadmap & Next Moves
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'QUESTS' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="space-y-3">
                            <h2 className="text-sm font-black uppercase tracking-widest text-cyan-300 border-l-4 border-cyan-400 pl-3">
                                Daily Drills & Spotlights
                            </h2>
                            {dailyQuests.length > 0 ? dailyQuests.map(renderQuestCard) : (
                                <div className="text-slate-500 text-sm">No daily tasks active.</div>
                            )}
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-sm font-black uppercase tracking-widest text-amber-300 border-l-4 border-amber-400 pl-3">
                                Season & Career Milestones
                            </h2>
                            {seasonAndCareerQuests.length > 0 ? seasonAndCareerQuests.map(renderQuestCard) : (
                                <div className="text-slate-500 text-sm">No season goals active.</div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'CONTRACTS' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {contracts.map(contract => {
                            const pct = Math.min(100, Math.round((contract.current / Math.max(1, contract.target)) * 100));
                            return (
                                <div
                                    key={contract.id}
                                    className={`p-4 rounded-xl border-2 transition-all ${
                                        contract.claimed
                                            ? 'bg-slate-900/45 border-slate-800 opacity-65'
                                            : contract.canClaim
                                                ? 'bg-amber-950/35 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                                                : 'bg-slate-900 border-slate-700'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-3 mb-2">
                                        <div>
                                            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                                {contract.badgeIcon} {contract.sponsorName}
                                            </div>
                                            <h3 className="text-base font-black text-white">{contract.title}</h3>
                                        </div>
                                        <span className="text-xs font-mono font-bold text-amber-300 shrink-0">
                                            {contract.rewardSummary}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-300 mb-3">{contract.description}</p>
                                    <div className="w-full h-2.5 bg-black rounded-full overflow-hidden border border-slate-800 mb-3">
                                        <div
                                            className={`h-full ${contract.completed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="font-mono text-slate-400 tabular-nums">
                                            {contract.current} / {contract.target}
                                        </span>
                                        {contract.canClaim ? (
                                            <button
                                                type="button"
                                                onClick={() => handleClaimContractClick(contract)}
                                                className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-black font-black rounded text-xs uppercase cursor-pointer shadow"
                                            >
                                                Collect Payout
                                            </button>
                                        ) : contract.claimed ? (
                                            <span className="text-emerald-400 font-bold uppercase">Paid Out ✓</span>
                                        ) : (
                                            <span className="text-slate-500 font-mono">Contract Open</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {activeTab === 'DYNASTY' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-7 space-y-3">
                            <h2 className="text-sm font-black uppercase tracking-widest text-amber-300 border-l-4 border-amber-400 pl-3">
                                Tier Ladder ({dynasty.powerScore}/100 Current Power)
                            </h2>
                            <div className="space-y-2.5">
                                {dynasty.tiers.map(t => {
                                    const unlocked = dynasty.powerScore >= t.minScore;
                                    const isCurrent = dynasty.currentTier.id === t.id;
                                    return (
                                        <div
                                            key={t.id}
                                            className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                                                isCurrent
                                                    ? 'bg-amber-950/35 border-amber-400'
                                                    : unlocked
                                                        ? 'bg-slate-900 border-emerald-700/60'
                                                        : 'bg-slate-900/50 border-slate-800 opacity-75'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-2xl">{t.badge}</span>
                                                <div>
                                                    <div className="font-black text-sm text-white flex items-center gap-2">
                                                        <span>{t.name}</span>
                                                        {isCurrent && <span className="text-[10px] font-mono text-amber-300 uppercase">&middot; CURRENT</span>}
                                                    </div>
                                                    <div className="text-xs text-slate-400">{t.perk}</div>
                                                </div>
                                            </div>
                                            <div className="font-mono text-xs font-bold tabular-nums shrink-0 text-right">
                                                <div className={unlocked ? 'text-emerald-400' : 'text-slate-400'}>
                                                    {t.minScore} PWR
                                                </div>
                                                <div className="text-[10px] text-slate-500">
                                                    {unlocked ? 'UNLOCKED' : 'LOCKED'}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="lg:col-span-5 space-y-3">
                            <h2 className="text-sm font-black uppercase tracking-widest text-cyan-300 border-l-4 border-cyan-400 pl-3">
                                High-Impact Next Moves
                            </h2>
                            <div className="space-y-3">
                                {dynasty.nextMoves.map(move => (
                                    <div key={move.id} className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">
                                        <div className="flex justify-between items-start gap-2">
                                            <div className="font-black text-sm text-white">{move.title}</div>
                                            <span className={`text-[10px] font-mono font-bold ${move.priority === 'HIGH' ? 'text-amber-300' : 'text-slate-400'}`}>
                                                {move.priority} IMPACT
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 leading-relaxed">{move.why}</p>
                                        {move.targetPhase && onNavigate && (
                                            <button
                                                type="button"
                                                onClick={() => onNavigate(move.targetPhase!)}
                                                className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded uppercase cursor-pointer"
                                            >
                                                {move.ctaLabel} &rarr;
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
