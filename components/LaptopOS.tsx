
import React, { useState, useEffect, useRef } from 'react';
import { GameState, SequencerTrack, MusicTrack, SongCategory, DrumTuningSettings, PcWallpaperConfig, PcWallpaperMode } from '../types';
import { Button } from './Button';
import { FuseCore } from './FuseCore';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { INITIAL_TRACKS, VIDEO_TITLES, GAME_VERSION, DEFAULT_DRUM_TUNING, DEFAULT_PC_WALLPAPER } from '../constants';
import { Minesweeper } from './Minesweeper';
import { Solitaire } from './Solitaire';
import { MessageApp } from './MessageApp';
import { DrumTuningLab } from './DrumTuningLab';
import { DesktopWallpaperRenderer, WALLPAPER_ARTWORKS, WALLPAPER_PRESETS } from './DesktopWallpaperRenderer';
import { evaluateLiveQuests, getDynastyOverview, getSponsorContracts } from '../services/progressionEngine';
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

interface LaptopOSProps {
    gameState: GameState;
    setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
    onClose: () => void;
    onSaveTrack: (track: MusicTrack) => void;
    onDeleteTrack?: (trackId: string) => void;
    onBulkDeleteTracks?: (trackIds: string[]) => void;
    onUpdateSettings?: (settings: any) => void;
    onUpdateTuning?: (tuning: DrumTuningSettings) => void;
    onUpdateWallpaper?: (wallpaper: PcWallpaperConfig, font?: 'mono' | 'sans' | 'serif') => void;
    onClaimQuest?: (questId: string) => void;
    onClaimContract?: (contractId: string) => void;
    onOpenLogoEditor?: () => void;
    onRebrand?: () => void;
}

const TopBarClock = () => {
    const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })), 1000);
        return () => clearInterval(timer);
    }, []);
    return <span>{currentTime}</span>;
};



