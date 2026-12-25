import React, { useState } from 'react';
import { DrumTuningSettings, SnareTuningType, TenorTuningType, BassTuningType } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { 
    SNARE_TUNING_PROFILES, 
    TENOR_TUNING_PROFILES, 
    BASS_TUNING_PROFILES, 
    DRUM_TUNING_PRESETS,
    DEFAULT_DRUM_TUNING 
} from '../constants';

interface DrumTuningLabProps {
    currentTuning?: DrumTuningSettings;
    onSave: (tuning: DrumTuningSettings) => void;
    onClose: () => void;
}

export const DrumTuningLab: React.FC<DrumTuningLabProps> = ({
    currentTuning = DEFAULT_DRUM_TUNING,
    onSave,
    onClose
}) => {
    const [tuning, setTuning] = useState<DrumTuningSettings>({
        snare: currentTuning.snare || 'HBCU_TRADITIONAL',
        tenor: currentTuning.tenor || 'MODERN_QUINTS',
        bass: currentTuning.bass || 'TONAL_BASS',
        snarePitchOffset: currentTuning.snarePitchOffset ?? 0,
        tenorPitchOffset: currentTuning.tenorPitchOffset ?? 0,
        bassPitchOffset: currentTuning.bassPitchOffset ?? 0,
        muffleAmount: currentTuning.muffleAmount ?? 25
    });

    const [activeTab, setActiveTab] = useState<'SNARE' | 'TENOR' | 'BASS' | 'PITCH' | 'PRESETS'>('SNARE');
    const [isPlayingGroove, setIsPlayingGroove] = useState(false);
    const [savedNotification, setSavedNotification] = useState(false);

    // Apply live tuning to soundManager immediately for real-time testing
    const applyTuningChange = (newTuning: DrumTuningSettings) => {
        setTuning(newTuning);
        soundManager.setDrumTuning(newTuning);
    };

    const handleSelectSnare = (snare: SnareTuningType) => {
        const updated = { ...tuning, snare };
        applyTuningChange(updated);
        soundManager.previewDrumSound('snare', snare, 2); // Play rimshot of this type
    };

    const handleSelectTenor = (tenor: TenorTuningType) => {
        const updated = { ...tuning, tenor };
        applyTuningChange(updated);
        soundManager.previewDrumSound('tenor', tenor, 1);
    };

    const handleSelectBass = (bass: BassTuningType) => {
        const updated = { ...tuning, bass };
        applyTuningChange(updated);
        soundManager.previewDrumSound('bass', bass, 5);
    };

    const handleApplyPreset = (presetTuning: DrumTuningSettings) => {
        applyTuningChange(presetTuning);
        soundManager.previewDrumSound('snare', presetTuning.snare, 2);
    };

    const handlePlayGroove = () => {
        soundManager.setDrumTuning(tuning);
        soundManager.previewDrumlineGroove();
        setIsPlayingGroove(true);
        setTimeout(() => setIsPlayingGroove(false), 3800);
    };

    const handleSaveAndClose = () => {
        soundManager.setDrumTuning(tuning);
        onSave(tuning);
        setSavedNotification(true);
        setTimeout(() => {
            onClose();
        }, 300);
    };

    const activeSnareProfile = SNARE_TUNING_PROFILES.find(p => p.id === tuning.snare) || SNARE_TUNING_PROFILES[0];
    const activeTenorProfile = TENOR_TUNING_PROFILES.find(p => p.id === tuning.tenor) || TENOR_TUNING_PROFILES[0];
    const activeBassProfile = BASS_TUNING_PROFILES.find(p => p.id === tuning.bass) || BASS_TUNING_PROFILES[0];

    return (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 font-mono text-white select-none animate-fade-in">
            <div className="bg-slate-900 border-4 border-amber-500 rounded-lg max-w-5xl w-full h-full max-h-[660px] flex flex-col shadow-[0_0_50px_rgba(245,158,11,0.25)] overflow-hidden">
                
                {/* TOP HEADER */}
                <div className="bg-slate-950 p-4 border-b-2 border-amber-500/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-amber-600/20 border-2 border-amber-400 rounded flex items-center justify-center text-3xl shadow-inner">
                            🥁
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-xl sm:text-2xl font-black text-amber-400 uppercase tracking-widest font-pixel">
                                    BATTERY TUNING LAB
                                </h2>
                                <span className="text-[10px] bg-red-600 text-white font-black px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">
                                    HBCU vs PWI / DCI
                                </span>
                            </div>
                            <p className="text-xs text-slate-300">
                                Tune your drumline sound: switch between high-tension Kevlar cracks, authentic HBCU Mylar gut snares, single chest tenors, and 38Hz drop basses!
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button 
                            onClick={handlePlayGroove}
                            variant="secondary"
                            className={`text-xs py-2 px-3 border-2 border-amber-400 flex items-center gap-2 ${isPlayingGroove ? 'bg-amber-400 text-black font-black animate-pulse' : 'bg-slate-800 text-amber-300 hover:bg-slate-700'}`}
                            title="Play an authentic 2-bar drumline cadence using your current battery tuning"
                        >
                            <span>{isPlayingGroove ? '🔊 PLAYING...' : '▶️ AUDITION FULL CADENCE'}</span>
                        </Button>
                        <button 
                            onClick={onClose}
                            className="text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 p-2 rounded border border-slate-600 text-sm font-bold"
                            title="Close"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* CURRENT ACTIVE TUNING SUMMARY STRIP */}
                <div className="bg-slate-950/80 px-4 py-2 border-b border-slate-800 grid grid-cols-3 gap-2 text-xs">
                    <div className="flex items-center justify-between bg-slate-900/90 border border-slate-700 px-3 py-1.5 rounded">
                        <div className="flex items-center gap-2 truncate">
                            <span className="text-base">{activeSnareProfile.icon}</span>
                            <div className="truncate">
                                <div className="text-[9px] text-slate-400 font-bold uppercase">SNARE DRUM</div>
                                <div className="font-black text-amber-400 truncate text-[11px]">{activeSnareProfile.name}</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => soundManager.previewDrumSound('snare', undefined, 2)}
                            className="bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-300 text-[10px] px-2 py-0.5 rounded font-black border border-amber-500/40 ml-1 shrink-0"
                            title="Test Snare Rimshot"
                        >
                            CRACK!
                        </button>
                    </div>

                    <div className="flex items-center justify-between bg-slate-900/90 border border-slate-700 px-3 py-1.5 rounded">
                        <div className="flex items-center gap-2 truncate">
                            <span className="text-base">{activeTenorProfile.icon}</span>
                            <div className="truncate">
                                <div className="text-[9px] text-slate-400 font-bold uppercase">TENORS</div>
                                <div className="font-black text-cyan-400 truncate text-[11px]">{activeTenorProfile.name}</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => soundManager.previewDrumSound('tenor', undefined, 1)}
                            className="bg-cyan-500/20 hover:bg-cyan-500 hover:text-black text-cyan-300 text-[10px] px-2 py-0.5 rounded font-black border border-cyan-500/40 ml-1 shrink-0"
                            title="Test Tenor Hit"
                        >
                            BOUNCE
                        </button>
                    </div>

                    <div className="flex items-center justify-between bg-slate-900/90 border border-slate-700 px-3 py-1.5 rounded">
                        <div className="flex items-center gap-2 truncate">
                            <span className="text-base">{activeBassProfile.icon}</span>
                            <div className="truncate">
                                <div className="text-[9px] text-slate-400 font-bold uppercase">BASS LINE</div>
                                <div className="font-black text-red-400 truncate text-[11px]">{activeBassProfile.name}</div>
                            </div>
                        </div>
                        <button 
                            onClick={() => soundManager.previewDrumSound('bass', undefined, 5)}
                            className="bg-red-500/20 hover:bg-red-500 hover:text-black text-red-300 text-[10px] px-2 py-0.5 rounded font-black border border-red-500/40 ml-1 shrink-0"
                            title="Test Bass Boom"
                        >
                            BOOM!
                        </button>
                    </div>
                </div>

                {/* NAVIGATION TABS */}
                <div className="flex bg-slate-950 border-b border-slate-700 px-4 pt-2 gap-1 overflow-x-auto">
                    <button 
                        onClick={() => setActiveTab('SNARE')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t tracking-wider transition-all flex items-center gap-2 border-t-2 border-x-2 ${
                            activeTab === 'SNARE'
                                ? 'bg-slate-900 text-amber-400 border-amber-500 shadow-lg' 
                                : 'bg-slate-950 text-slate-400 border-transparent hover:text-white hover:bg-slate-900/50'
                        }`}
                    >
                        <span>🥁</span>
                        <span>SNARE ({activeSnareProfile.badge})</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('TENOR')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t tracking-wider transition-all flex items-center gap-2 border-t-2 border-x-2 ${
                            activeTab === 'TENOR'
                                ? 'bg-slate-900 text-cyan-400 border-cyan-500 shadow-lg' 
                                : 'bg-slate-950 text-slate-400 border-transparent hover:text-white hover:bg-slate-900/50'
                        }`}
                    >
                        <span>🪘</span>
                        <span>TENORS ({activeTenorProfile.badge})</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('BASS')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t tracking-wider transition-all flex items-center gap-2 border-t-2 border-x-2 ${
                            activeTab === 'BASS'
                                ? 'bg-slate-900 text-red-400 border-red-500 shadow-lg' 
                                : 'bg-slate-950 text-slate-400 border-transparent hover:text-white hover:bg-slate-900/50'
                        }`}
                    >
                        <span>💣</span>
                        <span>BASS LINE ({activeBassProfile.badge})</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('PITCH')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t tracking-wider transition-all flex items-center gap-2 border-t-2 border-x-2 ${
                            activeTab === 'PITCH'
                                ? 'bg-slate-900 text-purple-400 border-purple-500 shadow-lg' 
                                : 'bg-slate-950 text-slate-400 border-transparent hover:text-white hover:bg-slate-900/50'
                        }`}
                    >
                        <span>🎛️</span>
                        <span>PITCH & DAMPENING</span>
                    </button>

                    <button 
                        onClick={() => setActiveTab('PRESETS')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t tracking-wider transition-all flex items-center gap-2 border-t-2 border-x-2 ${
                            activeTab === 'PRESETS'
                                ? 'bg-slate-900 text-emerald-400 border-emerald-500 shadow-lg' 
                                : 'bg-slate-950 text-slate-400 border-transparent hover:text-white hover:bg-slate-900/50'
                        }`}
                    >
                        <span>⚡</span>
                        <span>QUICK PRESET PACKS</span>
                    </button>
                </div>

                {/* TAB CONTENT */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-900">
                    
                    {/* TAB: SNARE DRUM */}
                    {activeTab === 'SNARE' && (
                        <div className="space-y-6">
                            <div className="bg-amber-950/30 border border-amber-600/40 p-3 rounded-lg flex items-center justify-between">
                                <div>
                                    <h3 className="text-amber-300 font-bold text-sm">Marching Snare Sound Architecture</h3>
                                    <p className="text-xs text-slate-300">
                                        Choose your snare's shell depth, head material, and gut wire response. Show-Style features warm gut buzz and metallic ring; PWI/DCI Kevlar delivers crisp, bone-dry aramid fiber crack.
                                    </p>
                                </div>
                                <div className="text-2xl">🥁</div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {SNARE_TUNING_PROFILES.map(profile => {
                                    const isEquipped = tuning.snare === profile.id;
                                    return (
                                        <div 
                                            key={profile.id}
                                            onClick={() => handleSelectSnare(profile.id)}
                                            className={`p-4 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                                isEquipped 
                                                    ? 'bg-slate-800 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.25)] ring-1 ring-amber-400' 
                                                    : 'bg-slate-950/60 border-slate-700 hover:border-slate-500 hover:bg-slate-800/50'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${profile.badgeColor}`}>
                                                        {profile.badge}
                                                    </span>
                                                    {isEquipped && (
                                                        <span className="text-[10px] bg-green-500 text-black font-black px-2 py-0.5 rounded flex items-center gap-1">
                                                            ✓ EQUIPPED
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-2xl">{profile.icon}</span>
                                                    <h4 className="font-black text-white text-base tracking-wide">{profile.name}</h4>
                                                </div>

                                                <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                                                    {profile.description}
                                                </p>

                                                <div className="bg-black/40 rounded p-2 text-[11px] space-y-1 mb-4 text-slate-400 border border-slate-800">
                                                    <div><span className="text-slate-500 font-bold uppercase">Heads:</span> {profile.headType}</div>
                                                    <div><span className="text-slate-500 font-bold uppercase">Tension:</span> {profile.tension}</div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSelectSnare(profile.id);
                                                    }}
                                                    className={`flex-1 py-2 text-xs font-black rounded uppercase tracking-wider transition-all ${
                                                        isEquipped 
                                                            ? 'bg-amber-500 text-black shadow-md' 
                                                            : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                                                    }`}
                                                >
                                                    {isEquipped ? 'ACTIVE SOUND' : 'SELECT SOUND'}
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        soundManager.previewDrumSound('snare', profile.id, 2);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold border border-slate-600"
                                                    title="Test Rimshot"
                                                >
                                                    💥 Rimshot
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        soundManager.previewDrumSound('snare', profile.id, 1);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-bold border border-slate-600"
                                                    title="Test Center Tap"
                                                >
                                                    🥁 Tap
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* TAB: TENORS */}
                    {activeTab === 'TENOR' && (
                        <div className="space-y-6">
                            <div className="bg-cyan-950/30 border border-cyan-600/40 p-3 rounded-lg flex items-center justify-between">
                                <div>
                                    <h3 className="text-cyan-300 font-bold text-sm">Marching Tenors & Tom Configurations</h3>
                                    <p className="text-xs text-slate-300">
                                        Choose between the traditional HBCU Single Chest Tenor (deep singing 15" drum with bouncy mallet chops) or modern 6-drum Quints multi-tenor arrays with high spock ping!
                                    </p>
                                </div>
                                <div className="text-2xl">🪘</div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {TENOR_TUNING_PROFILES.map(profile => {
                                    const isEquipped = tuning.tenor === profile.id;
                                    return (
                                        <div 
                                            key={profile.id}
                                            onClick={() => handleSelectTenor(profile.id)}
                                            className={`p-4 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                                isEquipped 
                                                    ? 'bg-slate-800 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.25)] ring-1 ring-cyan-400' 
                                                    : 'bg-slate-950/60 border-slate-700 hover:border-slate-500 hover:bg-slate-800/50'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${profile.badgeColor}`}>
                                                        {profile.badge}
                                                    </span>
                                                    {isEquipped && (
                                                        <span className="text-[10px] bg-green-500 text-black font-black px-2 py-0.5 rounded flex items-center gap-1">
                                                            ✓ EQUIPPED
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-2xl">{profile.icon}</span>
                                                    <h4 className="font-black text-white text-base tracking-wide">{profile.name}</h4>
                                                </div>

                                                <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                                                    {profile.description}
                                                </p>

                                                <div className="bg-black/40 rounded p-2 text-[11px] space-y-1 mb-4 text-slate-400 border border-slate-800">
                                                    <div><span className="text-slate-500 font-bold uppercase">Setup:</span> {profile.setup}</div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSelectTenor(profile.id);
                                                    }}
                                                    className={`flex-1 py-2 text-xs font-black rounded uppercase tracking-wider transition-all ${
                                                        isEquipped 
                                                            ? 'bg-cyan-500 text-black shadow-md' 
                                                            : 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40'
                                                    }`}
                                                >
                                                    {isEquipped ? 'ACTIVE SOUND' : 'SELECT SOUND'}
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        soundManager.previewDrumSound('tenor', profile.id, 1);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold border border-slate-600"
                                                    title="Test Drum 1 Hit"
                                                >
                                                    🪘 Hit 1
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        // Play a quick 3-note tenor sweep
                                                        soundManager.previewDrumSound('tenor', profile.id, 1);
                                                        setTimeout(() => soundManager.previewDrumSound('tenor', profile.id, 2), 90);
                                                        setTimeout(() => soundManager.previewDrumSound('tenor', profile.id, 4), 180);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded text-xs font-bold border border-slate-600"
                                                    title="Test Sweep Arounds"
                                                >
                                                    🔄 Sweep
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* TAB: BASS LINE */}
                    {activeTab === 'BASS' && (
                        <div className="space-y-6">
                            <div className="bg-red-950/30 border border-red-600/40 p-3 rounded-lg flex items-center justify-between">
                                <div>
                                    <h3 className="text-red-300 font-bold text-sm">Marching Bass Line & Sub-Bass Bottom End</h3>
                                    <p className="text-xs text-slate-300">
                                        Choose between the massive stadium-shaking 38Hz Drop Bass / Scotch Sub-Bass boom or a collegiate 5-drum tuned tonal bass line designed for rapid split runs!
                                    </p>
                                </div>
                                <div className="text-2xl">💣</div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {BASS_TUNING_PROFILES.map(profile => {
                                    const isEquipped = tuning.bass === profile.id;
                                    return (
                                        <div 
                                            key={profile.id}
                                            onClick={() => handleSelectBass(profile.id)}
                                            className={`p-4 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                                isEquipped 
                                                    ? 'bg-slate-800 border-red-400 shadow-[0_0_20px_rgba(239,68,68,0.25)] ring-1 ring-red-400' 
                                                    : 'bg-slate-950/60 border-slate-700 hover:border-slate-500 hover:bg-slate-800/50'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${profile.badgeColor}`}>
                                                        {profile.badge}
                                                    </span>
                                                    {isEquipped && (
                                                        <span className="text-[10px] bg-green-500 text-black font-black px-2 py-0.5 rounded flex items-center gap-1">
                                                            ✓ EQUIPPED
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 mb-2">
                                                    <span className="text-2xl">{profile.icon}</span>
                                                    <h4 className="font-black text-white text-base tracking-wide">{profile.name}</h4>
                                                </div>

                                                <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                                                    {profile.description}
                                                </p>

                                                <div className="bg-black/40 rounded p-2 text-[11px] space-y-1 mb-4 text-slate-400 border border-slate-800">
                                                    <div><span className="text-slate-500 font-bold uppercase">Battery Sizes:</span> {profile.diameterRange}</div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleSelectBass(profile.id);
                                                    }}
                                                    className={`flex-1 py-2 text-xs font-black rounded uppercase tracking-wider transition-all ${
                                                        isEquipped 
                                                            ? 'bg-red-500 text-black shadow-md' 
                                                            : 'bg-slate-800 hover:bg-slate-700 text-red-300 border border-red-500/40'
                                                    }`}
                                                >
                                                    {isEquipped ? 'ACTIVE SOUND' : 'SELECT SOUND'}
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        soundManager.previewDrumSound('bass', profile.id, 5);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-bold border border-slate-600"
                                                    title="Test Bottom Bass Boom"
                                                >
                                                    💣 Boom
                                                </button>

                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        // Play a quick 3-drum split
                                                        soundManager.previewDrumSound('bass', profile.id, 1);
                                                        setTimeout(() => soundManager.previewDrumSound('bass', profile.id, 3), 100);
                                                        setTimeout(() => soundManager.previewDrumSound('bass', profile.id, 5), 200);
                                                    }}
                                                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-red-300 rounded text-xs font-bold border border-slate-600"
                                                    title="Test Split Run"
                                                >
                                                    ⚡ Split
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* TAB: PITCH & DAMPENING */}
                    {activeTab === 'PITCH' && (
                        <div className="space-y-6 max-w-3xl mx-auto">
                            <div className="bg-purple-950/30 border border-purple-600/40 p-3 rounded-lg">
                                <h3 className="text-purple-300 font-bold text-sm">Battery Pitch Tuning & Acoustic Dampening</h3>
                                <p className="text-xs text-slate-300">
                                    Fine-tune tension lugs on your drums (+/- 12 semitones) and set dampening tape/foam levels from wide open resonant ring to dry dead studio slap.
                                </p>
                            </div>

                            <div className="bg-slate-950/80 border border-slate-800 p-6 rounded-lg space-y-6">
                                {/* Snare Pitch Slider */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-xs font-bold text-amber-400 uppercase flex items-center gap-2">
                                            <span>🥁 Snare Drum Pitch Offset</span>
                                            <span className="text-slate-400 font-normal">({(tuning.snarePitchOffset || 0) > 0 ? `+${tuning.snarePitchOffset}` : tuning.snarePitchOffset} Semitones)</span>
                                        </label>
                                        <button 
                                            onClick={() => soundManager.previewDrumSound('snare', undefined, 2)}
                                            className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-black hover:bg-amber-500 hover:text-black border border-amber-500/40"
                                        >
                                            Test Pitch
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-500">-12 (Low Fat)</span>
                                        <input 
                                            type="range" 
                                            min="-12" 
                                            max="12" 
                                            step="1"
                                            value={tuning.snarePitchOffset || 0}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                applyTuningChange({ ...tuning, snarePitchOffset: val });
                                            }}
                                            className="flex-1 accent-amber-500 cursor-pointer"
                                        />
                                        <span className="text-[10px] text-slate-500">+12 (Cranked High)</span>
                                    </div>
                                </div>

                                {/* Tenor Pitch Slider */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-xs font-bold text-cyan-400 uppercase flex items-center gap-2">
                                            <span>🪘 Tenors Pitch Offset</span>
                                            <span className="text-slate-400 font-normal">({(tuning.tenorPitchOffset || 0) > 0 ? `+${tuning.tenorPitchOffset}` : tuning.tenorPitchOffset} Semitones)</span>
                                        </label>
                                        <button 
                                            onClick={() => soundManager.previewDrumSound('tenor', undefined, 1)}
                                            className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-black hover:bg-cyan-500 hover:text-black border border-cyan-500/40"
                                        >
                                            Test Pitch
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-500">-12 (Deep Tom)</span>
                                        <input 
                                            type="range" 
                                            min="-12" 
                                            max="12" 
                                            step="1"
                                            value={tuning.tenorPitchOffset || 0}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                applyTuningChange({ ...tuning, tenorPitchOffset: val });
                                            }}
                                            className="flex-1 accent-cyan-500 cursor-pointer"
                                        />
                                        <span className="text-[10px] text-slate-500">+12 (Timbales High)</span>
                                    </div>
                                </div>

                                {/* Bass Pitch Slider */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-xs font-bold text-red-400 uppercase flex items-center gap-2">
                                            <span>💣 Bass Line Fundamental Offset</span>
                                            <span className="text-slate-400 font-normal">({(tuning.bassPitchOffset || 0) > 0 ? `+${tuning.bassPitchOffset}` : tuning.bassPitchOffset} Semitones)</span>
                                        </label>
                                        <button 
                                            onClick={() => soundManager.previewDrumSound('bass', undefined, 5)}
                                            className="text-[10px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded font-black hover:bg-red-500 hover:text-black border border-red-500/40"
                                        >
                                            Test Pitch
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-500">-12 (Sub Sub 30Hz)</span>
                                        <input 
                                            type="range" 
                                            min="-12" 
                                            max="12" 
                                            step="1"
                                            value={tuning.bassPitchOffset || 0}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                applyTuningChange({ ...tuning, bassPitchOffset: val });
                                            }}
                                            className="flex-1 accent-red-500 cursor-pointer"
                                        />
                                        <span className="text-[10px] text-slate-500">+12 (High Melodic)</span>
                                    </div>
                                </div>

                                {/* Muffle / Dampening Slider */}
                                <div className="pt-4 border-t border-slate-800">
                                    <div className="flex justify-between items-center mb-2">
                                        <label className="text-xs font-bold text-purple-300 uppercase flex items-center gap-2">
                                            <span>🔇 Internal Foam Muffling & Tape Dampening</span>
                                            <span className="text-slate-400 font-normal">({tuning.muffleAmount ?? 25}%)</span>
                                        </label>
                                        <span className="text-[10px] text-slate-400">
                                            {(tuning.muffleAmount ?? 25) < 20 ? 'Wide Open Singing Shells' : (tuning.muffleAmount ?? 25) < 55 ? 'Balanced Field Resonance' : 'Heavy Muffled Dry Slap'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-500">0% (Open Ring)</span>
                                        <input 
                                            type="range" 
                                            min="0" 
                                            max="100" 
                                            step="5"
                                            value={tuning.muffleAmount ?? 25}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value);
                                                applyTuningChange({ ...tuning, muffleAmount: val });
                                            }}
                                            className="flex-1 accent-purple-500 cursor-pointer"
                                        />
                                        <span className="text-[10px] text-slate-500">100% (Dead Tape)</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB: PRESET PACKS */}
                    {activeTab === 'PRESETS' && (
                        <div className="space-y-6">
                            <div className="bg-emerald-950/30 border border-emerald-600/40 p-3 rounded-lg">
                                <h3 className="text-emerald-300 font-bold text-sm">Curated Battery Style Presets</h3>
                                <p className="text-xs text-slate-300">
                                    Instantly load a legendary tuning profile tuned by experienced directors and caption heads.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {DRUM_TUNING_PRESETS.map(preset => {
                                    const isMatch = 
                                        tuning.snare === preset.tuning.snare && 
                                        tuning.tenor === preset.tuning.tenor && 
                                        tuning.bass === preset.tuning.bass;

                                    return (
                                        <div 
                                            key={preset.id}
                                            onClick={() => handleApplyPreset(preset.tuning)}
                                            className={`p-5 rounded-lg border-2 cursor-pointer transition-all flex flex-col justify-between ${
                                                isMatch 
                                                    ? 'bg-slate-800 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)] ring-1 ring-emerald-400' 
                                                    : 'bg-slate-950/60 border-slate-700 hover:border-slate-500 hover:bg-slate-800/50'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider ${preset.badgeColor}`}>
                                                        {preset.badge}
                                                    </span>
                                                    {isMatch && (
                                                        <span className="text-[10px] bg-emerald-500 text-black font-black px-2 py-0.5 rounded flex items-center gap-1">
                                                            ✓ ACTIVE PRESET
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-2xl">{preset.icon}</span>
                                                    <div>
                                                        <h4 className="font-black text-white text-base tracking-wide">{preset.name}</h4>
                                                        <span className="text-[11px] text-emerald-400">{preset.subtitle}</span>
                                                    </div>
                                                </div>

                                                <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                                                    {preset.description}
                                                </p>

                                                <div className="grid grid-cols-3 gap-2 bg-black/40 rounded p-2 text-[10px] text-slate-400 border border-slate-800 mb-4">
                                                    <div>
                                                        <span className="text-slate-500 uppercase block font-bold">Snare</span>
                                                        <span className="text-amber-300 truncate block font-bold">{preset.tuning.snare.replace('_', ' ')}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 uppercase block font-bold">Tenor</span>
                                                        <span className="text-cyan-300 truncate block font-bold">{preset.tuning.tenor.replace('_', ' ')}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-slate-500 uppercase block font-bold">Bass</span>
                                                        <span className="text-red-300 truncate block font-bold">{preset.tuning.bass.replace('_', ' ')}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <button 
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleApplyPreset(preset.tuning);
                                                }}
                                                className={`w-full py-2.5 text-xs font-black rounded uppercase tracking-wider transition-all ${
                                                    isMatch 
                                                        ? 'bg-emerald-500 text-black font-black shadow-md' 
                                                        : 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40'
                                                }`}
                                            >
                                                {isMatch ? 'ACTIVE PRESET' : 'EQUIP THIS PRESET'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* BOTTOM ACTION BAR */}
                <div className="bg-slate-950 p-4 border-t-2 border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="text-base">💡</span>
                        <span>Click any drum card or tap test buttons to audition sounds in real-time.</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button 
                            onClick={onClose}
                            variant="secondary"
                            className="text-xs py-2 px-4"
                        >
                            CANCEL
                        </Button>
                        <Button 
                            onClick={handleSaveAndClose}
                            variant="success"
                            className="text-xs py-2 px-6 bg-amber-500 hover:bg-amber-400 text-black font-black"
                        >
                            {savedNotification ? '✓ SAVED!' : 'APPLY TUNING TO BAND'}
                        </Button>
                    </div>
                </div>

            </div>
        </div>
    );
};
