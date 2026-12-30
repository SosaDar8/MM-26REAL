import React, { useState, useEffect } from 'react';
import { Button } from './Button';
import { BandIdentity, Uniform, Appearance, InstrumentType } from '../types';
import { BandMemberVisual } from './BandMemberVisual';
import { BoardroomSceneSVG } from './SceneArtwork';
import {
    FORMER_DIRECTORS,
    FIRING_REASONS,
    containsProfanity,
    ASSISTANT_NAMES,
    RECRUIT_SURNAMES,
    DEFAULT_UNIFORMS,
} from '../constants';

interface BoardMeetingProps {
    onComplete: (directorName: string, loyaltyMod: number, wantsTutorial: boolean, difficulty: 'NORMAL' | 'HARD' | 'HACKER', assistantName: string) => void;
    identity?: Partial<BandIdentity>;
}

const PRESIDENT_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'bm_president',
    jacketColor: '#1e293b',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#facc15',
};

const STAFF_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'bm_staff',
    jacketColor: '#334155',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#e2e8f0',
};

const ASSISTANT_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'bm_assistant',
    jacketColor: '#4338ca',
    pantsColor: '#0f172a',
    hatStyle: 'none',
    jacketStyle: 'polo',
    pantsStyle: 'slacks',
    accentColor: '#fbbf24',
};

const ALUMNI_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'bm_alumni',
    jacketColor: '#1d4ed8',
    pantsColor: '#0f172a',
    hatColor: '#1d4ed8',
    hatStyle: 'cap',
    jacketStyle: 'varsity',
    pantsStyle: 'jeans',
    accentColor: '#facc15',
};

const PRESIDENT_APP: Appearance = { skinColor: '#5c3317', hairColor: '#cbd5e1', hairStyle: 1, bodyType: 'heavy', accessoryId: 1, height: 1.05 };
const STAFF_APP: Appearance = { skinColor: '#a66a38', hairColor: '#1a110b', hairStyle: 2, bodyType: 'average', accessoryId: 0, height: 0.98 };
const ASSISTANT_APP: Appearance = { skinColor: '#8d5524', hairColor: '#0f0b08', hairStyle: 4, bodyType: 'slim', accessoryId: 0, height: 1.0 };
const ALUMNI_APP: Appearance = { skinColor: '#6f4e37', hairColor: '#1a110b', hairStyle: 1, bodyType: 'average', accessoryId: 0, height: 1.04 };

