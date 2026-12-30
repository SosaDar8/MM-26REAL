
import React, { useState } from 'react';
import { GameState, GamePhase, ShopItem, MusicTrack, Uniform, InstrumentType, Appearance, CutsceneData, PcWallpaperConfig } from '../types';
import { Button } from './Button';
import { SHOP_ITEMS, BOOSTER_REQUESTS } from '../constants';
import { LaptopOS } from './LaptopOS';
import { DesktopWallpaperRenderer } from './DesktopWallpaperRenderer';
import { BandMemberVisual } from './BandMemberVisual';
import { BandRoomEditor } from './BandRoomEditor';
import { FeedbackModal } from './FeedbackModal';
import { CutsceneOverlay } from './CutsceneOverlay';
import { RebrandModal, RebrandTab } from './RebrandModal';
import { DrumTuningLab } from './DrumTuningLab';
import { DEFAULT_DRUM_TUNING } from '../constants';
import { soundManager } from '../services/soundManager';

interface BandOfficeProps {
    gameState: GameState;
    setPhase: (phase: GamePhase) => void;
    onBack: () => void;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    onClaimQuest?: (questId: string) => void;
    onClaimContract?: (contractId: string) => void;
}

const OFFICE_LAYOUTS = [
    {
        id: 0,
        name: 'Classic Wood',
        wall: 'bg-gradient-to-b from-slate-800 via-slate-900 to-amber-950/60',
        desk: 'bg-[#6d4c41] border-t-8 border-[#3e2723]',
        deskTexture: 'bg-gradient-to-b from-amber-950/40 via-transparent to-black/40 opacity-50',
        nameplate: 'bg-[#2c1a0e] border-[#8d6e63] text-yellow-500',
        positions: {
            clock: 'top-10 right-10',
            plant: 'bottom-10 left-10',
            whiteboard: 'top-16 left-10',
            trophyShelf: 'top-20 right-20',
            banner: 'top-8 left-1/2 -translate-x-1/2',
            poster: 'top-48 right-10',
            phone: 'top-[-20px] left-10',
            deskItems: 'justify-around items-end',
        }
    },
    {
        id: 1,
        name: 'Modern Glass',
        wall: 'bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400',
        desk: 'bg-blue-100/50 border-t-8 border-blue-200 backdrop-blur-md',
        deskTexture: 'bg-gradient-to-b from-white/40 to-transparent opacity-50',
        nameplate: 'bg-white border-gray-300 text-gray-800',
        positions: {
            clock: 'top-10 left-10',
            plant: 'bottom-10 right-10',
            whiteboard: 'top-16 right-10',
            trophyShelf: 'top-20 left-20',
            banner: 'top-8 left-1/2 -translate-x-1/2',
            poster: 'top-48 left-10',
            phone: 'top-[-20px] right-10',
            deskItems: 'justify-between items-end px-20',
        }
    },
    {
        id: 2,
        name: 'Industrial Metal',
        wall: 'bg-gradient-to-b from-zinc-900 via-neutral-900 to-black',
        desk: 'bg-gray-500 border-t-8 border-gray-700',
        deskTexture: 'bg-gradient-to-r from-white/15 via-transparent to-black/25 opacity-60',
        nameplate: 'bg-gray-800 border-gray-600 text-white',
        positions: {
            clock: 'top-1/4 right-10',
            plant: 'bottom-10 left-1/4',
            whiteboard: 'top-10 left-1/2 -translate-x-1/2',
            trophyShelf: 'top-40 right-10',
            banner: 'top-8 left-10',
            poster: 'bottom-48 right-10',
            phone: 'top-[-20px] left-1/4',
            deskItems: 'justify-center gap-20 items-end',
        }
    },
    {
        id: 3,
        name: 'Cozy Mahogany',
        wall: 'bg-gradient-to-b from-[#4a3b32] via-[#372a23] to-[#211813]',
        desk: 'bg-[#3e2723] border-t-8 border-[#1b0000]',
        deskTexture: 'bg-gradient-to-b from-amber-900/30 via-transparent to-black/50 opacity-60',
        nameplate: 'bg-[#1b0000] border-[#3e2723] text-yellow-600',
        positions: {
            clock: 'top-10 right-10',
            plant: 'bottom-10 right-10',
            whiteboard: 'top-16 left-10',
            trophyShelf: 'top-10 left-1/2 -translate-x-1/2',
            banner: 'top-32 left-1/2 -translate-x-1/2',
            poster: 'top-48 left-10',
            phone: 'top-[-20px] right-1/4',
            deskItems: 'justify-evenly items-end',
        }
    },
    {
        id: 4,
        name: 'Creative Studio',
        wall: 'bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-950',
        desk: 'bg-indigo-800 border-t-8 border-indigo-950',
        deskTexture: 'bg-gradient-to-r from-indigo-500/15 via-transparent to-black/30 opacity-60',
        nameplate: 'bg-indigo-950 border-indigo-700 text-indigo-300',
        positions: {
            clock: 'bottom-32 right-10',
            plant: 'top-10 left-10',
            whiteboard: 'top-16 right-10',
            trophyShelf: 'bottom-48 left-10',
            banner: 'top-8 left-1/2 -translate-x-1/2',
            poster: 'top-10 right-1/4',
            phone: 'top-[-20px] left-1/3',
            deskItems: 'justify-around items-end',
        }
    },
    {
        id: 5,
        name: 'Eclectic Mix',
        wall: 'bg-gradient-to-b from-emerald-950 via-emerald-900 to-slate-950',
        desk: 'bg-amber-800 border-t-8 border-amber-950',
        deskTexture: 'bg-gradient-to-b from-amber-600/20 via-transparent to-black/40 opacity-50',
        nameplate: 'bg-amber-950 border-amber-700 text-amber-300',
        positions: {
            clock: 'top-16 left-1/4',
            plant: 'bottom-10 right-1/4',
            whiteboard: 'top-10 right-10',
            trophyShelf: 'top-10 left-10',
            banner: 'bottom-48 left-1/2 -translate-x-1/2',
            poster: 'top-48 left-1/4',
            phone: 'top-[-20px] right-10',
            deskItems: 'justify-between items-end px-10',
        }
    }
];

