import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { GameState, GamePhase, InstrumentType } from '../types';
import { db, auth } from '../firebase';
import { collection, getDocs, doc, getDoc, query, orderBy, limit } from 'firebase/firestore';
import { BandMemberVisual } from './BandMemberVisual';
import { getRandomAppearance } from '../constants';
import { SizzlBrickAvatar } from './SizzlBrickAvatar';
import { SizzlBrickBadge } from './SizzlBrickBadge';

interface CommunityHubProps {
    gameState: GameState;
    setGameState: (state: GameState) => void;
    setPhase: (phase: GamePhase) => void;
}

const FEATURED_COMMUNITY_BANDS = [
    {
        id: 'comm_band_1',
        bandName: 'Sonic Legion All-Stars',
        directorName: 'Director Vance',
        reputation: 9800,
        fans: 154000,
        style: 'SHOW',
        bandData: JSON.stringify({
            identity: { schoolName: 'Sonic University', primaryColor: '#ef4444', secondaryColor: '#fbbf24' },
            members: Array(10).fill(null).map(() => ({ appearance: getRandomAppearance() }))
        })
    },
    {
        id: 'comm_band_2',
        bandName: 'Brass Hurricane Legacy',
        directorName: 'Maestro Beats',
        reputation: 9500,
        fans: 132000,
        style: 'SHOW',
        bandData: JSON.stringify({
            identity: { schoolName: 'Bayou Crest University', primaryColor: '#eab308', secondaryColor: '#000000' },
            members: Array(10).fill(null).map(() => ({ appearance: getRandomAppearance() }))
        })
    },
    {
        id: 'comm_band_3',
        bandName: 'Marching 120 Alumni',
        directorName: 'Dr. Highstep',
        reputation: 9200,
        fans: 118000,
        style: 'SHOW',
        bandData: JSON.stringify({
            identity: { schoolName: 'Suncoast A&M Alumni', primaryColor: '#f97316', secondaryColor: '#22c55e' },
            members: Array(10).fill(null).map(() => ({ appearance: getRandomAppearance() }))
        })
    },
    {
        id: 'comm_band_4',
        bandName: 'Crown Jewel Sound Machine',
        directorName: 'Prof. Cadence',
        reputation: 8900,
        fans: 95000,
        style: 'MILITARY',
        bandData: JSON.stringify({
            identity: { schoolName: 'Cumberland State Sound', primaryColor: '#3b82f6', secondaryColor: '#ffffff' },
            members: Array(10).fill(null).map(() => ({ appearance: getRandomAppearance() }))
        })
    },
    {
        id: 'comm_band_5',
        bandName: 'Emerald Legion Corps',
        directorName: 'Chief Rhythm',
        reputation: 8700,
        fans: 88000,
        style: 'SHOW',
        bandData: JSON.stringify({
            identity: { schoolName: 'Tidewater State Legion', primaryColor: '#15803d', secondaryColor: '#f59e0b' },
            members: Array(10).fill(null).map(() => ({ appearance: getRandomAppearance() }))
        })
    }
];

