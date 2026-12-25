
import React, { useState, useRef, useEffect } from 'react';
import { GamePhase, GameState, Transaction, Message, PhoneSettings } from '../types';
import { BankApp } from './BankApp';
import { MessageApp } from './MessageApp';
import { StatsApp } from './StatsApp';
import { WALLPAPERS, GAME_VERSION } from '../constants';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import {
    AUTO_SAVE_KEY,
    SAVE_SLOT_PREFIX,
    compactGameStateForSave,
    deleteSaveKey,
    getSaveSlotsSummaryAsync,
    getSaveSlotsSummarySync,
    hydrateLoadedGameState,
    readRawLocalStorageCompacted,
    readSaveKeyAsync,
    saveGameWithSlots,
    writeSaveKey,
} from '../services/saveStorage';

interface SaveSlotInfo {
    id: number;
    empty: boolean;
    date?: string;
    name?: string;
    school?: string;
    mode?: string;
    funds?: number;
    reputation?: number;
}

interface PhoneUIProps {
    gameState: GameState;
    setPhase: (phase: GamePhase) => void;
    onTransaction: (t: Transaction) => void;
    onMessageAction?: (action: string, message: Message) => void;
    onSendMessage?: (text: string, contactId: string) => void;
    onUpdateSettings?: (settings: PhoneSettings) => void;
    onUpdateGameSettings?: (settings: any) => void;
    onStartEvent?: (eventId: string) => void; 
    setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
}