// --- BROWSER ---
const Browser = ({ gameState, setActiveApp, setDesktopBg, setDesktopFont }: any) => {
        const [url, setUrl] = useState("https://www.band-daily.net");
        return (
            <div className="w-full h-full bg-white flex flex-col font-sans text-black">
                <div className="bg-gray-200 p-2 flex gap-2 border-b border-gray-400 items-center">
                    <div className="flex gap-1">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    </div>
                    <input className="flex-grow bg-white border border-gray-300 rounded px-2 py-1 text-xs outline-none" value={url} readOnly />
                    <button onClick={() => setActiveApp('DESKTOP')} className="text-xs font-bold px-2 hover:bg-gray-300 rounded transition-colors">X</button>
                </div>
                <div className="flex-grow overflow-y-auto p-8">
                    <h1 className="text-5xl font-black mb-6 text-blue-900 italic tracking-tighter border-b-4 border-blue-900 inline-block">Band Daily News</h1>
                    <div className="grid grid-cols-3 gap-8">
                        <div className="col-span-2">
                            <div className="h-80 bg-gray-300 mb-6 flex items-center justify-center text-gray-500 font-bold border-4 border-black shadow-[8px_8px_0_black]">TOP STORY: FINALS BROADCAST</div>
                            <h2 className="text-3xl font-black mb-3 uppercase tracking-tighter">"Is The 8-to-5 Step Dead?"</h2>
                            <p className="text-lg text-gray-700 leading-relaxed font-serif">Controversy erupts as more bands switch to corps-style gliding. Traditionalists argue it lacks the 'snap' that defines the craft. One director called it "marching on ice."</p>
                        </div>
                        <div className="col-span-1 bg-yellow-50 p-6 border-4 border-black shadow-[8px_8px_0_black]">
                            <h3 className="font-black text-xs mb-4 text-yellow-900 border-b border-yellow-200 pb-1 uppercase tracking-widest">Sponsored Content</h3>
                            <div className="text-sm mb-6 italic">"Buy 'DrillMaster 3000' - The only shoe that guarantees a 99.8 score or your money back."</div>
                            <h3 className="font-black text-xs mb-4 text-blue-900 border-b border-blue-200 pb-1 uppercase tracking-widest">Trending Vids</h3>
                            <ul className="text-sm space-y-3 text-blue-700 font-bold">
                                {VIDEO_TITLES.slice(0, 4).map((t, i) => (
                                    <li key={i} className="hover:underline cursor-pointer flex gap-2">
                                        <span className="text-gray-400">0{i+1}</span>
                                        {t.replace('{bandName}', 'YOUR BAND').replace('{rivalName}', 'RIVALS')}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    

// --- RECRUITAPP ---
const RecruitApp = ({ gameState, setActiveApp, showToast }: any) => {
        const handleHire = (recruit: any) => {
            if (gameState.funds < recruit.salary) {
                showToast?.("Insufficient funds to sign contract.", "error");
                return;
            }
            // Trigger hiring event via global listener
            const event = new CustomEvent('mf-phone-action', { detail: { action: 'HIRE_MEMBER', data: recruit } });
            window.dispatchEvent(event);
            showToast?.(`Signed ${recruit.name} to roster!`, "success");
        };

        return (
            <div className="w-full h-full bg-[#f0f4f8] flex flex-col font-sans text-black border-2 border-white shadow-lg">
                <div className="bg-[#3b82f6] text-white px-4 py-3 flex justify-between items-center text-sm font-black italic tracking-tighter">
                    <span>RECRUITNET talent v2.1</span>
                    <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 px-3 rounded border border-white font-bold">X</button>
                </div>
                <div className="flex-grow p-6 overflow-y-auto">
                    {gameState.recruitPool.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-400 opacity-50">
                            <span className="text-6xl mb-4">📡</span>
                            <div className="text-lg font-black uppercase">No Active Prospects</div>
                            <p className="text-sm">Run recruiting campaigns to find new talent.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4">
                            {gameState.recruitPool.map(r => (
                                <div key={r.id} className="bg-white p-4 border-2 border-black shadow-[4px_4px_0_black] flex justify-between items-center group hover:bg-blue-50 transition-all">
                                    <div>
                                        <div className="font-black text-xl text-blue-950 uppercase tracking-tighter">{r.name}</div>
                                        <div className="flex gap-2 mt-1">
                                            <span className="bg-gray-200 text-[10px] font-black px-2 py-0.5 rounded uppercase">{r.instrument}</span>
                                            <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded uppercase">Skill: {r.playSkill}</span>
                                        </div>
                                        <div className="text-xs text-gray-500 italic mt-2">"{r.bio}"</div>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="text-2xl font-black text-green-700">${r.salary.toLocaleString()}</div>
                                        <button 
                                            onClick={() => handleHire(r)}
                                            className="bg-green-600 hover:bg-green-500 text-white font-black text-xs px-6 py-2 border-2 border-black shadow-[2px_2px_0_black] active:translate-y-1 active:shadow-none transition-all uppercase"
                                        >
                                            Sign Contract
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    

// --- ROSTERAPP ---
const RosterApp = ({ gameState, setActiveApp, setDesktopBg, setDesktopFont }: any) => (
        <div className="w-full h-full bg-[#e0e0e0] flex flex-col font-sans text-black border-2 border-white shadow-lg">
            <div className="bg-blue-950 text-white px-4 py-2 flex justify-between items-center text-xs font-black uppercase tracking-widest">
                <span>Roster Dynamics Core</span>
                <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 px-3 border border-white font-bold">X</button>
            </div>
            <div className="flex-grow p-6 overflow-y-auto">
                <table className="w-full text-sm border-collapse border-4 border-black bg-white shadow-[10px_10px_0_rgba(0,0,0,0.1)]">
                    <thead className="bg-gray-100 font-black uppercase text-xs">
                        <tr>
                            <th className="border-2 border-black p-3 text-left">Member Name</th>
                            <th className="border-2 border-black p-3 text-left">Section</th>
                            <th className="border-2 border-black p-3">Skill Index</th>
                            <th className="border-2 border-black p-3 text-right">Retention</th>
                        </tr>
                    </thead>
                    <tbody>
                        {gameState.members.map(m => (
                            <tr key={m.id} className="hover:bg-blue-50 transition-colors">
                                <td className="border-2 border-black p-3 font-bold">{m.name}</td>
                                <td className="border-2 border-black p-3 text-xs uppercase text-gray-600 font-bold">{m.instrument}</td>
                                <td className="border-2 border-black p-3 text-center">
                                    <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                        <div className="bg-blue-600 h-full" style={{ width: `${m.playSkill}%` }}></div>
                                    </div>
                                </td>
                                <td className="border-2 border-black p-3 text-right font-mono font-bold text-green-700">${m.salary}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="bg-gray-300 p-2 text-[10px] border-t-2 border-black font-black flex justify-between px-6">
                <span>TOTAL PERSONNEL: {gameState.members.length}</span>
                <span>AVERAGE CHEMISTRY: {Math.round(gameState.members.reduce((a,b)=>a+(b.chemistry||50),0)/gameState.members.length)}%</span>
            </div>
        </div>
    );

    

// --- FINANCEAPP ---
const FinanceApp = ({ gameState, setActiveApp, setDesktopBg, setDesktopFont }: any) => (
        <div className="w-full h-full bg-[#004d40] flex flex-col font-mono text-green-100 border-4 border-black">
            <div className="bg-[#00251a] p-3 flex justify-between items-center border-b-2 border-black">
                <div className="flex items-center gap-2">
                    <span className="text-xl">💰</span>
                    <span className="font-black text-green-400 tracking-tighter uppercase">MoneyWise Dashboard</span>
                </div>
                <button onClick={() => setActiveApp('DESKTOP')} className="text-red-400 hover:text-red-200 font-bold text-lg">X</button>
            </div>
            <div className="flex-grow p-8 flex flex-col items-center justify-center">
                <div className="text-xs uppercase tracking-[0.3em] opacity-60 mb-2">Liquid Capital Available</div>
                <div className="text-7xl font-black my-6 text-green-400 drop-shadow-[0_0_15px_rgba(74,222,128,0.3)]">${gameState.funds.toLocaleString()}</div>
                <div className="w-full max-w-md h-2 bg-[#00251a] rounded-full overflow-hidden mb-8 border border-green-900/50">
                    <div className="h-full bg-green-500 animate-pulse" style={{ width: `${Math.min(100, (gameState.funds/10000)*100)}%` }}></div>
                </div>
                <div className="w-full max-w-lg grid grid-cols-2 gap-4">
                    <div className="bg-black/30 p-4 border border-green-800 rounded">
                        <div className="text-[10px] text-green-600 uppercase font-black mb-1">Projected Inflow</div>
                        <div className="text-2xl font-black text-green-300">+$2,500</div>
                    </div>
                    <div className="bg-black/30 p-4 border border-red-900 rounded">
                        <div className="text-[10px] text-red-600 uppercase font-black mb-1">Burn Rate</div>
                        <div className="text-2xl font-black text-red-400">-$800</div>
                    </div>
                </div>
            </div>
        </div>
    );

    

// --- FILES ---
const Files = ({ gameState, setActiveApp, setDeleteConfirm }: any) => {
        const [selectedFile, setSelectedFile] = useState<any>(null);
        const loreFiles = [
            { id: 'lore1', name: 'Director_Notes.txt', content: "Remember to focus on the woodwinds this season. They are the weakest link. Also, the Alumni President keeps complaining about the choice of playlist. We might need a 'Booster' track soon.", type: 'TXT' },
            { id: 'lore2', name: 'Budget_2026.xls', content: "[ENCRYPTED DATA] - Needs Accountant Passkey (Coming in v2.1 Update)", type: 'XLS' },
            { id: 'devlog', name: 'PATCH_NOTES_V2.1.txt', content: `MARCHING FRENZY ${GAME_VERSION}\n\n- ADDED: Cymbals to Instrument Designer\n- FIXED: Audio looping issues on GameDay\n- UPDATED: Chants now skip rhythm minigame\n- FIXED: FuseCore input reset bug\n- ADDED: Instrument skins in rhythm mode\n\nThanks for being part of the test build!`, type: 'TXT' }
        ];

        return (
            <div className="w-full h-full bg-[#f0f0f0] flex flex-col font-sans text-black border-2 border-white shadow-lg">
                <div className="bg-blue-800 text-white px-3 py-1 flex justify-between items-center text-xs font-black uppercase tracking-tighter">
                    <span>File Explorer v1.0</span>
                    <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 px-3 border border-white font-bold">X</button>
                </div>
                
                <div className="flex-grow flex overflow-hidden">
                    <div className="flex-grow p-6 grid grid-cols-4 gap-6 content-start overflow-y-auto">
                        {loreFiles.map(file => (
                            <div key={file.id} onClick={() => setSelectedFile(file)} className="flex flex-col items-center cursor-pointer hover:bg-blue-200 p-3 rounded-lg group transition-all">
                                <span className="text-5xl mb-2 filter drop-shadow-sm group-hover:scale-110 transition-transform">{file.type === 'TXT' ? '📄' : '📊'}</span>
                                <span className="text-[10px] font-black text-center break-all uppercase tracking-tighter">{file.name}</span>
                            </div>
                        ))}
                        {gameState.drills.map(drill => (
                            <div key={drill.id} onClick={() => setSelectedFile({...drill, type: 'DRILL'})} className="flex flex-col items-center cursor-pointer hover:bg-blue-200 p-3 rounded-lg group transition-all">
                                <span className="text-5xl mb-2 filter drop-shadow-sm group-hover:scale-110 transition-transform">📐</span>
                                <span className="text-[10px] font-black text-center break-all uppercase tracking-tighter">{drill.name}.drl</span>
                            </div>
                        ))}
                        {gameState.musicLibrary.filter(t => t.isCustom).map(track => (
                            <div key={track.id} onClick={() => setSelectedFile({...track, type: 'AUDIO'})} className="flex flex-col items-center cursor-pointer hover:bg-blue-200 p-3 rounded-lg group transition-all">
                                <span className="text-5xl mb-2 filter drop-shadow-sm group-hover:scale-110 transition-transform">{track.category === 'CHANT' ? '🗣️' : '🎵'}</span>
                                <span className="text-[10px] font-black text-center break-all uppercase tracking-tighter">{track.title}.prj</span>
                            </div>
                        ))}
                    </div>

                    <div className="w-64 bg-white border-l-2 border-gray-300 p-6 flex flex-col shadow-inner">
                        {selectedFile ? (
                            <>
                                <div className="text-6xl text-center mb-4">{selectedFile.type === 'TXT' ? '📄' : selectedFile.type === 'DRILL' ? '📐' : selectedFile.category === 'CHANT' ? '🗣️' : '🎵'}</div>
                                <div className="font-black text-sm mb-6 text-center uppercase tracking-tighter border-b-2 border-gray-100 pb-2">{selectedFile.name || selectedFile.title}</div>
                                
                                <div className="flex-grow bg-gray-50 p-4 text-[11px] font-mono border border-gray-200 overflow-y-auto mb-6 whitespace-pre-wrap leading-relaxed shadow-inner rounded">
                                    {selectedFile.type === 'TXT' ? selectedFile.content : 
                                     selectedFile.type === 'DRILL' ? `ENTITY TYPE: FORMATION\nFRAMES: ${selectedFile.frames?.length || 0}\nMODIFIED: TODAY` :
                                     selectedFile.category === 'CHANT' ? `CHANT LOGIC\nLYRICS:\n"${selectedFile.lyrics || 'EMPTY'}"` :
                                     `AUDIO PROJECT\nBPM: ${selectedFile.bpm}\nGENRE: ${selectedFile.category}`}
                                </div>

                                <div className="mt-auto space-y-2">
                                    <button onClick={() => setSelectedFile({ ...selectedFile, _openedNote: true })} className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-xs py-2 border-2 border-black shadow-[2px_2px_0_black] uppercase">INSPECT</button>
                                    <button 
                                        className="w-full bg-red-100 hover:bg-red-200 text-red-600 font-black text-xs py-2 border-2 border-red-200 uppercase"
                                        onClick={() => {
                                            if (selectedFile.title && selectedFile.bpm) {
                                                setDeleteConfirm({id: selectedFile.id, name: selectedFile.title});
                                            } else {
                                                // Alert is blocked by iframe so we just do nothing, or maybe a better UI message in future
                                                // Administrative lock: Project in use.
                                            }
                                        }}
                                    >
                                        DELETE
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center opacity-30 text-gray-400">
                                <span className="text-4xl mb-2">📁</span>
                                <div className="text-[10px] font-black uppercase">Preview Area</div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="h-8 bg-gray-200 border-t-2 border-gray-400 text-[9px] font-black px-4 flex items-center gap-4 text-gray-500">
                    <span>DIRECTOR STORAGE [C:\]</span>
                    <span>TOTAL ITEMS: {gameState.drills.length + gameState.musicLibrary.filter(t => t.isCustom).length + loreFiles.length}</span>
                </div>
            </div>
        );
    };

    

// --- MISSION CONTROL / OBJECTIVES APP ---
const MissionControlApp = ({
    gameState,
    setActiveApp,
    onClaimQuest,
    onClaimContract,
    showToast,
}: {
    gameState: GameState;
    setActiveApp: (app: any) => void;
    onClaimQuest?: (id: string) => void;
    onClaimContract?: (id: string) => void;
    showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}) => {
    const dynasty = getDynastyOverview(gameState);
    const { quests } = evaluateLiveQuests(gameState);
    const { contracts } = getSponsorContracts(gameState);

    return (
        <div className="w-full h-full bg-[#0b101b] flex flex-col font-sans text-white">
            <div className="bg-slate-900 px-4 py-3 flex justify-between items-center border-b border-slate-700 shrink-0">
                <div className="flex items-center gap-2.5">
                    <span className="text-xl">🎯</span>
                    <div>
                        <div className="font-black text-amber-400 tracking-tight uppercase text-sm">Program Mission Control</div>
                        <div className="text-[11px] text-slate-400">{dynasty.currentTier.name} &middot; Power Index {dynasty.powerScore}/100</div>
                    </div>
                </div>
                <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded text-xs font-black cursor-pointer">✕</button>
            </div>

            <div className="flex-grow p-5 overflow-y-auto space-y-5">
                {/* Dynasty Summary Strip */}
                <div className="bg-slate-900/90 border border-amber-500/40 rounded-lg p-4 flex flex-col md:flex-row justify-between gap-4 items-center">
                    <div className="flex items-center gap-3">
                        <span className="text-4xl">{dynasty.currentTier.badge}</span>
                        <div>
                            <div className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">Active Program Tier</div>
                            <div className="text-xl font-black text-white">{dynasty.currentTier.name}</div>
                            <div className="text-xs text-slate-300">{dynasty.currentTier.perk}</div>
                        </div>
                    </div>
                    <div className="w-full md:w-64">
                        <div className="flex justify-between text-xs font-mono mb-1">
                            <span className="text-slate-400">{dynasty.nextTier ? `Next: ${dynasty.nextTier.name}` : 'Max Dynasty Reached'}</span>
                            <span className="text-amber-300 font-bold tabular-nums">{dynasty.powerScore}/100</span>
                        </div>
                        <div className="w-full h-2.5 bg-black rounded-full overflow-hidden border border-slate-700">
                            <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all" style={{ width: `${dynasty.progressToNext}%` }} />
                        </div>
                    </div>
                </div>

                {/* Live Quests */}
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-cyan-400 mb-3">Season & Daily Directives</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {quests.map(q => {
                            const pct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
                            return (
                                <div key={q.id} className={`p-3.5 rounded-lg border ${q.claimed ? 'bg-slate-900/40 border-slate-800 opacity-60' : q.canClaim ? 'bg-emerald-950/40 border-emerald-400' : 'bg-slate-900 border-slate-700'}`}>
                                    <div className="flex justify-between items-start gap-2 mb-1">
                                        <span className="font-bold text-sm text-white">{q.title}</span>
                                        <span className="text-[10px] font-mono text-amber-300">{q.reward}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 mb-2">{q.description}</p>
                                    <div className="w-full h-2 bg-black rounded-full overflow-hidden mb-2">
                                        <div className={`h-full ${q.completed ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="font-mono text-slate-400 tabular-nums">{q.current} / {q.target}</span>
                                        {q.canClaim ? (
                                            <button
                                                onClick={() => {
                                                    onClaimQuest?.(q.id);
                                                    showToast(`Claimed ${q.title}: ${q.reward}`, 'success');
                                                }}
                                                className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black rounded text-[11px] uppercase cursor-pointer"
                                            >
                                                Claim Reward
                                            </button>
                                        ) : q.claimed ? (
                                            <span className="text-emerald-400 font-bold text-[11px]">CLAIMED</span>
                                        ) : (
                                            <span className="text-slate-500 font-mono text-[11px]">IN PROGRESS</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Sponsor Contracts */}
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-amber-400 mb-3">Sponsor & Bowl Contracts</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {contracts.map(c => {
                            const pct = Math.min(100, Math.round((c.current / Math.max(1, c.target)) * 100));
                            return (
                                <div key={c.id} className={`p-3.5 rounded-lg border ${c.claimed ? 'bg-slate-900/40 border-slate-800 opacity-60' : c.canClaim ? 'bg-amber-950/40 border-amber-400' : 'bg-slate-900 border-slate-700'}`}>
                                    <div className="flex justify-between items-start gap-2 mb-1">
                                        <div>
                                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{c.badgeIcon} {c.sponsorName}</div>
                                            <div className="font-bold text-sm text-white">{c.title}</div>
                                        </div>
                                        <span className="text-[10px] font-mono text-amber-300">{c.rewardSummary}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 mb-2">{c.description}</p>
                                    <div className="w-full h-2 bg-black rounded-full overflow-hidden mb-2">
                                        <div className={`h-full ${c.completed ? 'bg-emerald-400' : 'bg-sky-400'}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="font-mono text-slate-400 tabular-nums">{c.current} / {c.target}</span>
                                        {c.canClaim ? (
                                            <button
                                                onClick={() => {
                                                    onClaimContract?.(c.id);
                                                    showToast(`Contract Paid: ${c.rewardSummary}`, 'success');
                                                }}
                                                className="px-3 py-1 bg-amber-400 hover:bg-amber-300 text-black font-black rounded text-[11px] uppercase cursor-pointer"
                                            >
                                                Collect Payout
                                            </button>
                                        ) : c.claimed ? (
                                            <span className="text-emerald-400 font-bold text-[11px]">PAID OUT</span>
                                        ) : (
                                            <span className="text-slate-500 font-mono text-[11px]">ACTIVE</span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- SETTINGS & WALLPAPER STUDIO APP ---
interface SettingsAppProps {
    gameState: GameState;
    setActiveApp: (app: any) => void;
    initialTab?: 'WALLPAPER' | 'DISPLAY' | 'IDENTITY';
    pcWallpaper: PcWallpaperConfig;
    desktopFont: 'sans' | 'mono' | 'serif';
    onApplyWallpaper: (next: PcWallpaperConfig) => void;
    onApplyFont: (font: 'sans' | 'mono' | 'serif') => void;
    onUpdateSettings?: (settings: any) => void;
    onRebrand?: () => void;
    onOpenLogoEditor?: () => void;
    showToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const SettingsApp: React.FC<SettingsAppProps> = ({
    gameState,
    setActiveApp,
    initialTab = 'WALLPAPER',
    pcWallpaper,
    desktopFont,
    onApplyWallpaper,
    onApplyFont,
    onUpdateSettings,
    onRebrand,
    onOpenLogoEditor,
    showToast,
}) => {
    const [tab, setTab] = useState<'WALLPAPER' | 'DISPLAY' | 'IDENTITY'>(initialTab);
    useEffect(() => {
        setTab(initialTab);
    }, [initialTab]);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const currentMode = gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC';

    const updateWp = (patch: Partial<PcWallpaperConfig>) => {
        onApplyWallpaper({ ...pcWallpaper, ...patch });
    };

    const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const rawUrl = reader.result as string;
            const img = new Image();
            img.onload = () => {
                const maxW = 800;
                const maxH = 500;
                let w = img.width;
                let h = img.height;
                if (w > maxW || h > maxH) {
                    const ratio = Math.min(maxW / w, maxH / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, w);
                canvas.height = Math.max(1, h);
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    const compressed = canvas.toDataURL('image/jpeg', 0.78);
                    updateWp({ mode: 'CUSTOM_IMAGE', customImageDataUrl: compressed });
                    showToast('Custom PC background applied & saved!', 'success');
                }
            };
            img.src = rawUrl;
        };
        reader.readAsDataURL(file);
    };

    const modeTabs: Array<{ id: PcWallpaperMode; label: string; desc: string }> = [
        { id: 'BAND_LOGO', label: 'Band Logo', desc: 'Band pixel crest & colors' },
        { id: 'SCHOOL_LOGO', label: 'School Logo', desc: 'University seal & mascot' },
        { id: 'ARTWORK', label: 'Pixel Art', desc: 'HBCU murals & stadium scenes' },
        { id: 'CUSTOM_COLOR', label: 'Colors & Grad', desc: 'Custom two-tone backdrop' },
        { id: 'CUSTOM_IMAGE', label: 'Upload Photo', desc: 'Your own image file' },
        { id: 'PRESET', label: 'OS Presets', desc: 'Classic workstation themes' },
    ];

    return (
        <div className="w-full h-full bg-[#101218] flex flex-col font-sans text-white">
            <div className="bg-[#1e222d] px-4 py-3 flex justify-between items-center border-b border-black shrink-0">
                <div className="flex items-center gap-3">
                    <span className="text-xl">🖼️</span>
                    <span className="font-black text-amber-400 tracking-tight uppercase text-sm">FuseOS Personalization & Settings</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setTab('WALLPAPER')}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${tab === 'WALLPAPER' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                    >
                        Wallpaper
                    </button>
                    <button
                        onClick={() => setTab('DISPLAY')}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${tab === 'DISPLAY' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                    >
                        Device & Scale
                    </button>
                    <button
                        onClick={() => setTab('IDENTITY')}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${tab === 'IDENTITY' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
                    >
                        Rebrand
                    </button>
                    <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded text-xs font-black ml-2 cursor-pointer">✕</button>
                </div>
            </div>

            <div className="p-6 space-y-6 flex-grow overflow-y-auto">
                {tab === 'WALLPAPER' && (
                    <div className="space-y-6">
                        {/* Top Preview + Source Selector */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                            {/* Live Preview Monitor */}
                            <div className="lg:col-span-5 bg-slate-900 border border-slate-700 rounded-xl p-3">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex justify-between">
                                    <span>Live Desktop Preview</span>
                                    <span className="text-emerald-400">Auto-Saved</span>
                                </div>
                                <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden border-2 border-slate-700 shadow-inner">
                                    <DesktopWallpaperRenderer
                                        config={pcWallpaper}
                                        identity={gameState.identity}
                                        bandName={gameState.bandName}
                                    />
                                    {/* Mini Sample Icons Overlay */}
                                    <div className="relative z-10 p-2.5 grid grid-cols-1 gap-2 w-12">
                                        <div className="flex flex-col items-center">
                                            <div className="w-6 h-6 bg-slate-800/90 border border-white/30 rounded flex items-center justify-center text-xs">⚡</div>
                                            <span className="text-[8px] font-bold bg-black/70 px-1 rounded mt-0.5">FuseCore</span>
                                        </div>
                                        <div className="flex flex-col items-center">
                                            <div className="w-6 h-6 bg-amber-800/90 border border-amber-300/40 rounded flex items-center justify-center text-xs">🎯</div>
                                            <span className="text-[8px] font-bold bg-black/70 px-1 rounded mt-0.5">Missions</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Global Legibility & Banner Controls */}
                                <div className="mt-3 space-y-2.5 text-xs">
                                    <div>
                                        <div className="flex justify-between text-slate-300 mb-1">
                                            <span>Icon Contrast Dimmer</span>
                                            <span className="font-mono tabular-nums text-amber-300">{pcWallpaper.dimOverlay ?? 25}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min={0}
                                            max={80}
                                            step={5}
                                            value={pcWallpaper.dimOverlay ?? 25}
                                            onChange={(e) => updateWp({ dimOverlay: Number(e.target.value) })}
                                            className="w-full accent-amber-400 cursor-pointer"
                                        />
                                    </div>

                                    <label className="flex items-center justify-between bg-slate-950/70 px-3 py-2 rounded border border-slate-800 cursor-pointer">
                                        <span className="text-slate-200 font-medium">Show Band / School Desktop Label</span>
                                        <input
                                            type="checkbox"
                                            checked={pcWallpaper.showIdentityBanner !== false}
                                            onChange={(e) => updateWp({ showIdentityBanner: e.target.checked })}
                                            className="accent-amber-400 w-4 h-4"
                                        />
                                    </label>
                                </div>
                            </div>

                            {/* Source Mode Controls */}
                            <div className="lg:col-span-7 space-y-4">
                                <div>
                                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">1. Choose Background Source</div>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                        {modeTabs.map(mt => (
                                            <button
                                                key={mt.id}
                                                type="button"
                                                onClick={() => updateWp({ mode: mt.id })}
                                                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                                                    pcWallpaper.mode === mt.id
                                                        ? 'bg-amber-500/15 border-amber-400 text-white shadow'
                                                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                                }`}
                                            >
                                                <div className="font-bold text-xs">{mt.label}</div>
                                                <div className="text-[10px] text-slate-400 mt-0.5">{mt.desc}</div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Mode-Specific Configuration */}
                                {(pcWallpaper.mode === 'BAND_LOGO' || pcWallpaper.mode === 'SCHOOL_LOGO') && (
                                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-4">
                                        <div className="flex justify-between items-center gap-3 flex-wrap">
                                            <div>
                                                <div className="font-bold text-sm text-white">
                                                    {pcWallpaper.mode === 'BAND_LOGO' ? 'Band Crest Wallpaper' : 'School Crest Wallpaper'}
                                                </div>
                                                <div className="text-xs text-slate-400">
                                                    Uses your custom pixel artwork or builds a monogram shield from your colors.
                                                </div>
                                            </div>
                                            {onOpenLogoEditor && gameState.mode === 'DIRECTOR' && (
                                                <button
                                                    type="button"
                                                    onClick={onOpenLogoEditor}
                                                    className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-black font-black text-xs rounded cursor-pointer"
                                                >
                                                    Paint Logo in Logo Editor ➔
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Logo Size</div>
                                                <div className="flex gap-1.5">
                                                    {(['SM', 'MD', 'LG'] as const).map(sz => (
                                                        <button
                                                            key={sz}
                                                            type="button"
                                                            onClick={() => updateWp({ logoScale: sz })}
                                                            className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${
                                                                (pcWallpaper.logoScale || 'MD') === sz
                                                                    ? 'bg-amber-500 text-black border-amber-300'
                                                                    : 'bg-slate-950 text-slate-300 border-slate-700'
                                                            }`}
                                                        >
                                                            {sz === 'SM' ? 'Small' : sz === 'MD' ? 'Medium' : 'Large'}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Layout Style</div>
                                                <div className="flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => updateWp({ tiledLogo: false })}
                                                        className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${!pcWallpaper.tiledLogo ? 'bg-amber-500 text-black border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-700'}`}
                                                    >
                                                        Center Emblem
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => updateWp({ tiledLogo: true })}
                                                        className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${pcWallpaper.tiledLogo ? 'bg-amber-500 text-black border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-700'}`}
                                                    >
                                                        Tiled Pattern
                                                    </button>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 pt-1">
                                            <label className="flex items-center justify-between bg-slate-950 px-3 py-2 rounded border border-slate-800 text-xs">
                                                <span>Glow Accent Color</span>
                                                <input
                                                    type="color"
                                                    value={pcWallpaper.primaryColor || gameState.identity.primaryColor || '#eab308'}
                                                    onChange={(e) => updateWp({ primaryColor: e.target.value })}
                                                    className="w-8 h-6 bg-transparent cursor-pointer"
                                                />
                                            </label>
                                            <label className="flex items-center justify-between bg-slate-950 px-3 py-2 rounded border border-slate-800 text-xs">
                                                <span>Backdrop Base Color</span>
                                                <input
                                                    type="color"
                                                    value={pcWallpaper.secondaryColor || gameState.identity.secondaryColor || '#0f172a'}
                                                    onChange={(e) => updateWp({ secondaryColor: e.target.value })}
                                                    className="w-8 h-6 bg-transparent cursor-pointer"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                )}

                                {pcWallpaper.mode === 'ARTWORK' && (
                                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
                                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Pixel Heritage Collection</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                            {WALLPAPER_ARTWORKS.map(art => (
                                                <button
                                                    key={art.id}
                                                    type="button"
                                                    onClick={() => updateWp({ artworkId: art.id })}
                                                    className={`rounded-lg overflow-hidden border-2 text-left transition-all cursor-pointer ${
                                                        (pcWallpaper.artworkId || 'art_classic') === art.id
                                                            ? 'border-amber-400 ring-2 ring-amber-400/40'
                                                            : 'border-slate-700 hover:border-slate-500'
                                                    }`}
                                                >
                                                    <div className="h-20 w-full bg-black">
                                                        <img src={art.image} alt={art.label} className="w-full h-full object-cover" style={{ imageRendering: 'pixelated' }} />
                                                    </div>
                                                    <div className="p-1.5 text-[11px] font-bold text-white truncate bg-slate-950">{art.label}</div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {pcWallpaper.mode === 'CUSTOM_COLOR' && (
                                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm font-bold text-white">Custom Color & Gradient Backdrop</span>
                                            <button
                                                type="button"
                                                onClick={() => updateWp({
                                                    primaryColor: gameState.identity.primaryColor,
                                                    secondaryColor: gameState.identity.secondaryColor,
                                                })}
                                                className="text-xs text-amber-300 hover:text-amber-200 underline cursor-pointer"
                                            >
                                                Reset to School Colors
                                            </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className="flex items-center justify-between bg-slate-950 p-3 rounded border border-slate-800 text-xs">
                                                <span>Start Color</span>
                                                <input
                                                    type="color"
                                                    value={pcWallpaper.primaryColor || gameState.identity.primaryColor || '#b45309'}
                                                    onChange={(e) => updateWp({ primaryColor: e.target.value })}
                                                    className="w-10 h-7 bg-transparent cursor-pointer"
                                                />
                                            </label>
                                            <label className="flex items-center justify-between bg-slate-950 p-3 rounded border border-slate-800 text-xs">
                                                <span>End Color</span>
                                                <input
                                                    type="color"
                                                    value={pcWallpaper.secondaryColor || gameState.identity.secondaryColor || '#0f172a'}
                                                    onChange={(e) => updateWp({ secondaryColor: e.target.value })}
                                                    className="w-10 h-7 bg-transparent cursor-pointer"
                                                />
                                            </label>
                                        </div>
                                        <div>
                                            <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Gradient Direction</div>
                                            <div className="grid grid-cols-4 gap-2">
                                                {[
                                                    { id: 'to bottom right', label: 'Diagonal' },
                                                    { id: 'to right', label: 'Horizontal' },
                                                    { id: 'to bottom', label: 'Vertical' },
                                                    { id: 'radial', label: 'Spotlight' },
                                                ].map(dir => (
                                                    <button
                                                        key={dir.id}
                                                        type="button"
                                                        onClick={() => updateWp({ gradientDirection: dir.id as any })}
                                                        className={`py-1.5 rounded text-xs font-bold border cursor-pointer ${
                                                            (pcWallpaper.gradientDirection || 'to bottom right') === dir.id
                                                                ? 'bg-amber-500 text-black border-amber-300'
                                                                : 'bg-slate-950 text-slate-300 border-slate-700'
                                                        }`}
                                                    >
                                                        {dir.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {pcWallpaper.mode === 'CUSTOM_IMAGE' && (
                                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-4">
                                        <div className="flex justify-between items-center gap-3">
                                            <div>
                                                <div className="font-bold text-sm text-white">Upload Custom Wallpaper Image</div>
                                                <div className="text-xs text-slate-400">Stored directly in your browser save file.</div>
                                            </div>
                                            <input
                                                ref={imageInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleCustomImageUpload}
                                                className="hidden"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => imageInputRef.current?.click()}
                                                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-black text-xs rounded uppercase cursor-pointer"
                                            >
                                                Choose Image File
                                            </button>
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => updateWp({ imageFit: 'cover' })}
                                                className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${(pcWallpaper.imageFit || 'cover') === 'cover' ? 'bg-amber-500 text-black border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-700'}`}
                                            >
                                                Fill Screen (Cover)
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => updateWp({ imageFit: 'contain' })}
                                                className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${pcWallpaper.imageFit === 'contain' ? 'bg-amber-500 text-black border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-700'}`}
                                            >
                                                Fit Whole Image
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {pcWallpaper.mode === 'PRESET' && (
                                    <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
                                        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Built-In OS Wallpapers</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                            {WALLPAPER_PRESETS.map(p => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    onClick={() => updateWp({ presetId: p.id })}
                                                    className={`p-3 rounded-lg border-2 text-left transition-all cursor-pointer ${
                                                        (pcWallpaper.presetId || 'hbcu_gold') === p.id
                                                            ? 'border-amber-400'
                                                            : 'border-slate-700 hover:border-slate-500'
                                                    }`}
                                                    style={{ background: p.bg }}
                                                >
                                                    <div className="text-xs font-black text-white drop-shadow">{p.label}</div>
                                                    <div className="mt-2 h-1.5 w-8 rounded-full" style={{ backgroundColor: p.accent }} />
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Desktop Font Picker */}
                                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap">
                                    <div>
                                        <div className="font-bold text-sm text-white">Desktop Typography</div>
                                        <div className="text-xs text-slate-400">Applies across FuseOS desktop icons & workspace.</div>
                                    </div>
                                    <div className="flex gap-2">
                                        {(['mono', 'sans', 'serif'] as const).map(f => (
                                            <button
                                                key={f}
                                                type="button"
                                                onClick={() => onApplyFont(f)}
                                                className={`px-3 py-1.5 rounded text-xs font-bold border uppercase cursor-pointer ${
                                                    desktopFont === f ? 'bg-amber-500 text-black border-amber-300' : 'bg-slate-950 text-slate-300 border-slate-700'
                                                }`}
                                            >
                                                {f}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'DISPLAY' && (
                    <div className="space-y-8">
                        <div>
                            <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                                <span>🎮</span> <span>Platform / Device Mode</span>
                            </h3>
                            <p className="text-xs text-gray-400 mb-4">Select your input style and device framing: PC Keyboard, Mobile Touch, or Tablet Widescreen.</p>
                            <div className="grid grid-cols-3 gap-4">
                                {[
                                    { id: 'PC', label: 'PC / Desktop', icon: '🖥️', desc: 'Keyboard & Mouse (D, F, J, K + Shift)' },
                                    { id: 'MOBILE', label: 'Mobile Phone', icon: '📱', desc: 'Touch lanes + on-screen Crank' },
                                    { id: 'TABLET', label: 'Tablet', icon: '📲', desc: 'Touch-first widescreen layout' },
                                ].map(m => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => {
                                            if (onUpdateSettings) {
                                                onUpdateSettings({
                                                    ...gameState.settings,
                                                    inputMode: m.id,
                                                    deviceMode: m.id
                                                });
                                            }
                                        }}
                                        className={`p-4 border-2 rounded flex flex-col items-center gap-1.5 transition-all text-center cursor-pointer ${
                                            currentMode === m.id
                                                ? 'border-green-500 bg-gray-800 text-white shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                                                : 'border-gray-600 bg-gray-900/50 text-gray-400 hover:border-gray-400 hover:text-white'
                                        }`}
                                    >
                                        <span className="text-3xl">{m.icon}</span>
                                        <span className="font-bold text-sm">{m.label}</span>
                                        <span className="text-[10px] text-gray-400 leading-tight">{m.desc}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="text-xl font-bold flex items-center gap-2">
                                    <span>🔍</span> <span>UI Scale & Display Size</span>
                                </h3>
                                <span className="text-sm font-mono font-bold text-blue-400 bg-blue-950 px-2.5 py-0.5 rounded border border-blue-800">
                                    {gameState.settings?.uiScale || 100}%
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 mb-3">Make the user interface bigger or smaller according to your display preference.</p>
                            <input
                                type="range"
                                min="70"
                                max="140"
                                step="5"
                                value={gameState.settings?.uiScale || 100}
                                onChange={(e) => {
                                    if (onUpdateSettings) {
                                        onUpdateSettings({
                                            ...gameState.settings,
                                            uiScale: parseInt(e.target.value)
                                        });
                                    }
                                }}
                                className="w-full accent-blue-500 cursor-pointer mb-3"
                            />
                            <div className="grid grid-cols-5 gap-2">
                                {[
                                    { label: 'Compact (75%)', val: 75 },
                                    { label: 'Small (90%)', val: 90 },
                                    { label: 'Default (100%)', val: 100 },
                                    { label: 'Large (115%)', val: 115 },
                                    { label: 'Huge (130%)', val: 130 }
                                ].map(p => (
                                    <button
                                        key={p.val}
                                        type="button"
                                        onClick={() => {
                                            if (onUpdateSettings) {
                                                onUpdateSettings({
                                                    ...gameState.settings,
                                                    uiScale: p.val
                                                });
                                            }
                                        }}
                                        className={`py-1.5 px-2 rounded text-xs font-bold border transition-all cursor-pointer ${
                                            (gameState.settings?.uiScale || 100) === p.val
                                                ? 'bg-blue-600 border-blue-400 text-white shadow-md'
                                                : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'IDENTITY' && (
                    <div>
                        <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                            <span>🏷️</span> <span>Band & School Identity</span>
                        </h3>
                        <p className="text-xs text-gray-400 mb-4">
                            Official District Registry: 1st name change is 100% FREE. Additional changes cost $1,000 each.
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-gray-900 border border-gray-700 rounded flex flex-col justify-between">
                                <div>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">Band Name</span>
                                    <div className="text-lg font-bold text-yellow-400 truncate">{gameState.bandName || 'UNNAMED'}</div>
                                    <div className="text-xs text-gray-400 mt-1">
                                        {gameState.bandNameChanges ? `Changed ${gameState.bandNameChanges}x (Next: $1,000)` : 'Status: 1st Change FREE'}
                                    </div>
                                </div>
                                {onRebrand && (
                                    <button
                                        onClick={onRebrand}
                                        className="mt-3 py-1.5 px-3 bg-yellow-600 hover:bg-yellow-500 text-black font-bold text-xs rounded transition-colors cursor-pointer"
                                    >
                                        Change Band Name
                                    </button>
                                )}
                            </div>
                            <div className="p-4 bg-gray-900 border border-gray-700 rounded flex flex-col justify-between">
                                <div>
                                    <span className="text-[10px] text-gray-400 font-bold uppercase">School Name</span>
                                    <div className="text-lg font-bold text-cyan-400 truncate">{gameState.identity?.schoolName || 'UNNAMED'}</div>
                                    <div className="text-xs text-gray-400 mt-1">
                                        {gameState.schoolNameChanges ? `Changed ${gameState.schoolNameChanges}x (Next: $1,000)` : 'Status: 1st Change FREE'}
                                    </div>
                                </div>
                                {onRebrand && (
                                    <button
                                        onClick={onRebrand}
                                        className="mt-3 py-1.5 px-3 bg-cyan-600 hover:bg-cyan-500 text-black font-bold text-xs rounded transition-colors cursor-pointer"
                                    >
                                        Change School Name
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// --- MUSIC LIBRARY APP ---
const MusicLibApp = ({ gameState, onSaveTrack, onDeleteTrack, onBulkDeleteTracks, setDeleteConfirm, setActiveApp }: any) => {
    const [playingId, setPlayingId] = useState<string | null>(null);
    const playingIdRef = useRef<string | null>(null);
    const [brokenAudioTrackId, setBrokenAudioTrackId] = useState<string | null>(null);
    const [pendingImports, setPendingImports] = useState<{file: File, url: string, title: string, category: SongCategory}[]>([]);
    const [importCategory, setImportCategory] = useState<SongCategory>('HYPE');
    const [selectedTracks, setSelectedTracks] = useState<Set<string>>(new Set());
    const fileInputRef = useRef<HTMLInputElement>(null);

    const playTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Clean up when unmounting or switching apps
    useEffect(() => {
        return () => {
            if (playTimerRef.current) clearTimeout(playTimerRef.current);
            playingIdRef.current = null;
            soundManager.stopSequence();
            soundManager.stopAudioUrl();
            soundManager.resumeBGMAfterPlayback();
        };
    }, []);

    const finishTrackPlayback = (trackId: string, shouldResumeBgm: boolean) => {
        if (playingIdRef.current === trackId) {
            playingIdRef.current = null;
            setPlayingId(null);
            if (shouldResumeBgm) {
                soundManager.resumeBGMAfterPlayback();
            }
        }
    };

    const togglePlay = (track: MusicTrack) => {
        if (playTimerRef.current) {
            clearTimeout(playTimerRef.current);
            playTimerRef.current = null;
        }
        if (playingId === track.id) {
            playingIdRef.current = null;
            soundManager.stopSequence();
            soundManager.stopAudioUrl();
            soundManager.resumeBGMAfterPlayback();
            setPlayingId(null);
        } else {
            // Cut off background music completely while previewing audio in Music Library
            soundManager.pauseBGMForPlayback();
            soundManager.stopSequence();
            soundManager.stopAudioUrl();
            playingIdRef.current = track.id;
            setPlayingId(track.id);

            if (track.category === 'CHANT') {
                soundManager.playDefenseChant();
                playTimerRef.current = setTimeout(() => {
                    finishTrackPlayback(track.id, true);
                }, 2500);
            } else if (track.audioUrl && track.audioUrl.trim() !== '') {
                soundManager.playAudioUrl(track.audioUrl, () => {
                    // playAudioUrl already resumes BGM when audio ends or errors
                    finishTrackPlayback(track.id, false);
                });
            } else {
                const seq = (track.sequence && track.sequence.length > 0)
                    ? track.sequence
                    : getCustomTrackSequence(track.category, track.bpm || 120, track.id, track.schoolMusicKey);
                soundManager.startSequence(seq, track.bpm || 120, false, () => {
                    finishTrackPlayback(track.id, true);
                }, false);
            }
        }
    };

        const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
            const files = e.target.files;
            if (files && files.length > 0) {
                const newImports = Array.from<File>(files).map(file => ({
                    file,
                    url: URL.createObjectURL(file),
                    title: file.name.replace(/\.[^/.]+$/, ""),
                    category: 'HYPE' as SongCategory
                }));
                setPendingImports(newImports);
            }
        };

        const confirmImport = () => {
            if (pendingImports.length === 0) return;
            
            pendingImports.forEach((imp, index) => {
                const newTrack: MusicTrack = {
                    id: `local-${Date.now()}-${index}`,
                    title: imp.title || "Untitled",
                    artist: 'Imported',
                    bpm: 120, // Default for imported audio
                    isCustom: true,
                    duration: 'Unknown',
                    category: imp.category,
                    audioUrl: imp.url
                };
                onSaveTrack(newTrack);
            });
            setPendingImports([]);
        };

        const handleBulkDelete = () => {
            if (selectedTracks.size === 0) return;
            const trackList = Array.from(selectedTracks);
            // Use the OS-level confirmation!
            setDeleteConfirm({ id: 'BULK', name: `${trackList.length} Selected Tracks`, trackIds: trackList });
        };


        if (brokenAudioTrackId) {
            return (
                <div className="w-full h-full bg-black p-8 text-white font-mono flex flex-col items-center justify-center text-center">
                    <h2 className="text-4xl text-red-500 font-black mb-4">AUDIO FILE MISSING</h2>
                    <p className="text-gray-300 mb-8 max-w-md">
                        The audio file for this song could not be loaded. It may have been deleted, moved, or corrupted because it was a temporary browser file. Please re-select the audio file to repair it.
                    </p>
                    <input 
                        type="file" 
                        accept="audio/*"
                        onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                                const newFile = e.target.files[0];
                                const newUrl = URL.createObjectURL(newFile);
                                
                                const trackToFix = gameState.musicLibrary.find((t: any) => t.id === brokenAudioTrackId);
                                if (trackToFix) {
                                    onSaveTrack({...trackToFix, audioUrl: newUrl});
                                    setBrokenAudioTrackId(null);
                                }
                                
                                setBrokenAudioTrackId(null);
                            }
                        }}
                        className="mb-8"
                    />
                    <button 
                        onClick={() => setBrokenAudioTrackId(null)}
                        className="bg-gray-800 text-white px-6 py-2 rounded font-bold hover:bg-gray-700 uppercase"
                    >
                        Cancel
                    </button>
                </div>
            );
        }

        return (
            <div className="w-full h-full bg-[#121212] flex flex-col font-sans text-white relative">

                {pendingImports.length > 0 && (
                    <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-8">
                        <div className="bg-gray-900 border-2 border-green-500 p-6 w-full max-w-2xl shadow-2xl flex flex-col max-h-[580px]">
                            <h3 className="text-xl font-black text-green-400 mb-4 uppercase tracking-widest">Import {pendingImports.length} Audio Files</h3>
                            
                            <div className="flex-grow overflow-y-auto space-y-4 mb-4 pr-2">
                                {pendingImports.map((imp, idx) => (
                                    <div key={idx} className="bg-black p-3 border border-gray-700 grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Track Title</label>
                                            <input 
                                                type="text" 
                                                value={imp.title}
                                                onChange={(e) => {
                                                    const newImports = [...pendingImports];
                                                    newImports[idx].title = e.target.value;
                                                    setPendingImports(newImports);
                                                }}
                                                className="w-full bg-black border border-gray-700 text-white p-2 text-sm focus:border-green-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-gray-400 uppercase mb-1 block">Category</label>
                                            <select 
                                                value={imp.category}
                                                onChange={(e) => {
                                                    const newImports = [...pendingImports];
                                                    newImports[idx].category = e.target.value as SongCategory;
                                                    setPendingImports(newImports);
                                                }}
                                                className="w-full bg-black border border-gray-700 text-white p-2 text-sm focus:border-green-500 outline-none"
                                            >
                                                <option value="HYPE">FIELD HYPE</option>
                                                <option value="CADENCE">PERCUSSION CADENCE</option>
                                                <option value="CALLOUT">FAN CALLOUT</option>
                                                <option value="CHANT">CHANT LOGIC</option>
                                                <option value="SHOW">SHOW STOPPER</option>
                                            </select>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-4 pt-4 border-t border-gray-800 shrink-0">
                                <Button onClick={() => setPendingImports([])} variant="secondary" className="flex-1">CANCEL</Button>
                                <Button onClick={confirmImport} className="flex-1 bg-green-600 hover:bg-green-500 text-black border-green-400">SAVE ALL TRACKS</Button>
                            </div>
                        </div>
                    </div>
                )}
                <div className="bg-[#27272a] p-3 flex justify-between items-center border-b border-black">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">📻</span>
                        <span className="font-black text-green-400 tracking-tighter uppercase">GrooveBox Library</span>
                    </div>
                    <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 px-3 py-1 rounded text-xs font-black">X</button>
                </div>
                
                <div className="bg-black p-3 border-b border-gray-800 flex justify-between items-center">
                    <button 
                        onClick={handleBulkDelete}
                        disabled={selectedTracks.size === 0}
                        className={`text-[10px] font-black px-4 py-2 rounded uppercase tracking-wide transition-colors ${selectedTracks.size > 0 ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-gray-800 text-gray-600 cursor-not-allowed'}`}
                    >
                        Delete Selected ({selectedTracks.size})
                    </button>
                    <input 
                        type="file" 
                        accept="*/*" 
                        multiple
                        className="hidden" 
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                    />
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black px-4 py-2 rounded uppercase tracking-wide"
                    >
                        + Import File(s)
                    </button>
                </div>

                <div className="flex-grow p-6 overflow-y-auto">
                    <div className="flex justify-between items-end mb-6">
                        <h2 className="text-3xl font-black italic tracking-tighter">ALL TRACKS</h2>
                        <div className="text-[10px] text-gray-500 font-mono">{gameState.musicLibrary.length} PROJECTS FOUND</div>
                    </div>
                    <table className="w-full text-sm text-left border-collapse">
                        <thead>
                            <tr className="text-gray-500 border-b border-gray-800 text-[10px] font-black uppercase tracking-widest">
                                <th className="p-3 w-10">
                                    <input 
                                        type="checkbox" 
                                        checked={selectedTracks.size === gameState.musicLibrary.length && gameState.musicLibrary.length > 0}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedTracks(new Set(gameState.musicLibrary.map(t => t.id)));
                                            } else {
                                                setSelectedTracks(new Set());
                                            }
                                        }}
                                        className="w-4 h-4 cursor-pointer accent-green-500"
                                    />
                                </th>
                                <th className="p-3">Title</th>
                                <th className="p-3">Genre/Logic</th>
                                <th className="p-3">BPM</th>
                                <th className="p-3 text-right">Playback</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-900">
                            {gameState.musicLibrary.map(track => (
                                <tr key={track.id} className="hover:bg-white/5 transition-colors group">
                                    <td className="p-3">
                                        <input 
                                            type="checkbox" 
                                            checked={selectedTracks.has(track.id)}
                                            onChange={(e) => {
                                                const newSet = new Set(selectedTracks);
                                                if (e.target.checked) newSet.add(track.id);
                                                else newSet.delete(track.id);
                                                setSelectedTracks(newSet);
                                            }}
                                            className="w-4 h-4 cursor-pointer accent-green-500"
                                        />
                                    </td>
                                    <td className="p-3">
                                        <div className="font-black text-white group-hover:text-green-400 transition-colors">{track.title}</div>
                                        <div className="text-[9px] text-gray-600 uppercase font-bold">{track.artist}</div>
                                    </td>
                                    <td className="p-3 text-xs">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${track.category === 'CHANT' ? 'bg-orange-900 text-orange-400' : 'bg-gray-800 text-gray-400'}`}>
                                            {track.category}
                                        </span>
                                    </td>
                                    <td className="p-3 font-mono text-gray-500">{track.category === 'CHANT' ? '---' : track.bpm}</td>
                                    <td className="p-3 text-right flex justify-end gap-2">
                                        <button 
                                            onClick={() => togglePlay(track)}
                                            className={`px-4 py-2 rounded text-[10px] font-black transition-all ${playingId === track.id ? 'bg-red-600 text-white' : 'bg-green-600 text-black hover:scale-105'}`}
                                        >
                                            {playingId === track.id ? 'STOP' : track.category === 'CHANT' ? 'PREVIEW' : 'PLAY'}
                                        </button>
                                        <button 
                                            onClick={() => {
                                                if (playingId === track.id) soundManager.stopSequence();
                                                setDeleteConfirm({id: track.id, name: track.title});
                                            }}
                                            className="px-4 py-2 rounded text-[10px] font-black bg-red-900 border border-red-700 text-red-200 hover:bg-red-600 hover:text-white transition-all"
                                        >
                                            DELETE
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };


const SaveManagerApp: React.FC<{
    gameState: GameState;
    setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
    setActiveApp: (app: any) => void;
    showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}> = ({ gameState, setGameState, setActiveApp, showToast }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [slots, setSlots] = useState<{
        id: number;
        empty: boolean;
        date?: string;
        bandName?: string;
        school?: string;
        mode?: string;
        funds?: number;
        rep?: number;
        membersCount?: number;
    }[]>([]);
    const [autoSaveInfo, setAutoSaveInfo] = useState<{ date: string; bandName: string; funds: number; rep: number } | null>(null);

    const refreshSlots = () => {
        const applySlots = (summaries: ReturnType<typeof getSaveSlotsSummarySync>) => {
            setSlots(
                summaries.map((s) => ({
                    id: s.id,
                    empty: s.empty,
                    date: s.date,
                    bandName: s.bandName || s.name,
                    school: s.school,
                    mode: s.mode,
                    funds: s.funds,
                    rep: s.reputation,
                    membersCount: s.membersCount,
                }))
            );
        };

        applySlots(getSaveSlotsSummarySync(3));
        void getSaveSlotsSummaryAsync(3).then(applySlots);

        const updateAutoSummary = (parsedAuto: any) => {
            if (!parsedAuto) {
                setAutoSaveInfo(null);
                return;
            }
            setAutoSaveInfo({
                date: parsedAuto.lastSaveDate || 'Synced Now',
                bandName: parsedAuto.bandName || parsedAuto.identity?.bandName || 'Current Session',
                funds: parsedAuto.funds ?? 0,
                rep: parsedAuto.reputation ?? 0,
            });
        };

        try {
            const rawAuto = localStorage.getItem(AUTO_SAVE_KEY);
            if (rawAuto) {
                const parsedAuto = JSON.parse(rawAuto);
                updateAutoSummary(parsedAuto);
                if (parsedAuto?.__idbSave) {
                    void readSaveKeyAsync(AUTO_SAVE_KEY).then(updateAutoSummary);
                }
            } else {
                setAutoSaveInfo(null);
            }
        } catch {
            setAutoSaveInfo(null);
        }
    };

    useEffect(() => {
        refreshSlots();
    }, []);

    const handleQuickSave = async () => {
        try {
            const res = await saveGameWithSlots(gameState, 1);
            if (!res.ok) throw new Error('Quota');
            soundManager.playSuccess();
            showToast(`Quick Saved to Auto-Save & Slot 1 (${res.timestamp})`, 'success');
            window.dispatchEvent(new CustomEvent('mf-app-toast', {
                detail: { title: 'PC Quick Save Complete', subtitle: `Synced Auto-Save & Slot 1 at ${res.timestamp}`, tone: 'success' }
            }));
            refreshSlots();
        } catch {
            showToast('Storage quota exceeded while saving.', 'error');
        }
    };

    const handleSaveToSlot = async (slotId: number) => {
        try {
            const res = await saveGameWithSlots(gameState, slotId);
            if (!res.ok) throw new Error('Save failed');
            soundManager.playSuccess();
            showToast(`Saved "${gameState.bandName || 'Band'}" to Slot ${slotId}`, 'success');
            refreshSlots();
        } catch {
            showToast('Failed to write save slot.', 'error');
        }
    };

    const handleLoadFromSlot = async (slotId: number) => {
        try {
            const loaded = await readSaveKeyAsync(`${SAVE_SLOT_PREFIX}${slotId}`);
            if (!loaded) return;
            await writeSaveKey(AUTO_SAVE_KEY, loaded);
            if (setGameState) {
                setGameState(loaded);
            }
            soundManager.playSuccess();
            showToast(`Loaded Save Slot ${slotId}!`, 'success');
            refreshSlots();
        } catch {
            showToast('Could not parse save slot data.', 'error');
        }
    };

    const handleDeleteSlot = async (slotId: number) => {
        try {
            await deleteSaveKey(`${SAVE_SLOT_PREFIX}${slotId}`);
            soundManager.playClick();
            showToast(`Cleared Slot ${slotId}`, 'info');
            refreshSlots();
        } catch {
            // ignore
        }
    };

    const handleExportAll = () => {
        try {
            const payload = {
                format: 'MARCH_FURY_SAVE_BACKUP',
                version: GAME_VERSION,
                exportedAt: new Date().toISOString(),
                activeGame: compactGameStateForSave(gameState),
                slots: {
                    slot1: readRawLocalStorageCompacted('MF_SAVE_1'),
                    slot2: readRawLocalStorageCompacted('MF_SAVE_2'),
                    slot3: readRawLocalStorageCompacted('MF_SAVE_3'),
                    autoSave: readRawLocalStorageCompacted(AUTO_SAVE_KEY)
                }
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            const safeBand = (gameState.bandName || 'band').toLowerCase().replace(/[^a-z0-9]/g, '_');
            a.download = `march_fury_pc_backup_${safeBand}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            soundManager.playSuccess();
            showToast('Save backup file downloaded!', 'success');
        } catch {
            showToast('Export failed.', 'error');
        }
    };

    const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
            try {
                const parsed = JSON.parse(ev.target?.result as string);
                let restoredState: GameState | null = null;
                if (parsed.format === 'MARCH_FURY_SAVE_BACKUP' && parsed.activeGame) {
                    restoredState = parsed.activeGame;
                    if (parsed.slots?.slot1) {
                        try { await writeSaveKey('MF_SAVE_1', JSON.parse(parsed.slots.slot1)); } catch {}
                    }
                    if (parsed.slots?.slot2) {
                        try { await writeSaveKey('MF_SAVE_2', JSON.parse(parsed.slots.slot2)); } catch {}
                    }
                    if (parsed.slots?.slot3) {
                        try { await writeSaveKey('MF_SAVE_3', JSON.parse(parsed.slots.slot3)); } catch {}
                    }
                } else if (parsed.bandName || parsed.members || parsed.funds !== undefined) {
                    restoredState = parsed as GameState;
                }
                if (restoredState) {
                    const hydrated = hydrateLoadedGameState(restoredState);
                    hydrated.lastSaveDate = new Date().toLocaleString();
                    await saveGameWithSlots(hydrated, 1);
                    if (setGameState) {
                        setGameState(hydrated);
                    }
                    soundManager.playSuccess();
                    showToast(`Restored "${hydrated.bandName || 'Band'}" from backup!`, 'success');
                    refreshSlots();
                } else {
                    showToast('Unrecognized save file format.', 'error');
                }
            } catch {
                showToast('Invalid JSON backup file.', 'error');
            }
        };
        reader.readAsText(file);
        if (e.target) e.target.value = '';
    };

    return (
        <div className="w-full h-full bg-[#0c111d] text-white flex flex-col">
            <div className="bg-slate-900 border-b border-slate-700 px-4 py-2.5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                    <span className="text-xl">💾</span>
                    <div>
                        <div className="font-black text-sm text-emerald-400 uppercase tracking-wider">Director Save &amp; Cloud Backup</div>
                        <div className="text-[11px] text-slate-400">Sync slots between your Director PC, Phone, and downloadable JSON backups</div>
                    </div>
                </div>
                <button
                    onClick={() => setActiveApp('DESKTOP')}
                    className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-xs font-bold cursor-pointer"
                >
                    ✕ Close
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Top Quick Save + Export Banner */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                        onClick={handleQuickSave}
                        className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 border-2 border-emerald-300 rounded-xl p-4 text-left shadow-lg flex items-center gap-3 cursor-pointer transition-transform active:scale-95"
                    >
                        <span className="text-3xl">⚡</span>
                        <div>
                            <div className="font-black text-sm uppercase tracking-wide text-white">1-Click Quick Save</div>
                            <div className="text-xs text-emerald-100">Updates Auto-Save &amp; Slot 1 immediately</div>
                        </div>
                    </button>

                    <button
                        onClick={handleExportAll}
                        className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors"
                    >
                        <span className="text-3xl">📥</span>
                        <div>
                            <div className="font-black text-sm text-cyan-300">Export Save File (.json)</div>
                            <div className="text-xs text-slate-400">Download full dynasty backup to disk</div>
                        </div>
                    </button>

                    <div className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl p-4 text-left flex items-center gap-3 cursor-pointer transition-colors" onClick={() => fileInputRef.current?.click()}>
                        <input
                            type="file"
                            accept=".json,application/json"
                            ref={fileInputRef}
                            onChange={handleImportFile}
                            className="hidden"
                        />
                        <span className="text-3xl">📤</span>
                        <div>
                            <div className="font-black text-sm text-amber-300">Import / Restore Backup</div>
                            <div className="text-xs text-slate-400">Load a saved .json file into game</div>
                        </div>
                    </div>
                </div>

                {/* Current Session Status */}
                <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">Active Session</div>
                        <div className="text-lg font-black text-white">{gameState.bandName || gameState.identity?.schoolName || 'Band Program'}</div>
                        <div className="text-xs text-slate-400">
                            Mode: {gameState.mode || 'DIRECTOR'} &bull; Funds: ${gameState.funds?.toLocaleString()} &bull; Rep: {gameState.reputation} &bull; Roster: {gameState.members?.length || 0}
                        </div>
                    </div>
                    {autoSaveInfo && (
                        <div className="text-right">
                            <div className="text-[10px] font-bold uppercase text-emerald-400">Browser Auto-Save Synced</div>
                            <div className="text-xs text-slate-300 font-mono">{autoSaveInfo.date}</div>
                        </div>
                    )}
                </div>

                {/* 3 Save Slots */}
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">Manual Save Slots (Shared with Phone App)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {slots.map(slot => (
                            <div key={slot.id} className="bg-slate-900 border-2 border-slate-700 rounded-xl p-4 flex flex-col justify-between gap-4">
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-black text-sm text-yellow-400">SLOT {slot.id}</span>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${slot.empty ? 'bg-slate-800 text-slate-400' : 'bg-emerald-900/80 text-emerald-300 border border-emerald-700'}`}>
                                            {slot.empty ? 'EMPTY' : 'OCCUPIED'}
                                        </span>
                                    </div>
                                    {slot.empty ? (
                                        <div className="text-xs text-slate-500 italic py-4">No save data stored in Slot {slot.id}.</div>
                                    ) : (
                                        <div className="space-y-1">
                                            <div className="font-bold text-white text-base truncate">{slot.bandName}</div>
                                            {slot.school && <div className="text-xs text-cyan-300">{slot.school}</div>}
                                            <div className="text-xs text-slate-400">
                                                ${(slot.funds ?? 0).toLocaleString()} &bull; {slot.rep ?? 0} Rep &bull; {slot.membersCount ?? 0} Members
                                            </div>
                                            <div className="text-[11px] text-slate-500 font-mono pt-1">Saved: {slot.date}</div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-2 pt-3 border-t border-slate-800">
                                    <button
                                        onClick={() => handleSaveToSlot(slot.id)}
                                        className="flex-1 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 px-3 rounded cursor-pointer transition-colors"
                                    >
                                        💾 {slot.empty ? 'Save Here' : 'Overwrite'}
                                    </button>
                                    {!slot.empty && (
                                        <>
                                            <button
                                                onClick={() => handleLoadFromSlot(slot.id)}
                                                className="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold py-2 px-3 rounded cursor-pointer transition-colors"
                                            >
                                                📂 Load
                                            </button>
                                            <button
                                                onClick={() => handleDeleteSlot(slot.id)}
                                                className="bg-red-900/80 hover:bg-red-700 text-white text-xs font-bold py-2 px-2.5 rounded cursor-pointer transition-colors"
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
                </div>
            </div>
        </div>
    );
};


export const LaptopOS: React.FC<LaptopOSProps> = ({
    gameState,
    setGameState,
    onClose,
    onSaveTrack,
    onDeleteTrack,
    onBulkDeleteTracks,
    onUpdateSettings,
    onUpdateTuning,
    onUpdateWallpaper,
    onClaimQuest,
    onClaimContract,
    onOpenLogoEditor,
    onRebrand
}) => {
    const [activeApp, setActiveApp] = useState<'DESKTOP' | 'FUSECORE' | 'BROWSER' | 'FILES' | 'ROSTER' | 'FINANCE' | 'RECRUIT' | 'MUSIC_LIB' | 'DRUM_LAB' | 'OBJECTIVES' | 'WALLPAPER' | 'SETTINGS' | 'MINESWEEPER' | 'SOLITAIRE' | 'MAIL' | 'SAVE'>('DESKTOP');
    const [pcWallpaper, setPcWallpaper] = useState<PcWallpaperConfig>({ ...DEFAULT_PC_WALLPAPER, ...(gameState.pcWallpaper || {}) });
    const [desktopFont, setDesktopFont] = useState<'sans' | 'mono' | 'serif'>(gameState.pcFont || 'mono');
    const [deleteConfirm, setDeleteConfirm] = useState<{id: string, name: string, trackIds?: string[]} | null>(null);
    const [osToast, setOsToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

    const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
        setOsToast({ message, type });
        setTimeout(() => setOsToast(curr => (curr?.message === message ? null : curr)), 3200);
    };

    const handleApplyWallpaper = (next: PcWallpaperConfig) => {
        setPcWallpaper(next);
        onUpdateWallpaper?.(next, desktopFont);
    };

    const handleApplyFont = (nextFont: 'sans' | 'mono' | 'serif') => {
        setDesktopFont(nextFont);
        onUpdateWallpaper?.(pcWallpaper, nextFont);
    };

    const dynastySummary = getDynastyOverview(gameState);

    // Audio cleanup on OS shutdown or app change to prevent sound bleed
    useEffect(() => {
        return () => {
            soundManager.stopSequence();
            soundManager.stopCustomAudio();
            soundManager.resumeBGMAfterPlayback();
        };
    }, []);

    useEffect(() => {
        if (activeApp !== 'MUSIC_LIB') {
            soundManager.stopSequence();
            soundManager.stopCustomAudio();
            soundManager.resumeBGMAfterPlayback();
        }
    }, [activeApp]);


    return (
        <div className="w-full h-full bg-[#121212] flex flex-col font-sans text-white relative">
            {/* Top Bar */}
            <div className="h-7 bg-gray-900 border-b border-gray-700 flex items-center justify-between px-4 text-xs select-none shrink-0">
                <div className="flex gap-4 items-center">
                    <span className="font-bold text-gray-200 flex items-center gap-1.5">
                        <span className="text-yellow-400">⚡</span> FuseOS v2.0
                    </span>
                    <button
                        type="button"
                        onClick={() => setActiveApp('OBJECTIVES')}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[11px] text-amber-300 cursor-pointer flex items-center gap-1.5"
                    >
                        <span>🎯 {dynastySummary.currentTier.name}</span>
                        <span className="text-slate-400">&middot;</span>
                        <span className="tabular-nums font-bold">{dynastySummary.powerScore} PWR</span>
                        {dynastySummary.claimableTotal > 0 && (
                            <span className="bg-emerald-500 text-black font-black px-1.5 rounded-full text-[10px]">
                                {dynastySummary.claimableTotal}
                            </span>
                        )}
                    </button>
                </div>
                <div className="flex items-center gap-3 text-gray-400">
                    <button
                        type="button"
                        onClick={() => setActiveApp('SAVE')}
                        className="text-[11px] bg-emerald-800/80 hover:bg-emerald-700 text-emerald-100 px-2.5 py-0.5 rounded border border-emerald-500 font-bold cursor-pointer flex items-center gap-1"
                        title="Save & Backup Game"
                    >
                        <span>💾</span> <span>Save Game</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveApp('WALLPAPER')}
                        className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-0.5 rounded border border-slate-600 cursor-pointer"
                    >
                        🖼️ Wallpaper
                    </button>
                    <TopBarClock />
                    <button 
                        onClick={onClose} 
                        className="bg-red-700 hover:bg-red-600 text-white px-2.5 py-0.5 rounded text-[11px] font-bold border border-red-500 shadow-sm ml-1 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Close Laptop and return to Office"
                    >
                        <span>✕</span> <span>EXIT OS</span>
                    </button>
                </div>
            </div>

            {/* Desktop Area */}
            <div 
                className="flex-grow p-5 relative overflow-hidden"
                style={{
                    fontFamily: desktopFont === 'mono' ? 'monospace' : desktopFont === 'serif' ? 'serif' : 'sans-serif'
                }}
            >
                {/* Live Wallpaper Background */}
                <DesktopWallpaperRenderer
                    config={pcWallpaper}
                    identity={gameState.identity}
                    bandName={gameState.bandName}
                />

                {/* Desktop Icons */}
                <div className="relative z-10 grid grid-flow-col grid-rows-6 gap-x-5 gap-y-5 w-max">
                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('OBJECTIVES')}>
                        <div className="w-12 h-12 bg-amber-950/90 border-2 border-amber-400 rounded flex items-center justify-center group-hover:border-white transition-colors relative shadow-lg">
                            <span className="text-2xl">🎯</span>
                            {dynastySummary.claimableTotal > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-emerald-400 text-black font-black text-[10px] rounded-full flex items-center justify-center border border-black">
                                    {dynastySummary.claimableTotal}
                                </span>
                            )}
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Missions</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('WALLPAPER')}>
                        <div className="w-12 h-12 bg-indigo-950/90 border-2 border-indigo-400 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">🖼️</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Wallpaper</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('FUSECORE')}>
                        <div className="w-12 h-12 bg-gray-800/90 border-2 border-gray-500 rounded flex items-center justify-center group-hover:border-white group-hover:bg-gray-700 transition-colors shadow-lg">
                            <span className="text-2xl">⚡</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">FuseCore</span>
                    </div>
                    
                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('MUSIC_LIB')}>
                        <div className="w-12 h-12 bg-blue-900/90 border-2 border-blue-400 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">🎵</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">GrooveBox</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('DRUM_LAB')}>
                        <div className="w-12 h-12 bg-amber-900/90 border-2 border-amber-500 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">🥁</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded text-amber-300 shadow">Drum Lab</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('BROWSER')}>
                        <div className="w-12 h-12 bg-white border-2 border-gray-400 rounded-full flex items-center justify-center group-hover:border-blue-500 transition-colors shadow-lg">
                            <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                                <span className="text-white font-serif italic font-bold">W</span>
                            </div>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">MeTube</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('FILES')}>
                        <div className="w-12 h-12 bg-yellow-600 border-2 border-yellow-400 rounded flex items-end justify-center pb-1 group-hover:bg-yellow-500 transition-colors relative overflow-hidden shadow-lg">
                            <div className="absolute top-0 left-0 w-1/2 h-full bg-yellow-500 rounded-tl"></div>
                            <span className="text-xs font-black z-10 text-yellow-900">FILES</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Lore</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('ROSTER')}>
                        <div className="w-12 h-12 bg-green-900/90 border-2 border-green-500 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">📋</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Roster</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('FINANCE')}>
                        <div className="w-12 h-12 bg-emerald-900/90 border-2 border-emerald-500 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">💰</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Finance</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('RECRUIT')}>
                        <div className="w-12 h-12 bg-purple-900/90 border-2 border-purple-500 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">🤝</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Recruit</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('SOLITAIRE')}>
                        <div className="w-12 h-12 bg-green-800/90 border-2 border-green-400 rounded flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">♠️</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Solitaire</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('MINESWEEPER')}>
                        <div className="w-12 h-12 bg-gray-400 border-t-4 border-l-4 border-white border-b-4 border-r-4 border-b-gray-600 border-r-gray-600 rounded flex items-center justify-center group-hover:bg-gray-300 transition-colors shadow-lg">
                            <span className="text-2xl">💣</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Mines</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('MAIL')}>
                        <div className="w-12 h-12 bg-blue-700/95 border-2 border-blue-400 rounded-xl flex items-center justify-center group-hover:border-white transition-colors relative shadow-lg">
                            <span className="text-2xl">✉️</span>
                            {gameState.messages.filter(m => !m.read).length > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white font-black text-[10px] rounded-full flex items-center justify-center border border-white">
                                    {gameState.messages.filter(m => !m.read).length}
                                </span>
                            )}
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Mail/Inbox</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('SAVE')}>
                        <div className="w-12 h-12 bg-emerald-800/95 border-2 border-emerald-400 rounded-xl flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">💾</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded text-emerald-300 shadow">Save/Load</span>
                    </div>

                    <div className="flex flex-col items-center gap-1 cursor-pointer group w-20" onClick={() => setActiveApp('SETTINGS')}>
                        <div className="w-12 h-12 bg-gray-700/90 border-2 border-gray-500 rounded-full flex items-center justify-center group-hover:border-white transition-colors shadow-lg">
                            <span className="text-2xl">⚙️</span>
                        </div>
                        <span className="text-xs font-bold text-center group-hover:text-white bg-black/70 px-1.5 py-0.5 rounded shadow">Settings</span>
                    </div>
                </div>

                {/* Windows Container */}
                {activeApp !== 'DESKTOP' && (
                    <div className="absolute inset-0 z-20 flex flex-col bg-[#121212] overflow-hidden">
                        {activeApp === 'MAIL' && (
                            <div className="w-full h-full flex flex-col bg-white">
                                <div className="bg-blue-900 text-white px-3 py-1.5 flex justify-between items-center text-xs font-bold shrink-0">
                                    <span>Official Band Director Communications Client</span>
                                    <button onClick={() => setActiveApp('DESKTOP')} className="bg-red-600 hover:bg-red-500 px-2 py-0.5 rounded text-white font-bold cursor-pointer">✕ Close</button>
                                </div>
                                <div className="flex-grow overflow-hidden">
                                    <MessageApp 
                                        gameState={gameState} 
                                        onSendMessage={(text, cid) => {
                                            const event = new CustomEvent('mf-phone-action', { detail: { action: 'SEND_MESSAGE', data: { text, contactId: cid } } });
                                            window.dispatchEvent(event);
                                        }} 
                                        onAction={(a, m) => {
                                            const event = new CustomEvent('mf-phone-action', { detail: { action: 'MESSAGE_ACTION', data: { action: a, message: m } } });
                                            window.dispatchEvent(event);
                                        }} 
                                        onBack={() => setActiveApp('DESKTOP')} 
                                    />
                                </div>
                            </div>
                        )}
                        {activeApp === 'FUSECORE' && <FuseCore gameState={gameState} onClose={() => setActiveApp('DESKTOP')} onSaveTrack={onSaveTrack} onDeleteTrack={onDeleteTrack} />}
                        {activeApp === 'DRUM_LAB' && (
                            <DrumTuningLab 
                                currentTuning={gameState.drumTuning || DEFAULT_DRUM_TUNING}
                                onSave={(newTuning) => {
                                    soundManager.setDrumTuning(newTuning);
                                    if (onUpdateTuning) onUpdateTuning(newTuning);
                                }}
                                onClose={() => setActiveApp('DESKTOP')}
                            />
                        )}
                        {activeApp === 'OBJECTIVES' && (
                            <MissionControlApp
                                gameState={gameState}
                                setActiveApp={setActiveApp}
                                onClaimQuest={onClaimQuest}
                                onClaimContract={onClaimContract}
                                showToast={showToast}
                            />
                        )}
                        {activeApp === 'MUSIC_LIB' && <MusicLibApp gameState={gameState} onSaveTrack={onSaveTrack} onDeleteTrack={onDeleteTrack} onBulkDeleteTracks={onBulkDeleteTracks} setDeleteConfirm={setDeleteConfirm} setActiveApp={setActiveApp} />}
                        {activeApp === 'BROWSER' && <Browser gameState={gameState} setActiveApp={setActiveApp} />}
                        {activeApp === 'FILES' && <Files gameState={gameState} setActiveApp={setActiveApp} setDeleteConfirm={setDeleteConfirm} />}
                        {activeApp === 'ROSTER' && <RosterApp gameState={gameState} setActiveApp={setActiveApp} />}
                        {activeApp === 'FINANCE' && <FinanceApp gameState={gameState} setActiveApp={setActiveApp} />}
                        {activeApp === 'RECRUIT' && <RecruitApp gameState={gameState} setActiveApp={setActiveApp} showToast={showToast} />}
                        {activeApp === 'SAVE' && (
                            <SaveManagerApp
                                gameState={gameState}
                                setGameState={setGameState}
                                setActiveApp={setActiveApp}
                                showToast={showToast}
                            />
                        )}
                        {(activeApp === 'SETTINGS' || activeApp === 'WALLPAPER') && (
                            <SettingsApp
                                gameState={gameState}
                                setActiveApp={setActiveApp}
                                initialTab={activeApp === 'WALLPAPER' ? 'WALLPAPER' : 'DISPLAY'}
                                pcWallpaper={pcWallpaper}
                                desktopFont={desktopFont}
                                onApplyWallpaper={handleApplyWallpaper}
                                onApplyFont={handleApplyFont}
                                onUpdateSettings={onUpdateSettings}
                                onRebrand={onRebrand}
                                onOpenLogoEditor={onOpenLogoEditor}
                                showToast={showToast}
                            />
                        )}
                        {activeApp === 'MINESWEEPER' && (
                            <div className="w-full h-full flex flex-col bg-[#c0c0c0]">
                                <div className="bg-[#000080] text-white p-2 flex justify-between items-center select-none shrink-0">
                                    <span className="font-bold text-sm">Minesweeper</span>
                                    <button 
                                        onClick={() => setActiveApp('DESKTOP')} 
                                        className="bg-red-600 hover:bg-red-500 text-white font-bold px-2 py-0.5 text-xs border border-white"
                                    >
                                        ✕ CLOSE
                                    </button>
                                </div>
                                <div className="flex-grow overflow-auto">
                                    <Minesweeper />
                                </div>
                            </div>
                        )}
                        {activeApp === 'SOLITAIRE' && (
                            <div className="w-full h-full flex flex-col bg-[#008000]">
                                <div className="bg-[#000080] text-white p-2 flex justify-between items-center select-none shrink-0">
                                    <span className="font-bold text-sm">Solitaire</span>
                                    <button 
                                        onClick={() => setActiveApp('DESKTOP')} 
                                        className="bg-red-600 hover:bg-red-500 text-white font-bold px-2 py-0.5 text-xs border border-white"
                                    >
                                        ✕ CLOSE
                                    </button>
                                </div>
                                <div className="flex-grow overflow-auto">
                                    <Solitaire />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Delete Confirm Modal */}
                {deleteConfirm && (
                    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
                        <div className="bg-gray-900 border-2 border-red-500 p-6 rounded shadow-2xl max-w-sm w-full text-center">
                            <div className="text-5xl mb-4">⚠️</div>
                            <h3 className="text-xl font-black text-red-500 mb-2">CONFIRM DELETE</h3>
                            <p className="text-gray-300 mb-6">
                                {deleteConfirm.trackIds ? `Are you sure you want to delete ${deleteConfirm.trackIds.length} tracks?` : `Are you sure you want to delete "${deleteConfirm.name}"?`}
                                <br/><span className="text-xs text-red-400">This action cannot be undone.</span>
                            </p>
                            <div className="flex gap-4 justify-center">
                                <button 
                                    onClick={() => setDeleteConfirm(null)}
                                    className="px-4 py-2 bg-gray-700 text-white rounded font-bold hover:bg-gray-600"
                                >
                                    CANCEL
                                </button>
                                <button 
                                    onClick={() => {
                                        if (deleteConfirm.trackIds && onBulkDeleteTracks) {
                                            onBulkDeleteTracks(deleteConfirm.trackIds);
                                        } else if (onDeleteTrack) {
                                            onDeleteTrack(deleteConfirm.id);
                                        }
                                        setDeleteConfirm(null);
                                    }}
                                    className="px-4 py-2 bg-red-600 text-white rounded font-bold hover:bg-red-500 border border-red-400"
                                >
                                    DELETE IT
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Taskbar */}
            <div className="h-10 bg-gray-800 border-t border-gray-600 flex items-center px-3 justify-between select-none shrink-0">
                <div className="flex gap-2 items-center">
                    <button 
                        onClick={onClose} 
                        className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-xs font-black border border-red-400 shadow-[2px_2px_0_black] active:translate-y-[1px] active:translate-x-[1px] active:shadow-none transition-all flex items-center gap-1.5 cursor-pointer"
                        title="Turn off laptop and return to office"
                    >
                        <span>⏻</span> <span>SHUT DOWN</span>
                    </button>
                    {activeApp !== 'DESKTOP' && (
                        <button 
                            onClick={() => setActiveApp('DESKTOP')}
                            className="bg-gray-700 hover:bg-gray-600 border border-gray-500 px-3 py-1 rounded text-xs font-bold shadow-[inset_1px_1px_3px_black] text-gray-200 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
                            title="Minimize to Desktop"
                        >
                            <span>🗔</span> <span>{activeApp}</span> <span className="text-gray-400 hover:text-white font-normal ml-1">✕</span>
                        </button>
                    )}
                </div>
                <div className="text-[11px] text-gray-400 font-mono">
                    Director Workstation
                </div>
            </div>
            {/* In-OS Toast Banner */}
            {osToast && (
                <div className={`absolute bottom-14 right-4 z-50 px-4 py-2.5 rounded-lg border shadow-2xl text-xs font-bold flex items-center gap-2 ${
                    osToast.type === 'success'
                        ? 'bg-emerald-950 border-emerald-400 text-emerald-100'
                        : osToast.type === 'error'
                            ? 'bg-red-950 border-red-400 text-red-100'
                            : 'bg-slate-900 border-slate-400 text-white'
                }`}>
                    <span>{osToast.type === 'success' ? '✓' : osToast.type === 'error' ? '!' : 'i'}</span>
                    <span>{osToast.message}</span>
                </div>
            )}
        </div>
    );
};
