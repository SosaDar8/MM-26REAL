
import React, { useState, useEffect } from 'react';
import { GameState, GamePhase, InstrumentType } from '../types';
import { Button } from './Button';
import { BandMemberVisual } from './BandMemberVisual';
import { getRandomAppearance } from '../constants';
import { CharterBusHighwaySVG } from './SceneArtwork';

interface BusRideProps {
    gameState: GameState;
    onComplete: (actionResult?: string) => void;
}

export const BusRide: React.FC<BusRideProps> = ({ gameState, onComplete }) => {
    const [scrollPos, setScrollPos] = useState(0);
    const [message, setMessage] = useState("En route to the stadium...");
    const [actionsLeft, setActionsLeft] = useState(2);
    // Persist random buddy appearance so it doesn't change on re-renders
    const [buddyAppearance] = useState(() => getRandomAppearance());

    useEffect(() => {
        const interval = setInterval(() => {
            setScrollPos(prev => (prev + 2) % 1000);
        }, 16);
        return () => clearInterval(interval);
    }, []);

    const handleAction = (type: 'STUDY' | 'NAP' | 'HYPE') => {
        if (actionsLeft <= 0) return;
        setActionsLeft(prev => prev - 1);
        
        if (type === 'STUDY') {
            setMessage("Reviewing drill sheets... (+XP)");
        } else if (type === 'NAP') {
            setMessage("Catching some Z's... (+Energy)");
        } else if (type === 'HYPE') {
            setMessage("Leading a bus chant! (+Morale)");
        }
    };

    return (
        <div className="w-full h-full bg-black relative overflow-hidden font-mono text-white flex flex-col">
            
            {/* Window View (Hand-Drawn Parallax Highway) */}
            <div className="h-2/3 w-full relative overflow-hidden bg-sky-300 border-b-8 border-gray-800">
                <CharterBusHighwaySVG
                    scrollPos={scrollPos}
                    schoolName={gameState.identity.schoolName}
                    primaryColor={gameState.identity.primaryColor}
                />

                {/* Interior Bus Window Frame */}
                <div className="absolute inset-0 border-[24px] sm:border-[32px] border-gray-900 pointer-events-none z-10 shadow-[inset_0_0_40px_rgba(0,0,0,0.85)]"></div>
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-5 bg-gray-900 z-10 border-x-2 border-gray-700 pointer-events-none"></div>
            </div>

            {/* Bus Interior UI */}
            <div className="h-1/3 bg-[#222] p-6 flex gap-8 items-center z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.8)] border-t-4 border-black">
                {/* Seats Visual */}
                <div className="w-1/3 flex justify-center items-end h-full bg-blue-900 rounded-t-xl border-4 border-blue-950 p-4 relative overflow-hidden shadow-[inset_0_20px_30px_rgba(0,0,0,0.6)]">
                    <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-transparent"></div>
                    {/* Headrests */}
                    <div className="absolute top-0 w-full h-16 bg-blue-800 rounded-t-xl border-b-4 border-blue-950 shadow-md"></div>
                    <div className="flex gap-8 transform scale-[1.35] translate-y-16 z-10 origin-bottom">
                        <BandMemberVisual 
                            instrument={InstrumentType.TRUMPET} 
                            uniform={gameState.uniforms[0]} 
                            appearance={gameState.director.appearance} // Player
                            showInstrument={false}
                            scale={1.5}
                        />
                        <BandMemberVisual 
                            instrument={InstrumentType.SNARE} 
                            uniform={gameState.uniforms[0]} 
                            appearance={buddyAppearance} // Fixed random appearance
                            showInstrument={false}
                            scale={1.5}
                        />
                    </div>
                </div>

                {/* Controls */}
                <div className="flex-grow flex flex-col">
                    <h2 className="text-2xl font-black text-yellow-400 italic uppercase mb-2">ON THE ROAD</h2>
                    <div className="bg-black/50 p-2 mb-4 border border-gray-600 text-green-400 font-bold">
                        {message}
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4">
                        <Button 
                            onClick={() => handleAction('STUDY')} 
                            disabled={actionsLeft <= 0}
                            className="text-xs bg-blue-700 border-blue-500"
                        >
                            STUDY DRILL
                        </Button>
                        <Button 
                            onClick={() => handleAction('NAP')} 
                            disabled={actionsLeft <= 0}
                            className="text-xs bg-purple-700 border-purple-500"
                        >
                            POWER NAP
                        </Button>
                        <Button 
                            onClick={() => handleAction('HYPE')} 
                            disabled={actionsLeft <= 0}
                            className="text-xs bg-red-700 border-red-500"
                        >
                            SECTION HYPE
                        </Button>
                    </div>
                </div>

                <div className="flex flex-col items-center justify-center w-40">
                    <div className="text-4xl mb-2 animate-bounce">🚌</div>
                    <Button onClick={() => onComplete()} variant="success" className="w-full text-sm">ARRIVE AT STADIUM</Button>
                </div>
            </div>
        </div>
    );
};
