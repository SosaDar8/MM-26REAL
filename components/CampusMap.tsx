import React, { useState } from 'react';
import { CampusLocation, CampusLocationId, CareerState, School } from '../types';
import { SCHOOLS_DATA } from '../constants';
import { getCampusLocationsForSchool, advanceCareerTime, CAMPUS_JOBS, DATE_SCENARIOS, DateScenario } from '../services/campusMapData';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { AcademicCutsceneModal } from './AcademicCutsceneModal';

interface CampusMapProps {
    careerState: CareerState;
    schoolData?: School;
    onTravel: (locationId: CampusLocationId) => void;
    onPerformActivity?: (activityType: string, cost: { energy: number; wallet?: number; timeHours: number; rewardDesc: string }) => void;
    onStartDate?: (scenario: DateScenario) => void;
    onOpenGreekLife?: () => void;
    onStartEvent?: (eventId?: string) => void;
    onBack: () => void;
}

export const CampusMap: React.FC<CampusMapProps> = ({ 
    careerState, 
    schoolData, 
    onTravel, 
    onPerformActivity, 
    onStartDate,
    onOpenGreekLife,
    onStartEvent,
    onBack 
}) => {
    const school = SCHOOLS_DATA.find(s => s.id === careerState.schoolId) || schoolData || SCHOOLS_DATA[0];
    const locations = getCampusLocationsForSchool(careerState.schoolId, school);
    const [selectedLocation, setSelectedLocation] = useState<CampusLocation | null>(
        locations.find(l => l.id === careerState.currentLocation) || locations[0]
    );
    const [filterCategory, setFilterCategory] = useState<'ALL' | 'BAND' | 'ACADEMIC' | 'WORK' | 'SOCIAL' | 'ROMANCE' | 'REST'>('ALL');
    const [academicCutscene, setAcademicCutscene] = useState<'CLASS' | 'STUDY' | null>(null);
    const [mapNotice, setMapNotice] = useState<string | null>(null);

    const showNotice = (msg: string) => {
        setMapNotice(msg);
        setTimeout(() => setMapNotice(prev => (prev === msg ? null : prev)), 3500);
    };

    const currentTime = careerState.timeOfDay || {
        hour: 7,
        minute: 30,
        dayOfWeek: 'MON',
        dayNumber: 1,
        period: 'EARLY_REHEARSAL'
    };

    // Format 12-hour clock
    const displayHour = currentTime.hour % 12 === 0 ? 12 : currentTime.hour % 12;
    const ampm = currentTime.hour >= 12 ? 'PM' : 'AM';
    const displayMinute = currentTime.minute < 10 ? `0${currentTime.minute}` : currentTime.minute;
    const timeString = `${displayHour}:${displayMinute} ${ampm}`;

    // Day/Night sky ambient gradient
    const isNight = currentTime.hour < 6 || currentTime.hour >= 20;
    const isSunset = currentTime.hour >= 17 && currentTime.hour < 20;
    const mapSkyTheme = isNight 
        ? 'bg-slate-950 text-white' 
        : isSunset 
            ? 'bg-gradient-to-b from-indigo-900 via-amber-900 to-slate-900 text-white' 
            : 'bg-gradient-to-b from-sky-800 via-slate-900 to-emerald-950 text-white';

    const filteredLocations = filterCategory === 'ALL' 
        ? locations 
        : locations.filter(l => l.category === filterCategory);

    const handleSelectLocation = (loc: CampusLocation) => {
        setSelectedLocation(loc);
        soundManager.playClick();
    };

    const handleTravelToSelected = () => {
        if (!selectedLocation) return;
        if (selectedLocation.id === careerState.currentLocation) return;
        if (careerState.energy < 5) {
            showNotice("Too exhausted to walk! Grab a quick snack or rest.");
            return;
        }
        onTravel(selectedLocation.id);
        soundManager.playSuccess();
    };

    // Quick Activity triggers
    const handleDoActivity = (type: string, energyCost: number, timeHours: number, walletCost: number = 0, desc: string = '') => {
        if (careerState.energy < energyCost) {
            showNotice("Not enough energy for this activity!");
            return;
        }
        if (walletCost > 0 && careerState.wallet < walletCost) {
            showNotice("Not enough cash in student wallet!");
            return;
        }
        if (onPerformActivity) {
            onPerformActivity(type, { energy: energyCost, wallet: walletCost, timeHours, rewardDesc: desc });
            soundManager.playSuccess();
        }
    };

    // Dates available at this location
    const availableDatesAtLoc = DATE_SCENARIOS.filter(d => d.locationId === selectedLocation?.id);

    return (
        <div className={`w-full h-full ${mapSkyTheme} flex flex-col font-sans overflow-hidden select-none relative`}>
            {mapNotice && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-red-950/95 border-2 border-red-400 text-red-100 px-4 py-2 rounded-lg text-xs font-bold shadow-2xl">
                    {mapNotice}
                </div>
            )}
            {/* TOP TIME & RESPONSIBILITY STATUS BAR */}
            <header className="bg-slate-900/90 backdrop-blur-md px-6 py-3 border-b-2 border-yellow-500/60 shadow-xl flex flex-wrap items-center justify-between z-30 gap-4">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                            <span className="text-xl">🗺️</span>
                            <span className="text-sm font-black tracking-widest text-yellow-400 uppercase">{school.name} CAMPUS MAP</span>
                        </div>
                        <span className="text-[10px] text-gray-300 font-mono">Free-Roam & Campus Life</span>
                    </div>

                    {/* Active Time Display Widget */}
                    <div className="bg-black/60 px-4 py-1.5 rounded-xl border border-yellow-500/40 flex items-center gap-3">
                        <span className="text-xl">{isNight ? '🌙' : isSunset ? '🌅' : '☀️'}</span>
                        <div>
                            <div className="text-xs font-mono font-black text-yellow-300 flex items-center gap-2">
                                <span>{currentTime.dayOfWeek} (DAY {currentTime.dayNumber})</span>
                                <span>&bull;</span>
                                <span className="text-white bg-slate-800 px-1.5 py-0.5 rounded">{timeString}</span>
                            </div>
                            <div className="text-[9px] uppercase font-bold text-gray-400">
                                Period: <span className="text-emerald-400">{currentTime.period.replace('_', ' ')}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Player Responsibilities & Stats Preview */}
                <div className="flex items-center gap-4">
                    {/* Energy */}
                    <div className="bg-black/40 px-3 py-1 rounded-lg border border-gray-700 flex items-center gap-2">
                        <span className="text-xs">⚡</span>
                        <div>
                            <div className="text-[9px] text-gray-400 font-bold">ENERGY</div>
                            <div className="text-xs font-mono font-bold text-yellow-400">{careerState.energy}%</div>
                        </div>
                    </div>

                    {/* Academics GPA */}
                    <div className="bg-black/40 px-3 py-1 rounded-lg border border-gray-700 flex items-center gap-2">
                        <span className="text-xs">🎓</span>
                        <div>
                            <div className="text-[9px] text-gray-400 font-bold">GPA</div>
                            <div className="text-xs font-mono font-bold text-blue-400">{(careerState.academics / 25).toFixed(2)}</div>
                        </div>
                    </div>

                    {/* Student Cash */}
                    <div className="bg-black/40 px-3 py-1 rounded-lg border border-gray-700 flex items-center gap-2">
                        <span className="text-xs">💵</span>
                        <div>
                            <div className="text-[9px] text-gray-400 font-bold">WALLET</div>
                            <div className="text-xs font-mono font-bold text-green-400">${careerState.wallet}</div>
                        </div>
                    </div>

                    <Button onClick={onBack} variant="secondary" className="!py-1.5 !px-4 !text-xs !bg-slate-800 hover:!bg-slate-700 !border-gray-500">
                        RETURN TO DORM
                    </Button>
                </div>
            </header>

            {/* MAIN CONTENT: MAP + SIDEBAR DETAILS */}
            <div className="flex-1 flex overflow-hidden relative">
                
                {/* INTERACTIVE CAMPUS MAP CANVAS */}
                <div className="flex-1 relative bg-emerald-950 overflow-hidden flex items-center justify-center p-6">
                    {/* Campus Grid Aesthetic & Walkways */}
                    <div className="absolute inset-0 bg-[#14532d] opacity-90"></div>
                    <div className="absolute inset-0 bg-[radial-gradient(#166534_2px,transparent_2px)] [background-size:32px_32px] opacity-40 pointer-events-none"></div>

                    {/* Campus Central Walkway Crossings */}
                    <div className="absolute top-1/2 left-0 w-full h-14 bg-stone-400/30 border-y-2 border-stone-300/40 pointer-events-none"></div>
                    <div className="absolute top-0 left-1/2 h-full w-14 bg-stone-400/30 border-x-2 border-stone-300/40 pointer-events-none"></div>
                    
                    {/* Diagonal brick path */}
                    <div className="absolute w-[120%] h-8 bg-amber-900/20 rotate-45 transform pointer-events-none"></div>
                    <div className="absolute w-[120%] h-8 bg-amber-900/20 -rotate-45 transform pointer-events-none"></div>

                    {/* Filter Pills overlay on map */}
                    <div className="absolute top-4 left-4 z-20 flex flex-wrap gap-1.5 bg-slate-950/80 backdrop-blur-md p-2 rounded-xl border border-yellow-500/40">
                        {(['ALL', 'BAND', 'ACADEMIC', 'WORK', 'ROMANCE', 'SOCIAL', 'REST'] as const).map(cat => (
                            <button
                                key={cat}
                                onClick={() => setFilterCategory(cat)}
                                className={`text-[10px] font-black px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                                    filterCategory === cat 
                                        ? 'bg-yellow-500 text-black shadow-md' 
                                        : 'bg-slate-800 text-gray-300 hover:bg-slate-700'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* MAP BUILDINGS & NODES */}
                    <div className="relative w-full max-w-4xl h-[520px] rounded-2xl border-4 border-slate-900/80 bg-slate-900/30 shadow-2xl backdrop-blur-xs">
                        {filteredLocations.map((loc) => {
                            const isCurrent = careerState.currentLocation === loc.id;
                            const isSelected = selectedLocation?.id === loc.id;

                            return (
                                <button
                                    key={loc.id}
                                    onClick={() => handleSelectLocation(loc)}
                                    className={`absolute flex flex-col items-center justify-center transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 cursor-pointer
                                        ${isSelected ? 'scale-125 z-30' : 'hover:scale-110 z-10'}
                                    `}
                                    style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
                                >
                                    {/* Building Icon Marker */}
                                    <div className={`w-14 h-14 rounded-2xl border-4 flex items-center justify-center text-3xl shadow-2xl transition-all ${loc.color} ${
                                        isSelected 
                                            ? 'border-yellow-300 shadow-[0_0_25px_rgba(234,179,8,0.8)] scale-105' 
                                            : isCurrent 
                                                ? 'border-green-400 animate-pulse' 
                                                : 'border-slate-900'
                                    }`}>
                                        {loc.icon}
                                    </div>

                                    {/* Building Name Tag */}
                                    <div className={`mt-1.5 px-2 py-0.5 text-[10px] font-black uppercase rounded border shadow-md whitespace-nowrap ${
                                        isSelected 
                                            ? 'bg-yellow-400 text-black border-white' 
                                            : isCurrent 
                                                ? 'bg-green-600 text-white border-green-300' 
                                                : 'bg-black/80 text-gray-200 border-gray-700'
                                    }`}>
                                        {loc.name}
                                    </div>

                                    {/* Current Player Pin */}
                                    {isCurrent && (
                                        <div className="absolute -top-6 bg-green-500 text-black px-1.5 py-0.5 rounded text-[8px] font-black animate-bounce shadow">
                                            YOU ARE HERE
                                        </div>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* RIGHT SIDEBAR: SELECTED LOCATION DETAILS & ACTIVITIES */}
                <div className="w-96 bg-slate-900 border-l-2 border-yellow-500/50 p-6 flex flex-col justify-between overflow-y-auto z-20 shadow-2xl custom-scrollbar">
                    {selectedLocation ? (
                        <div className="space-y-5">
                            {/* Location Header */}
                            <div className="border-b border-gray-700 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className={`w-12 h-12 rounded-xl ${selectedLocation.color} flex items-center justify-center text-3xl border-2 border-white shadow`}>
                                        {selectedLocation.icon}
                                    </div>
                                    <div>
                                        <span className="text-[9px] font-black font-mono text-yellow-400 uppercase tracking-widest px-2 py-0.5 rounded bg-black/40 border border-yellow-500/30">
                                            {selectedLocation.category || 'CAMPUS'}
                                        </span>
                                        <h3 className="text-base font-black text-white mt-1">{selectedLocation.name}</h3>
                                        <p className="text-[11px] text-gray-400">{selectedLocation.buildingName}</p>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-300 mt-3 leading-relaxed bg-black/30 p-2.5 rounded-lg border border-gray-800">
                                    {selectedLocation.description}
                                </p>
                            </div>

                            {/* Travel Status Button */}
                            {careerState.currentLocation !== selectedLocation.id ? (
                                <button
                                    onClick={handleTravelToSelected}
                                    className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black text-xs py-2.5 rounded-xl shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
                                >
                                    <span>🚶 WALK HERE (-5 ENERGY)</span>
                                </button>
                            ) : (
                                <div className="bg-green-950/80 border border-green-500/50 text-green-300 text-xs font-bold text-center py-2 rounded-xl">
                                    📍 CURRENTLY AT THIS LOCATION
                                </div>
                            )}

                            {/* DATES & ROMANCE OPTIONS AT THIS LOCATION */}
                            {availableDatesAtLoc.length > 0 && (
                                <div className="space-y-2 pt-2 border-t border-gray-800">
                                    <h4 className="text-xs font-black text-pink-400 uppercase tracking-wider flex items-center gap-1.5">
                                        <span>💖</span> <span>DATES & HANGOUTS</span>
                                    </h4>
                                    {availableDatesAtLoc.map(date => (
                                        <div key={date.id} className="bg-pink-950/40 border border-pink-500/40 rounded-xl p-3 flex flex-col gap-2">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <div className="text-xs font-bold text-pink-200">{date.title}</div>
                                                    <div className="text-[10px] text-gray-400">With {date.characterName} ({date.characterRole})</div>
                                                </div>
                                                <span className="text-[10px] font-mono font-bold text-yellow-400 bg-black/40 px-1.5 py-0.5 rounded">
                                                    -${date.walletCost}
                                                </span>
                                            </div>
                                            <p className="text-[10px] text-gray-300 italic">{date.description}</p>
                                            <button
                                                onClick={() => onStartDate && onStartDate(date)}
                                                className="w-full bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white font-black text-xs py-1.5 rounded-lg shadow cursor-pointer transition-all"
                                            >
                                                START DATE / HANGOUT &rarr;
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* LOCATION ACTIVITIES */}
                            <div className="space-y-2 pt-2 border-t border-gray-800">
                                <h4 className="text-xs font-black text-yellow-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <span>⚡</span> <span>AVAILABLE ACTIONS</span>
                                </h4>

                                {/* Dynamic action buttons based on location */}
                                {selectedLocation.id.startsWith('JOB_') ? (
                                    <div className="space-y-2">
                                        <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700">
                                            <div className="text-xs font-bold text-white flex justify-between">
                                                <span>Work Part-Time Shift</span>
                                                <span className="text-green-400 font-mono">+$50 - $76</span>
                                            </div>
                                            <p className="text-[10px] text-gray-400 mt-1">2-Hour Shift. Earn student income and build work experience.</p>
                                            <button
                                                onClick={() => handleDoActivity('WORK_SHIFT', 20, 2, 0, 'Completed part-time job shift!')}
                                                className="w-full mt-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                            >
                                                CLOCK IN (2 HOURS)
                                            </button>
                                        </div>
                                    </div>
                                ) : selectedLocation.id === 'LIBRARY' || selectedLocation.category === 'ACADEMIC' ? (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700 space-y-3">
                                        <div className="text-xs font-bold text-white flex justify-between">
                                            <span>Campus Academics & Study Hall</span>
                                            <span className="text-blue-400 font-mono">+GPA & Eligibility</span>
                                        </div>
                                        <p className="text-[10px] text-gray-400">Choose between reviewing in the library study hall or attending your professor's lecture.</p>
                                        <div className="flex flex-col gap-2">
                                            <button
                                                onClick={() => {
                                                    if (careerState.energy < 15) { showNotice("Too exhausted to study! Recharge energy first."); return; }
                                                    setAcademicCutscene('STUDY');
                                                }}
                                                className="w-full bg-blue-600 hover:bg-blue-500 text-white text-xs font-black py-2 rounded-lg cursor-pointer transition-all shadow flex items-center justify-center gap-1.5"
                                            >
                                                <span>📖</span> <span>STUDY SESSION (INTERACTIVE CUTSCENE)</span>
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if (careerState.energy < 15) { showNotice("Too exhausted for class! Recharge energy first."); return; }
                                                    setAcademicCutscene('CLASS');
                                                }}
                                                className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black text-xs font-black py-2 rounded-lg cursor-pointer transition-all shadow flex items-center justify-center gap-1.5"
                                            >
                                                <span>🏫</span> <span>ATTEND CLASS & LECTURE (INTERACTIVE)</span>
                                            </button>
                                        </div>
                                    </div>
                                ) : selectedLocation.id === 'BAND_HALL' || selectedLocation.id === 'FIELD' ? (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700 space-y-2">
                                        <div className="text-xs font-bold text-white flex justify-between">
                                            <span>Full Band Rehearsal Reps</span>
                                            <span className="text-yellow-400 font-mono">+Skill & Hype</span>
                                        </div>
                                        <p className="text-[10px] text-gray-400">March drill sets, run stand tunes, and impress the Band Director.</p>
                                        <button
                                            onClick={() => handleDoActivity('REHEARSAL', 25, 2, 0, 'Rehearsal completed with high precision!')}
                                            className="w-full bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                        >
                                            PRACTICE BLOCK (2 HOURS)
                                        </button>
                                    </div>
                                ) : selectedLocation.id === 'DINING' ? (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700 space-y-2">
                                        <div className="text-xs font-bold text-white flex justify-between">
                                            <span>Meal Plan Lunch Combo</span>
                                            <span className="text-green-400 font-mono">+30% Energy</span>
                                        </div>
                                        <p className="text-[10px] text-gray-400">Eat hot food with section mates to restore stamina.</p>
                                        <button
                                            onClick={() => handleDoActivity('EAT_MEAL', -30, 1, 8, 'Enjoyed a hearty meal at the dining hall!')}
                                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                        >
                                            EAT MEAL ($8 &bull; 1 HOUR)
                                        </button>
                                    </div>
                                ) : selectedLocation.id === 'DORM' ? (
                                    <div className="space-y-2">
                                        <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700">
                                            <div className="text-xs font-bold text-white flex justify-between">
                                                <span>Quick Power Nap</span>
                                                <span className="text-yellow-400 font-mono">+25% Energy</span>
                                            </div>
                                            <button
                                                onClick={() => handleDoActivity('POWER_NAP', -25, 1, 0, 'Power nap refreshed your energy!')}
                                                className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                            >
                                                NAP (1 HOUR)
                                            </button>
                                        </div>
                                        <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700">
                                            <div className="text-xs font-bold text-white flex justify-between">
                                                <span>Full Night Sleep</span>
                                                <span className="text-emerald-400 font-mono">100% Energy</span>
                                            </div>
                                            <button
                                                onClick={() => handleDoActivity('FULL_SLEEP', -100, 8, 0, 'Woke up fully rested for the new day!')}
                                                className="w-full mt-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                            >
                                                SLEEP UNTIL MORNING (8 HOURS)
                                            </button>
                                        </div>
                                    </div>
                                ) : selectedLocation.id === 'GREEK_ROW' || selectedLocation.id === 'FRAT_HOUSE' ? (
                                    <div className="bg-purple-950/80 p-3.5 rounded-xl border border-purple-500/60 space-y-2.5">
                                        <div className="text-xs font-bold text-purple-200 flex justify-between items-center">
                                            <span>🏛️ Fraternity Row & Stroll Yard</span>
                                            <span className="text-yellow-400 font-mono text-[10px]">{careerState.pledgeStage === 'CROSSED' ? 'CROSSED BROTHER' : 'RUSH OPEN'}</span>
                                        </div>
                                        <p className="text-[10px] text-gray-300">
                                            Visit the fraternity houses, rush a house, participate in pledging, and learn how to stroll and step with precision!
                                        </p>
                                        <button
                                            onClick={() => onOpenGreekLife && onOpenGreekLife()}
                                            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-black py-2.5 rounded-lg cursor-pointer transition-all shadow-md flex items-center justify-center gap-2"
                                        >
                                            <span>{careerState.pledgeStage === 'CROSSED' ? 'PRACTICE FRATERNITY STROLLS ➔' : 'VISIT FRAT HOUSES & PLEDGE ➔'}</span>
                                        </button>
                                    </div>
                                ) : selectedLocation.id === 'STADIUM' ? (
                                    <div className="bg-amber-950/80 p-3.5 rounded-xl border border-yellow-500/60 space-y-2.5">
                                        <div className="text-xs font-bold text-yellow-300 flex justify-between items-center">
                                            <span>🏈 Varsity Gameday Stadium</span>
                                            <span className="text-emerald-400 font-mono text-[10px]">GAME READY</span>
                                        </div>
                                        <p className="text-[10px] text-gray-300">
                                            Suit up with the marching band, board the travel bus, perform at halftime, and battle the rival band in the stands!
                                        </p>
                                        <button
                                            onClick={() => onStartEvent && onStartEvent('game-1')}
                                            className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-black text-xs font-black py-2.5 rounded-lg cursor-pointer transition-all shadow-md flex items-center justify-center gap-2"
                                        >
                                            <span>ATTEND FOOTBALL GAME & BATTLE ➔</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-gray-700">
                                        <div className="text-xs font-bold text-white flex justify-between">
                                            <span>Campus Walk & Hangout</span>
                                            <span className="text-yellow-400 font-mono">+Chemistry</span>
                                        </div>
                                        <button
                                            onClick={() => handleDoActivity('CAMPUS_WALK', 10, 1, 0, 'Chilled on campus and met other band members!')}
                                            className="w-full mt-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold py-1.5 rounded-lg cursor-pointer transition-all"
                                        >
                                            HANG OUT (1 HOUR)
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="text-center text-gray-400 my-auto">
                            Select a location on the campus map to view details and activities.
                        </div>
                    )}
                </div>
            </div>

            {/* Interactive Academic Cutscene (Study / Class) */}
            <AcademicCutsceneModal
                isOpen={Boolean(academicCutscene)}
                type={academicCutscene || 'STUDY'}
                career={careerState}
                schoolName={school?.name || 'University'}
                onComplete={(updates) => {
                    setAcademicCutscene(null);
                    if (onPerformActivity) {
                        onPerformActivity(academicCutscene === 'CLASS' ? 'ATTEND_CLASS' : 'STUDY_SESSION', {
                            energy: updates.energyCost,
                            timeHours: updates.timeSpentHours || 2,
                            rewardDesc: updates.summary
                        });
                    }
                }}
                onClose={() => setAcademicCutscene(null)}
            />
        </div>
    );
};