export const PhoneUI: React.FC<PhoneUIProps> = ({ 
    gameState, 
    setPhase, 
    onTransaction, 
    onMessageAction, 
    onSendMessage, 
    onUpdateSettings, 
    onUpdateGameSettings, 
    onStartEvent,
    setGameState 
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeApp, setActiveApp] = useState<string | null>(null);
    const [saveSlots, setSaveSlots] = useState<SaveSlotInfo[]>([]);
    const [quickSaveFeedback, setQuickSaveFeedback] = useState<string | null>(null);
    const fileImportInputRef = useRef<HTMLInputElement>(null);

    const togglePhone = () => setIsOpen(!isOpen);

    const refreshSaveSlots = () => {
        setSaveSlots(getSaveSlotsSummarySync(3));
        void getSaveSlotsSummaryAsync(3).then((asyncSlots) => {
            setSaveSlots(asyncSlots);
        });
    };

    // Refresh slots whenever the phone or save app opens
    useEffect(() => {
        if (isOpen && activeApp === 'SAVE') {
            refreshSaveSlots();
        }
    }, [isOpen, activeApp]);

    const handleQuickSave = async () => {
        try {
            const res = await saveGameWithSlots(gameState, 1);
            if (!res.ok) throw new Error('Save failed');
            soundManager.playSuccess();
            window.dispatchEvent(new CustomEvent('mf-app-toast', {
                detail: { title: 'Game Saved (Phone)', subtitle: `Auto-save & Slot 1 updated at ${res.timestamp}`, tone: 'success' }
            }));
            setQuickSaveFeedback(`Saved at ${res.timestamp}`);
            setTimeout(() => setQuickSaveFeedback(null), 3000);
            refreshSaveSlots();
        } catch (e) {
            setQuickSaveFeedback('Error: Storage full');
        }
    };

    const handleSaveGame = async (slotId: number) => {
        try {
            const res = await saveGameWithSlots(gameState, slotId);
            if (!res.ok) throw new Error('Save failed');
            soundManager.playSuccess();
            window.dispatchEvent(new CustomEvent('mf-app-toast', {
                detail: { title: 'Slot Saved', subtitle: `Saved to Slot ${slotId} at ${res.timestamp}`, tone: 'success' }
            }));
            setQuickSaveFeedback(`Saved to Slot ${slotId}!`);
            setTimeout(() => setQuickSaveFeedback(null), 3000);
            refreshSaveSlots();
        } catch (e) {
            setQuickSaveFeedback('Save error');
        }
    };

    const handleLoadGame = async (slotId: number) => {
        try {
            const loaded = await readSaveKeyAsync(`${SAVE_SLOT_PREFIX}${slotId}`);
            if (!loaded) return;
            await writeSaveKey(AUTO_SAVE_KEY, loaded);
            if (setGameState) {
                setGameState(loaded);
            }
            soundManager.playSuccess();
            window.dispatchEvent(new CustomEvent('mf-app-toast', {
                detail: { title: 'Game Loaded', subtitle: `Loaded Slot ${slotId} (${loaded.bandName || 'Band'})`, tone: 'success' }
            }));
            setQuickSaveFeedback(`Slot ${slotId} Loaded!`);
            setTimeout(() => setQuickSaveFeedback(null), 3000);
            refreshSaveSlots();
        } catch (e) {
            setQuickSaveFeedback('Load failed');
        }
    };

    const handleDeleteSlot = async (slotId: number) => {
        try {
            await deleteSaveKey(`${SAVE_SLOT_PREFIX}${slotId}`);
            soundManager.playClick();
            refreshSaveSlots();
            setQuickSaveFeedback(`Slot ${slotId} cleared.`);
            setTimeout(() => setQuickSaveFeedback(null), 3000);
        } catch (e) {
            // ignore
        }
    };

    const handleExportBackup = () => {
        try {
            const backup = {
                format: 'MARCH_FURY_SAVE_BACKUP',
                version: GAME_VERSION || '1.0',
                exportedAt: new Date().toISOString(),
                activeGame: compactGameStateForSave(gameState),
                slots: {
                    slot1: readRawLocalStorageCompacted('MF_SAVE_1'),
                    slot2: readRawLocalStorageCompacted('MF_SAVE_2'),
                    slot3: readRawLocalStorageCompacted('MF_SAVE_3'),
                    autoSave: readRawLocalStorageCompacted(AUTO_SAVE_KEY)
                }
            };
            const jsonStr = JSON.stringify(backup, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const safeName = (gameState.bandName || 'band').toLowerCase().replace(/[^a-z0-9]/g, '_');
            a.download = `march_fury_phone_save_${safeName}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            soundManager.playSuccess();
            setQuickSaveFeedback('Exported save JSON!');
            setTimeout(() => setQuickSaveFeedback(null), 3000);
        } catch (e) {
            setQuickSaveFeedback('Export failed');
        }
    };

    const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const text = event.target?.result as string;
                const parsed = JSON.parse(text);
                let stateToApply: GameState | null = null;
                if (parsed.format === 'MARCH_FURY_SAVE_BACKUP' && parsed.activeGame) {
                    stateToApply = parsed.activeGame;
                    if (parsed.slots?.slot1) {
                        try { await writeSaveKey('MF_SAVE_1', JSON.parse(parsed.slots.slot1)); } catch {}
                    }
                    if (parsed.slots?.slot2) {
                        try { await writeSaveKey('MF_SAVE_2', JSON.parse(parsed.slots.slot2)); } catch {}
                    }
                    if (parsed.slots?.slot3) {
                        try { await writeSaveKey('MF_SAVE_3', JSON.parse(parsed.slots.slot3)); } catch {}
                    }
                } else if (parsed.bandName || parsed.funds !== undefined || parsed.members) {
                    stateToApply = parsed as GameState;
                }
                if (stateToApply) {
                    const hydrated = hydrateLoadedGameState(stateToApply);
                    hydrated.lastSaveDate = new Date().toLocaleString();
                    await saveGameWithSlots(hydrated, 1);
                    if (setGameState) {
                        setGameState(hydrated);
                    }
                    soundManager.playSuccess();
                    window.dispatchEvent(new CustomEvent('mf-app-toast', {
                        detail: { title: 'Save Restored', subtitle: `Restored ${hydrated.bandName || 'Band'}`, tone: 'success' }
                    }));
                    setQuickSaveFeedback('Backup Restored!');
                    setTimeout(() => setQuickSaveFeedback(null), 3000);
                    refreshSaveSlots();
                } else {
                    setQuickSaveFeedback('Invalid JSON format');
                }
            } catch (err) {
                setQuickSaveFeedback('Failed to read file');
            }
        };
        reader.readAsText(file);
        if (e.target) e.target.value = '';
    };

    const isCareerMode = gameState.mode === 'CAREER';
    const career = gameState.career;
    const activeMessages = isCareerMode ? (career?.messages || []) : gameState.messages;
    const unreadCount = activeMessages.filter(m => !m.read).length;
    const wallpaperColor = WALLPAPERS.find(w => w.id === gameState.phoneSettings?.wallpaper)?.color || '#0f172a';

    const [showWipeConfirm, setShowWipeConfirm] = useState(false);
    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
    }>({ isOpen: false, title: '', message: '' });

    // Renders the specific app content
    const renderAppContent = () => {
        switch(activeApp) {
            case 'BANK': return <BankApp gameState={gameState} onTransaction={onTransaction} onBack={() => setActiveApp(null)} />;
            case 'MESSAGES': 
                return (
                    <MessageApp 
                        gameState={{
                            ...gameState,
                            messages: activeMessages
                        }} 
                        onSendMessage={(text, cid) => { if (onSendMessage) onSendMessage(text, cid); }} 
                        onAction={(a, m) => { if(onMessageAction) onMessageAction(a, m); }} 
                        onBack={() => setActiveApp(null)} 
                    />
                );
            case 'STATS': return <StatsApp gameState={gameState} onBack={() => setActiveApp(null)} />;
            case 'SAVE':
                return (
                    <div className="h-full bg-slate-900 text-white p-3.5 flex flex-col justify-between overflow-y-auto">
                        <div className="space-y-3">
                            <div className="flex items-center justify-between border-b border-gray-700 pb-2 mb-1">
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setActiveApp(null)} className="text-gray-400 hover:text-white font-bold text-base cursor-pointer">←</button>
                                    <span className="text-lg">💾</span>
                                    <h2 className="font-bold text-sm text-yellow-400 uppercase tracking-wider">Save &amp; Backup</h2>
                                </div>
                                <button onClick={() => setActiveApp(null)} className="text-gray-400 hover:text-white text-xs font-bold px-2 py-0.5 rounded bg-gray-800">Close</button>
                            </div>

                            {/* Quick Save Feedback Banner */}
                            {quickSaveFeedback && (
                                <div className="bg-emerald-900/90 border border-emerald-400 text-emerald-100 text-xs py-1.5 px-3 rounded flex items-center justify-between animate-fade-in shadow-sm">
                                    <span>✓ {quickSaveFeedback}</span>
                                    <span className="text-[10px] text-emerald-300">Auto-saved</span>
                                </div>
                            )}

                            {/* Quick 1-Tap Save Button */}
                            <button 
                                onClick={handleQuickSave}
                                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white p-2.5 rounded-xl border border-emerald-400 shadow-md flex items-center justify-center gap-2 active:scale-95 transition-transform cursor-pointer"
                            >
                                <span className="text-lg">⚡</span>
                                <div className="text-left leading-tight">
                                    <div className="font-black text-xs uppercase tracking-wide">1-Tap Quick Save</div>
                                    <div className="text-[10px] text-emerald-100 font-sans">Syncs Slot 1 &amp; Auto-Save</div>
                                </div>
                            </button>

                            {/* Save Slots List */}
                            <div className="space-y-2">
                                <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Save Slots (1-3)</div>
                                {saveSlots.map(slot => (
                                    <div key={slot.id} className="bg-slate-800 border border-slate-700 rounded-lg p-2.5 space-y-1.5">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-black text-xs text-white">SLOT {slot.id}</span>
                                                    <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${slot.empty ? 'bg-gray-700 text-gray-400' : 'bg-emerald-900 text-emerald-300'}`}>
                                                        {slot.empty ? 'EMPTY' : 'SAVED'}
                                                    </span>
                                                </div>
                                                <div className="text-[11px] text-yellow-300 font-bold mt-0.5">
                                                    {slot.empty ? 'Empty Slot - Ready to Save' : slot.name}
                                                </div>
                                                {!slot.empty && (
                                                    <div className="text-[9px] text-gray-400">
                                                        {slot.date} • {slot.mode} {slot.funds !== undefined ? `• $${slot.funds.toLocaleString()}` : ''}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex gap-1.5 pt-1 border-t border-slate-700/60">
                                            <button 
                                                onClick={() => handleSaveGame(slot.id)}
                                                className="flex-1 bg-green-700 hover:bg-green-600 text-white text-[10px] font-bold py-1 px-2 rounded cursor-pointer transition-colors"
                                            >
                                                💾 {slot.empty ? 'Save Here' : 'Overwrite'}
                                            </button>
                                            {!slot.empty && (
                                                <>
                                                    <button 
                                                        onClick={() => handleLoadGame(slot.id)}
                                                        className="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-[10px] font-bold py-1 px-2 rounded cursor-pointer transition-colors"
                                                    >
                                                        📂 Load
                                                    </button>
                                                    <button 
                                                        onClick={() => handleDeleteSlot(slot.id)}
                                                        className="bg-red-800/80 hover:bg-red-700 text-white text-[10px] font-bold py-1 px-2 rounded cursor-pointer transition-colors"
                                                        title="Erase Slot"
                                                    >
                                                        🗑️
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Export / Import File Section */}
                            <div className="pt-2 border-t border-gray-800 space-y-1.5">
                                <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">File Backup (JSON)</div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={handleExportBackup}
                                        className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-gray-200 text-[10px] font-bold py-1.5 px-2 rounded flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                        <span>📥</span> <span>Export JSON</span>
                                    </button>
                                    <input 
                                        type="file" 
                                        accept=".json,application/json" 
                                        ref={fileImportInputRef} 
                                        onChange={handleImportBackup} 
                                        className="hidden" 
                                    />
                                    <button 
                                        onClick={() => fileImportInputRef.current?.click()}
                                        className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-gray-200 text-[10px] font-bold py-1.5 px-2 rounded flex items-center justify-center gap-1 cursor-pointer"
                                    >
                                        <span>📤</span> <span>Restore JSON</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button onClick={() => setActiveApp(null)} className="mt-3 w-full bg-gray-800 hover:bg-gray-700 py-1.5 rounded text-xs font-bold text-gray-300">
                            ← Return to Phone
                        </button>
                    </div>
                );
            case 'SETTINGS':
                const currentDevMode = gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC';
                return (
                    <div className="h-full bg-slate-900 text-white p-4 flex flex-col justify-between overflow-y-auto">
                        <div className="space-y-4 text-xs">
                            <div className="flex items-center gap-2 border-b border-gray-700 pb-3 mb-2">
                                <span className="text-xl">⚙️</span>
                                <h2 className="font-bold text-lg text-white">System Settings</h2>
                            </div>

                            {/* Wallpaper selection */}
                            <div>
                                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">WALLPAPER</label>
                                <div className="grid grid-cols-4 gap-1.5">
                                    {WALLPAPERS.map(wp => (
                                        <button 
                                            key={wp.id}
                                            onClick={() => onUpdateSettings && onUpdateSettings({...gameState.phoneSettings, wallpaper: wp.id})}
                                            className={`h-9 rounded border-2 transition-all ${gameState.phoneSettings.wallpaper === wp.id ? 'border-yellow-400 scale-105 shadow-sm' : 'border-gray-700 hover:border-gray-500'}`}
                                            style={{ backgroundColor: wp.color }}
                                            title={wp.name}
                                        ></button>
                                    ))}
                                </div>
                            </div>

                            {/* UI Zoom */}
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="font-bold text-gray-400 uppercase">UI ZOOM / SCALE</label>
                                    <span className="font-mono font-bold text-blue-400">{gameState.settings?.uiScale || 100}%</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="70" 
                                    max="140" 
                                    step="5"
                                    value={gameState.settings?.uiScale || 100}
                                    onChange={(e) => onUpdateGameSettings && onUpdateGameSettings({ ...gameState.settings, uiScale: parseInt(e.target.value) })}
                                    className="w-full accent-blue-600 cursor-pointer"
                                />
                                <div className="grid grid-cols-5 gap-1 mt-1">
                                    {[75, 90, 100, 115, 130].map(val => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => onUpdateGameSettings && onUpdateGameSettings({ ...gameState.settings, uiScale: val })}
                                            className={`py-0.5 text-[10px] font-bold rounded border transition-colors cursor-pointer ${
                                                (gameState.settings?.uiScale || 100) === val
                                                    ? 'bg-blue-600 border-blue-500 text-white'
                                                    : 'bg-slate-800 border-slate-700 text-gray-300 hover:bg-slate-700'
                                            }`}
                                        >
                                            {val}%
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-4 text-xs">
                                <div>
                                    <label className="block font-bold text-gray-400 uppercase mb-2">Device & Input Mode</label>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {[
                                            { id: 'PC', label: 'PC', icon: '🖥️' },
                                            { id: 'MOBILE', label: 'Mobile', icon: '📱' },
                                            { id: 'TABLET', label: 'Tablet', icon: '📲' },
                                        ].map(m => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => {
                                                    if (onUpdateGameSettings) {
                                                        onUpdateGameSettings({
                                                            ...gameState.settings,
                                                            inputMode: m.id,
                                                            deviceMode: m.id
                                                        });
                                                    }
                                                }}
                                                className={`py-2 px-1 rounded flex flex-col items-center gap-1 border font-bold transition-all ${
                                                    currentDevMode === m.id
                                                        ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                                                        : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                                }`}
                                            >
                                                <span className="text-base">{m.icon}</span>
                                                <span className="text-[10px]">{m.label}</span>
                                            </button>
                                        ))}
                                    </div>
                                    <div className="text-[10px] text-gray-400 mt-1.5 italic">
                                        {currentDevMode === 'PC' && 'Optimized for keyboard (D, F, J, K keys + Shift to crank)'}
                                        {currentDevMode === 'MOBILE' && 'Optimized for smartphone touch lanes and on-screen Hold Crank'}
                                        {currentDevMode === 'TABLET' && 'Optimized for wide tablet touch, dual lane indicators & crank'}
                                    </div>
                                </div>

                                <div className="border-t border-gray-800 pt-3">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-gray-300 font-bold">Master Volume</span>
                                        <span className="text-yellow-400 font-mono">{gameState.settings.masterVolume}%</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max="100" 
                                        value={gameState.settings.masterVolume} 
                                        onChange={(e) => {
                                            if (onUpdateGameSettings) {
                                                onUpdateGameSettings({
                                                    ...gameState.settings,
                                                    masterVolume: parseInt(e.target.value)
                                                });
                                            }
                                        }}
                                        className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer" 
                                    />
                                </div>

                                <div className="border-t border-gray-800 pt-3 flex items-center justify-between">
                                    <span className="text-gray-300 font-bold">Retro CRT Filter</span>
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            if (onUpdateGameSettings) {
                                                onUpdateGameSettings({
                                                    ...gameState.settings,
                                                    retroMode: !gameState.settings.retroMode
                                                });
                                            }
                                        }}
                                        className={`px-3 py-1 rounded text-[11px] font-bold ${
                                            gameState.settings.retroMode ? 'bg-green-600 text-white' : 'bg-gray-700 text-gray-400'
                                        }`}
                                    >
                                        {gameState.settings.retroMode ? 'ON' : 'OFF'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <button 
                            type="button"
                            onClick={() => setActiveApp(null)} 
                            className="w-full bg-blue-600 hover:bg-blue-500 py-2 rounded font-bold text-xs uppercase tracking-wider mt-4"
                        >
                            Done
                        </button>
                    </div>
                );
            case 'RADIO':
                return (
                    <div className="h-full bg-slate-900 text-white p-4 flex flex-col justify-between">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-gray-700 pb-3">
                                <span className="font-bold text-base">📻 Yard FM Radio</span>
                                <span className="text-[11px] font-mono text-cyan-400">{gameState.radioStationId || 'FM_98_7'}</span>
                            </div>
                            <div className="bg-black/50 p-4 rounded-xl border border-cyan-500/40 text-center space-y-2">
                                <div className="text-xs uppercase font-bold text-amber-400">On The Airwaves</div>
                                <div className="text-sm font-black">Tap below to play beats or tune stations while you play!</div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('mf-radio-command', { detail: { action: 'TOGGLE' } }))}
                                    className="py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-bold text-xs"
                                >
                                    ▶ PLAY / ⏸
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('mf-radio-command', { detail: { action: 'NEXT' } }))}
                                    className="py-3 bg-blue-600 hover:bg-blue-500 rounded-lg font-bold text-xs"
                                >
                                    ⏭ NEXT SONG
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent('mf-radio-command', { detail: { action: 'CYCLE_STATION' } }))}
                                    className="py-3 bg-purple-600 hover:bg-purple-500 rounded-lg font-bold text-xs col-span-2"
                                >
                                    📡 SWITCH STATION (4 CHANNELS)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setActiveApp(null); setIsOpen(false); window.dispatchEvent(new CustomEvent('mf-open-radio')); }}
                                    className="py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-lg font-black text-xs col-span-2"
                                >
                                    🎙️ OPEN FULL RADIO STUDIO &amp; SHOUTOUTS
                                </button>
                            </div>
                        </div>
                        <button onClick={() => setActiveApp(null)} className="w-full bg-slate-700 hover:bg-slate-600 py-2 rounded font-bold text-xs">
                            Back Home
                        </button>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <>
            {/* Minimized Icon (only if closed) */}
            {!isOpen && (
                <div 
                    onClick={togglePhone}
                    className="fixed right-2.5 z-50 w-10 h-10 sm:w-12 sm:h-12 bg-black rounded-xl border-2 border-gray-500 shadow-xl cursor-pointer hover:scale-105 transition-transform flex items-center justify-center overflow-hidden"
                    style={{ bottom: 'calc(max(0.55rem, env(safe-area-inset-bottom)) + 2.9rem)' }}
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 opacity-80"></div>
                    <span className="text-2xl sm:text-3xl relative z-10">📱</span>
                    {unreadCount > 0 && (
                        <div className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full text-[9px] sm:text-[10px] flex items-center justify-center text-white font-bold border border-white">
                            {unreadCount}
                        </div>
                    )}
                </div>
            )}

            {/* Phone Container */}
            <div className={`fixed bottom-3 right-3 z-50 transition-all duration-300 transform ${isOpen ? 'translate-y-0 opacity-100' : 'translate-y-[120%] opacity-0 pointer-events-none'}`}>
                <div className="relative w-[min(300px,calc(100vw-1.5rem))] h-[min(580px,calc(100dvh-2rem))] bg-black rounded-[2.5rem] sm:rounded-[3rem] border-8 border-gray-800 shadow-2xl p-2.5 sm:p-3">
                    
                    {/* PHYSICAL BUTTONS (Power/Volume) */}
                    <div 
                        className="absolute right-[-12px] top-24 w-1.5 h-16 bg-gray-700 rounded-r-md cursor-pointer hover:bg-gray-600 active:bg-gray-800 shadow-md transition-colors"
                        onClick={togglePhone}
                        title="Power Button"
                    ></div>
                    <div className="absolute left-[-12px] top-20 w-1.5 h-8 bg-gray-700 rounded-l-md"></div>
                    <div className="absolute left-[-12px] top-32 w-1.5 h-8 bg-gray-700 rounded-l-md"></div>

                    {/* Notch & Camera */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-b-xl z-20"></div>

                    {/* Screen */}
                    <div className="w-full h-full bg-white rounded-[2rem] overflow-hidden relative">
                        
                        {/* Status Bar */}
                        <div className="absolute top-0 w-full h-8 bg-black/20 backdrop-blur-md z-10 flex justify-between items-center px-6 text-white text-[10px] font-bold">
                            <span>{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                            <div className="flex gap-1">
                                <span>📶</span>
                                <span>🔋</span>
                            </div>
                        </div>

                        {/* Wallpaper */}
                        <div className="absolute inset-0 z-0" style={{ backgroundColor: wallpaperColor }}>
                            {/* Pattern Overlay */}
                            <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                        </div>

                        {/* Main UI */}
                        {activeApp ? (
                            <div className="relative z-10 h-full pt-8 pb-4 animate-fade-in bg-slate-900">
                                {renderAppContent()}
                            </div>
                        ) : (
                            <div className="relative z-10 h-full pt-10 pb-4 flex flex-col justify-between px-3.5 overflow-y-auto">
                                {/* Widgets */}
                                <div className="space-y-2.5">
                                    <div className="bg-white/20 backdrop-blur-md rounded-2xl p-3 text-white shadow-sm cursor-pointer hover:bg-white/30 transition-colors" onClick={() => setActiveApp('STATS')}>
                                        <div className="text-[10px] font-bold opacity-80 uppercase">{isCareerMode ? 'Student Standing' : 'Band Status'}</div>
                                        <div className="text-xl font-black leading-tight">
                                            {isCareerMode ? `${((career?.academics || 80) / 25).toFixed(2)} GPA` : `${gameState.fans.toLocaleString()} Fans`}
                                        </div>
                                        <div className="text-[11px] mt-0.5 truncate">
                                            {isCareerMode 
                                                ? `Rank: ${career?.rank || 'P4 (ALTERNATE)'} • ${career?.instrument}` 
                                                : `Next Event: ${gameState.schedule.find(e=>!e.completed)?.name || "None"}`}
                                        </div>
                                    </div>
                                    
                                    <div className="flex gap-2.5">
                                        <button
                                            type="button"
                                            className="bg-blue-500/85 backdrop-blur-md rounded-2xl p-2.5 text-white shadow-sm flex-1 cursor-pointer hover:bg-blue-500 transition-colors text-left"
                                            onClick={() => setActiveApp('BANK')}
                                        >
                                            <div className="text-lg">{isCareerMode ? '💳' : '🏦'}</div>
                                            <div className="text-xs font-bold mt-0.5">{isCareerMode ? 'Wallet' : 'Bank'}</div>
                                            <div className="text-[10px]">${isCareerMode ? (career?.wallet || 0) : gameState.funds}</div>
                                        </button>
                                        <button
                                            type="button"
                                            className="bg-emerald-600/90 backdrop-blur-md rounded-2xl p-2.5 text-white shadow-sm flex-1 cursor-pointer hover:bg-emerald-500 transition-colors text-left border border-emerald-300/40"
                                            onClick={() => setActiveApp('SAVE')}
                                        >
                                            <div className="text-lg">💾</div>
                                            <div className="text-xs font-bold mt-0.5">Save / Load</div>
                                            <div className="text-[10px] text-emerald-100">Slots &amp; Backup</div>
                                        </button>
                                    </div>
                                </div>

                                {/* App Grid */}
                                <div className="bg-white/20 backdrop-blur-xl rounded-[1.75rem] p-3 grid grid-cols-4 gap-3 mt-auto mb-1.5">
                                    {/* Row 1 */}
                                    <button onClick={() => setActiveApp('MESSAGES')} className="flex flex-col items-center gap-1 group relative cursor-pointer" title="Messages">
                                        <div className="w-11 h-11 bg-green-500 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">💬</div>
                                        {unreadCount > 0 && <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 rounded-full text-white text-xs flex items-center justify-center font-bold border-2 border-white">{unreadCount}</div>}
                                    </button>
                                    <button onClick={() => setPhase(GamePhase.VIDEO_APP)} className="flex flex-col items-center gap-1 group cursor-pointer" title="MeTube">
                                        <div className="w-11 h-11 bg-red-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">▶</div>
                                    </button>
                                    <button onClick={() => setPhase(GamePhase.MEDIA)} className="flex flex-col items-center gap-1 group cursor-pointer" title="InstaTweet">
                                        <div className="w-11 h-11 bg-blue-400 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🐦</div>
                                    </button>
                                    <button onClick={() => setActiveApp('SETTINGS')} className="flex flex-col items-center gap-1 group cursor-pointer" title="Settings">
                                        <div className="w-11 h-11 bg-gray-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">⚙️</div>
                                    </button>

                                    {/* Row 2: Mode Specific Apps */}
                                    {isCareerMode ? (
                                        <>
                                            <button onClick={() => setPhase(GamePhase.STORE)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Campus Bookstore">
                                                <div className="w-11 h-11 bg-amber-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🛍️</div>
                                            </button>
                                            <button onClick={() => setPhase(GamePhase.CAMPUS_MAP)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Campus Map">
                                                <div className="w-11 h-11 bg-emerald-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🗺️</div>
                                            </button>
                                            <button onClick={() => { setActiveApp(null); setPhase(GamePhase.CAREER_HUB); }} className="flex flex-col items-center gap-1 group cursor-pointer" title="Student Dorm">
                                                <div className="w-11 h-11 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🏠</div>
                                            </button>
                                            <button onClick={() => setActiveApp('STATS')} className="flex flex-col items-center gap-1 group cursor-pointer" title="Student Portal">
                                                <div className="w-11 h-11 bg-purple-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🎓</div>
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => setPhase(GamePhase.RECRUITMENT)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Recruit">
                                                <div className="w-11 h-11 bg-indigo-500 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🤝</div>
                                            </button>
                                            <button onClick={() => setPhase(GamePhase.EDITOR)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Drill Editor">
                                                <div className="w-11 h-11 bg-yellow-500 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">📐</div>
                                            </button>
                                            <button onClick={() => setPhase(GamePhase.BAND_OFFICE)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Band Office">
                                                <div className="w-11 h-11 bg-amber-700 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">🏢</div>
                                            </button>
                                            <button onClick={() => setPhase(GamePhase.UNIFORM_EDITOR)} className="flex flex-col items-center gap-1 group cursor-pointer" title="Uniform Editor">
                                                <div className="w-11 h-11 bg-purple-600 rounded-xl flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform">👕</div>
                                            </button>
                                        </>
                                    )}
                                    {/* Row 3: Save, Yard FM Radio & National Poll Network */}
                                    <button onClick={() => setActiveApp('SAVE')} className="flex flex-col items-center gap-1 group cursor-pointer" title="Save & Backup">
                                        <div className="w-full h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-sm font-black text-white shadow-lg group-hover:scale-105 transition-transform">
                                            💾
                                        </div>
                                    </button>
                                    <button onClick={() => setActiveApp('RADIO')} className="flex flex-col items-center gap-1 group cursor-pointer col-span-1" title="Yard FM Radio">
                                        <div className="w-full h-10 bg-cyan-600 rounded-xl flex items-center justify-center text-sm font-black text-white shadow-lg group-hover:scale-105 transition-transform">
                                            📻
                                        </div>
                                    </button>
                                    <button onClick={() => { setIsOpen(false); window.dispatchEvent(new CustomEvent('mf-open-league')); }} className="flex flex-col items-center gap-1 group cursor-pointer col-span-2" title="National Poll & Crew">
                                        <div className="w-full h-10 bg-amber-500 rounded-xl flex items-center justify-center gap-1 text-[11px] font-black text-black shadow-lg group-hover:scale-105 transition-transform">
                                            <span>🏆</span><span>POLL &amp; CREW</span>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Home Indicator */}
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-32 h-1 bg-black/50 rounded-full z-20 cursor-pointer" onClick={() => setActiveApp(null)}></div>
                    </div>
                </div>
            </div>
            {modalConfig.isOpen && (
                <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-center p-4">
                    <div className="bg-slate-900 border-2 border-slate-600 p-6 max-w-sm w-full relative">
                        <h3 className="text-xl font-bold text-white mb-4 font-pixel">{modalConfig.title}</h3>
                        <p className="text-gray-300 mb-6 text-sm">{modalConfig.message}</p>
                        <div className="flex justify-end gap-3">
                            <Button onClick={() => setModalConfig({ ...modalConfig, isOpen: false })} variant="primary">OK</Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
