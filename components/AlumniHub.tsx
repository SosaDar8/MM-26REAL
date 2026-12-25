import React, { useState } from 'react';
import { GameState } from '../types';
import { Button } from './Button';
import {
    ARTWORK_GALLERY,
    BLACK_EXCELLENCE_EXHIBITS,
    FICTIONAL_MUSEUM_LEGENDS,
    HBCU_HERITAGE_TIMELINE,
    ICONIC_HBCU_QUOTES,
    blackExcellenceMuralArt,
    stadiumClassicArt,
    brassMajoretteArt,
    drumlineCloseupArt,
    campusQuadArt,
    ArtworkItem
} from '../services/artAssets';
import { soundManager } from '../services/soundManager';

interface AlumniHubProps {
    gameState: GameState;
    onBack: () => void;
}

export const AlumniHub: React.FC<AlumniHubProps> = ({ gameState, onBack }) => {
    const [view, setView] = useState<'HOME' | 'EXHIBITS' | 'LEGENDS' | 'DONORS' | 'UNLOCKS'>('HOME');
    const [donationMsg, setDonationMsg] = useState("");
    const [activeArtwork, setActiveArtwork] = useState<ArtworkItem | null>(null);
    const quote = ICONIC_HBCU_QUOTES[0];

    const handleSolicitDonation = () => {
        const chance = Math.min(0.85, Math.max(0.25, gameState.fans / 1800));
        if (Math.random() < chance) {
            const amount = Math.floor(Math.random() * 250) + 100;
            const event = new CustomEvent('mf-phone-action', { detail: { action: 'ADD_FUNDS', data: amount } });
            window.dispatchEvent(event);
            soundManager.playSuccess();
            setDonationMsg(`Success! An HBCU alumnus donated $${amount} toward new horns & scholarships!`);
        } else {
            soundManager.playError();
            setDonationMsg("No donors pledged just yet — win your next Fifth Quarter or Classic to rally the alumni!");
        }
    };

    const renderHome = () => (
        <div className="space-y-6 h-full overflow-y-auto pr-1">
            {/* Hero Black Excellence Exhibition Card */}
            <div className="relative rounded-xl overflow-hidden border-2 border-amber-400/80 shadow-2xl min-h-[210px] flex items-end bg-slate-950">
                <img
                    src={blackExcellenceMuralArt}
                    alt="16-Bit HBCU Black Excellence Mural"
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ imageRendering: 'pixelated' }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/75 to-slate-950/35"></div>
                <div className="relative z-10 p-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 w-full">
                    <div className="max-w-2xl">
                        <div className="text-[11px] font-black text-amber-300 uppercase tracking-widest mb-1">
                            Black Excellence &amp; HBCU Cultural Museum · Est. 1874
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                            &ldquo;{quote.quote}&rdquo;
                        </h2>
                        <p className="text-xs sm:text-sm text-amber-200/90 mt-1">
                            {quote.attribution} · {gameState.identity.schoolName} Heritage Wing
                        </p>
                    </div>
                    <Button onClick={() => setView('EXHIBITS')} variant="primary" className="bg-amber-400 hover:bg-amber-300 text-black font-black border-amber-200 shrink-0 whitespace-nowrap">
                        Enter Art Gallery ({ARTWORK_GALLERY.length} Works)
                    </Button>
                </div>
            </div>

            {/* Museum Wing Navigation Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                    onClick={() => setView('EXHIBITS')}
                    className="group relative rounded-xl overflow-hidden border-2 border-amber-500/70 hover:border-yellow-300 h-52 text-left transition-all shadow-xl cursor-pointer bg-slate-950"
                >
                    <img
                        src={stadiumClassicArt}
                        alt="Exhibition Gallery"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4 flex flex-col justify-end">
                        <span className="text-[11px] font-bold text-amber-300 tracking-wide">{ARTWORK_GALLERY.length} Pixel Artworks</span>
                        <span className="text-xl font-black text-white uppercase">HBCU Art &amp; Exhibits</span>
                        <span className="text-[11px] text-gray-300 mt-0.5">Historical timeline, Classics &amp; Black Excellence</span>
                    </div>
                </button>

                <button
                    onClick={() => setView('LEGENDS')}
                    className="group relative rounded-xl overflow-hidden border-2 border-blue-500/70 hover:border-blue-300 h-52 text-left transition-all shadow-xl cursor-pointer bg-slate-950"
                >
                    <img
                        src={brassMajoretteArt}
                        alt="Hall of Fictional Legends"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4 flex flex-col justify-end">
                        <span className="text-[11px] font-bold text-blue-300 tracking-wide">{FICTIONAL_MUSEUM_LEGENDS.length} Museum Pioneers</span>
                        <span className="text-xl font-black text-white uppercase">Hall of Legends</span>
                        <span className="text-[11px] text-gray-300 mt-0.5">Fictional directors, drum majors &amp; captains</span>
                    </div>
                </button>

                <button
                    onClick={() => setView('DONORS')}
                    className="group relative rounded-xl overflow-hidden border-2 border-emerald-500/70 hover:border-emerald-300 h-52 text-left transition-all shadow-xl cursor-pointer bg-slate-950"
                >
                    <img
                        src={campusQuadArt}
                        alt="Donor Wall"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4 flex flex-col justify-end">
                        <span className="text-[11px] font-bold text-emerald-300 tracking-wide">Scholarship &amp; Horns</span>
                        <span className="text-xl font-black text-white uppercase">Alumni Donors</span>
                        <span className="text-[11px] text-gray-300 mt-0.5">Rally chapters &amp; collect program grants</span>
                    </div>
                </button>

                <button
                    onClick={() => setView('UNLOCKS')}
                    className="group relative rounded-xl overflow-hidden border-2 border-purple-500/70 hover:border-purple-300 h-52 text-left transition-all shadow-xl cursor-pointer bg-slate-950"
                >
                    <img
                        src={drumlineCloseupArt}
                        alt="Legacy Honors"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        style={{ imageRendering: 'pixelated' }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-transparent p-4 flex flex-col justify-end">
                        <span className="text-[11px] font-bold text-purple-300 tracking-wide">Silver &amp; Gold</span>
                        <span className="text-xl font-black text-white uppercase">Legacy Honors</span>
                        <span className="text-[11px] text-gray-300 mt-0.5">Championship milestones &amp; rare gear</span>
                    </div>
                </button>
            </div>

            {/* Cultural Pillars Strip */}
            <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-black/40 p-3.5 rounded border border-amber-500/30">
                    <div className="text-amber-400 font-black uppercase mb-1">Band Service Orders</div>
                    <p className="text-gray-300 leading-relaxed">Collegiate band brotherhoods &amp; sisterhoods preserve instrument care, study halls, and mentorship across generations.</p>
                </div>
                <div className="bg-black/40 p-3.5 rounded border border-emerald-500/30">
                    <div className="text-emerald-400 font-black uppercase mb-1">Yard Step &amp; Cadence Culture</div>
                    <p className="text-gray-300 leading-relaxed">Yard step shows, strolling rituals, and call-and-response chants share rhythmic roots with HBCU percussion books.</p>
                </div>
                <div className="bg-black/40 p-3.5 rounded border border-blue-500/30">
                    <div className="text-blue-400 font-black uppercase mb-1">Music as a Freedom Engine</div>
                    <p className="text-gray-300 leading-relaxed">From 1874 touring jubilee ensembles to today&rsquo;s 200-horn halftimes, HBCU yards turned student passion into cultural pride.</p>
                </div>
            </div>
        </div>
    );

    const renderSection = () => {
        if (view === 'EXHIBITS') {
            return (
                <div className="space-y-6 h-full overflow-y-auto pr-1">
                    {/* Curated 16-Bit Pixel Artwork Gallery */}
                    <div>
                        <h2 className="text-2xl font-black text-amber-400 mb-1 uppercase">16-Bit HBCU Museum Collection</h2>
                        <p className="text-xs text-gray-400 mb-4">Click any retro pixel canvas to inspect archival details and historical notes.</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {ARTWORK_GALLERY.map(work => (
                                <button
                                    key={work.id}
                                    type="button"
                                    onClick={() => { setActiveArtwork(work); soundManager.playClick(); }}
                                    className="group relative rounded-xl overflow-hidden border-2 border-amber-500/40 hover:border-amber-300 bg-slate-900 text-left shadow-xl transition-all cursor-pointer"
                                >
                                    <div className="h-44 overflow-hidden bg-black">
                                        <img
                                            src={work.image}
                                            alt={work.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            style={{ imageRendering: 'pixelated' }}
                                        />
                                    </div>
                                    <div className="p-3 bg-gradient-to-b from-slate-900 to-black border-t border-amber-500/20">
                                        <div className="text-[10px] font-bold text-amber-400 tracking-wide">{work.era}</div>
                                        <div className="text-sm font-black text-white mt-0.5">{work.title}</div>
                                        <div className="text-[11px] text-gray-400 mt-1 line-clamp-2">{work.caption}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Black Excellence Narrative Exhibits */}
                    <div>
                        <h3 className="text-xl font-black text-white mb-3 border-b border-amber-500/40 pb-2 uppercase">
                            Black Excellence &amp; Cultural Pillars
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {BLACK_EXCELLENCE_EXHIBITS.map(ex => (
                                <div key={ex.id} className="bg-slate-900/90 border border-slate-700 rounded-xl overflow-hidden flex flex-col sm:flex-row">
                                    <img
                                        src={ex.image}
                                        alt={ex.title}
                                        className="w-full sm:w-44 h-40 sm:h-auto object-cover shrink-0 bg-black"
                                        style={{ imageRendering: 'pixelated' }}
                                    />
                                    <div className="p-4 flex flex-col justify-between">
                                        <div>
                                            <div className="text-[10px] font-bold text-amber-400 tracking-wider">{ex.subtitle}</div>
                                            <h4 className="text-base font-black text-white mt-0.5">{ex.title}</h4>
                                            <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">{ex.summary}</p>
                                        </div>
                                        <ul className="mt-3 pt-2 border-t border-slate-800 space-y-1 text-[10px] text-amber-200/90">
                                            {ex.keyFacts.map((fact, i) => (
                                                <li key={i}>• {fact}</li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Interactive HBCU Timeline */}
                    <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-5">
                        <h3 className="text-lg font-black text-yellow-400 uppercase mb-3">Milestones of Marching &amp; Black Excellence</h3>
                        <div className="space-y-2.5">
                            {HBCU_HERITAGE_TIMELINE.map(item => (
                                <div key={item.year} className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start bg-black/40 p-3 rounded-lg border border-amber-500/30">
                                    <div className="text-sm font-black text-amber-300 min-w-[92px] tabular-nums">{item.year}</div>
                                    <div>
                                        <div className="text-sm font-black text-white">{item.title}</div>
                                        <div className="text-[11px] text-amber-200/80 font-bold">{item.institution}</div>
                                        <p className="text-xs text-gray-300 mt-1">{item.detail}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            );
        }

        if (view === 'LEGENDS') {
            return (
                <div className="bg-slate-900/90 p-6 border-2 border-blue-500/70 rounded-xl h-full overflow-y-auto space-y-4">
                    <div className="border-b border-blue-700 pb-3">
                        <h2 className="text-2xl font-black text-blue-300 uppercase">Hall of Fictional Legends &amp; Pioneers</h2>
                        <p className="text-xs text-gray-300 mt-0.5">Original storybook directors, arrangers, drum majors, and auxiliary founders of the league.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {FICTIONAL_MUSEUM_LEGENDS.map(legend => (
                            <div key={legend.id} className="relative rounded-xl overflow-hidden border border-blue-500/50 min-h-[210px] flex items-end bg-slate-950">
                                <img
                                    src={legend.art}
                                    alt={legend.name}
                                    className="absolute inset-0 w-full h-full object-cover"
                                    style={{ imageRendering: 'pixelated' }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-950/35"></div>
                                <div className="relative z-10 p-4 w-full">
                                    <div className="text-[10px] font-bold text-amber-300 tracking-wide">
                                        {legend.era} · {legend.institution}
                                    </div>
                                    <div className="text-lg font-black text-white">{legend.name}</div>
                                    <div className="text-xs font-bold text-blue-300 mb-1.5">{legend.title}</div>
                                    <p className="text-xs text-gray-200 leading-relaxed">{legend.impact}</p>
                                    <p className="text-[11px] italic text-amber-200/90 mt-2 pt-1.5 border-t border-white/10">
                                        &ldquo;{legend.signatureQuote}&rdquo;
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        if (view === 'DONORS') {
            return (
                <div className="bg-slate-900/90 p-6 border-2 border-emerald-500/70 rounded-xl h-full overflow-y-auto space-y-5">
                    <h2 className="text-2xl font-black text-emerald-300 border-b border-emerald-700 pb-2 uppercase">Alumni Endowment &amp; Booster Wall</h2>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between p-3 bg-black/50 rounded border border-emerald-500/30">
                            <span>National Alumni Booster Chapter</span>
                            <span className="text-emerald-400 font-bold tabular-nums">$5,000 Scholarship Fund</span>
                        </div>
                        <div className="flex justify-between p-3 bg-black/50 rounded border border-emerald-500/30">
                            <span>Dr. Holloway Memorial Brass Guild</span>
                            <span className="text-emerald-400 font-bold tabular-nums">$1,850 Horn Repair Grant</span>
                        </div>
                        <div className="flex justify-between p-3 bg-black/50 rounded border border-emerald-500/30">
                            <span>Class of &rsquo;99 Section Captains Circle</span>
                            <span className="text-emerald-400 font-bold tabular-nums">$950 Uniform Endowment</span>
                        </div>
                    </div>
                    <div className="bg-black/60 p-6 text-center border-2 border-emerald-500 rounded-xl">
                        <h3 className="text-xl font-black text-emerald-400 mb-2">RALLY ALUMNI SCHOLARSHIP DRIVE</h3>
                        <p className="text-xs text-gray-300 mb-4">Higher Fan Reputation boosts alumni generosity for tour buses, shiny lacquered sousaphones &amp; scholarships.</p>
                        {donationMsg && <p className="text-yellow-300 mb-4 text-sm font-bold">{donationMsg}</p>}
                        <Button onClick={handleSolicitDonation} className="bg-emerald-600 hover:bg-emerald-500 text-white font-black">START ALUMNI DRIVE</Button>
                    </div>
                </div>
            );
        }

        if (view === 'UNLOCKS') {
            return (
                <div className="bg-slate-900/90 p-6 border-2 border-purple-500/70 rounded-xl h-full overflow-y-auto">
                    <h2 className="text-2xl font-black text-purple-300 mb-4 border-b border-purple-700 pb-2 uppercase">Legacy Milestones &amp; Honors</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-black/50 p-4 border border-purple-500/50 rounded-xl flex items-center gap-4">
                            <div className="text-4xl">🎺</div>
                            <div>
                                <div className="font-black text-white">24K Satin-Gold Trumpet Line</div>
                                <div className="text-xs text-amber-300">Unlock: Win National Battle of the Bands</div>
                            </div>
                        </div>
                        <div className="bg-black/50 p-4 border border-purple-500/50 rounded-xl flex items-center gap-4">
                            <div className="text-4xl">🏟️</div>
                            <div>
                                <div className="font-black text-white">Historic Bayou Crown Classic</div>
                                <div className="text-xs text-amber-300">Unlock: Reach 5,000+ Band Fans</div>
                            </div>
                        </div>
                        <div className="bg-black/50 p-4 border border-amber-500/50 rounded-xl flex items-center gap-4">
                            <div className="text-4xl">🥁</div>
                            <div>
                                <div className="font-black text-white">Grand Golden Baton Banner</div>
                                <div className="text-xs text-emerald-400">Status: Active Heritage Tradition</div>
                            </div>
                        </div>
                        <div className="bg-black/50 p-4 border border-amber-500/50 rounded-xl flex items-center gap-4">
                            <div className="text-4xl">👑</div>
                            <div>
                                <div className="font-black text-white">Mace &amp; Cape Golden Regalia</div>
                                <div className="text-xs text-emerald-400">Honoring Fictional Pioneer Drum Majors</div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        return renderHome();
    };

    return (
        <div className="h-full bg-slate-950 text-white p-6 sm:p-8 flex flex-col font-mono overflow-hidden relative">
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 border-b-4 border-yellow-500 pb-3 gap-2 shrink-0">
                <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                        Black Excellence · Fictional Heritage Museum
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-black text-yellow-400 italic uppercase">
                        HBCU Heritage &amp; Alumni Museum
                    </h1>
                    <p className="text-xs sm:text-sm text-blue-200">
                        Preserving the legacy of {gameState.identity.schoolName} &amp; original pixel archives
                    </p>
                </div>
                <div className="text-left sm:text-right bg-slate-900 border border-emerald-500/50 px-4 py-2 rounded-lg shrink-0">
                    <div className="text-[10px] text-gray-400 uppercase font-bold">Total Alumni Support</div>
                    <div className="text-2xl font-black text-emerald-400 tabular-nums">${(gameState.alumniDonations || 0).toLocaleString()}</div>
                </div>
            </header>

            <div className="flex-grow min-h-0 flex flex-col">
                {view !== 'HOME' && (
                    <div className="flex flex-wrap items-center gap-2 mb-3 shrink-0">
                        <button
                            onClick={() => { setView('HOME'); setDonationMsg(""); }}
                            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap"
                        >
                            &larr; Museum Lobby
                        </button>
                        {(['EXHIBITS', 'LEGENDS', 'DONORS', 'UNLOCKS'] as const).map(tab => (
                            <button
                                key={tab}
                                onClick={() => setView(tab)}
                                className={`px-3 py-1 rounded text-xs font-black uppercase cursor-pointer border whitespace-nowrap ${
                                    view === tab ? 'bg-amber-400 text-black border-white' : 'bg-slate-900 text-gray-300 border-slate-700 hover:border-amber-400'
                                }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                )}
                <div className="flex-grow min-h-0">
                    {renderSection()}
                </div>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-800 flex justify-between items-center shrink-0">
                <span className="text-[11px] text-gray-400 hidden sm:inline">
                    Celebrating original 16-bit band pioneers, educators &amp; student scholars across the league.
                </span>
                <Button onClick={onBack} variant="secondary">EXIT HERITAGE MUSEUM</Button>
            </div>

            {/* Artwork Inspection Lightbox */}
            {activeArtwork && (
                <div className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8" onClick={() => setActiveArtwork(null)}>
                    <div className="bg-slate-950 border-4 border-amber-400 rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="relative max-h-[60vh] overflow-hidden bg-black">
                            <img
                                src={activeArtwork.image}
                                alt={activeArtwork.title}
                                className="w-full h-full max-h-[60vh] object-contain mx-auto"
                                style={{ imageRendering: 'pixelated' }}
                            />
                            <button
                                onClick={() => setActiveArtwork(null)}
                                className="absolute top-3 right-3 bg-black/80 hover:bg-red-600 text-white w-9 h-9 rounded-full font-black border border-white/30 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="p-5 bg-slate-950 border-t border-amber-500/40">
                            <div className="text-xs font-bold text-amber-400 tracking-wide">{activeArtwork.era}</div>
                            <h3 className="text-2xl font-black text-white mt-0.5">{activeArtwork.title}</h3>
                            <p className="text-sm text-gray-300 mt-1.5 leading-relaxed">{activeArtwork.historicSignificance || activeArtwork.caption}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
