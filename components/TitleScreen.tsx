
import React, { useState, useEffect, useRef } from 'react';
import { Button } from './Button';
import { ProfileMenu } from './ProfileMenu';
import { Settings, GameState } from '../types';
import { soundManager } from '../services/soundManager';
import { GAME_NAME, COLORS, GAME_VERSION, SPLASH_TEXTS } from '../constants';
import { auth, onAuthStateChanged } from '../firebase';
import {
    ARTWORK_GALLERY,
    BLACK_EXCELLENCE_EXHIBITS,
    FICTIONAL_MUSEUM_LEGENDS,
    HBCU_HERITAGE_TIMELINE,
    ICONIC_HBCU_QUOTES,
    coverArtDefinitive
} from '../services/artAssets';
import {
    AUTO_SAVE_KEY,
    SAVE_SLOT_PREFIX,
    deleteSaveKey,
    getSaveSlotsSummaryAsync,
    getSaveSlotsSummarySync,
    readSaveKeyAsync,
} from '../services/saveStorage';

const CREATOR_EMAIL = 'andrewdann79@gmail.com';

interface TitleScreenProps {
    onStart: (mode: 'DIRECTOR' | 'CAREER' | 'COMMUNITY_HUB' | 'MASS_BAND' | 'QUICK_PLAY', quickPlayType?: 'STAND_BATTLE' | 'DRUMLINE') => void;
    onLoad: (state: GameState) => void;
    hasSave: boolean;
    currentSettings: Settings;
    onSettingsChange: (settings: Settings) => void;
    onCredits: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onLoad, hasSave, currentSettings, onSettingsChange, onCredits }) => {
    const [showLoadMenu, setShowLoadMenu] = useState(false);
    const [hasAutoSave, setHasAutoSave] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showProfile, setShowProfile] = useState(false);
    const [showBugReport, setShowBugReport] = useState(false);
    const [bugDescription, setBugDescription] = useState("");
    const [bugReported, setBugReported] = useState(false);
    const [showWipeConfirm, setShowWipeConfirm] = useState(false);
    const [saveSlots, setSaveSlots] = useState<{id: number, empty: boolean, date?: string, name?: string, mode?: string}[]>([]);
    const [splashText, setSplashText] = useState("");
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        setHasAutoSave(!!localStorage.getItem('MF_GAME_STATE'));
        
        // Check for unread messages
        try {
            const savedData = localStorage.getItem('MF_GAME_STATE');
            if (savedData) {
                const parsed = JSON.parse(savedData);
                const inbox = parsed.inbox || [];
                const unread = inbox.filter((m: any) => !m.read).length;
                setUnreadCount(unread);
            }
        } catch (e) {
            console.error("Error checking unread messages:", e);
        }
    }, [showLoadMenu, showProfile]);
    
    // Cover Art & Backdrop State
    const [showCoverArtModal, setShowCoverArtModal] = useState(false);
    const [showHeritageModal, setShowHeritageModal] = useState(false);
    const [heritageSlideIndex, setHeritageSlideIndex] = useState(0);
    const [useCoverAsBackground, setUseCoverAsBackground] = useState(true);
    const [useHeritageBackdrop, setUseHeritageBackdrop] = useState(false);
    const [titleToast, setTitleToast] = useState<string | null>(null);

    // Easter Egg & Secret States
    const [careerUnlocked, setCareerUnlocked] = useState(false);
    const [eggClicks, setEggClicks] = useState(0);
    const [isRetroBowlMode, setIsRetroBowlMode] = useState(false);
    
    // Background Cycle
    const [bgIndex, setBgIndex] = useState(0);
    const [fieldPalette, setFieldPalette] = useState([COLORS[0].hex, COLORS[7].hex]); // Default Red/White

    // Auth State
    const [user, setUser] = useState<any>(null);

    // Konami Code Buffer
    const inputBuffer = useRef<string[]>([]);
    const KONAMI_CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });

        setSplashText(SPLASH_TEXTS[Math.floor(Math.random() * SPLASH_TEXTS.length)]);
        // Init Sound (User interaction required usually, but we prepare)
        // Check local storage for unlock
        const unlocked = localStorage.getItem('MF_CAREER_UNLOCKED') === 'true';
        setCareerUnlocked(unlocked);

        // Start Background Cycle
        const bgInterval = setInterval(() => {
            setBgIndex(prev => (prev + 1) % 4);
            setHeritageSlideIndex(prev => (prev + 1) % ARTWORK_GALLERY.length);
            // Randomize field colors occasionally
            if (Math.random() > 0.5) {
                const c1 = COLORS[Math.floor(Math.random() * COLORS.length)].hex;
                const c2 = COLORS[Math.floor(Math.random() * COLORS.length)].hex;
                setFieldPalette([c1, c2]);
            }
        }, 8000); // 8 Seconds per slide

        // Input Listener
        const handleKeyDown = (e: KeyboardEvent) => {
            inputBuffer.current = [...inputBuffer.current, e.key].slice(-10);
            if (JSON.stringify(inputBuffer.current) === JSON.stringify(KONAMI_CODE)) {
                if (localStorage.getItem('MF_CAREER_UNLOCKED') !== 'true') {
                    localStorage.setItem('MF_CAREER_UNLOCKED', 'true');
                    setCareerUnlocked(true);
                    soundManager.playSuccess();
                    setTitleToast("CHEAT CODE ACTIVATED: CAREER MODE UNLOCKED");
                    setTimeout(() => setTitleToast(null), 4000);
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            clearInterval(bgInterval);
            window.removeEventListener('keydown', handleKeyDown);
            unsubscribe();
        };
    }, []);

    // Load Save Slots when menu opens
    useEffect(() => {
        if (!showLoadMenu) return;

        const buildSlots = (manual: ReturnType<typeof getSaveSlotsSummarySync>, autoParsed: any) => {
            const slots: {id: number, empty: boolean, date?: string, name?: string, mode?: string}[] = [];
            if (autoParsed) {
                slots.push({ id: 0, name: 'Auto Save', date: autoParsed.lastSaveDate || 'Unknown', mode: autoParsed.mode, empty: false });
            } else {
                slots.push({ id: 0, name: 'Auto Save', empty: true });
            }
            for (const s of manual) {
                slots.push({
                    id: s.id,
                    empty: s.empty,
                    date: s.date,
                    name: s.name || `Slot ${s.id}`,
                    mode: s.mode,
                });
            }
            setSaveSlots(slots);
        };

        let autoParsedSync: any = null;
        try {
            const autoData = localStorage.getItem(AUTO_SAVE_KEY);
            if (autoData) autoParsedSync = JSON.parse(autoData);
        } catch {}

        buildSlots(getSaveSlotsSummarySync(5), autoParsedSync);

        void Promise.all([
            getSaveSlotsSummaryAsync(5),
            autoParsedSync && !autoParsedSync.__idbSave ? Promise.resolve(autoParsedSync) : readSaveKeyAsync(AUTO_SAVE_KEY),
        ]).then(([asyncManual, asyncAuto]) => {
            buildSlots(asyncManual, asyncAuto || autoParsedSync);
        });
    }, [showLoadMenu]);

    const handleLoad = async (slotId: number) => {
        try {
            const key = slotId === 0 ? AUTO_SAVE_KEY : `${SAVE_SLOT_PREFIX}${slotId}`;
            const loaded = await readSaveKeyAsync(key);
            if (loaded) {
                onLoad(loaded);
            }
        } catch (e) {
            console.error("Failed to load save", e);
        }
    };


    



    const handleVersionClick = () => {
        const nextClicks = eggClicks + 1;
        setEggClicks(nextClicks);
        if (nextClicks === 5) {
            soundManager.playOrchestraHit();
            setIsRetroBowlMode(true);
        }
    };

    const renderBackground = () => {
        if (isRetroBowlMode) {
            return (
                <div className="absolute inset-0 bg-[#388e3c] flex flex-col items-center justify-center overflow-hidden">
                    {/* Retro Bowl Style Scanlines */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_2px,3px_100%] pointer-events-none"></div>
                    
                    {/* Football Field */}
                    <div className="w-full h-full relative" style={{ backgroundImage: `repeating-linear-gradient(90deg, transparent 0%, transparent 9%, rgba(255,255,255,0.5) 9.5%, rgba(255,255,255,0.5) 10%)`, backgroundSize: '100px 100%' }}>
                        <div className="absolute top-1/2 left-0 w-full h-2 bg-white/30 transform -translate-y-1/2"></div>
                        {/* 8-bit ball */}
                        <div className="absolute top-1/2 left-1/2 w-8 h-5 bg-[#8B4513] rounded-full border-2 border-white animate-[spin_1s_linear_infinite]"></div>
                    </div>
                </div>
            );
        }

        if (useHeritageBackdrop) {
            const activeWork = ARTWORK_GALLERY[heritageSlideIndex % ARTWORK_GALLERY.length];
            return (
                <div className="absolute inset-0 bg-black overflow-hidden animate-fade-in">
                    <img
                        src={activeWork.image}
                        alt={activeWork.title}
                        className="w-full h-full object-cover transition-all duration-1000 scale-105 opacity-75"
                        style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/85 z-10 pointer-events-none"></div>
                    <div className="hidden md:block absolute bottom-12 right-6 z-20 bg-black/75 border border-amber-500/40 px-3 py-1.5 rounded text-right max-w-xs backdrop-blur-sm">
                        <div className="text-[9px] font-black text-amber-400 uppercase tracking-widest">{activeWork.era}</div>
                        <div className="text-xs font-bold text-white">{activeWork.title}</div>
                    </div>
                </div>
            );
        }

        if (useCoverAsBackground) {
            return (
                <div className="absolute inset-0 bg-black overflow-hidden animate-fade-in flex items-center justify-center">
                    {/* Ambient Blurred Aura */}
                    <img 
                        src={coverArtDefinitive} 
                        alt="Background Aura" 
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none" 
                    />
                    
                    {/* High-Resolution Pixel Box Art */}
                    <img 
                        src={coverArtDefinitive} 
                        alt="March Madness '26 Definitive Edition Official Box Art" 
                        className="w-full h-full object-cover md:object-contain object-center transition-transform duration-1000 scale-[1.02]" 
                        style={{ imageRendering: 'pixelated' }}
                    />

                    {/* Subtle Scanline CRT Overlay */}
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.18)_50%)] z-10 bg-[length:100%_4px] pointer-events-none"></div>
                    
                    {/* Dark Gradient Vignette for UI Readability */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/80 z-20 pointer-events-none"></div>
                </div>
            );
        }

        switch (bgIndex) {
            case 0: // THE STADIUM (Marching Pattern)
                return (
                    <div className="absolute inset-0 bg-green-900 overflow-hidden flex items-center justify-center animate-fade-in">
                        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 48px), linear-gradient(180deg, #14532d 0%, #052e16 100%)' }}></div>
                        <div className="absolute inset-0 flex flex-col justify-center gap-8 opacity-40 transform -skew-x-12 scale-110">
                            {[...Array(5)].map((_, r) => (
                                <div key={r} className="flex justify-center gap-4 animate-[march_2s_infinite]">
                                    {[...Array(20)].map((_, c) => (
                                        <div key={c} className="w-4 h-4 rounded-full shadow-lg" style={{ backgroundColor: (r+c)%2===0 ? fieldPalette[0] : fieldPalette[1] }}></div>
                                    ))}
                                </div>
                            ))}
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/80"></div>
                    </div>
                );
            case 1: // THE SHEET MUSIC
                return (
                    <div className="absolute inset-0 bg-[#e3dac9] flex items-center justify-center animate-fade-in">
                        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(30,41,59,0.2) 0 1px, transparent 1px 28px)' }}></div>
                        <div className="w-full h-full flex flex-col justify-center space-y-12 opacity-20">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="w-full border-y border-black h-8 relative">
                                    <div className="absolute top-2 w-full h-[1px] bg-black"></div>
                                    <div className="absolute top-4 w-full h-[1px] bg-black"></div>
                                    <div className="absolute top-6 w-full h-[1px] bg-black"></div>
                                    <div className="absolute left-0 text-6xl text-black font-serif transform -translate-y-8 animate-[slide_20s_linear_infinite]" style={{ animationDelay: `${i}s` }}>
                                        ♩ ♫ ♬ ♭ ♮ ♯
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-black/80"></div>
                    </div>
                );
            case 2: // THE INSTRUMENTS
                return (
                    <div className="absolute inset-0 bg-[#1a237e] overflow-hidden animate-fade-in">
                        <div className="absolute inset-0 opacity-10">
                            {[...Array(50)].map((_, i) => (
                                <div 
                                    key={i} 
                                    className="absolute text-6xl text-white transform animate-pulse"
                                    style={{
                                        left: `${Math.random() * 100}%`,
                                        top: `${Math.random() * 100}%`,
                                        animationDelay: `${Math.random() * 2}s`,
                                        transform: `rotate(${Math.random() * 360}deg)`
                                    }}
                                >
                                    {['🎺', '🎷', '🥁', '🚩', '🎼'][Math.floor(Math.random() * 5)]}
                                </div>
                            ))}
                        </div>
                        <div className="absolute inset-0 bg-radial-gradient from-transparent to-black"></div>
                    </div>
                );
            default: // NIGHT HYPE
                return (
                    <div className="absolute inset-0 bg-black animate-fade-in">
                        <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-blue-900 to-transparent opacity-50"></div>
                        <div className="absolute top-[-50%] left-[-50%] w-[200%] h-[200%] opacity-20 animate-[spin_60s_linear_infinite]" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.45) 1px, transparent 1px)', backgroundSize: '28px 28px' }}></div>
                        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/30 blur-[100px] rounded-full animate-pulse"></div>
                        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-600/30 blur-[100px] rounded-full animate-pulse delay-75"></div>
                    </div>
                );
        }
    };

    return (
        <div className="w-full h-full bg-black flex flex-col relative overflow-hidden font-sans select-none" onClick={() => soundManager.init()}>
            {renderBackground()}

            {titleToast && (
                <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[120] bg-emerald-950 border-2 border-emerald-400 text-emerald-200 text-xs font-black px-4 py-2 rounded-full shadow-2xl">
                    ✅ {titleToast}
                </div>
            )}

            {/* Cinematic Vignette & Grain */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.04] z-10" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.6) 0.5px, transparent 0.5px)', backgroundSize: '6px 6px' }}></div>
            <div className="absolute inset-0 pointer-events-none bg-radial-gradient from-transparent via-black/20 to-black/90 z-20"></div>

            {/* Main Content Layer */}
            <div className="absolute inset-0 z-30 flex flex-col">
                
                {/* Floating Profile Button */}
                <div className="absolute top-3 left-12 sm:top-6 sm:left-6 z-50 animate-fade-in-down">
                    {hasAutoSave && (
                        <button 
                            onClick={() => handleLoad(0)} 
                            className="bg-yellow-600/90 border-2 border-yellow-400 text-white font-bold py-1.5 px-3 sm:py-3 sm:px-5 text-xs sm:text-sm rounded-full flex items-center gap-1.5 sm:gap-2 backdrop-blur-sm hover:bg-yellow-500 hover:scale-105 transition-all shadow-lg shadow-yellow-900/50 animate-pulse"
                            title="Continue Session"
                        >
                            <span>▶</span>
                            <span>CONTINUE</span>
                        </button>
                    )}
                </div>
                <div className="absolute top-3 right-3 sm:top-6 sm:right-6 z-50 animate-fade-in-down flex items-center gap-2 sm:gap-3">
                    {user && (
                        <div className="hidden sm:flex bg-slate-900/80 border border-slate-700 px-3 py-1 rounded-full items-center gap-2 backdrop-blur-sm">
                            <span className="text-white font-bold text-sm tracking-wider">{user.displayName || 'Marcher'}</span>
                            {user?.email && user.email.toLowerCase() === (CREATOR_EMAIL || '').toLowerCase() && (
                                <span className="text-yellow-400 text-sm" title="Creator">👑</span>
                            )}
                        </div>
                    )}
                    <button 
                        onClick={() => setShowProfile(true)} 
                        className={`relative w-10 h-10 sm:w-14 sm:h-14 bg-slate-900 border-2 ${user?.email && user.email.toLowerCase() === (CREATOR_EMAIL || '').toLowerCase() ? 'border-yellow-500 shadow-[0_0_15px_rgba(250,204,21,0.5)]' : 'border-slate-700'} rounded-full flex items-center justify-center text-lg sm:text-2xl hover:bg-slate-800 hover:border-yellow-400 hover:shadow-[0_0_15px_rgba(250,204,21,0.5)] transition-all shadow-lg group overflow-hidden`}
                        title="Profile & Cloud"
                    >
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover group-hover:scale-110 transition-transform" referrerPolicy="no-referrer" />
                        ) : (
                            <span className="group-hover:scale-110 transition-transform">👤</span>
                        )}
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] sm:text-xs font-bold w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center rounded-full border-2 border-slate-900 z-10 animate-pulse">
                                {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Floating Load Game Button */}
                <div className="hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 z-40 animate-fade-in-right">
                    <button 
                        onClick={() => setShowLoadMenu(true)} 
                        className="bg-slate-900 border-y-2 border-r-2 border-slate-700 hover:border-green-400 hover:bg-slate-800 text-white p-4 rounded-r-2xl shadow-[0_0_20px_rgba(0,0,0,0.8)] hover:shadow-[0_0_20px_rgba(74,222,128,0.4)] transition-all flex flex-col items-center gap-3 group"
                        title="Load Game"
                    >
                        <span className="text-3xl group-hover:scale-110 transition-transform text-green-400 drop-shadow-md">💾</span>
                        <span className="font-mono text-xs font-bold tracking-[0.3em] uppercase text-gray-300 group-hover:text-white transition-colors" style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>LOAD</span>
                    </button>
                </div>

                {/* DEFINITIVE EDITION RAIN EFFECT */}
                {!isRetroBowlMode && !currentSettings.disableEffects && !currentSettings.reduceMotion && (
                    <div className="absolute inset-0 pointer-events-none z-[25] opacity-20 overflow-hidden mix-blend-screen" style={{ backgroundImage: 'repeating-linear-gradient(160deg, transparent, transparent 15px, rgba(255,255,255,0.4) 15px, rgba(255,255,255,0.4) 30px)', backgroundSize: '20px 200px', animation: 'rain 0.15s linear infinite' }}>
                        <style>{`
                            @keyframes rain {
                                0% { background-position: 0px 0px; }
                                100% { background-position: 20px 200px; }
                            }
                        `}</style>
                    </div>
                )}

                {/* Load Menu Overlay */}
                {showLoadMenu && (
                    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-8">
                        <div className="bg-slate-900 border-2 border-slate-600 p-8 max-w-2xl w-full max-h-full overflow-y-auto">
                            <h2 className="text-3xl font-bold text-white mb-6 font-pixel uppercase tracking-widest text-center">Load Game</h2>
                            <div className="flex flex-col gap-4">
                                {saveSlots.map(slot => (
                                    <button 
                                        key={slot.id}
                                        disabled={slot.empty}
                                        onClick={() => handleLoad(slot.id)}
                                        className={`p-4 border-2 text-left transition-all group relative ${slot.empty ? 'border-gray-700 bg-gray-800/50 text-gray-600 cursor-not-allowed' : 'border-blue-600 bg-slate-800 hover:bg-slate-700 hover:border-blue-400 text-white'}`}
                                    >
                                        <div className="flex justify-between items-center">
                                            <span className="font-bold text-lg">{slot.name}</span>
                                            {!slot.empty && <span className="text-xs font-mono text-gray-400">{new Date(slot.date!).toLocaleString()}</span>}
                                        </div>
                                        {!slot.empty && (
                                            <div className="text-sm text-gray-400 mt-1">
                                                {slot.mode} Mode
                                            </div>
                                        )}
                                        {slot.id === 0 && <span className="absolute top-2 right-2 text-[10px] bg-yellow-600 text-white px-1 rounded">AUTO</span>}
                                    </button>
                                ))}
                            </div>
                            <div className="mt-8 flex justify-center">
                                <Button onClick={() => setShowLoadMenu(false)} variant="secondary">CANCEL</Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Header Section */}
                <div className="flex-grow flex flex-col items-center justify-start sm:justify-center pt-14 sm:pt-6 pb-24 sm:pb-16 px-3 sm:px-4 overflow-y-auto z-30">
                    <div className="animate-fade-in-down mb-4 sm:mb-6 text-center max-w-full">
                        <p 
                            className="text-[10px] sm:text-xs font-bold tracking-[0.28em] sm:tracking-[0.5em] text-yellow-500 uppercase mb-1.5 sm:mb-2 drop-shadow-md font-mono cursor-pointer hover:text-white transition-colors"
                            onClick={onCredits}
                            title="View Credits"
                        >
                            SizzlBrick Studios Presents
                        </p>
                        <h1 className="text-[26px] sm:text-5xl md:text-8xl leading-tight font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400 drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] transform -rotate-1 sm:-rotate-2"
                            style={{ 
                                textShadow: '0 0 30px rgba(59, 130, 246, 0.5)',
                                fontFamily: "'Press Start 2P', cursive"
                            }}
                        >
                            {isRetroBowlMode ? "THANK YOU" : GAME_NAME.split("'")[0]}
                        </h1>
                        <h2 className="text-xl sm:text-3xl md:text-5xl font-black text-white italic tracking-widest mt-0.5 sm:-mt-2 transform -rotate-1 sm:-rotate-2"
                            style={{ textShadow: '3px 3px 0 #ef4444' }}
                        >
                            {isRetroBowlMode ? "RETRO BOWL" : `'26 EDITION`}
                        </h2>
                        
                        {!isRetroBowlMode && (
                        <div className="mt-2.5 sm:mt-4 transform -rotate-1 sm:-rotate-2">
                             <div className="relative inline-block">
                                <h3 className="text-sm sm:text-xl md:text-3xl font-serif font-black italic tracking-[0.14em] sm:tracking-[0.2em] uppercase bg-gradient-to-b from-yellow-300 via-yellow-500 to-yellow-800 bg-clip-text text-transparent transform drop-shadow-[0_5px_10px_rgba(0,0,0,0.9)]">
                                    The Definitive Edition
                                </h3>
                                <div className="absolute inset-0 bg-yellow-500/20 blur-xl z-[-1] animate-pulse"></div>
                                <div className="absolute -inset-1.5 sm:-inset-2 border border-yellow-500/30 rounded-lg skew-x-12 animate-pulse"></div>
                             </div>
                        </div>
                        )}

                        <p className="mt-3 sm:mt-6 text-white font-mono text-[11px] sm:text-xs md:text-sm max-w-md mx-auto transform -rotate-1 sm:-rotate-2 bg-black/50 p-1.5 sm:p-2 border-l-2 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                            {splashText}
                        </p>
                    </div>

                    {/* Main Menu Buttons */}
                    <div className="flex flex-col gap-2.5 sm:gap-3.5 w-full max-w-[320px] items-stretch animate-fade-in-up delay-300 relative z-30 mb-4 sm:mb-8">
                        {/* ⚡ 1-CLICK QUICK PLAY ARCADE MODE */}
                        <div className="group relative">
                            <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-orange-500 to-red-600 rounded-lg blur opacity-75 group-hover:opacity-100 animate-pulse transition duration-500 pointer-events-none"></div>
                            <div className="relative z-30 flex flex-col gap-1">
                                <button 
                                    onClick={() => onStart('QUICK_PLAY', 'STAND_BATTLE')} 
                                    className="w-full bg-gradient-to-r from-red-950 via-slate-900 to-amber-950 border-2 border-amber-400 hover:border-yellow-300 hover:brightness-125 text-white font-black py-3.5 px-4 uppercase tracking-wider transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-between cursor-pointer shadow-[0_0_25px_rgba(245,158,11,0.5)] rounded"
                                >
                                    <div className="flex items-center gap-3 text-left">
                                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-red-600 flex items-center justify-center text-lg shadow-md border border-yellow-200 animate-bounce">
                                            ⚡
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-amber-300 font-black text-sm tracking-wide drop-shadow">
                                                    QUICK PLAY
                                                </span>
                                                <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold tracking-widest border border-red-300">
                                                    1-CLICK
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-gray-300 font-mono font-normal normal-case tracking-normal">
                                                Instant Stand & Drumline Duel
                                            </div>
                                        </div>
                                    </div>
                                    <span className="text-amber-400 font-bold text-xl group-hover:translate-x-1 transition-transform">⚔️</span>
                                </button>
                                
                                {/* 1-Click Sub-Options */}
                                <div className="flex gap-1.5">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); onStart('QUICK_PLAY', 'STAND_BATTLE'); }}
                                        className="flex-1 bg-black/80 hover:bg-amber-950/80 border border-amber-500/40 hover:border-amber-400 text-amber-300 text-[10px] py-1 px-2 rounded font-mono font-bold uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
                                        title="Instant Full Band Stand Battle Duel"
                                    >
                                        <span>🎺 Stand Battle</span>
                                    </button>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); onStart('QUICK_PLAY', 'DRUMLINE'); }}
                                        className="flex-1 bg-black/80 hover:bg-orange-950/80 border border-orange-500/40 hover:border-orange-400 text-orange-300 text-[10px] py-1 px-2 rounded font-mono font-bold uppercase transition-all flex items-center justify-center gap-1 cursor-pointer"
                                        title="Instant Percussion Drumline Cadence Duel"
                                    >
                                        <span>🥁 Drumline Duel</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="group relative">
                            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-cyan-500 rounded blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 pointer-events-none"></div>
                            <button 
                                onClick={() => onStart('DIRECTOR')} 
                                className="relative w-full bg-slate-900 border-2 border-slate-700 hover:border-blue-500 hover:bg-slate-800 text-white font-bold py-4 px-6 uppercase tracking-widest text-sm transition-all transform hover:scale-[1.02] active:scale-95 flex justify-between items-center cursor-pointer z-30"
                            >
                                <span>New Director Mode</span>
                                <span className="text-blue-400">▶</span>
                            </button>
                        </div>

                        <div className="group relative">
                            <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-500 rounded blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 pointer-events-none"></div>
                            <button 
                                onClick={() => onStart('CAREER')} 
                                className="relative w-full bg-slate-900 border-2 border-slate-700 hover:border-purple-500 hover:bg-slate-800 text-white font-bold py-4 px-6 uppercase tracking-widest text-sm transition-all transform hover:scale-[1.02] active:scale-95 flex justify-between items-center cursor-pointer z-30"
                            >
                                <span className="flex items-center gap-2">
                                    <span>Career Mode</span>
                                </span>
                                <span className="text-purple-400 font-bold text-base">★</span>
                            </button>
                        </div>

                        <div className="group relative">
                            <div className="absolute -inset-1 bg-gradient-to-r from-green-600 to-emerald-500 rounded blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 pointer-events-none"></div>
                            <button 
                                onClick={() => onStart('COMMUNITY_HUB')} 
                                className="relative w-full bg-slate-900 border-2 border-slate-700 hover:border-green-500 hover:bg-slate-800 text-white font-bold py-4 px-6 uppercase tracking-widest text-sm transition-all transform hover:scale-[1.02] active:scale-95 flex justify-between items-center cursor-pointer z-30"
                            >
                                <span>Community Hub</span>
                                <span className="text-green-400 text-base">🌍</span>
                            </button>
                        </div>

                        <div className="group relative">
                            <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-rose-500 to-cyan-500 rounded blur opacity-35 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 pointer-events-none"></div>
                            <button 
                                onClick={() => onStart('MASS_BAND')} 
                                className="relative w-full bg-slate-900 border-2 border-amber-500/70 hover:border-amber-300 hover:bg-slate-800 text-white font-bold py-4 px-6 uppercase tracking-widest text-sm transition-all transform hover:scale-[1.02] active:scale-95 flex justify-between items-center cursor-pointer z-30"
                            >
                                <span className="flex flex-col items-start text-left">
                                    <span className="flex items-center gap-2">
                                        <span>Mass Band</span>
                                        <span className="text-[10px] bg-amber-400 text-black font-black px-1.5 py-0.5 rounded">CO-OP</span>
                                    </span>
                                    <span className="text-[10px] text-gray-300 font-mono font-normal normal-case tracking-normal">
                                        Live Multiplayer Section Jam
                                    </span>
                                </span>
                                <span className="text-amber-300 text-lg">🏟️</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Footer / Version */}
                <div className="absolute bottom-0 w-full px-2.5 pb-12 sm:p-4 md:p-6 flex justify-between items-end gap-2 text-[10px] sm:text-xs font-mono text-gray-500 z-40 pointer-events-none">
                    <div className="flex flex-wrap gap-1.5 sm:gap-3 pointer-events-auto items-center">
                        <button className="sm:hidden hover:text-green-300 transition-colors flex items-center gap-1 font-bold text-green-400 bg-green-950/70 border border-green-500/50 px-2 py-0.5 rounded" onClick={() => setShowLoadMenu(true)}>
                            <span>💾</span> <span>LOAD</span>
                        </button>
                        <button className="hover:text-white transition-colors" onClick={() => setShowSettings(!showSettings)}>SETTINGS</button>
                        <button className="hover:text-yellow-400 transition-colors" onClick={() => setShowBugReport(true)}>BUG</button>
                        <button className="hover:text-amber-300 transition-colors flex items-center gap-1 font-bold text-amber-400 bg-amber-950/60 border border-amber-500/40 px-2 py-0.5 rounded" onClick={() => setShowCoverArtModal(true)}>
                            <span>🖼️</span> <span>ART</span>
                        </button>
                        <button className="hover:text-amber-200 transition-colors flex items-center gap-1 font-bold text-yellow-300 bg-red-950/70 border border-amber-400/60 px-2 py-0.5 rounded" onClick={() => setShowHeritageModal(true)}>
                            <span>✊🏾</span> <span>HBCU HERITAGE &amp; ART</span>
                        </button>
                        <button
                            className="hover:text-fuchsia-200 transition-colors flex items-center gap-1 font-bold text-fuchsia-300 bg-fuchsia-950/70 border border-fuchsia-400/60 px-2 py-0.5 rounded cursor-pointer"
                            onClick={() => window.dispatchEvent(new CustomEvent('mf-open-theme-studio', { detail: { tab: 'BOUTIQUE' } }))}
                        >
                            <span>🎨</span> <span>UI THEMES</span>
                        </button>
                        <button
                            className="hover:text-cyan-200 transition-colors flex items-center gap-1 font-bold text-cyan-300 bg-cyan-950/70 border border-cyan-400/60 px-2 py-0.5 rounded cursor-pointer"
                            onClick={() => window.dispatchEvent(new CustomEvent('mf-open-radio'))}
                        >
                            <span>📻</span> <span>BAND RADIO</span>
                        </button>
                        <button
                            className="hover:text-amber-200 transition-colors flex items-center gap-1 font-bold text-amber-300 bg-amber-950/70 border border-amber-400/60 px-2 py-0.5 rounded cursor-pointer"
                            onClick={() => window.dispatchEvent(new CustomEvent('mf-open-league'))}
                        >
                            <span>🏆</span> <span>NATIONAL POLL</span>
                        </button>
                        <button
                            className="hover:text-cyan-300 transition-colors text-gray-300 text-[11px]"
                            onClick={() => {
                                if (!useHeritageBackdrop && useCoverAsBackground) {
                                    setUseHeritageBackdrop(true);
                                    setUseCoverAsBackground(false);
                                } else if (useHeritageBackdrop) {
                                    setUseHeritageBackdrop(false);
                                    setUseCoverAsBackground(false);
                                } else {
                                    setUseCoverAsBackground(true);
                                }
                            }}
                        >
                            {useHeritageBackdrop ? '📺 FIELD BG' : useCoverAsBackground ? '🎨 ART BG' : '🖼️ COVER BG'}
                        </button>
                    </div>
                    <div className="text-right pointer-events-auto">
                        <span onClick={handleVersionClick} className="cursor-pointer hover:text-white transition-colors select-none">{GAME_VERSION}</span>
                    </div>
                </div>
            </div>

            {/* PROFILE MODAL */}
            {showProfile && <ProfileMenu onClose={() => setShowProfile(false)} />}

            {/* BUG REPORT MODAL */}
            {showBugReport && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm animate-fade-in">
                    <div className="bg-slate-800 border-4 border-yellow-500 p-8 max-w-md w-full shadow-2xl relative">
                        <h2 className="text-2xl font-black text-yellow-500 mb-6 uppercase border-b-2 border-gray-600 pb-2">Report a Bug</h2>
                        
                        {bugReported ? (
                            <div className="text-center py-8">
                                <div className="text-4xl mb-4">✅</div>
                                <h3 className="text-xl font-bold text-white mb-2">Bug Reported Successfully!</h3>
                                <p className="text-gray-400 text-sm mb-6">Thank you for your feedback. We will look into it.</p>
                                <Button onClick={() => { setShowBugReport(false); setBugReported(false); setBugDescription(""); }} className="w-full">CLOSE</Button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Describe the issue</label>
                                    <textarea 
                                        value={bugDescription}
                                        onChange={(e) => setBugDescription(e.target.value)}
                                        className="w-full h-32 bg-slate-900 border border-slate-600 text-white p-3 text-sm focus:border-yellow-500 outline-none resize-none"
                                        placeholder="What happened? What did you expect to happen?"
                                    />
                                </div>
                                <div className="flex gap-4 pt-4">
                                    <Button onClick={() => setShowBugReport(false)} variant="secondary" className="flex-1">CANCEL</Button>
                                    <Button 
                                        onClick={() => {
                                            if (bugDescription.trim()) {
                                                setBugReported(true);
                                            }
                                        }} 
                                        className="flex-1 bg-yellow-600 hover:bg-yellow-500 text-black border-yellow-400"
                                        disabled={!bugDescription.trim()}
                                    >
                                        SUBMIT
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* SETTINGS MODAL */}
            {showSettings && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm animate-fade-in">
                    <div className="bg-slate-800 border-4 border-white p-6 max-w-md w-full shadow-2xl relative max-h-[640px] overflow-y-auto">
                        <h2 className="text-2xl font-black text-white mb-6 uppercase border-b-2 border-gray-600 pb-2">System Settings</h2>
                        
                        <div className="space-y-6">
                            {/* DEVICE / PLATFORM MODE */}
                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase mb-2 block flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                        <span>🎮</span> <span>Platform / Device Mode</span>
                                    </span>
                                    <span className="text-[10px] text-blue-400 font-mono">
                                        {(currentSettings.deviceMode || currentSettings.inputMode || 'PC')}
                                    </span>
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { id: 'PC', label: 'PC', icon: '🖥️', desc: 'Keyboard & Mouse' },
                                        { id: 'MOBILE', label: 'Mobile', icon: '📱', desc: 'Touch & Crank' },
                                        { id: 'TABLET', label: 'Tablet', icon: '📲', desc: 'Touch + Wide' },
                                    ].map(m => {
                                        const isSelected = (currentSettings.deviceMode === m.id) || (!currentSettings.deviceMode && currentSettings.inputMode === m.id);
                                        return (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => onSettingsChange({
                                                    ...currentSettings,
                                                    inputMode: m.id as any,
                                                    deviceMode: m.id as any
                                                })}
                                                className={`p-3 text-center border-2 rounded transition-all flex flex-col items-center justify-center gap-1 cursor-pointer select-none ${
                                                    isSelected
                                                        ? 'bg-blue-600 text-white border-blue-400 shadow-[0_0_12px_rgba(59,130,246,0.6)] font-bold'
                                                        : 'bg-gray-700/60 text-gray-300 border-gray-600 hover:border-gray-400 hover:bg-gray-700'
                                                }`}
                                            >
                                                <span className="text-2xl">{m.icon}</span>
                                                <span className="text-xs font-bold tracking-wider">{m.label}</span>
                                                <span className="text-[9px] text-gray-300 leading-tight text-center">{m.desc}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Audio Volume</label>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-white text-xs"><span>Master</span><span>{currentSettings.masterVolume}%</span></div>
                                    <input type="range" min="0" max="100" value={currentSettings.masterVolume} onChange={(e) => onSettingsChange({...currentSettings, masterVolume: parseInt(e.target.value)})} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer" />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Graphics</label>
                                <div className="flex gap-2">
                                    {['LOW', 'MEDIUM', 'HIGH'].map(q => (
                                        <button 
                                            key={q}
                                            onClick={() => onSettingsChange({...currentSettings, graphicsQuality: q as any})}
                                            className={`flex-1 py-2 text-xs font-bold border ${currentSettings.graphicsQuality === q ? 'bg-white text-black border-white' : 'bg-transparent text-gray-500 border-gray-600'}`}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-white text-sm font-bold">Retro CRT Effect</span>
                                <button 
                                    onClick={() => onSettingsChange({...currentSettings, retroMode: !currentSettings.retroMode})}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors ${currentSettings.retroMode ? 'bg-green-500' : 'bg-gray-600'}`}
                                >
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${currentSettings.retroMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-white text-sm font-bold">Reduce Motion (No Shake)</span>
                                <button 
                                    onClick={() => onSettingsChange({...currentSettings, reduceMotion: !currentSettings.reduceMotion})}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors ${currentSettings.reduceMotion ? 'bg-green-500' : 'bg-gray-600'}`}
                                >
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${currentSettings.reduceMotion ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-white text-sm font-bold">Performance Mode (Remove Lag)</span>
                                <button 
                                    onClick={() => onSettingsChange({...currentSettings, disableEffects: !currentSettings.disableEffects, retroMode: !currentSettings.disableEffects ? false : currentSettings.retroMode, reduceMotion: !currentSettings.disableEffects ? true : currentSettings.reduceMotion})}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors ${currentSettings.disableEffects ? 'bg-green-500' : 'bg-gray-600'}`}
                                >
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${currentSettings.disableEffects ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-white text-sm font-bold">Rhythm Button Sounds</span>
                                <button 
                                    onClick={() => onSettingsChange({...currentSettings, disableRhythmSounds: !currentSettings.disableRhythmSounds})}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors ${!currentSettings.disableRhythmSounds ? 'bg-green-500' : 'bg-gray-600'}`}
                                >
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${!currentSettings.disableRhythmSounds ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-white text-sm font-bold">Uniform Costs</span>
                                <button 
                                    onClick={() => onSettingsChange({...currentSettings, enableUniformCost: !(currentSettings.enableUniformCost ?? true)})}
                                    className={`w-12 h-6 rounded-full p-1 transition-colors ${currentSettings.enableUniformCost !== false ? 'bg-green-500' : 'bg-gray-600'}`}
                                >
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform ${currentSettings.enableUniformCost !== false ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                </button>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-600 pt-4">
                                <span className="text-red-500 text-sm font-bold">Danger Zone</span>
                                <button 
                                    onClick={() => setShowWipeConfirm(true)}
                                    className="px-4 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded"
                                >
                                    WIPE DATA
                                </button>
                            </div>
                        </div>

                        <div className="mt-8 flex justify-end">
                            <Button onClick={() => setShowSettings(false)} variant="secondary">CLOSE</Button>
                        </div>
                    </div>
                </div>
            )}

            {/* WIPE CONFIRM MODAL */}
            {showWipeConfirm && (
                <div className="absolute inset-0 z-[60] bg-black/90 flex items-center justify-center p-8 backdrop-blur-md animate-fade-in">
                    <div className="bg-red-900 border-4 border-red-500 p-8 max-w-md w-full shadow-2xl relative text-center">
                        <h2 className="text-3xl font-black text-white mb-4 uppercase">ARE YOU SURE?!</h2>
                        <p className="text-red-200 mb-6 font-mono text-sm leading-relaxed">
                            Whoa there, maestro! You're about to send your entire band legacy into the void. 
                            All those perfect formations? Gone. That sick drum major uniform? Dust. 
                            This is a one-way ticket to Loserville. Are you absolutely, 100% positive you want to wipe EVERYTHING?
                        </p>
                        <div className="flex gap-4 justify-center">
                            <Button onClick={() => setShowWipeConfirm(false)} variant="secondary" className="flex-1">NEVERMIND</Button>
                            <Button onClick={async () => {
                                await deleteSaveKey(AUTO_SAVE_KEY);
                                window.location.reload();
                            }} variant="primary" className="flex-1 bg-red-600 hover:bg-red-500 border-red-400 text-white">DO IT</Button>
                        </div>
                    </div>
                </div>
            )}
            {/* OFFICIAL 16-BIT COVER ART SHOWCASE MODAL */}
            {showCoverArtModal && (
                <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in font-mono overflow-y-auto">
                    <div className="bg-gradient-to-b from-slate-950 via-slate-900 to-black border-4 border-amber-400 max-w-4xl w-full rounded-2xl p-4 sm:p-6 shadow-[0_0_50px_rgba(245,158,11,0.5)] relative flex flex-col gap-6 max-h-[650px] overflow-y-auto custom-scrollbar">
                        {/* Header */}
                        <div className="flex justify-between items-center border-b-2 border-amber-500/40 pb-3">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl sm:text-3xl animate-bounce">🖼️</span>
                                <div>
                                    <div className="inline-block bg-amber-400 text-black px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest">
                                        OFFICIAL 16-BIT BOX ART SHOWCASE
                                    </div>
                                    <h2 className="text-lg sm:text-2xl font-black text-white italic tracking-tight uppercase">
                                        MARCH MADNESS '26: DEFINITIVE EDITION
                                    </h2>
                                </div>
                            </div>
                            <button 
                                onClick={() => setShowCoverArtModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-800 border border-slate-600 hover:border-amber-400 text-gray-300 hover:text-white flex items-center justify-center font-bold text-lg cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Image Showcase Container */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            {/* Left: Pixel Cover Image Display */}
                            <div className="md:col-span-8 relative group rounded-xl overflow-hidden border-4 border-yellow-500/80 shadow-[0_0_30px_rgba(0,0,0,0.9)] bg-black">
                                <img 
                                    src={coverArtDefinitive} 
                                    alt="March Madness '26 Definitive Edition Official Box Art" 
                                    className="w-full h-auto object-contain rounded transform group-hover:scale-105 transition-transform duration-500"
                                    style={{ imageRendering: 'pixelated' }}
                                />
                                <div className="absolute top-2 left-2 bg-black/80 backdrop-blur text-yellow-400 border border-yellow-500 text-[10px] font-bold px-2 py-1 rounded">
                                    ★ ORIGINAL RETRO CART ARTWORK
                                </div>
                            </div>

                            {/* Right: Feature Highlights & Controls */}
                            <div className="md:col-span-4 flex flex-col justify-between space-y-4">
                                <div className="bg-slate-900/90 border border-amber-500/40 p-4 rounded-xl space-y-3">
                                    <h3 className="text-amber-400 font-bold text-sm uppercase tracking-wider border-b border-gray-700 pb-1">
                                        🎮 BOX ART SPECIFICATIONS
                                    </h3>
                                    <ul className="text-xs text-gray-300 space-y-2">
                                        <li className="flex items-center gap-2">
                                            <span className="text-yellow-400 font-bold">✔</span>
                                            <span><strong>50+ Cadences & Stand Battles</strong> sticker edition</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <span className="text-yellow-400 font-bold">✔</span>
                                            <span>Full 16-Bit Hand-Crafted Sprite Art</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <span className="text-yellow-400 font-bold">✔</span>
                                            <span>Official ESRB "E for Everyone" Rating</span>
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <span className="text-yellow-400 font-bold">✔</span>
                                            <span>Authentic HBCU Stadium Atmosphere</span>
                                        </li>
                                    </ul>
                                </div>

                                {/* Backdrop Toggle Button */}
                                <div className="space-y-2">
                                    <Button
                                        onClick={() => {
                                            setUseCoverAsBackground(true);
                                            setShowCoverArtModal(false);
                                        }}
                                        className="w-full bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black py-3 border-2 border-white shadow-lg text-xs uppercase"
                                    >
                                        ✨ SET AS MAIN TITLE BACKDROP
                                    </Button>

                                    <Button
                                        onClick={() => setShowCoverArtModal(false)}
                                        variant="secondary"
                                        className="w-full text-xs py-2.5"
                                    >
                                        CLOSE SHOWCASE
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* HBCU HERITAGE & BLACK EXCELLENCE ART GALLERY MODAL */}
            {showHeritageModal && (
                <div className="fixed inset-0 z-[105] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in font-mono">
                    <div className="bg-slate-950 border-4 border-amber-400 max-w-5xl w-full rounded-2xl p-5 sm:p-6 shadow-[0_0_50px_rgba(245,158,11,0.45)] flex flex-col gap-5 max-h-[88vh] overflow-y-auto">
                        <div className="flex justify-between items-start border-b border-amber-500/40 pb-3">
                            <div>
                                <div className="text-[11px] font-black text-amber-400 uppercase tracking-widest mb-1">
                                    Black Excellence &amp; 16-Bit Heritage Exhibition
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-white uppercase">
                                    Pixel Art, Fictional Pioneers &amp; HBCU Pride
                                </h2>
                                <p className="text-xs text-gray-300 mt-0.5">
                                    &ldquo;{ICONIC_HBCU_QUOTES[0].quote}&rdquo; — {ICONIC_HBCU_QUOTES[0].attribution}
                                </p>
                            </div>
                            <button
                                onClick={() => setShowHeritageModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-800 border border-slate-600 hover:border-amber-400 text-gray-300 hover:text-white font-bold cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {ARTWORK_GALLERY.map(work => (
                                <div key={work.id} className="rounded-xl overflow-hidden border border-amber-500/40 bg-slate-900 flex flex-col">
                                    <img src={work.image} alt={work.title} className="w-full h-40 object-cover bg-black" style={{ imageRendering: 'pixelated' }} />
                                    <div className="p-3 flex-1 flex flex-col justify-between">
                                        <div>
                                            <div className="text-[10px] font-bold text-amber-400 tracking-wide">{work.era}</div>
                                            <div className="text-sm font-black text-white">{work.title}</div>
                                            <p className="text-[11px] text-gray-300 mt-1">{work.caption}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {BLACK_EXCELLENCE_EXHIBITS.map(ex => (
                                <div key={ex.id} className="bg-slate-900/90 border border-slate-700 rounded-xl p-4">
                                    <div className="text-[10px] font-bold text-amber-400 tracking-wider">{ex.subtitle}</div>
                                    <div className="text-sm font-black text-white mt-0.5">{ex.title}</div>
                                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">{ex.summary}</p>
                                </div>
                            ))}
                        </div>

                        <div className="bg-slate-900/80 border border-blue-500/30 rounded-xl p-4">
                            <h3 className="text-xs font-black text-blue-300 uppercase tracking-widest mb-2">Fictional Museum Pioneers</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                                {FICTIONAL_MUSEUM_LEGENDS.map(legend => (
                                    <div key={legend.id} className="bg-black/50 p-2.5 rounded border border-blue-500/30">
                                        <div className="text-[10px] text-amber-300 font-bold">{legend.era} · {legend.institution}</div>
                                        <div className="font-black text-white">{legend.name}</div>
                                        <div className="text-[11px] text-gray-300 mt-0.5">{legend.title}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="bg-black/60 border border-slate-800 rounded-xl p-4">
                            <h3 className="text-xs font-black text-amber-300 uppercase tracking-widest mb-2">Key League Milestones</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                {HBCU_HERITAGE_TIMELINE.map(item => (
                                    <div key={item.year} className="bg-slate-900/80 p-2.5 rounded border border-amber-500/25">
                                        <span className="text-amber-300 font-black tabular-nums">{item.year}</span> · <span className="font-bold text-white">{item.title}</span>
                                        <div className="text-[10px] text-gray-400">{item.institution}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-between items-center pt-1">
                            <Button
                                onClick={() => {
                                    setUseHeritageBackdrop(true);
                                    setUseCoverAsBackground(false);
                                    setShowHeritageModal(false);
                                }}
                                className="bg-amber-400 hover:bg-amber-300 text-black font-black text-xs"
                            >
                                SET 16-BIT ARTWORK AS BACKDROP
                            </Button>
                            <Button onClick={() => setShowHeritageModal(false)} variant="secondary" className="text-xs">
                                CLOSE GALLERY
                            </Button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

