import React, { useState } from 'react';
import { Appearance, GameState, InstrumentType, Uniform } from '../types';
import { BandMemberVisual } from './BandMemberVisual';
import { BoardroomSceneSVG } from './SceneArtwork';
import { DEFAULT_UNIFORMS } from '../constants';

interface SeasonEndMeetingProps {
    gameState: GameState;
    onComplete: () => void;
}

const BOARD_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'se_board',
    jacketColor: '#334155',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#f87171',
};

const PRINCIPAL_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'se_principal',
    jacketColor: '#1e293b',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#facc15',
};

const ASST_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'se_asst',
    jacketColor: '#312e81',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'polo',
    pantsStyle: 'slacks',
    accentColor: '#60a5fa',
};

const BOARD_APP: Appearance = { skinColor: '#a66a38', hairColor: '#1a110b', hairStyle: 2, bodyType: 'average', accessoryId: 0, height: 0.99 };
const PRINCIPAL_APP: Appearance = { skinColor: '#5c3317', hairColor: '#cbd5e1', hairStyle: 1, bodyType: 'heavy', accessoryId: 1, height: 1.05 };
const ASST_APP: Appearance = { skinColor: '#8d5524', hairColor: '#0f0b08', hairStyle: 4, bodyType: 'slim', accessoryId: 0, height: 1.0 };

export const SeasonEndMeeting: React.FC<SeasonEndMeetingProps> = ({ gameState, onComplete }) => {
    const [step, setStep] = useState(0);
    const year = gameState.career?.level ? parseInt(gameState.career.level.replace(/Year /i, '') || "1") : 1;
    
    const wins = gameState.schedule.filter(e => e.result?.win).length;
    const totalEvents = gameState.schedule.length;
    const winPercentage = totalEvents > 0 ? wins / totalEvents : 0;
    
    let evaluation = "AVERAGE";
    let reviewDetails = "";
    
    if (winPercentage >= 0.75) {
        evaluation = "OUTSTANDING";
        reviewDetails = `Your record of ${wins} wins is unprecedented. You've brought state-wide recognition to our program.`;
    } else if (winPercentage <= 0.4) {
        evaluation = "UNSATISFACTORY";
        reviewDetails = `With only ${wins} wins, the boosters have expressed deep concerns about your direction.`;
    } else {
        evaluation = "SATISFACTORY";
        reviewDetails = `You secured ${wins} wins this season. A respectable foundation, though we see room for growth.`;
    }

    const dialogue = [
        { speaker: "Principal", text: `Director ${gameState.director.name}, please sit. We are here to conduct your end-of-year review for Year ${year}.` },
        { speaker: "School Board", text: `We have monitored the band's progress closely. The community's expectations for ${gameState.identity.schoolName} are always high.` },
        { speaker: "School Board", text: reviewDetails },
        { speaker: "School Board", text: `The board has concluded that your overall evaluation is: ${evaluation}.` },
        ...(evaluation === "OUTSTANDING" 
            ? [{ speaker: "Principal", text: "Truly excellent work, Director. The boosters are thrilled, and we've approved a budget increase for next year!" }]
            : evaluation === "UNSATISFACTORY"
            ? [{ speaker: "Principal", text: "I'll be honest, Director. We need to see significant improvement next year. Don't let us down." }]
            : [{ speaker: "Principal", text: "Solid work this year. We believe you have the potential to take this program to the next level." }]),
        { speaker: "Principal", text: `It is my pleasure to formally renew your contract. Welcome back for Year ${year + 1}.` },
        { speaker: "Assistant", text: "I'll start gathering the new recruit files. We have a massive freshman class incoming!" },
    ];

    const currentLine = dialogue[step];

    const handleNext = () => {
        if (step < dialogue.length - 1) {
            setStep(step + 1);
        } else {
            onComplete();
        }
    };

    return (
        <div className="h-full bg-black flex items-center justify-center p-8 font-sans relative overflow-hidden">
            {/* Drawn Evening Boardroom Scene */}
            <div className="absolute inset-0">
                <BoardroomSceneSVG
                    evening={true}
                    schoolName={gameState.identity.schoolName}
                    primaryColor={gameState.identity.primaryColor}
                    secondaryColor={gameState.identity.secondaryColor}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/75 pointer-events-none" />
            </div>

            {/* Drawn Panel Members */}
            <div className="relative z-10 w-full max-w-5xl h-full flex flex-col justify-end pb-60">
                <div className="flex justify-around items-end px-8">
                    <div className={`flex flex-col items-center transition-all duration-300 ${currentLine.speaker === 'School Board' ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(248,113,113,0.5)]' : 'scale-95 opacity-75'}`}>
                        <div className="transform scale-150 origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={BOARD_UNIFORM} appearance={BOARD_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2.5 py-0.5 text-[10px] font-black tracking-widest bg-black/80 text-red-300 border border-red-500/50">SCHOOL BOARD</span>
                    </div>
                    <div className={`flex flex-col items-center transition-all duration-300 ${currentLine.speaker === 'Principal' ? 'scale-105 opacity-100 drop-shadow-[0_0_18px_rgba(250,204,21,0.5)]' : 'scale-95 opacity-75'}`}>
                        <div className="transform scale-[1.65] origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={PRINCIPAL_UNIFORM} appearance={PRINCIPAL_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2.5 py-0.5 text-[10px] font-black tracking-widest bg-black/80 text-yellow-300 border border-yellow-500/60">PRINCIPAL</span>
                    </div>
                    <div className={`flex flex-col items-center transition-all duration-300 ${currentLine.speaker === 'Assistant' ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(96,165,250,0.5)]' : 'scale-95 opacity-75'}`}>
                        <div className="transform scale-150 origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={ASST_UNIFORM} appearance={ASST_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2.5 py-0.5 text-[10px] font-black tracking-widest bg-black/80 text-blue-300 border border-blue-400/50">ASSISTANT</span>
                    </div>
                </div>
            </div>

            {/* Cinematic Bars */}
            <div className="absolute top-0 w-full h-24 bg-black z-30"></div>
            <div className="absolute bottom-0 w-full h-24 bg-black z-30"></div>

            {/* Dialogue Box */}
            <div className="absolute bottom-32 w-full max-w-5xl bg-black/90 border-2 border-white/20 p-8 shadow-2xl z-40 backdrop-blur-md">
                <div className="flex justify-between items-center border-b border-white/20 pb-2 mb-4">
                    <span className="font-bold text-2xl uppercase tracking-widest" style={{ color: currentLine.speaker === 'Principal' ? '#fde047' : currentLine.speaker === 'School Board' ? '#ef4444' : '#60a5fa' }}>
                        {currentLine.speaker}
                    </span>
                    <span className="text-xs font-mono text-gray-500">YEAR {year} REVIEW</span>
                </div>
                
                <p key={step} className="text-white text-2xl font-medium leading-relaxed animate-fade-in">
                    {currentLine.text}
                </p>

                <div className="flex justify-end mt-8">
                    <button onClick={handleNext} className="text-white hover:text-yellow-400 font-bold tracking-widest text-sm uppercase flex items-center gap-2 group transition-colors">
                        CONTINUE <span className="text-xl group-hover:translate-x-1 transition-transform">→</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
