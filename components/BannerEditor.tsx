import React, { useState } from 'react';
import { Button } from './Button';
import { BandIdentity } from '../types';
import { Shield, Star, Crown, Zap, Flame, Music, Hexagon, Triangle } from 'lucide-react';

const PREDEFINED_LOGOS = [
    { id: 'shield', icon: Shield, name: 'Shield' },
    { id: 'star', icon: Star, name: 'Star' },
    { id: 'crown', icon: Crown, name: 'Crown' },
    { id: 'zap', icon: Zap, name: 'Lightning' },
    { id: 'flame', icon: Flame, name: 'Flame' },
    { id: 'music', icon: Music, name: 'Music' },
    { id: 'hexagon', icon: Hexagon, name: 'Hexagon' },
    { id: 'triangle', icon: Triangle, name: 'Triangle' },
];

interface BannerEditorProps {
    identity: BandIdentity;
    onSave: (bannerData: { bannerSchoolName: string, bannerBandName: string, bannerLocation: string, bannerQuote: string, bannerPrimaryColor?: string, bannerSecondaryColor?: string, bannerLogo?: string }) => void;
    onBack: () => void;
}

export const BannerEditor: React.FC<BannerEditorProps> = ({ identity, onSave, onBack }) => {
    const [schoolName, setSchoolName] = useState(identity.bannerSchoolName || identity.schoolName || "");
    const [bandName, setBandName] = useState(identity.bannerBandName || identity.bandLogoText || "");
    const [location, setLocation] = useState(identity.bannerLocation || identity.location || "");
    const [quote, setQuote] = useState(identity.bannerQuote || "");
    
    const [primaryColor, setPrimaryColor] = useState(identity.bannerPrimaryColor || identity.primaryColor || "#1e3a8a");
    const [secondaryColor, setSecondaryColor] = useState(identity.bannerSecondaryColor || identity.secondaryColor || "#eab308");
    const [selectedLogoId, setSelectedLogoId] = useState(identity.bannerLogo || 'shield');

    const handleSave = () => {
        onSave({ 
            bannerSchoolName: schoolName, 
            bannerBandName: bandName, 
            bannerLocation: location, 
            bannerQuote: quote,
            bannerPrimaryColor: primaryColor,
            bannerSecondaryColor: secondaryColor,
            bannerLogo: selectedLogoId
        });
    };

    const SelectedLogoComponent = PREDEFINED_LOGOS.find(l => l.id === selectedLogoId)?.icon || Shield;

    return (
        <div className="h-full bg-slate-900 text-white flex flex-col font-mono select-none overflow-y-auto">
            <div className="p-8 border-b border-yellow-500/30 bg-black/50 shadow-md">
                <h2 className="text-3xl font-black text-yellow-400 tracking-wider">BANNER EDITOR</h2>
                <p className="text-sm text-gray-400 mt-2">Design your definitive band banner for the field.</p>
            </div>

            <div className="flex-1 flex flex-col items-center p-8 gap-8">
                {/* Live Preview */}
                    <div 
                        className="w-full max-w-4xl p-12 relative flex items-center justify-center border-4 rounded-lg shadow-[0_10px_30px_rgba(0,0,0,0.8)] overflow-hidden min-h-[300px]"
                        style={{ backgroundColor: primaryColor, borderColor: secondaryColor }}
                    >
                        {/* Definitive Style Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-tr from-black/60 to-black/20 mix-blend-overlay"></div>
                        <div className="absolute inset-0 border-[6px] blur-sm pointer-events-none" style={{ borderColor: secondaryColor + '40' }}></div>

                        <div className="relative z-10 flex flex-col items-center justify-center text-center w-full gap-4 drop-shadow-[0_4px_10px_rgba(0,0,0,1)]">
                            <div className="mx-auto flex justify-center mb-2" style={{ color: secondaryColor }}>
                                {selectedLogoId === 'school_logo' && identity.schoolLogo ? (
                                    <div className="grid w-20 h-20" style={{ gridTemplateColumns: `repeat(${Math.sqrt(identity.schoolLogo.length)}, 1fr)` }}>
                                        {identity.schoolLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                    </div>
                                ) : selectedLogoId === 'band_logo' && identity.bandLogo ? (
                                    <div className="grid w-20 h-20" style={{ gridTemplateColumns: `repeat(${Math.sqrt(identity.bandLogo.length)}, 1fr)` }}>
                                        {identity.bandLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                    </div>
                                ) : (
                                    <SelectedLogoComponent size={80} strokeWidth={1.5} />
                                )}
                            </div>

                            {schoolName && (
                                <h3 className="text-2xl md:text-3xl font-bold text-white tracking-[0.3em] uppercase drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">
                                    {schoolName}
                                </h3>
                            )}
                            
                            {bandName && (
                                <h1 
                                    className="text-5xl md:text-7xl font-black uppercase tracking-tight drop-shadow-[0_5px_5px_rgba(0,0,0,1)]"
                                    style={{ color: secondaryColor }}
                                >
                                    {bandName}
                                </h1>
                            )}
                            
                            {(location || quote) && (
                                <div className="mt-4 flex flex-col items-center gap-2">
                                    {location && (
                                        <div 
                                            className="px-6 py-2 bg-black/60 border-2 font-bold uppercase tracking-widest text-sm"
                                            style={{ borderColor: secondaryColor, color: secondaryColor }}
                                        >
                                            {location}
                                        </div>
                                    )}
                                    {quote && (
                                        <div className="text-lg md:text-xl font-serif italic text-gray-300 mt-2 drop-shadow-[0_2px_2px_rgba(0,0,0,1)]">
                                            "{quote}"
                                        </div>
                                    )}
                                </div>
                            )}

                            {(!schoolName && !bandName && !location && !quote) && (
                                <span className="text-gray-500 italic text-xl font-medium">PREVIEW</span>
                            )}
                        </div>
                    </div>

                {/* Edit Controls */}
                <div className="w-full max-w-4xl bg-black border border-gray-800 p-8 rounded-lg shadow-2xl flex flex-col xl:flex-row gap-8">
                    <div className="flex-1 flex flex-col gap-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">School Name</label>
                                <input 
                                    value={schoolName}
                                    onChange={(e) => setSchoolName(e.target.value)}
                                    className="bg-gray-900 border border-gray-700 text-white font-bold p-4 w-full focus:border-yellow-400 outline-none transition-colors"
                                    placeholder="E.g. LINCOLN HIGH"
                                    maxLength={30}
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-yellow-400 uppercase tracking-widest">Band Name</label>
                                <input 
                                    value={bandName}
                                    onChange={(e) => setBandName(e.target.value)}
                                    className="bg-gray-900 border-2 border-yellow-500/50 text-white font-black text-lg p-4 w-full focus:border-yellow-400 outline-none transition-colors"
                                    placeholder="E.g. MARCHING TIGERS"
                                    maxLength={30}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Location (Where We From)</label>
                                <input 
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    className="bg-gray-900 border border-gray-700 text-white font-bold p-4 w-full focus:border-yellow-400 outline-none transition-colors"
                                    placeholder="E.g. ATLANTA, GA"
                                    maxLength={40}
                                />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Optional Quote</label>
                                <input 
                                    value={quote}
                                    onChange={(e) => setQuote(e.target.value)}
                                    className="bg-gray-900 border border-gray-700 text-white font-serif italic p-4 w-full focus:border-yellow-400 outline-none transition-colors"
                                    placeholder="E.g. One Sound, One Band"
                                    maxLength={60}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="w-full xl:w-72 flex flex-col gap-6 bg-gray-900/50 p-6 rounded-lg border border-gray-800">
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Primary Color</label>
                            <div className="flex gap-2 items-center">
                                <input 
                                    type="color"
                                    value={primaryColor}
                                    onChange={e => setPrimaryColor(e.target.value)}
                                    className="w-12 h-12 bg-transparent border-none cursor-pointer"
                                />
                                <span className="font-mono text-gray-400">{primaryColor}</span>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Secondary Color</label>
                            <div className="flex gap-2 items-center">
                                <input 
                                    type="color"
                                    value={secondaryColor}
                                    onChange={e => setSecondaryColor(e.target.value)}
                                    className="w-12 h-12 bg-transparent border-none cursor-pointer"
                                />
                                <span className="font-mono text-gray-400">{secondaryColor}</span>
                            </div>
                        </div>
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-400 uppercase tracking-widest">Logo Asset</label>
                            <div className="grid grid-cols-4 gap-2">
                                {identity.schoolLogo && (
                                    <button 
                                        onClick={() => setSelectedLogoId('school_logo')}
                                        className={`p-1 rounded flex items-center justify-center transition-colors ${selectedLogoId === 'school_logo' ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-gray-800 border-2 border-transparent hover:bg-gray-700'}`}
                                        title="School Logo"
                                    >
                                        <div className="grid w-8 h-8" style={{ gridTemplateColumns: `repeat(${Math.sqrt(identity.schoolLogo.length)}, 1fr)` }}>
                                            {identity.schoolLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                        </div>
                                    </button>
                                )}
                                {identity.bandLogo && (
                                    <button 
                                        onClick={() => setSelectedLogoId('band_logo')}
                                        className={`p-1 rounded flex items-center justify-center transition-colors ${selectedLogoId === 'band_logo' ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-gray-800 border-2 border-transparent hover:bg-gray-700'}`}
                                        title="Band Logo"
                                    >
                                        <div className="grid w-8 h-8" style={{ gridTemplateColumns: `repeat(${Math.sqrt(identity.bandLogo.length)}, 1fr)` }}>
                                            {identity.bandLogo.map((c, i) => <div key={i} style={{ backgroundColor: c === 'transparent' ? 'transparent' : c }}></div>)}
                                        </div>
                                    </button>
                                )}
                                {PREDEFINED_LOGOS.map(logoDef => (
                                    <button 
                                        key={logoDef.id}
                                        onClick={() => setSelectedLogoId(logoDef.id)}
                                        className={`p-2 rounded flex items-center justify-center transition-colors ${selectedLogoId === logoDef.id ? 'bg-yellow-500/20 border-2 border-yellow-500' : 'bg-gray-800 border-2 border-transparent hover:bg-gray-700'}`}
                                        title={logoDef.name}
                                    >
                                        <logoDef.icon size={24} className={selectedLogoId === logoDef.id ? 'text-yellow-400' : 'text-gray-400'} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                    <div className="w-full max-w-4xl flex flex-col sm:flex-row gap-4">
                        <Button variant="secondary" onClick={onBack} className="flex-1 py-4 text-lg">CANCEL</Button>
                        <Button variant="success" onClick={handleSave} className="flex-1 py-4 text-lg">SAVE BANNER</Button>
                    </div>
            </div>
        </div>
    );
};