export const BandOffice: React.FC<BandOfficeProps> = ({ gameState, setPhase, onBack, setGameState, onClaimQuest, onClaimContract }) => {
    const { identity } = gameState;
    const primary = identity.primaryColor;
    const secondary = identity.secondaryColor;
    
    const hasTrophy = gameState.achievements.some(a => a.id === 'a5' && a.unlocked);

    const [isDecorating, setIsDecorating] = useState(false);
    const [showBandRoomEditor, setShowBandRoomEditor] = useState(false);
    const [showBooster, setShowBooster] = useState(false);
    const [isUsingLaptop, setIsUsingLaptop] = useState(false);
    const [showStaffDuties, setShowStaffDuties] = useState(false);
    const [activeRequest, setActiveRequest] = useState<typeof BOOSTER_REQUESTS[0] | null>(null);
    const [portraitPosition, setPortraitPosition] = useState(0); // 0: Left, 1: Center, 2: Shelf
    const [showFeedback, setShowFeedback] = useState(false);
    const [hideUI, setHideUI] = useState(false);
    const [activeCutscene, setActiveCutscene] = useState<CutsceneData | null>(null);
    const [showRebrandModal, setShowRebrandModal] = useState(false);
    const [rebrandTab, setRebrandTab] = useState<RebrandTab>('SCHOOL');
    const [showDrumTuningModal, setShowDrumTuningModal] = useState(false);
    const [officeToast, setOfficeToast] = useState<string | null>(null);

    const showOfficeToast = (msg: string) => {
        setOfficeToast(msg);
        setTimeout(() => setOfficeToast(prev => (prev === msg ? null : prev)), 4000);
    };

    const currentLayout = OFFICE_LAYOUTS[gameState.officeLayout || 0];

    const cycleLayout = () => {
        setGameState(prev => ({
            ...prev,
            officeLayout: ((prev.officeLayout || 0) + 1) % OFFICE_LAYOUTS.length
        }));
    };

    // Generate a static "photo" look for the portrait on mount
    const [portraitAppearance] = useState<Appearance>(() => {
        const app = { ...gameState.director.appearance };
        // Give the portrait a random expression (Smile, Smirk, Determined)
        app.mouthId = [1, 4, 5][Math.floor(Math.random() * 3)]; 
        app.eyeId = [1, 4, 5][Math.floor(Math.random() * 3)];
        return app;
    });

    const ownedDecor = SHOP_ITEMS.filter(item => 
        item.category === 'DECOR' && gameState.unlockedItems.includes(item.id)
    );

    const toggleDecoration = (itemId: string) => {
        const event = new CustomEvent('mf-place-decoration', { detail: { itemId } });
        window.dispatchEvent(event);
    };

    const isPlaced = (itemId: string) => gameState.placedDecorations?.includes(itemId);

    const handleBoosterCall = () => {
        const req = BOOSTER_REQUESTS[Math.floor(Math.random() * BOOSTER_REQUESTS.length)];
        setActiveRequest(req);
        setShowBooster(true);
    };

    const handleBoosterDecision = (accept: boolean) => {
        if (!activeRequest) return;
        
        let msg = "";
        if (accept) {
            const event = new CustomEvent('mf-phone-action', { detail: { action: 'ADD_FUNDS', data: activeRequest.effect.funds } });
            window.dispatchEvent(event);
            msg = "Request Accepted. Funding Secured.";
        } else {
            msg = "Request Denied. The Alumni are annoyed, but the students respect your backbone.";
        }
        
        showOfficeToast(msg);
        setShowBooster(false);
        setActiveRequest(null);
    };

    const handleSaveTrack = (track: MusicTrack) => {
        const event = new CustomEvent('mf-phone-action', { detail: { action: 'SAVE_TRACK', data: track } });
        window.dispatchEvent(event);
    };

    const handleDeleteTrack = (trackId: string) => {
        const event = new CustomEvent('mf-phone-action', { detail: { action: 'DELETE_TRACK', data: trackId } });
        window.dispatchEvent(event);
    };

    const handleBulkDeleteTracks = (trackIds: string[]) => {
        const event = new CustomEvent('mf-phone-action', { detail: { action: 'BULK_DELETE_TRACKS', data: trackIds } });
        window.dispatchEvent(event);
    };

    const handleStaffDuty = (duty: 'MEETING' | 'PAPERWORK' | 'RECORD_CLIP' | 'ARRANGE_SONG') => {
        setShowStaffDuties(false);
        let cutsceneType: CutsceneData['type'] = 'STAFF_MEETING';
        let text = '';
        if (duty === 'MEETING') { cutsceneType = 'STAFF_MEETING'; text = 'Staff Meeting'; }
        if (duty === 'PAPERWORK') { cutsceneType = 'PAPERWORK'; text = 'Filing Paperwork'; }
        if (duty === 'RECORD_CLIP') { cutsceneType = 'RECORD_CLIP'; text = 'Recording Clip'; }
        if (duty === 'ARRANGE_SONG') { cutsceneType = 'STAFF_MEETING'; text = 'Arranger Making Song'; }

        setActiveCutscene({
            id: `duty-${Date.now()}`,
            type: cutsceneType,
            text,
            dutyContext: duty, // We need to distinguish ARRANGE_SONG from MEETING since both use STAFF_MEETING cutscene
            duration: 3000
        } as CutsceneData & { dutyContext?: string });
    };

    const completeStaffDuty = () => {
        if (!activeCutscene) return;
        const duty = (activeCutscene as any).dutyContext || activeCutscene.type;
        setActiveCutscene(null);

        if (duty === 'MEETING' || duty === 'STAFF_MEETING') {
            setGameState(prev => ({ ...prev, reputation: prev.reputation + 10, funds: prev.funds - 50 }));
            showOfficeToast("Attended Staff Meeting. Bought donuts (-$50). Reputation +10!");
        } else if (duty === 'PAPERWORK') {
            setGameState(prev => ({ ...prev, funds: prev.funds + 100, reputation: prev.reputation - 5 }));
            showOfficeToast("Filed Paperwork. Secured funding (+$100), morale dipped (-5 Rep).");
        } else if (duty === 'RECORD_CLIP') {
            const nextClips = (gameState.clips || 0) + 1;
            setGameState(prev => ({ ...prev, clips: (prev.clips || 0) + 1, funds: prev.funds - 10 }));
            showOfficeToast(`Recorded a new band clip (-$10 equipment). Total clips: ${nextClips}.`);
        } else if (duty === 'ARRANGE_SONG') {
            const newTitle = "Arranger's " + ['Show', 'Jam', 'Groove', 'Hit', 'Opener', 'Closer'][Math.floor(Math.random() * 6)] + " " + Math.floor(Math.random() * 100);
            const measureLen = 16 * 4;
            const kickNotes = Array(measureLen).fill(0).map((_, i) => i % 4 === 0 ? 1 : 0);
            const snareNotes = Array(measureLen).fill(0).map((_, i) => (i + 2) % 4 === 0 ? 1 : 0);
            const brassNotes = Array(measureLen).fill(0).map((_, i) => (i % 8 === 0 || i % 12 === 5) ? 1 : 0);

            const seq = [
                { instrument: 'KICK', notes: kickNotes },
                { instrument: 'SNARE', notes: snareNotes },
                { instrument: 'BRASS HIT', notes: brassNotes }
            ];

            const newTrack = {
                id: `arranger-${Date.now()}`,
                title: newTitle,
                artist: 'Arranger',
                bpm: 120 + Math.floor(Math.random() * 40),
                isCustom: true,
                sequence: seq,
                duration: '0:30',
                category: 'SHOW' as any
            };
            setGameState(prev => ({
                ...prev,
                funds: prev.funds - 150,
                musicLibrary: [...prev.musicLibrary, newTrack]
            }));
            showOfficeToast(`Arranger finished "${newTitle}" (-$150). Listen on your Laptop!`);
        }
    };

    const cyclePortrait = () => {
        setPortraitPosition((prev) => (prev + 1) % 3);
    };

    const getPortraitStyle = () => {
        switch(portraitPosition) {
            case 0: return { top: '-35px', left: '160px', transform: 'rotate(-3deg)' }; // Left Desk
            case 1: return { top: '-35px', left: '50%', transform: 'translateX(-50%) rotate(0deg)' }; // Center Desk
            case 2: return { top: '-180px', left: '80%', transform: 'rotate(5deg) scale(0.8)' }; // Shelf/Wall
            default: return { top: '-35px', left: '160px', transform: 'rotate(-3deg)' };
        }
    };

    // Helper to generate a display uniform for the portrait based on director's outfit
    const getDirectorUniform = (): Uniform => {
        const outfit = gameState.director.outfits.find(o => o.id === gameState.director.currentOutfitId) || gameState.director.outfits[0];
        return {
            id: 'dir_portrait',
            name: 'Director',
            jacketColor: outfit?.topColor || '#fff',
            pantsColor: outfit?.bottomColor || '#000',
            hatColor: 'transparent',
            plumeColor: 'transparent',
            hatStyle: 'none',
            jacketStyle: (outfit?.style === 'tracksuit' ? 'tracksuit' : 
                          outfit?.style === 'suit' ? 'suit' : 
                          outfit?.style === 'hbcu_heritage' ? 'hbcu_heritage' : 
                          outfit?.style === 'casual' ? 'tshirt' : 'classic') as any,
            pantsStyle: 'regular',
            isDrumMajor: false,
            // Fallback outfit properties
            topId: outfit?.topId,
            accentColor: outfit?.accentColor
        } as Uniform;
    };

    // Render full isolated LaptopOS workspace when using laptop to avoid merging with office scene
    if (isUsingLaptop) {
        return (
            <div className="w-full h-full relative overflow-hidden bg-[#121212] flex flex-col select-none">
                <LaptopOS 
                    gameState={gameState} 
                    setGameState={setGameState}
                    onClose={() => setIsUsingLaptop(false)} 
                    onSaveTrack={handleSaveTrack}
                    onDeleteTrack={handleDeleteTrack}
                    onBulkDeleteTracks={handleBulkDeleteTracks}
                    onUpdateSettings={(s: any) => setGameState(p => ({ ...p, settings: s }))}
                    onUpdateTuning={(t) => {
                        setGameState(p => ({ ...p, drumTuning: t }));
                        soundManager.setDrumTuning(t);
                    }}
                    onUpdateWallpaper={(wp: PcWallpaperConfig, font?: 'mono' | 'sans' | 'serif') => {
                        setGameState(p => ({
                            ...p,
                            pcWallpaper: wp,
                            pcFont: font || p.pcFont || 'mono',
                        }));
                    }}
                    onClaimQuest={onClaimQuest}
                    onClaimContract={onClaimContract}
                    onOpenLogoEditor={() => {
                        setIsUsingLaptop(false);
                        setPhase(GamePhase.LOGO_EDITOR);
                    }}
                    onRebrand={() => { setIsUsingLaptop(false); setShowRebrandModal(true); }}
                />
            </div>
        );
    }

    return (
        <div className={`h-full relative overflow-hidden flex flex-col items-center justify-center font-mono text-white shadow-inner ${currentLayout.wall}`}>
            {/* Wall Texture */}
            <div className="absolute inset-0 opacity-30 pointer-events-none"></div>
            
            {/* Exit Door */}
            <div 
                className="absolute left-10 bottom-1/3 w-32 h-64 bg-yellow-900 border-4 border-yellow-700 shadow-2xl flex flex-col justify-center items-end pr-2 cursor-pointer hover:bg-yellow-800 transition-colors z-10"
                onClick={onBack}
            >
                <div className="w-4 h-4 bg-yellow-400 rounded-full shadow-inner"></div>
                <div className="absolute top-4 left-1/2 -translate-x-1/2 w-20 h-6 bg-red-600/80 rounded border border-red-500 shadow-md flex items-center justify-center">
                    <span className="text-[10px] font-black text-white px-2">EXIT</span>
                </div>
            </div>

            {/* Clock on the wall */}
            <div className={`absolute ${currentLayout.positions.clock} w-24 h-24 rounded-full border-4 border-white/20 flex items-center justify-center transition-all duration-1000`}>
                <div className="w-1 h-10 bg-white absolute top-2 transform origin-bottom rotate-45"></div>
                <div className="w-1 h-6 bg-white absolute top-6 transform origin-bottom -rotate-12"></div>
            </div>

            {/* Floor */}
            <div className="absolute bottom-0 w-full h-1/3 bg-[#5d4037] border-t-8 border-[#2c1a0e] shadow-[inset_0_10px_20px_rgba(0,0,0,0.5)]"></div>

            {/* Plant in the corner */}
            <div className={`absolute ${currentLayout.positions.plant} w-16 h-24 bg-green-900 rounded-t-full border-4 border-green-800 transition-all duration-1000`}></div>

            {/* Whiteboard with Drill Charts */}
            <div 
                className={`absolute ${currentLayout.positions.whiteboard} w-64 h-48 bg-white border-8 border-gray-300 shadow-xl transform -rotate-2 p-2 cursor-pointer hover:scale-105 transition-all duration-1000`}
                onClick={() => showOfficeToast("Whiteboard note: 'Remember: 8-to-5 is not a suggestion, it's a lifestyle.'")}
            >
                <div className="text-black text-xs font-bold underline mb-1">FIELD SHOW CONCEPTS</div>
                <div className="grid grid-cols-8 gap-1 opacity-50 mt-2">
                    {[...Array(40)].map((_, i) => (
                        <div key={i} className={`w-1 h-1 rounded-full ${i % 5 === 0 || i % 7 === 0 ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                    ))}
                </div>
                <div className="absolute bottom-2 right-2 text-[10px] text-red-600 font-handwriting transform -rotate-12">"More spacing!"</div>
            </div>

            {/* Trophy Shelf */}
            <div className={`absolute ${currentLayout.positions.trophyShelf} w-64 h-8 bg-[#2c1a0e] shadow-lg border-b-4 border-[#1a0f08] flex justify-end px-2 gap-2 transition-all duration-1000`}>
                {gameState.trophies.map((tId, idx) => (
                    <div key={`${tId}-${idx}`} className="text-2xl drop-shadow-md hover:scale-125 transition-transform cursor-help" title={tId}>🏆</div>
                ))}
                {hasTrophy && !gameState.trophies.includes('a5') && (
                    <div className="text-4xl drop-shadow-md">🏆</div>
                )}
                {isPlaced('item_megaphon') && (
                    <div className="text-3xl drop-shadow-md transform rotate-12">📣</div>
                )}
                {isPlaced('item_metronome') && (
                    <div className="text-2xl drop-shadow-md">⏲️</div>
                )}
            </div>
            
            {/* Official School Banner */}
            <div 
                onClick={() => { setRebrandTab('SCHOOL'); setShowRebrandModal(true); }}
                className={`absolute ${currentLayout.positions.banner} bg-white/90 p-4 border-4 shadow-lg transform -rotate-1 z-0 flex items-center gap-4 transition-all duration-1000 cursor-pointer hover:scale-105 hover:shadow-2xl hover:border-yellow-400 group`} 
                style={{ borderColor: primary }}
                title="Click to Rename School / Band"
            >
                {identity.schoolLogo && (
                    <div className="relative w-12 h-12">
                        <div className="grid gap-0 w-12 h-12" style={{ gridTemplateColumns: `repeat(${Math.sqrt(identity.schoolLogo.length)}, 1fr)` }}>
                            {identity.schoolLogo.map((c, i) => <div key={i} style={{ backgroundColor: c }}></div>)}
                        </div>
                        {identity.schoolLogoText && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: '10px', WebkitTextStroke: '1px black' }}>
                                    {identity.schoolLogoText}
                                </span>
                            </div>
                        )}
                    </div>
                )}
                <div>
                    <h1 className="text-4xl font-black uppercase tracking-tighter flex items-center gap-2" style={{ color: primary, textShadow: `2px 2px 0 ${secondary}` }}>
                        <span>{identity.schoolName}</span>
                        <span className="text-xs bg-black/80 text-yellow-400 px-2 py-0.5 rounded font-sans opacity-0 group-hover:opacity-100 transition-opacity">
                            ✏️ {(!gameState.schoolNameChanges) ? 'FREE' : '$1k'}
                        </span>
                    </h1>
                    <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">EST. {identity.foundingYear || 1881}</div>
                    <div className="w-full h-2 mt-1" style={{ backgroundColor: secondary }}></div>
                </div>
            </div>

            {/* Framed Hand-Drawn Heritage Artwork on Office Wall */}
            <div className="hidden md:flex absolute top-32 left-48 gap-3 z-0 pointer-events-none opacity-95">
                <div className="w-36 h-24 border-4 border-amber-500/80 shadow-xl rounded overflow-hidden bg-slate-950 transform -rotate-1">
                    <svg viewBox="0 0 144 96" className="w-full h-full" aria-hidden="true">
                        <rect width="144" height="96" fill="#0f172a" />
                        <circle cx="72" cy="48" r="34" fill={primary} opacity="0.85" stroke={secondary} strokeWidth="3" />
                        <polygon points="72,22 78,40 96,40 81,51 87,68 72,58 57,68 63,51 48,40 66,40" fill={secondary} />
                        <rect x="0" y="76" width="144" height="20" fill="#020617" />
                        <text x="72" y="89" textAnchor="middle" fill="#fde047" fontSize="8" fontWeight="900">HERITAGE SOUND</text>
                    </svg>
                </div>
                <div className="w-28 h-24 border-4 border-yellow-600/80 shadow-xl rounded overflow-hidden bg-slate-950 transform rotate-2">
                    <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
                        <rect width="112" height="96" fill="#1e1b4b" />
                        <rect x="10" y="54" width="92" height="10" fill={secondary} />
                        <polygon points="24,52 84,36 84,60 24,58" fill="#facc15" stroke="#0f172a" strokeWidth="2" />
                        <circle cx="86" cy="48" r="14" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
                        <text x="56" y="84" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="900">BRASS PRIDE</text>
                    </svg>
                </div>
            </div>

            {isPlaced('item_poster') && (
                <div className={`absolute ${currentLayout.positions.poster} w-44 h-56 bg-slate-950 transform rotate-3 z-0 flex items-center justify-center shadow-xl border-4 border-amber-400/80 transition-all duration-1000 overflow-hidden`}>
                    <svg viewBox="0 0 176 224" className="absolute inset-0 w-full h-full" aria-hidden="true">
                        <rect width="176" height="224" fill="#090d1f" />
                        <polygon points="88,18 148,150 28,150" fill={primary} opacity="0.65" />
                        <rect x="0" y="138" width="176" height="86" fill="#15803d" />
                        <circle cx="88" cy="78" r="36" fill="none" stroke={secondary} strokeWidth="5" />
                        <polygon points="88,48 96,68 118,68 100,81 107,102 88,89 69,102 76,81 58,68 80,68" fill={secondary} />
                    </svg>
                    <div className="relative z-10 bg-black/65 w-full h-full p-2 flex flex-col items-center justify-end text-center">
                        <span className="text-lg font-black uppercase leading-none text-amber-300">GO {identity.mascot}</span>
                        <span className="text-[10px] font-bold uppercase text-white mt-1">{gameState.bandName}</span>
                    </div>
                </div>
            )}

            {isPlaced('item_led') && (
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-500 via-green-500 to-blue-500 blur-xl opacity-50 animate-pulse"></div>
            )}

            {/* Desk Scene */}
            <div className="relative z-10 w-full max-w-5xl h-full flex flex-col justify-end pb-10 px-20">
                <div className={`w-full h-64 shadow-2xl relative flex ${currentLayout.positions.deskItems} p-8 rounded-t-sm transition-all duration-1000 ${currentLayout.desk}`}>
                    {/* Wood Texture on Desk */}
                    <div className={`absolute inset-0 pointer-events-none ${currentLayout.deskTexture}`}></div>

                    {/* RED PHONE */}
                    <div 
                        className={`absolute ${currentLayout.positions.phone} z-30 cursor-pointer hover:scale-110 transition-all duration-1000`}
                        onClick={handleBoosterCall}
                        title="Booster Club Hotline"
                    >
                        <div className="text-6xl drop-shadow-lg animate-pulse">☎️</div>
                    </div>

                    {/* GOLD FRAME PORTRAIT (HEAD CANNON) */}
                    <div 
                        className="absolute z-20 group cursor-pointer transition-all duration-500 ease-in-out" 
                        style={getPortraitStyle()}
                        onClick={cyclePortrait}
                        title={`Director ${gameState.director.name} (Click to Move)`}
                    >
                        {/* Stand Leg (Only show if on desk) */}
                        {portraitPosition !== 2 && (
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-4 h-12 bg-black opacity-80 transform skew-x-12 origin-bottom"></div>
                        )}
                        {/* Frame */}
                        <div className="w-24 h-32 bg-[#222] border-[6px] border-yellow-500 shadow-2xl relative overflow-hidden rounded-sm ring-1 ring-yellow-600 hover:ring-yellow-300">
                            {/* Inner Gold Rim */}
                            <div className="absolute inset-0 border-2 border-yellow-200 opacity-50 pointer-events-none z-20"></div>
                            
                            {/* Portrait Background */}
                            <div className="absolute inset-0 bg-gradient-to-b from-slate-700 to-slate-900 z-0"></div>
                            
                            {/* Director Visual - Cropped Bust with 'Photo' Expression */}
                            <div className="absolute top-6 left-1/2 -translate-x-1/2 transform scale-[2] z-10">
                                 <BandMemberVisual 
                                    instrument={InstrumentType.MACE}
                                    showInstrument={false}
                                    uniform={getDirectorUniform()}
                                    appearance={portraitAppearance}
                                    isPlaying={false} 
                                    showHat={false}
                                    bandIdentity={identity}
                                />
                            </div>
                            
                            {/* Glass Glare */}
                            <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent pointer-events-none z-30"></div>
                        </div>
                    </div>

                    {/* COMPUTER (Opens LaptopOS now) */}
                    <div 
                        className="group cursor-pointer flex flex-col items-center transform hover:scale-105 transition-transform"
                        onClick={() => setIsUsingLaptop(true)}
                    >
                        <div className="w-44 h-28 bg-[#12141a] border-4 border-gray-600 group-hover:border-amber-400 rounded-t-lg relative overflow-hidden shadow-lg transition-colors">
                            <DesktopWallpaperRenderer
                                config={gameState.pcWallpaper}
                                identity={identity}
                                bandName={gameState.bandName}
                                compact={true}
                            />
                            {/* Live Mini OS Topbar & Status */}
                            <div className="relative z-10 h-2.5 bg-black/75 border-b border-white/15 px-1.5 flex items-center justify-between text-[6px] text-slate-300 font-mono">
                                <span>FuseOS</span>
                                <span className="text-emerald-400">READY</span>
                            </div>
                            <div className="relative z-10 p-1.5 grid grid-cols-1 gap-1 w-8">
                                <div className="w-3.5 h-3.5 rounded-sm bg-black/60 border border-white/25 flex items-center justify-center text-[7px]">🎯</div>
                                <div className="w-3.5 h-3.5 rounded-sm bg-black/60 border border-white/25 flex items-center justify-center text-[7px]">🖼️</div>
                            </div>
                        </div>
                        <div className="w-48 h-4 bg-gray-400 rounded-b-sm border-t border-black"></div>
                        <div className="w-16 h-6 bg-gray-500 mx-auto"></div>
                        <div className="w-32 h-2 bg-black/50 rounded-full mt-1 blur-sm"></div>
                        <span className="mt-2 bg-black/60 px-2.5 py-0.5 rounded text-xs group-hover:text-amber-300 font-bold border border-white/20">ACCESS TERMINAL</span>
                    </div>

            {!hideUI && (
                <>
                    {/* Stack of Papers (Recruitment/Stats) */}
                    <div 
                        className="group cursor-pointer transform hover:scale-105 transition-transform relative"
                        onClick={() => setPhase(GamePhase.MANAGEMENT)}
                    >
                        <div className="w-24 h-32 bg-white border border-gray-300 shadow absolute rotate-3 top-0 left-0"></div>
                        <div className="w-24 h-32 bg-white border border-gray-300 shadow absolute -rotate-2 top-1 left-1"></div>
                        <div className="w-24 h-32 bg-white border border-gray-300 shadow relative flex items-center justify-center">
                            <div className="text-black text-xs font-bold p-2 text-center uppercase tracking-tighter">CONFIDENTIAL<br/>FILES</div>
                        </div>
                    </div>

                    {/* Nameplate */}
                    <div className={`absolute bottom-10 left-1/2 -translate-x-1/2 px-6 py-2 border-4 shadow-lg transform translate-y-4 ${currentLayout.nameplate}`}>
                        <div className="font-serif font-bold uppercase tracking-widest text-lg">{gameState.director.name}</div>
                        <div className="opacity-70 text-[10px] text-center uppercase tracking-[0.2em]">Director of Bands</div>
                    </div>
                    
                    {/* Feedback Button */}
                    <button 
                        onClick={() => setShowFeedback(true)}
                        className="absolute bottom-4 left-4 bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-500 z-20"
                        title="Feedback & Suggestions"
                    >
                        💡
                    </button>
                </>
            )}
                </div>
            </div>

            {/* ... (Modals kept same) ... */}
            
            {showBooster && activeRequest && (
                <div className="absolute inset-0 z-50 bg-red-900/90 flex items-center justify-center p-8">
                    <div className="bg-[#fffdf0] border-8 border-red-800 p-8 max-w-lg w-full shadow-2xl relative text-black transform rotate-1">
                        <h2 className="text-3xl font-black uppercase mb-4 text-red-800">BOOSTER HOTLINE</h2>
                        <div className="mb-6 font-serif text-lg italic">"{activeRequest.text}"</div>
                        <div className="flex gap-4">
                            <Button onClick={() => handleBoosterDecision(true)} className="flex-1 bg-green-600">ACCEPT</Button>
                            <Button onClick={() => handleBoosterDecision(false)} className="flex-1 bg-red-600">REJECT</Button>
                        </div>
                    </div>
                </div>
            )}

            {isDecorating && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8">
                    <div className="bg-slate-800 border-4 border-white p-6 max-w-lg w-full">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-2xl font-bold text-yellow-400">OFFICE DECOR</h2>
                            <button onClick={() => setIsDecorating(false)} className="text-red-400 font-bold">X</button>
                        </div>
                        <div className="grid grid-cols-2 gap-4 max-h-[300px] overflow-y-auto">
                            {ownedDecor.map(item => (
                                <button 
                                    key={item.id}
                                    onClick={() => toggleDecoration(item.id)}
                                    className={`p-4 border-2 flex flex-col items-center gap-2 ${isPlaced(item.id) ? 'bg-green-900 border-green-400' : 'bg-black border-gray-600'}`}
                                >
                                    <div className="text-4xl">{item.icon}</div>
                                    <div className="text-xs font-bold">{item.name}</div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {showBandRoomEditor && (
                <BandRoomEditor 
                    gameState={gameState} 
                    setGameState={setGameState} 
                    onClose={() => setShowBandRoomEditor(false)} 
                />
            )}

            {showStaffDuties && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8">
                    <div className="bg-slate-800 border-4 border-white p-6 max-w-lg w-full">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-2xl font-bold text-green-400">STAFF DUTIES</h2>
                            <button onClick={() => setShowStaffDuties(false)} className="text-red-400 font-bold">X</button>
                        </div>
                        <div className="flex flex-col gap-4">
                            <Button onClick={() => handleStaffDuty('MEETING')} className="bg-blue-600">
                                Attend Staff Meeting (-$50, +10 Rep)
                            </Button>
                            <Button onClick={() => handleStaffDuty('PAPERWORK')} className="bg-yellow-600">
                                File Paperwork (+$100, -5 Rep)
                            </Button>
                            <Button onClick={() => handleStaffDuty('RECORD_CLIP')} className="bg-purple-600">
                                Record Band Clip (-$10, +1 Clip)
                            </Button>
                            <Button onClick={() => handleStaffDuty('ARRANGE_SONG')} className="bg-cyan-600">
                                Request Arranger's New Song (-$150, +1 Song)
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Feedback Modal */}
            {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}

            {activeCutscene && (
                <CutsceneOverlay data={activeCutscene} onComplete={completeStaffDuty} />
            )}

            {/* REBRAND MODAL (BAND & SCHOOL) */}
            <RebrandModal
                isOpen={showRebrandModal}
                initialTab={rebrandTab}
                gameState={gameState}
                setGameState={setGameState}
                onClose={() => setShowRebrandModal(false)}
            />

            {/* DRUM TUNING LAB MODAL */}
            {showDrumTuningModal && (
                <DrumTuningLab 
                    currentTuning={gameState.drumTuning || DEFAULT_DRUM_TUNING}
                    onSave={(newTuning) => {
                        setGameState(p => ({ ...p, drumTuning: newTuning }));
                        soundManager.setDrumTuning(newTuning);
                    }}
                    onClose={() => setShowDrumTuningModal(false)}
                />
            )}

            <div className="absolute top-4 right-4 flex flex-col gap-2 z-50">
                {!hideUI && (
                    <>
                        <Button onClick={onBack} variant="danger" className="text-xl font-bold border-4 border-white shadow-lg">EXIT OFFICE</Button>
                        <div className="flex flex-col gap-2 bg-black/50 p-2 rounded-lg border border-white/20">
                            <Button onClick={cycleLayout} className="bg-blue-600 border-blue-400 hover:bg-blue-500">LAYOUT: {currentLayout.name}</Button>
                            <Button onClick={() => setShowBandRoomEditor(true)} className="bg-yellow-600 border-yellow-400 hover:bg-yellow-500">BAND ROOM</Button>
                            <Button onClick={() => setShowDrumTuningModal(true)} className="bg-amber-600 border-amber-400 hover:bg-amber-500 font-bold">🥁 DRUM TUNING</Button>
                            <Button onClick={() => { setRebrandTab('BAND'); setShowRebrandModal(true); }} className="bg-amber-600 border-amber-400 hover:bg-amber-500 flex items-center justify-between">
                                <span>🏷️ REBRAND</span>
                                <span className="text-[10px] bg-black/40 px-1 py-0.5 rounded">
                                    {(!gameState.bandNameChanges || !gameState.schoolNameChanges) ? 'FREE' : '$1k'}
                                </span>
                            </Button>
                            <Button onClick={() => { setRebrandTab('SECTIONS'); setShowRebrandModal(true); }} className="bg-yellow-700 border-yellow-400 hover:bg-yellow-600 flex items-center justify-between">
                                <span>🥁 SECTIONS</span>
                                <span className="text-[10px] bg-black/50 text-emerald-300 px-1 py-0.5 rounded font-black">FREE</span>
                            </Button>
                            <Button onClick={() => setIsDecorating(true)} className="bg-purple-600 border-purple-400 hover:bg-purple-500">OFFICE DECOR</Button>
                            <Button onClick={() => setShowStaffDuties(true)} className="bg-green-600 border-green-400 hover:bg-green-500">STAFF DUTIES</Button>
                            <Button onClick={() => setHideUI(true)} className="bg-gray-600 border-gray-400 hover:bg-gray-500">HIDE UI</Button>
                        </div>
                    </>
                )}
                {hideUI && (
                    <Button onClick={() => setHideUI(false)} className="bg-gray-600 border-gray-400 hover:bg-gray-500">SHOW UI</Button>
                )}
            </div>
            {officeToast && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[120] bg-slate-950/95 border-2 border-yellow-400 text-yellow-100 px-4 py-2 shadow-2xl flex items-center gap-3 max-w-md">
                    <span className="text-xs font-bold">{officeToast}</span>
                    <button onClick={() => setOfficeToast(null)} className="text-xs font-black text-yellow-400 cursor-pointer">✕</button>
                </div>
            )}
        </div>
    );
};