export const BoardMeeting: React.FC<BoardMeetingProps> = ({ onComplete, identity }) => {
    const [step, setStep] = useState(0);
    const [directorName, setDirectorName] = useState("");
    const [prevDirector] = useState(() => FORMER_DIRECTORS[Math.floor(Math.random() * FORMER_DIRECTORS.length)]);
    const [reason] = useState(() => FIRING_REASONS[Math.floor(Math.random() * FIRING_REASONS.length)]);
    const [loyaltyMod] = useState(() => 0.5 + Math.random() * 0.5);
    const [errorMsg, setErrorMsg] = useState("");
    const [difficulty, setDifficulty] = useState<'NORMAL' | 'HARD' | 'HACKER'>('NORMAL');
    const [hackerInput, setHackerInput] = useState("");
    const HACKER_CODE = "hbcu";
    const [assistantName] = useState(() => ASSISTANT_NAMES[Math.floor(Math.random() * ASSISTANT_NAMES.length)]);

    const schoolName = identity?.schoolName || 'University';
    const primaryColor = identity?.primaryColor || '#1d4ed8';
    const secondaryColor = identity?.secondaryColor || '#facc15';

    const dialogue = [
        { speaker: "President", text: `Thank you for coming on such short notice. As you know, the university is in a state of chaos.` },
        { speaker: "President", text: `Our previous director, ${prevDirector}, was relieved of duties this morning after being caught ${reason}.` },
        { speaker: "Staff", text: `We need stability. We need a new vision. We need someone who can lead.` },
        { speaker: "Staff", text: `...Wait, you're the new applicant? What was your name again?`, isInput: true },
        { speaker: "President", text: `Right, Director ${directorName}. Well, don't get comfortable.` },
        { speaker: "President", text: `Half the band quit in protest of ${prevDirector}'s firing. Only about ${Math.floor(loyaltyMod * 100)}% of the veterans stuck around.` },
        { speaker: "Staff", text: `Oh, and this is ${assistantName}, your Assistant Band Director. They'll handle recruitment and logistics.` },
        { speaker: "Assistant", text: `Pleasure to meet you, Director ${directorName || '...'}. I'll keep my ear to the ground for new talent.` },
        { speaker: "Staff", text: `Before we finalize your contract, we need to agree on the expectations for this season.`, isDifficulty: true },
        { speaker: "Staff", text: `Good luck, Director. You'll need it.` },
        { speaker: "???", text: "Hold on a minute!" },
        { speaker: "Alumni", text: "I'm the Alumni Association Pres. I graduated '98, marched with the legendary Drum Major Dave.", isAlumni: true },
        { speaker: "Alumni", text: "Dave still comes back every year to act as Drum Major. He graduated decades ago but he's still out there leading the band, purely out of the love of the game.", isAlumni: true },
        { speaker: "Alumni", text: "If Dave hasn't given up on this program, neither should you. Do you need a refresher on how we run things?", isAlumni: true, isChoice: true }
    ];

    const currentLine = dialogue[step];

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (currentLine.isDifficulty) {
                setHackerInput(prev => (prev + e.key).slice(-4));
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentLine]);

    useEffect(() => {
        if (hackerInput === HACKER_CODE && currentLine.isDifficulty) {
            setDifficulty('HACKER');
        }
    }, [hackerInput, currentLine]);

    const validateName = () => {
        if (!directorName) return false;
        if (containsProfanity(directorName)) {
            setErrorMsg("President: We can't put THAT on the program. Be professional.");
            return false;
        }
        return true;
    };

    const handleNext = () => {
        if (currentLine.isInput) {
            if (!validateName()) return;
            setErrorMsg("");
        }

        if (step < dialogue.length - 1) {
            setStep(step + 1);
        } else if (!currentLine.isChoice) {
            onComplete(directorName, loyaltyMod, false, difficulty, assistantName);
        }
    };

    const handleChoice = (wantsTutorial: boolean) => {
        onComplete(directorName, loyaltyMod, wantsTutorial, difficulty, assistantName);
    };

    const isSpeaking = (role: string) => {
        if (currentLine.speaker === role) return true;
        if (currentLine.isAlumni && role === 'Alumni') return true;
        return false;
    };

    return (
        <div className="h-full bg-black flex items-center justify-center p-4 sm:p-8 font-mono relative overflow-hidden">
            <div className="absolute inset-0">
                <BoardroomSceneSVG schoolName={schoolName} primaryColor={primaryColor} secondaryColor={secondaryColor} />
                <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/80 pointer-events-none" />
            </div>

            <div className="relative z-10 w-full max-w-5xl h-full flex flex-col justify-end pb-44 sm:pb-48">
                <div className="flex items-end justify-around px-4">
                    <div className={`flex flex-col items-center transition-all duration-300 ${isSpeaking('Staff') ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(250,204,21,0.45)]' : 'scale-95 opacity-80'}`}>
                        <div className="transform scale-125 sm:scale-150 origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={STAFF_UNIFORM} appearance={STAFF_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2 py-0.5 text-[10px] font-black bg-black/80 text-slate-200 border border-slate-500">BOARD STAFF</span>
                    </div>

                    <div className={`flex flex-col items-center transition-all duration-300 ${isSpeaking('President') ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(250,204,21,0.45)]' : 'scale-95 opacity-80'}`}>
                        <div className="transform scale-[1.35] sm:scale-[1.6] origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={PRESIDENT_UNIFORM} appearance={PRESIDENT_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2 py-0.5 text-[10px] font-black bg-black/80 text-yellow-300 border border-yellow-500/60">PRESIDENT</span>
                    </div>

                    <div className={`flex flex-col items-center transition-all duration-300 ${isSpeaking('Assistant') ? 'scale-105 opacity-100 drop-shadow-[0_0_16px_rgba(250,204,21,0.45)]' : 'scale-95 opacity-80'}`}>
                        <div className="transform scale-125 sm:scale-150 origin-bottom">
                            <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={ASSISTANT_UNIFORM} appearance={ASSISTANT_APP} scale={1} />
                        </div>
                        <span className="mt-1 px-2 py-0.5 text-[10px] font-black bg-black/80 text-indigo-300 border border-indigo-400/60">{assistantName} (ASST)</span>
                    </div>

                    {currentLine.isAlumni && (
                        <div className="flex flex-col items-center scale-105 animate-bounce-in drop-shadow-[0_0_16px_rgba(74,222,128,0.5)]">
                            <div className="transform scale-125 sm:scale-150 origin-bottom">
                                <BandMemberVisual instrument={InstrumentType.MACE} showInstrument={false} uniform={ALUMNI_UNIFORM} appearance={ALUMNI_APP} scale={1} />
                            </div>
                            <span className="mt-1 px-2 py-0.5 text-[10px] font-black bg-emerald-950/90 text-emerald-300 border border-emerald-400">CLASS OF '98</span>
                        </div>
                    )}
                </div>
            </div>

            <div className="absolute bottom-6 sm:bottom-10 w-[calc(100%-2rem)] max-w-4xl bg-blue-950/95 border-4 border-white p-5 sm:p-6 shadow-[0_0_0_4px_black] z-20 flex flex-col gap-4">
                <div className="flex justify-between items-center border-b-2 border-blue-700 pb-2">
                    <span className={`font-bold text-lg sm:text-xl uppercase ${currentLine.isAlumni ? 'text-green-400' : 'text-yellow-400'}`}>
                        {currentLine.speaker === 'Assistant' ? `${assistantName} (Assistant)` : currentLine.speaker}
                    </span>
                    <span className="text-[10px] font-mono text-blue-300 uppercase">UNIVERSITY TRUSTEES BOARDROOM</span>
                </div>

                {currentLine.isInput ? (
                    <div className="flex flex-col gap-4">
                        <p className="text-white text-base sm:text-lg">{currentLine.text}</p>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                autoFocus
                                value={directorName}
                                onChange={(e) => setDirectorName(e.target.value)}
                                placeholder="Enter Name (e.g. Smith)"
                                className="bg-black border-2 border-white p-2 text-white text-lg sm:text-xl font-bold uppercase w-full"
                                onKeyDown={(e) => e.key === 'Enter' && directorName && handleNext()}
                            />
                            <Button
                                onClick={() => setDirectorName(RECRUIT_SURNAMES[Math.floor(Math.random() * RECRUIT_SURNAMES.length)])}
                                className="bg-purple-600 hover:bg-purple-500 border-purple-400 whitespace-nowrap"
                            >
                                🎲 RANDOMIZE
                            </Button>
                        </div>
                        {errorMsg && <p className="text-red-400 font-bold animate-pulse">{errorMsg}</p>}
                        <div className="flex justify-end">
                            <Button onClick={handleNext} disabled={!directorName}>CONFIRM IDENTITY</Button>
                        </div>
                    </div>
                ) : currentLine.isDifficulty ? (
                    <div className="flex flex-col gap-4">
                        <p className="text-white text-base sm:text-lg">{currentLine.text}</p>
                        <div className="flex gap-4 justify-center">
                            <button
                                onClick={() => setDifficulty('NORMAL')}
                                className={`p-4 border-2 cursor-pointer ${difficulty === 'NORMAL' ? 'bg-blue-600 border-white scale-105' : 'bg-black border-gray-600 text-gray-400'}`}
                            >
                                <div className="text-xl font-black">NORMAL</div>
                                <div className="text-xs">Standard Budget &amp; Expectations</div>
                            </button>
                            <button
                                onClick={() => setDifficulty('HARD')}
                                className={`p-4 border-2 cursor-pointer ${difficulty === 'HARD' ? 'bg-red-600 border-white scale-105' : 'bg-black border-gray-600 text-gray-400'}`}
                            >
                                <div className="text-xl font-black">HARD</div>
                                <div className="text-xs">Strict Board, Lower Starting Funds</div>
                            </button>
                            {difficulty === 'HACKER' && (
                                <div className="p-4 border-2 border-green-400 bg-green-900 text-green-300 animate-pulse">
                                    <div className="text-xl font-black">SECRET HACKER MODE</div>
                                    <div className="text-xs">GOD MODE ACTIVATED</div>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleNext}>SIGN CONTRACT</Button>
                        </div>
                    </div>
                ) : currentLine.isChoice ? (
                    <div className="flex flex-col gap-4">
                        <p className="text-white text-base sm:text-lg">{currentLine.text}</p>
                        <div className="flex gap-4 justify-end">
                            <Button onClick={() => handleChoice(true)} variant="secondary">Yes, walk me through it</Button>
                            <Button onClick={() => handleChoice(false)} variant="primary">No thanks, I know what to do</Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <p className="text-white text-base sm:text-lg">{currentLine.text}</p>
                        <div className="flex justify-end">
                            <button onClick={handleNext} className="text-yellow-400 animate-pulse hover:underline cursor-pointer">▼</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