export const CommunityHub: React.FC<CommunityHubProps> = ({ gameState, setGameState, setPhase }) => {
    const [bands, setBands] = useState<any[]>(FEATURED_COMMUNITY_BANDS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedBand, setSelectedBand] = useState<any | null>(null);
    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: string;
    }>({ isOpen: false, title: '', message: '' });

    useEffect(() => {
        fetchBands();
    }, []);

    const fetchBands = async () => {
        setLoading(true);
        setError(null);
        try {
            const q = query(collection(db, 'community_bands'), orderBy('reputation', 'desc'), limit(50));
            const querySnapshot = await getDocs(q);
            const loadedBands: any[] = [];
            querySnapshot.forEach((doc) => {
                loadedBands.push({ id: doc.id, ...doc.data() });
            });
            if (loadedBands.length > 0) {
                setBands(loadedBands);
            } else {
                setBands(FEATURED_COMMUNITY_BANDS);
            }
        } catch (err: any) {
            console.error("Error fetching bands:", err);
            // Fall back to featured community bands
            setBands(FEATURED_COMMUNITY_BANDS);
        }
        setLoading(false);
    };

    const handleBack = () => {
        setPhase(GamePhase.TITLE);
    };

    const handleViewBand = (band: any) => {
        setSelectedBand(band);
    };

    const handlePlayAgainst = () => {
        if (!selectedBand) return;
        
        try {
            const parsedBandData = JSON.parse(selectedBand.bandData);
            
            const eventId = `COMMUNITY_BATTLE_${Date.now()}`;
            const newEvent = {
                id: eventId,
                type: 'Battle of Bands' as any, // EventType.BATTLE
                name: `Community Battle vs ${selectedBand.bandName}`,
                opponent: selectedBand.bandName,
                isHome: false,
                date: gameState.schedule.length > 0 ? gameState.schedule[gameState.schedule.length - 1].date + 7 : 1,
                reward: 2000,
                completed: false,
                level: gameState.identity.schoolType === 'High School' ? 'HS' : 'COLLEGE'
            };

            // Set up a stand battle against this band
            setGameState({
                ...gameState,
                schedule: [...gameState.schedule, newEvent as any],
                rivalIdentity: parsedBandData.identity,
                rivalDirector: selectedBand.directorName,
                rivalMembers: parsedBandData.members,
                activeEventId: eventId,
                mode: 'CAREER', // Ensure we are in a mode that supports this
            });
            
            setPhase(GamePhase.BUS_RIDE);
        } catch (e) {
            setModalConfig({
                isOpen: true,
                title: "Error",
                message: "Error loading band data."
            });
        }
    };

    if (selectedBand) {
        let parsedData: any = null;
        try {
            parsedData = JSON.parse(selectedBand.bandData);
        } catch {
            parsedData = null;
        }
        if (!parsedData) {
            return (
                <div className="w-full h-full bg-slate-900 p-8 flex flex-col items-center justify-center text-white">
                    <div className="bg-slate-800 border-2 border-red-500 p-6 rounded-xl max-w-md text-center">
                        <h2 className="text-xl font-bold text-red-400 mb-2">Corrupted Band Profile</h2>
                        <p className="text-sm text-gray-300 mb-4">Unable to read saved data for this uploaded band.</p>
                        <Button onClick={() => setSelectedBand(null)} variant="secondary">Back to Hub</Button>
                    </div>
                </div>
            );
        }
        return (
            <div className="w-full h-full bg-slate-900 p-8 flex flex-col items-center text-white overflow-y-auto">
                <div className="max-w-4xl w-full">
                    <button onClick={() => setSelectedBand(null)} className="text-gray-400 hover:text-white mb-4">
                        &larr; Back to Hub
                    </button>
                    
                    <div className="bg-slate-800 p-8 rounded-xl border-2 border-slate-600 mb-8">
                        <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-4">
                                {(selectedBand.photoURL || selectedBand.username) && (
                                    <SizzlBrickAvatar
                                        photoURL={selectedBand.photoURL}
                                        displayName={selectedBand.directorName}
                                        sizeClass="w-14 h-14"
                                    />
                                )}
                                <div>
                                    <h1 className="text-4xl font-bold text-yellow-400 mb-2">{selectedBand.bandName}</h1>
                                    <p className="text-xl text-gray-300">
                                        Directed by {selectedBand.directorName}
                                        {selectedBand.username ? <span className="text-sm font-mono text-cyan-300 ml-2">@{selectedBand.username}</span> : null}
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-bold text-blue-400">{selectedBand.reputation} Rep</div>
                                <div className="text-gray-400">{selectedBand.fans.toLocaleString()} Fans</div>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <h3 className="text-xl font-bold mb-4 border-b border-slate-600 pb-2">Band Info</h3>
                                <p><span className="text-gray-400">Style:</span> {selectedBand.style}</p>
                                <p><span className="text-gray-400">Members:</span> {parsedData.members?.length || 0}</p>
                                <p><span className="text-gray-400">Primary Color:</span> <span className="inline-block w-4 h-4 rounded-full ml-2 align-middle" style={{backgroundColor: parsedData.identity?.primaryColor}}></span></p>
                                <p><span className="text-gray-400">Secondary Color:</span> <span className="inline-block w-4 h-4 rounded-full ml-2 align-middle" style={{backgroundColor: parsedData.identity?.secondaryColor}}></span></p>
                            </div>
                            
                            <div>
                                <h3 className="text-xl font-bold mb-4 border-b border-slate-600 pb-2">Actions</h3>
                                <Button onClick={handlePlayAgainst} variant="primary" className="w-full mb-3">Challenge to Stand Battle</Button>
                                <Button onClick={() => setModalConfig({ isOpen: true, title: "Liked", message: "Liked!" })} variant="secondary" className="w-full">Like Band</Button>
                            </div>
                        </div>

                        <div className="mt-8">
                            <h3 className="text-xl font-bold mb-4 border-b border-slate-600 pb-2">Band Preview</h3>
                            <div className="flex justify-center items-end h-48 bg-slate-900 rounded-xl overflow-hidden relative">
                                {Array.from({length: Math.min(5, parsedData.members?.length || 5)}).map((_, i) => {
                                    const instruments = [InstrumentType.TUBA, InstrumentType.TROMBONE, InstrumentType.SNARE, InstrumentType.TRUMPET, InstrumentType.SAX];
                                    const uniform = { 
                                        id: `opp_community`, 
                                        name: parsedData.identity?.schoolName || 'Rivals', 
                                        jacketColor: parsedData.identity?.primaryColor || '#000', 
                                        pantsColor: parsedData.identity?.secondaryColor || '#fff', 
                                        hatColor: parsedData.identity?.primaryColor || '#000', 
                                        plumeColor: parsedData.identity?.secondaryColor || '#fff', 
                                        accentColor: parsedData.identity?.secondaryColor || '#fff', 
                                        hatStyle: 'shako', 
                                        jacketStyle: 'classic', 
                                        pantsStyle: 'regular', 
                                        isDrumMajor: false 
                                    };
                                    return (
                                        <div key={i} className="mx-2 transform scale-125">
                                            <BandMemberVisual 
                                                instrument={instruments[i % instruments.length]}
                                                uniform={uniform as any}
                                                appearance={parsedData.members?.[i]?.appearance || getRandomAppearance()}
                                                scale={1}
                                                isPlaying={false}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
                {modalConfig.isOpen && (
                    <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
                        <div className="bg-slate-900 border-2 border-slate-600 p-6 max-w-sm w-full relative">
                            <h3 className="text-xl font-bold text-white mb-4 font-pixel">{modalConfig.title}</h3>
                            <p className="text-gray-300 mb-6 text-sm">{modalConfig.message}</p>
                            <div className="flex justify-end gap-3">
                                <Button onClick={() => setModalConfig({ ...modalConfig, isOpen: false })} variant="primary">OK</Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="w-full h-full bg-slate-900 p-8 flex flex-col items-center text-white overflow-y-auto">
            <div className="max-w-4xl w-full">
                <div className="flex justify-between items-center gap-3 mb-8">
                    <h1 className="text-4xl font-bold text-yellow-400 font-pixel">Community Hub</h1>
                    <div className="flex items-center gap-2">
                        <SizzlBrickBadge compact={false} className="!py-1 hidden sm:flex" />
                        <Button onClick={handleBack} variant="secondary">Back to Menu</Button>
                    </div>
                </div>
                
                <p className="text-gray-300 mb-8 text-center">Browse bands created by other directors around the world!</p>
                
                {error && <div className="bg-red-900/50 border border-red-500 text-red-200 p-4 rounded mb-6">{error}</div>}
                
                {loading ? (
                    <div className="text-center py-12 text-gray-400">Loading community bands...</div>
                ) : bands.length === 0 ? (
                    <div className="text-center py-12 text-gray-400 bg-slate-800 rounded-xl border border-slate-700">
                        No bands uploaded yet. Be the first to upload yours from the Profile menu!
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {bands.map((band) => (
                            <div key={band.id} className="bg-slate-800 border-2 border-slate-700 p-4 rounded-xl hover:border-blue-500 transition-colors cursor-pointer flex flex-col" onClick={() => handleViewBand(band)}>
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-xl font-bold text-white truncate pr-2">{band.bandName}</h3>
                                    <span className="bg-blue-900 text-blue-200 text-xs px-2 py-1 rounded font-bold">{band.reputation} Rep</span>
                                </div>
                                <div className="flex items-center gap-2.5 mb-4">
                                    {(band.photoURL || band.username) && (
                                        <SizzlBrickAvatar photoURL={band.photoURL} displayName={band.directorName} sizeClass="w-8 h-8" />
                                    )}
                                    <p className="text-gray-400 text-sm truncate">
                                        Dir. {band.directorName}
                                        {band.username ? <span className="text-xs font-mono text-cyan-300 ml-1.5">@{band.username}</span> : null}
                                    </p>
                                </div>
                                <div className="mt-auto flex justify-between items-center text-xs text-gray-500">
                                    <span>{band.style}</span>
                                    <span>{band.fans.toLocaleString()} Fans</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
            {modalConfig.isOpen && (
                <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4">
                    <div className="bg-slate-900 border-2 border-slate-600 p-6 max-w-sm w-full relative">
                        <h3 className="text-xl font-bold text-white mb-4 font-pixel">{modalConfig.title}</h3>
                        <p className="text-gray-300 mb-6 text-sm">{modalConfig.message}</p>
                        <div className="flex justify-end gap-3">
                            <Button onClick={() => setModalConfig({ ...modalConfig, isOpen: false })} variant="primary">OK</Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
