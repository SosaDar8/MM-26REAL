import React, { useState, useEffect } from 'react';
import { GameState, Transaction, SectionKey, SectionNamesMap } from '../types';
import { REBRAND_COST, containsProfanity, DEFAULT_SECTION_NAMES, SECTION_METADATA, SECTION_NAME_PRESETS } from '../constants';
import { soundManager } from '../services/soundManager';

export type RebrandTab = 'BAND' | 'SCHOOL' | 'SECTIONS';

interface RebrandModalProps {
    isOpen: boolean;
    initialTab?: RebrandTab;
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    onClose: () => void;
}

export const RebrandModal: React.FC<RebrandModalProps> = ({
    isOpen,
    initialTab = 'BAND',
    gameState,
    setGameState,
    onClose
}) => {
    const [activeTab, setActiveTab] = useState<RebrandTab>(initialTab);
    const [inputName, setInputName] = useState('');
    const [sectionDraft, setSectionDraft] = useState<SectionNamesMap>({
        ...DEFAULT_SECTION_NAMES,
        ...(gameState.sectionNames || gameState.identity?.sectionNames || {})
    });
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
            setInputName(initialTab === 'BAND' ? (gameState.bandName || '') : (gameState.identity?.schoolName || ''));
            setSectionDraft({
                ...DEFAULT_SECTION_NAMES,
                ...(gameState.sectionNames || gameState.identity?.sectionNames || {})
            });
            setError(null);
            setSuccessMsg(null);
        }
    }, [isOpen, initialTab]);

    useEffect(() => {
        if (activeTab !== 'SECTIONS') {
            setInputName(activeTab === 'BAND' ? (gameState.bandName || '') : (gameState.identity?.schoolName || ''));
        }
        setError(null);
        setSuccessMsg(null);
    }, [activeTab]);

    if (!isOpen) return null;

    const bandChanges = gameState.bandNameChanges || 0;
    const schoolChanges = gameState.schoolNameChanges || 0;

    const isBandTab = activeTab === 'BAND';
    const currentName = isBandTab ? (gameState.bandName || 'UNNAMED') : (gameState.identity?.schoolName || 'UNNAMED');
    const changeCount = isBandTab ? bandChanges : schoolChanges;
    const isFree = changeCount === 0;
    const cost = isFree ? 0 : REBRAND_COST;
    const canAfford = isFree || gameState.funds >= cost;

    const handleApplyChange = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);

        const trimmed = inputName.trim();
        if (!trimmed) {
            setError(`Please enter a valid ${isBandTab ? 'band' : 'school'} name.`);
            return;
        }

        if (trimmed.length > 35) {
            setError('Name cannot exceed 35 characters.');
            return;
        }

        if (trimmed.toLowerCase() === currentName.toLowerCase()) {
            setError(`This is already your current ${isBandTab ? 'band' : 'school'} name.`);
            return;
        }

        if (containsProfanity(trimmed)) {
            setError('Inappropriate language detected. Please choose another name.');
            return;
        }

        if (!canAfford) {
            setError(`Insufficient funds! Rebranding requires $${cost.toLocaleString()} (Current funds: $${gameState.funds.toLocaleString()}).`);
            return;
        }

        setGameState(prev => {
            const now = Date.now();
            const newTransactions: Transaction[] = [...prev.transactions];

            if (cost > 0) {
                newTransactions.unshift({
                    id: `rebrand_${isBandTab ? 'band' : 'school'}_${now}`,
                    date: new Date().toLocaleDateString(),
                    category: 'UPGRADE',
                    description: `${isBandTab ? 'Band Rebrand' : 'School Charter Update'}: "${trimmed}"`,
                    amount: -cost,
                    type: 'EXPENSE'
                });
            }

            if (isBandTab) {
                return {
                    ...prev,
                    bandName: trimmed,
                    bandNameChanges: (prev.bandNameChanges || 0) + 1,
                    funds: prev.funds - cost,
                    transactions: newTransactions
                };
            } else {
                return {
                    ...prev,
                    identity: {
                        ...prev.identity,
                        schoolName: trimmed
                    },
                    schoolNameChanges: (prev.schoolNameChanges || 0) + 1,
                    funds: prev.funds - cost,
                    transactions: newTransactions
                };
            }
        });

        soundManager.playSuccess();
        setSuccessMsg(
            `Success! ${isBandTab ? 'Band' : 'School'} name updated to "${trimmed}" ${isFree ? '(1st time: FREE!)' : `(Cost: $${cost.toLocaleString()})`}.`
        );
    };

    const handleSaveSections = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMsg(null);

        const cleaned: SectionNamesMap = { ...DEFAULT_SECTION_NAMES };
        for (const key of Object.keys(SECTION_METADATA) as SectionKey[]) {
            const meta = SECTION_METADATA[key];
            const raw = (sectionDraft[key] || '').trim();
            if (raw && containsProfanity(raw)) {
                setError(`Inappropriate language detected in ${meta.label} section name.`);
                return;
            }
            cleaned[key] = (raw || DEFAULT_SECTION_NAMES[key]).slice(0, 28);
        }

        setGameState(prev => ({
            ...prev,
            sectionNames: cleaned,
            identity: {
                ...prev.identity,
                sectionNames: cleaned
            }
        }));
        soundManager.playSuccess();
        setSuccessMsg('Section Names updated across broadcasts, camera close-ups, MeTube & rosters! (FREE)');
    };

    const applyPreset = (presetId: string) => {
        const preset = SECTION_NAME_PRESETS.find(p => p.id === presetId);
        if (!preset) return;
        soundManager.playClick();
        setSectionDraft({ ...DEFAULT_SECTION_NAMES, ...preset.names });
        setError(null);
        setSuccessMsg(`Loaded "${preset.name}" tradition preset — click Save Section Names to apply.`);
    };

    const primaryColor = gameState.identity?.primaryColor || '#ef4444';
    const secondaryColor = gameState.identity?.secondaryColor || '#ffffff';

    return (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in font-sans">
            <div className="bg-[#121217] border-4 border-yellow-500 rounded-lg max-w-2xl w-full max-h-[92vh] shadow-[0_0_50px_rgba(234,179,8,0.25)] overflow-hidden flex flex-col text-white">
                
                {/* Header */}
                <div className="bg-gradient-to-r from-yellow-900/60 to-black p-4 border-b-2 border-yellow-500/40 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">🏷️</span>
                        <div>
                            <h2 className="text-xl font-black uppercase tracking-wider text-yellow-400 font-pixel">Official Rebranding & Sections</h2>
                            <p className="text-xs text-yellow-200/70">Customize Band Name, School Charter & Iconic Section Names</p>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        className="text-gray-400 hover:text-white hover:bg-white/10 w-8 h-8 rounded flex items-center justify-center font-bold text-xl transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Policy Notice & Treasury */}
                <div className="bg-black/50 px-6 py-3 border-b border-gray-800 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                    <div className="flex items-center gap-2 text-gray-300">
                        <span className="text-yellow-400 font-bold">📜 POLICY:</span>
                        <span>
                            {activeTab === 'SECTIONS'
                                ? <>Section names appear on <strong className="text-amber-300">Video Close-Ups</strong> & mixes — always <strong className="text-emerald-400">FREE</strong>.</>
                                : <>1st band/school change is <strong className="text-emerald-400">FREE</strong>. 2nd & onward costs <strong className="text-yellow-400">${REBRAND_COST.toLocaleString()}</strong>.</>}
                        </span>
                    </div>
                    <div className="bg-slate-900 border border-slate-700 px-3 py-1 rounded font-mono font-bold text-emerald-400">
                        TREASURY: ${gameState.funds.toLocaleString()}
                    </div>
                </div>

                {/* Tabs */}
                <div className="grid grid-cols-3 p-2 bg-black/40 gap-2 border-b border-gray-800 shrink-0">
                    <button
                        type="button"
                        onClick={() => { setActiveTab('BAND'); soundManager.playClick(); }}
                        className={`py-2.5 px-3 rounded font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'BAND'
                                ? 'bg-yellow-500 text-black shadow-lg font-pixel'
                                : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
                        }`}
                    >
                        <span>🎺</span>
                        <span>BAND NAME</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                            activeTab === 'BAND' ? 'bg-black text-yellow-400' : (bandChanges === 0 ? 'bg-emerald-600 text-white' : 'bg-yellow-600/80 text-white')
                        }`}>
                            {bandChanges === 0 ? 'FREE' : `$${REBRAND_COST}`}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('SCHOOL'); soundManager.playClick(); }}
                        className={`py-2.5 px-3 rounded font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'SCHOOL'
                                ? 'bg-yellow-500 text-black shadow-lg font-pixel'
                                : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
                        }`}
                    >
                        <span>🏫</span>
                        <span>SCHOOL</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                            activeTab === 'SCHOOL' ? 'bg-black text-yellow-400' : (schoolChanges === 0 ? 'bg-emerald-600 text-white' : 'bg-yellow-600/80 text-white')
                        }`}>
                            {schoolChanges === 0 ? 'FREE' : `$${REBRAND_COST}`}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('SECTIONS'); soundManager.playClick(); }}
                        className={`py-2.5 px-3 rounded font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'SECTIONS'
                                ? 'bg-amber-400 text-black shadow-lg font-pixel'
                                : 'bg-gray-800/80 text-gray-300 hover:bg-gray-700'
                        }`}
                    >
                        <span>🥁</span>
                        <span>SECTIONS</span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                            activeTab === 'SECTIONS' ? 'bg-black text-amber-300' : 'bg-emerald-600 text-white'
                        }`}>
                            FREE
                        </span>
                    </button>
                </div>

                {/* Form & Content */}
                {activeTab === 'SECTIONS' ? (
                    <form onSubmit={handleSaveSections} className="p-5 space-y-4 overflow-y-auto flex-1">
                        {/* Presets Bar */}
                        <div className="bg-slate-900/70 border border-amber-500/30 rounded-lg p-3">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[11px] font-black uppercase tracking-wider text-amber-400">
                                    👑 HBCU Section Tradition Presets
                                </span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSectionDraft({ ...DEFAULT_SECTION_NAMES });
                                        soundManager.playClick();
                                        setSuccessMsg('Loaded classic defaults — click Save Section Names to apply.');
                                    }}
                                    className="text-[10px] text-gray-400 hover:text-white underline cursor-pointer"
                                >
                                    Reset Defaults
                                </button>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {SECTION_NAME_PRESETS.map(preset => (
                                    <button
                                        key={preset.id}
                                        type="button"
                                        onClick={() => applyPreset(preset.id)}
                                        className="p-2 rounded bg-black/60 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-left transition-all cursor-pointer"
                                    >
                                        <div className="text-[11px] font-black text-amber-300 truncate">{preset.name}</div>
                                        <div className="text-[9px] text-gray-400 truncate">{preset.tradition}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Section Inputs Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {(Object.keys(SECTION_METADATA) as SectionKey[]).map(key => {
                                const meta = SECTION_METADATA[key];
                                const defName = DEFAULT_SECTION_NAMES[key];
                                return (
                                <div key={key} className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-1.5">
                                    <div className="flex items-center justify-between">
                                        <label className="text-[11px] font-black text-white flex items-center gap-1.5">
                                            <span>{meta.icon}</span>
                                            <span>{meta.label}</span>
                                        </label>
                                        <span className="text-[9px] text-amber-400/80 font-mono uppercase">{meta.shortTag}</span>
                                    </div>
                                    <input
                                        type="text"
                                        maxLength={28}
                                        value={sectionDraft[key] || ''}
                                        onChange={e => setSectionDraft(prev => ({ ...prev, [key]: e.target.value }))}
                                        placeholder={defName}
                                        className="w-full bg-black border border-gray-700 focus:border-amber-400 px-3 py-1.5 rounded text-xs font-bold text-yellow-200 outline-none transition-colors"
                                    />
                                </div>
                                );
                            })}
                        </div>

                        {error && (
                            <div className="bg-red-950/80 border border-red-500 p-3 rounded text-xs text-red-200 flex items-center gap-2">
                                <span>⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        {successMsg && (
                            <div className="bg-emerald-950/80 border border-emerald-500 p-3 rounded text-xs text-emerald-200 flex items-center gap-2">
                                <span>✅</span>
                                <span>{successMsg}</span>
                            </div>
                        )}

                        <div className="pt-1 flex items-center justify-between gap-3 sticky bottom-0 bg-[#121217] py-2 border-t border-gray-800">
                            <span className="text-[10px] text-gray-400">
                                Active close-ups boost that section to <strong className="text-yellow-400">LOUDEST IN MIX</strong>
                            </span>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded transition-colors cursor-pointer"
                                >
                                    Close
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2 rounded font-black text-xs uppercase tracking-wider bg-gradient-to-r from-amber-500 to-yellow-500 text-black hover:from-amber-400 hover:to-yellow-400 shadow-[0_0_15px_rgba(245,158,11,0.4)] cursor-pointer"
                                >
                                    🥁 Save Section Names (FREE)
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={handleApplyChange} className="p-6 space-y-5 overflow-y-auto flex-1">
                        {/* Status Badge Row */}
                        <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded border border-slate-800">
                            <div>
                                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">Current {isBandTab ? 'Band' : 'School'} Name</span>
                                <span className="text-base font-black text-yellow-300 font-pixel">{currentName}</span>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider block">Price For Next Change</span>
                                {isFree ? (
                                    <span className="inline-block bg-emerald-500/20 text-emerald-400 border border-emerald-500 px-2 py-0.5 rounded text-xs font-black animate-pulse">
                                        🎉 FREE (1st Time)
                                    </span>
                                ) : (
                                    <span className="inline-block bg-yellow-500/20 text-yellow-400 border border-yellow-500 px-2 py-0.5 rounded text-xs font-black">
                                        ${cost.toLocaleString()} (Changed {changeCount}x prior)
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Input Field */}
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                                New {isBandTab ? 'Band' : 'School'} Name:
                            </label>
                            <div className="relative">
                                <input
                                    type="text"
                                    maxLength={35}
                                    value={inputName}
                                    onChange={(e) => setInputName(e.target.value)}
                                    placeholder={isBandTab ? "e.g. The Sonic Thunder" : "e.g. Metro Tech Univ."}
                                    className="w-full bg-black border-2 border-gray-700 focus:border-yellow-400 px-4 py-3 rounded text-white font-pixel text-sm outline-none transition-colors"
                                />
                                <span className="absolute right-3 top-3 text-[10px] text-gray-500 font-mono">
                                    {inputName.length}/35
                                </span>
                            </div>
                        </div>

                        {/* Live Visual Preview */}
                        <div>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">
                                Live Preview
                            </span>
                            <div 
                                className="p-4 rounded border-2 border-dashed flex items-center justify-between gap-4 transition-all"
                                style={{ 
                                    borderColor: primaryColor,
                                    backgroundColor: 'rgba(0,0,0,0.6)'
                                }}
                            >
                                <div className="flex items-center gap-3">
                                    <div 
                                        className="w-10 h-10 rounded border-2 flex items-center justify-center text-xl font-bold font-pixel"
                                        style={{ 
                                            backgroundColor: primaryColor, 
                                            color: secondaryColor,
                                            borderColor: secondaryColor 
                                        }}
                                    >
                                        {isBandTab ? '🎺' : '🏫'}
                                    </div>
                                    <div>
                                        <div className="text-[10px] text-gray-400 font-bold uppercase">
                                            {isBandTab ? (gameState.identity?.schoolName || 'School') : 'Campus Charter'}
                                        </div>
                                        <div className="text-lg font-black text-white uppercase font-pixel tracking-wide">
                                            {inputName.trim() || `(Enter ${isBandTab ? 'Band' : 'School'} Name)`}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest">
                                    {gameState.identity?.mascot || 'BAND'}
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-950/80 border border-red-500 p-3 rounded text-xs text-red-200 flex items-center gap-2 animate-shake">
                                <span>⚠️</span>
                                <span>{error}</span>
                            </div>
                        )}

                        {successMsg && (
                            <div className="bg-emerald-950/80 border border-emerald-500 p-3 rounded text-xs text-emerald-200 flex items-center gap-2 animate-bounce-in">
                                <span>✅</span>
                                <span>{successMsg}</span>
                            </div>
                        )}

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs rounded transition-colors"
                            >
                                Close
                            </button>
                            <button
                                type="submit"
                                disabled={!canAfford || !inputName.trim() || inputName.trim().toLowerCase() === currentName.toLowerCase()}
                                className={`px-6 py-2.5 rounded font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer ${
                                    !canAfford || !inputName.trim() || inputName.trim().toLowerCase() === currentName.toLowerCase()
                                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed opacity-60'
                                        : isFree
                                            ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white hover:from-emerald-500 hover:to-teal-400 shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                                            : 'bg-gradient-to-r from-yellow-500 to-amber-600 text-black hover:from-yellow-400 hover:to-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                                }`}
                            >
                                {isFree ? (
                                    <>
                                        <span>✨</span>
                                        <span>Confirm New Name (FREE)</span>
                                    </>
                                ) : canAfford ? (
                                    <>
                                        <span>💰</span>
                                        <span>Pay ${cost.toLocaleString()} & Rebrand</span>
                                    </>
                                ) : (
                                    <>
                                        <span>❌</span>
                                        <span>Need ${cost.toLocaleString()} (Have ${gameState.funds.toLocaleString()})</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
};

