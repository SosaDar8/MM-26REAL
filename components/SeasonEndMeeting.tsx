import React, { useState } from 'react';
import { GameState } from '../types';

interface SeasonEndMeetingProps {
    gameState: GameState;
    onComplete: () => void;
}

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
            {/* Cinematic Background */}
            <div className="absolute inset-0 bg-[#0f172a] flex flex-col items-center justify-end">
                {/* Board Room Visuals */}
                <div className="absolute top-0 w-full h-1/2 bg-gradient-to-b from-[#1e293b] to-transparent flex justify-center pt-10">
                     <div className="text-3xl font-bold tracking-[0.5em] text-white/10 uppercase">
                         {gameState.identity.schoolName}
                     </div>
                </div>
                
                {/* Silhouettes */}
                <div className="w-full h-1/2 bg-[#334155] border-t-8 border-[#0f172a] shadow-[0_-10px_30px_rgba(0,0,0,0.8)] relative z-10 flex justify-around items-end pb-0">
                    <div className="w-48 h-80 bg-[#020617] rounded-t-full transform translate-y-10 relative overflow-hidden border-2 border-white/5">
                        <div className="absolute bottom-10 w-full text-center text-white/20 text-xs font-bold tracking-widest">SCHOOL BOARD</div>
                    </div>
                    <div className="w-56 h-96 bg-black rounded-t-full transform -translate-y-10 border-b-8 border-white/10 shadow-2xl relative overflow-hidden">
                        <div className="absolute bottom-20 w-full text-center text-white/20 text-xs font-bold tracking-widest">PRINCIPAL</div>
                    </div>
                    <div className="w-48 h-80 bg-[#020617] rounded-t-full transform translate-y-10 relative overflow-hidden border-2 border-white/5">
                         <div className="absolute bottom-10 w-full text-center text-white/20 text-xs font-bold tracking-widest">ASSISTANT</div>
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
