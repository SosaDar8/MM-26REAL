import React, { useState } from 'react';
import { Button } from './Button';
import { Appearance, CareerState, InstrumentType, Uniform } from '../types';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';
import { AcademicHallSceneSVG } from './SceneArtwork';
import { DEFAULT_UNIFORMS } from '../constants';

const PROFESSOR_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'acad_prof',
    jacketColor: '#78350f',
    pantsColor: '#1e293b',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#facc15',
};

const PROFESSOR_APP: Appearance = {
    skinColor: '#5c3317',
    hairColor: '#cbd5e1',
    hairStyle: 1,
    bodyType: 'heavy',
    accessoryId: 1,
    height: 1.04,
};

const STUDY_STUDENT_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'acad_student',
    jacketColor: '#1d4ed8',
    pantsColor: '#0f172a',
    hatStyle: 'cap',
    hatColor: '#1d4ed8',
    jacketStyle: 'varsity',
    pantsStyle: 'jeans',
    accentColor: '#facc15',
};

const STUDY_STUDENT_APP: Appearance = {
    skinColor: '#8d5524',
    hairColor: '#0f0b08',
    hairStyle: 2,
    bodyType: 'average',
    accessoryId: 1,
    height: 1.0,
};

export interface AcademicCutsceneModalProps {
    isOpen: boolean;
    type: 'CLASS' | 'STUDY';
    career: CareerState;
    schoolName: string;
    onComplete: (updates: {
        academicsGained: number;
        energyCost: number;
        skillGained?: number;
        xpGained: number;
        timeSpentHours: number;
        summary: string;
        sectionChemistryGained?: number;
    }) => void;
    onClose: () => void;
}

interface QuizQuestion {
    id: string;
    topic: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
}

const CLASS_QUESTIONS: QuizQuestion[] = [
    {
        id: 'q1',
        topic: 'Music Theory',
        question: 'What interval exists between C and G in standard western harmony?',
        options: ['Major Third', 'Perfect Fifth', 'Minor Sixth', 'Octave'],
        correctIndex: 1,
        explanation: 'C to G is 7 semitones, forming a Perfect Fifth (the backbone of brass fanfares)!'
    },
    {
        id: 'q2',
        topic: 'Marching Drill Mechanics',
        question: 'In standard marching band step size, how many steps cover 5 yards on an NCAA field?',
        options: ['6 to 5', '8 to 5', '10 to 5', '12 to 5'],
        correctIndex: 1,
        explanation: 'Traditional marching drill uses an 8-to-5 stride (22.5 inches per step)!'
    },
    {
        id: 'q3',
        topic: 'Rhythm & Meter',
        question: 'Which time signature is classified as compound duple meter?',
        options: ['2/4', '3/4', '6/8', '4/4'],
        correctIndex: 2,
        explanation: '6/8 has two main beats with three eighth-note pulses each, making it compound duple!'
    },
    {
        id: 'q4',
        topic: 'Brass & Woodwind Transposition',
        question: 'When a Bb Trumpet or Clarinet plays a written C, what concert pitch actually sounds?',
        options: ['Concert C', 'Concert Bb', 'Concert Eb', 'Concert F'],
        correctIndex: 1,
        explanation: 'Bb instruments sound a major second lower than written, producing Concert Bb!'
    },
    {
        id: 'q5',
        topic: 'Acoustics & Dynamics',
        question: 'What musical term denotes a sudden, sharp accent followed immediately by piano softness?',
        options: ['Crescendo', 'Sforzando-piano (sfp)', 'Staccatissimo', 'Subito Forte'],
        correctIndex: 1,
        explanation: 'Sfp (sforzando-piano) creates that classic explosive impact followed by suspense!'
    },
    {
        id: 'q6',
        topic: 'HBCU Marching Tradition',
        question: 'What is the primary role of the Drum Major during the entrance cadence?',
        options: ['Carry the water', 'Set the tempo, control the ranks & command horns up', 'Play the solo tuba', 'Grade exams'],
        correctIndex: 1,
        explanation: 'The Drum Major sets the marching pace, signals field commands, and drives the band!'
    }
];

export const AcademicCutsceneModal: React.FC<AcademicCutsceneModalProps> = ({
    isOpen,
    type,
    career,
    schoolName,
    onComplete,
    onClose
}) => {
    // Stage in the cutscene: 'INTRO' -> 'ACTION' -> 'FEEDBACK' -> 'SUMMARY'
    const [stage, setStage] = useState<'INTRO' | 'ACTION' | 'FEEDBACK' | 'SUMMARY'>('INTRO');
    const [selectedAction, setSelectedAction] = useState<string | null>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [studyMethod, setStudyMethod] = useState<'THEORY' | 'DRILL' | 'GENERAL'>('THEORY');
    const [currentQuestion] = useState<QuizQuestion>(() => {
        return CLASS_QUESTIONS[Math.floor(Math.random() * CLASS_QUESTIONS.length)];
    });
    const [earnedRewards, setEarnedRewards] = useState<{
        academics: number;
        energy: number;
        skill: number;
        xp: number;
        chemistry: number;
        message: string;
    }>({ academics: 15, energy: 15, skill: 0, xp: 40, chemistry: 0, message: '' });

    if (!isOpen) return null;

    const handleSelectClassChoice = (choiceKey: string) => {
        setSelectedAction(choiceKey);
        soundManager.playClick();

        if (choiceKey === 'ANSWER_QUESTION') {
            // Move to answering the professor's question
            setStage('ACTION');
        } else if (choiceKey === 'TAKE_NOTES') {
            setEarnedRewards({
                academics: 12,
                energy: 12,
                skill: 0,
                xp: 35,
                chemistry: 0,
                message: 'You diligently took detailed lecture notes with clean diagrams. Your exam readiness is top-notch!'
            });
            setStage('FEEDBACK');
        } else if (choiceKey === 'DISCUSS_NEIGHBOR') {
            setEarnedRewards({
                academics: 10,
                energy: 10,
                skill: 0,
                xp: 30,
                chemistry: 15,
                message: 'You compared notes with your section roommate. You both mastered the concept and strengthened section chemistry!'
            });
            setStage('FEEDBACK');
        } else if (choiceKey === 'DESK_PRACTICE') {
            setEarnedRewards({
                academics: 4,
                energy: 15,
                skill: 12,
                xp: 40,
                chemistry: 0,
                message: 'You quietly tapped out fast 16th-note fingerings under the desk! Your musical technique sharpened, though you missed a slide!'
            });
            setStage('FEEDBACK');
        }
    };

    const handleAnswerQuestion = (index: number) => {
        setSelectedAnswer(index);
        const isCorrect = index === currentQuestion.correctIndex;
        if (isCorrect) {
            soundManager.playSuccess();
            setEarnedRewards({
                academics: 18,
                energy: 10,
                skill: 5,
                xp: 60,
                chemistry: 5,
                message: `CORRECT! Professor smiles: "Excellent analysis! That's how a collegiate musician approaches the score."`
            });
        } else {
            soundManager.playError();
            setEarnedRewards({
                academics: 8,
                energy: 12,
                skill: 0,
                xp: 25,
                chemistry: 0,
                message: `Not quite! The professor clarifies: "${currentQuestion.explanation}". You took quick notes and learned from it.`
            });
        }
        setStage('FEEDBACK');
    };

    const handleStartStudySession = (method: 'THEORY' | 'DRILL' | 'GENERAL') => {
        setStudyMethod(method);
        soundManager.playClick();
        setStage('ACTION');
    };

    const handleFinishStudy = (effortChoice: 'INTENSE' | 'BALANCED' | 'COFFEE_BREAK') => {
        let academics = 15;
        let energy = 15;
        let skill = 0;
        let xp = 45;
        let msg = '';

        if (studyMethod === 'THEORY') {
            skill = 8;
            academics = effortChoice === 'INTENSE' ? 20 : 14;
            energy = effortChoice === 'COFFEE_BREAK' ? 8 : (effortChoice === 'INTENSE' ? 22 : 14);
            xp = 55;
            msg = 'Mastered complex modal progressions and ear training intervals in the quiet study corner.';
        } else if (studyMethod === 'DRILL') {
            skill = 14;
            academics = 10;
            energy = effortChoice === 'COFFEE_BREAK' ? 10 : 18;
            xp = 60;
            msg = 'Memorized every coordinate in your drill dot-book for Saturday’s stadium halftime performance!';
        } else {
            academics = effortChoice === 'INTENSE' ? 25 : 18;
            energy = effortChoice === 'COFFEE_BREAK' ? 10 : 20;
            xp = 50;
            msg = 'Crushed homework sets and reviewed study guides. Academic eligibility is rock solid!';
        }

        if (effortChoice === 'COFFEE_BREAK') {
            msg += ' A warm espresso restored your mental stamina!';
        }

        setEarnedRewards({
            academics,
            energy,
            skill,
            xp,
            chemistry: 0,
            message: msg
        });
        soundManager.playSuccess();
        setStage('FEEDBACK');
    };

    const handleFinalConfirm = () => {
        onComplete({
            academicsGained: earnedRewards.academics,
            energyCost: earnedRewards.energy,
            skillGained: earnedRewards.skill,
            xpGained: earnedRewards.xp,
            timeSpentHours: 2,
            summary: earnedRewards.message,
            sectionChemistryGained: earnedRewards.chemistry
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in font-mono">
            <div className="w-full max-w-2xl bg-slate-900 border-4 border-yellow-500 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(234,179,8,0.35)] flex flex-col max-h-[640px]">
                
                {/* Header Banner */}
                <div className="bg-gradient-to-r from-yellow-600 via-yellow-500 to-amber-600 px-6 py-3.5 flex justify-between items-center text-black shadow-md flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <span className="text-2xl">{type === 'CLASS' ? '🏫' : '📚'}</span>
                        <div>
                            <h2 className="font-black text-lg tracking-wider uppercase leading-none">
                                {type === 'CLASS' ? 'ACADEMIC LECTURE & MASTERCLASS' : 'LIBRARY & STUDY HALL SESSION'}
                            </h2>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-black/80">
                                {schoolName} • Student Life
                            </span>
                        </div>
                    </div>
                    <button 
                        onClick={onClose}
                        className="bg-black/20 hover:bg-black/40 text-black font-black w-8 h-8 rounded-full flex items-center justify-center text-sm cursor-pointer transition-colors"
                    >
                        ✕
                    </button>
                </div>

                {/* Main Content Area */}
                <div className="p-6 overflow-y-auto custom-scrollbar flex-grow flex flex-col justify-between gap-6">

                    {/* CLASS MODE: INTRO STAGE */}
                    {type === 'CLASS' && stage === 'INTRO' && (
                        <div className="space-y-5 animate-fade-in">
                            {/* Drawn Classroom Scene Header */}
                            <div className="bg-slate-950 border-2 border-yellow-500/40 rounded-xl relative overflow-hidden shadow-inner">
                                <div className="relative h-36 sm:h-40 w-full overflow-hidden border-b border-yellow-500/30">
                                    <AcademicHallSceneSVG type="CLASS" schoolName={schoolName} />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30 pointer-events-none" />
                                    <div className="absolute top-2 right-3 text-xs font-mono text-yellow-300 bg-black/75 px-2.5 py-1 rounded border border-yellow-600/50">
                                        ROOM 304 • MUSIC HALL
                                    </div>
                                    <div className="absolute bottom-0 left-5 transform scale-[1.15] origin-bottom">
                                        <BandMemberVisual
                                            instrument={InstrumentType.MACE}
                                            showInstrument={false}
                                            uniform={PROFESSOR_UNIFORM}
                                            appearance={PROFESSOR_APP}
                                            scale={1}
                                        />
                                    </div>
                                    <div className="absolute bottom-2 left-28 right-3 bg-black/75 px-3 py-2 rounded-lg border border-yellow-500/30">
                                        <div className="text-[10px] uppercase font-bold text-gray-300">Instructor on Stage</div>
                                        <h3 className="text-base sm:text-lg font-black text-white leading-tight">Professor Hightower</h3>
                                        <p className="text-[11px] text-yellow-300 italic mt-0.5">
                                            "Welcome class. Put your phones away and open your scores."
                                        </p>
                                    </div>
                                </div>

                                <div className="p-3.5 text-xs text-gray-300 leading-relaxed bg-black/40">
                                    The blackboard is filled with four-part chorale harmonies, dynamic markings, and marching coordinate charts. 
                                    Professor Hightower turns to the class with a pointed question. How will you participate today?
                                </div>
                            </div>

                            {/* Player Decision Choices */}
                            <div className="space-y-2.5">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                                    CHOOSE YOUR CLASSROOM APPROACH:
                                </label>

                                <button
                                    onClick={() => handleSelectClassChoice('ANSWER_QUESTION')}
                                    className="w-full text-left bg-gradient-to-r from-blue-900/60 to-slate-800 hover:from-blue-800 hover:to-slate-700 p-4 rounded-xl border border-blue-500/50 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl group-hover:scale-110 transition-transform">🙋‍♂️</span>
                                            <div>
                                                <div className="font-black text-sm text-yellow-400">RAISE HAND & ANSWER THE PROFESSOR</div>
                                                <div className="text-xs text-gray-300">Test your knowledge. Big GPA and XP rewards if answered correctly!</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-green-400 font-bold bg-green-950/60 px-2 py-1 rounded">+GPA & XP</span>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleSelectClassChoice('TAKE_NOTES')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl group-hover:scale-110 transition-transform">📝</span>
                                            <div>
                                                <div className="font-bold text-sm text-white">TAKE METICULOUS LECTURE NOTES</div>
                                                <div className="text-xs text-gray-400">Diligently record every rule and diagram. Steady, reliable GPA gain.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-blue-400 font-bold bg-blue-950/60 px-2 py-1 rounded">+12% GPA</span>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleSelectClassChoice('DISCUSS_NEIGHBOR')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl group-hover:scale-110 transition-transform">👥</span>
                                            <div>
                                                <div className="font-bold text-sm text-white">COMPARE NOTES WITH SECTION ROOMMATE</div>
                                                <div className="text-xs text-gray-400">Collaborate with Jay and Mike to solve the problem together.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-yellow-400 font-bold bg-yellow-950/60 px-2 py-1 rounded">+Chemistry</span>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleSelectClassChoice('DESK_PRACTICE')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-xl group-hover:scale-110 transition-transform">🥁</span>
                                            <div>
                                                <div className="font-bold text-sm text-white">DISCREETLY PRACTICE FINGERINGS UNDER THE DESK</div>
                                                <div className="text-xs text-gray-400">Secretly run drill rhythms and horn fingerings during lecture.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-purple-400 font-bold bg-purple-950/60 px-2 py-1 rounded">+Skill</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* CLASS MODE: QUIZ QUESTION STAGE */}
                    {type === 'CLASS' && stage === 'ACTION' && (
                        <div className="space-y-5 animate-fade-in">
                            <div className="bg-slate-950 p-4 rounded-xl border-2 border-yellow-500/60 shadow">
                                <div className="text-[10px] font-bold text-yellow-400 uppercase tracking-widest mb-1">
                                    QUESTION FROM PROFESSOR • {currentQuestion.topic}
                                </div>
                                <h3 className="text-base sm:text-lg font-black text-white leading-snug">
                                    "{currentQuestion.question}"
                                </h3>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                                    SELECT YOUR ANSWER:
                                </label>

                                {currentQuestion.options.map((option, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => handleAnswerQuestion(idx)}
                                        className="w-full text-left p-4 rounded-xl border-2 border-gray-700 bg-slate-800 hover:bg-slate-700 hover:border-yellow-400 transition-all cursor-pointer flex items-center justify-between group shadow"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-7 h-7 rounded-full bg-gray-900 border border-gray-600 flex items-center justify-center text-xs font-black text-yellow-400 group-hover:border-yellow-400">
                                                {String.fromCharCode(65 + idx)}
                                            </div>
                                            <span className="text-sm font-bold text-gray-100">{option}</span>
                                        </div>
                                        <span className="text-xs text-gray-500 group-hover:text-yellow-400">&rarr;</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* STUDY MODE: INTRO STAGE */}
                    {type === 'STUDY' && stage === 'INTRO' && (
                        <div className="space-y-5 animate-fade-in">
                            {/* Drawn Study Hall Scene Header */}
                            <div className="bg-slate-950 border-2 border-yellow-500/40 rounded-xl relative overflow-hidden shadow-inner">
                                <div className="relative h-36 sm:h-40 w-full overflow-hidden border-b border-yellow-500/30">
                                    <AcademicHallSceneSVG type="STUDY" schoolName={schoolName} />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/30 pointer-events-none" />
                                    <div className="absolute bottom-0 left-5 transform scale-[1.15] origin-bottom">
                                        <BandMemberVisual
                                            instrument={InstrumentType.TRUMPET}
                                            showInstrument={false}
                                            uniform={STUDY_STUDENT_UNIFORM}
                                            appearance={career.appearance || STUDY_STUDENT_APP}
                                            scale={1}
                                        />
                                    </div>
                                    <div className="absolute bottom-2 left-28 right-3 bg-black/75 px-3 py-2 rounded-lg border border-blue-500/30">
                                        <div className="text-[10px] uppercase font-bold text-gray-300">Campus Library Hall</div>
                                        <h3 className="text-base sm:text-lg font-black text-white leading-tight">Quiet Study Lounge</h3>
                                        <p className="text-[11px] text-blue-300 italic mt-0.5">
                                            Oak desks, soft warm lamps, and the sound of autumn rain outside.
                                        </p>
                                    </div>
                                </div>

                                <div className="p-3.5 text-xs text-gray-300 leading-relaxed bg-black/40">
                                    Balancing intense daily band rehearsals with university academics requires deliberate focus. 
                                    What would you like to dedicate your study hall block toward today?
                                </div>
                            </div>

                            <div className="space-y-3">
                                <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                                    SELECT STUDY FOCUS:
                                </label>

                                <button
                                    onClick={() => handleStartStudySession('THEORY')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl group-hover:scale-110 transition-transform">🎼</span>
                                            <div>
                                                <div className="font-bold text-sm text-yellow-400">MUSIC THEORY & SCORE READING</div>
                                                <div className="text-xs text-gray-400">Study interval dictation, chord voicings, and sight-singing.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-yellow-400 font-bold bg-yellow-950/60 px-2 py-1 rounded">+Skill & GPA</span>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleStartStudySession('DRILL')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl group-hover:scale-110 transition-transform">📐</span>
                                            <div>
                                                <div className="font-bold text-sm text-blue-400">DRILL DOT-BOOK & COORDINATE CHARTS</div>
                                                <div className="text-xs text-gray-400">Memorize field drill yard-line sets and interval spacings.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-blue-400 font-bold bg-blue-950/60 px-2 py-1 rounded">+Drill Mastery</span>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleStartStudySession('GENERAL')}
                                    className="w-full text-left bg-slate-800/80 hover:bg-slate-700 p-4 rounded-xl border border-gray-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl group-hover:scale-110 transition-transform">📚</span>
                                            <div>
                                                <div className="font-bold text-sm text-green-400">UNIVERSITY CORE CURRICULUM</div>
                                                <div className="text-xs text-gray-400">Finish homework assignments, read papers, and secure your 4.0 GPA.</div>
                                            </div>
                                        </div>
                                        <span className="text-xs text-green-400 font-bold bg-green-950/60 px-2 py-1 rounded">+Max GPA</span>
                                    </div>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* STUDY MODE: ACTION STAGE */}
                    {type === 'STUDY' && stage === 'ACTION' && (
                        <div className="space-y-5 animate-fade-in">
                            <div className="bg-slate-950 p-5 rounded-xl border-2 border-yellow-500/50 shadow">
                                <div className="text-xs uppercase font-bold text-yellow-400 mb-1">
                                    STUDY FOCUS: {studyMethod}
                                </div>
                                <h3 className="text-lg font-black text-white">
                                    How intensely do you want to work during this block?
                                </h3>
                                <p className="text-xs text-gray-300 mt-2">
                                    Balancing energy consumption with academic gain keeps you ready for marching practice later!
                                </p>
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={() => handleFinishStudy('INTENSE')}
                                    className="w-full text-left p-4 rounded-xl border border-red-500/40 bg-slate-800 hover:bg-slate-700 hover:border-red-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-black text-sm text-red-400">🔥 FULL CRAM SESSION (DEEP FOCUS)</div>
                                            <div className="text-xs text-gray-300">Push through chapter after chapter without a break. Maximum grade impact!</div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-green-400 font-bold block">+22% GPA</span>
                                            <span className="text-[10px] text-red-400 font-mono block">-22 Energy</span>
                                        </div>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleFinishStudy('BALANCED')}
                                    className="w-full text-left p-4 rounded-xl border border-yellow-500/40 bg-slate-800 hover:bg-slate-700 hover:border-yellow-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-black text-sm text-yellow-400">⚖️ BALANCED POMODORO STUDY (RECOMMENDED)</div>
                                            <div className="text-xs text-gray-300">Steady 25-minute focus intervals with brief breaks. Sustainable and healthy.</div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-green-400 font-bold block">+16% GPA</span>
                                            <span className="text-[10px] text-yellow-400 font-mono block">-14 Energy</span>
                                        </div>
                                    </div>
                                </button>

                                <button
                                    onClick={() => handleFinishStudy('COFFEE_BREAK')}
                                    className="w-full text-left p-4 rounded-xl border border-blue-500/40 bg-slate-800 hover:bg-slate-700 hover:border-blue-400 transition-all cursor-pointer group shadow"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="font-black text-sm text-blue-400">☕ LIGHT STUDY WITH CAFE ESPRESSO</div>
                                            <div className="text-xs text-gray-300">Review flashcards while drinking a hot latte. Conserves valuable stamina!</div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-xs text-green-400 font-bold block">+10% GPA</span>
                                            <span className="text-[10px] text-blue-400 font-mono block">-8 Energy</span>
                                        </div>
                                    </div>
                                </button>
                            </div>
                        </div>
                    )}

                    {/* FEEDBACK STAGE (Both Class & Study) */}
                    {stage === 'FEEDBACK' && (
                        <div className="space-y-6 text-center animate-bounce-in my-auto py-4">
                            <div className="w-20 h-20 mx-auto rounded-full bg-yellow-500/20 border-4 border-yellow-400 flex items-center justify-center text-4xl shadow-[0_0_25px_rgba(234,179,8,0.4)]">
                                🎓
                            </div>

                            <div>
                                <h3 className="text-2xl font-black text-yellow-400 tracking-wider">
                                    {type === 'CLASS' ? 'LECTURE BLOCK COMPLETE!' : 'STUDY SESSION CONCLUDED!'}
                                </h3>
                                <p className="text-sm text-gray-200 mt-2 max-w-lg mx-auto bg-black/60 p-4 rounded-xl border border-gray-700 leading-relaxed">
                                    {earnedRewards.message}
                                </p>
                            </div>

                            {/* Rewards Breakdown Grid */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto">
                                <div className="bg-slate-800/90 p-3 rounded-xl border border-green-500/40">
                                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Academics</span>
                                    <span className="text-lg font-black text-green-400 font-mono">+{earnedRewards.academics}%</span>
                                </div>
                                <div className="bg-slate-800/90 p-3 rounded-xl border border-yellow-500/40">
                                    <span className="text-[10px] uppercase font-bold text-gray-400 block">XP Gained</span>
                                    <span className="text-lg font-black text-yellow-400 font-mono">+{earnedRewards.xp}</span>
                                </div>
                                {earnedRewards.skill > 0 && (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-blue-500/40">
                                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Music Skill</span>
                                        <span className="text-lg font-black text-blue-400 font-mono">+{earnedRewards.skill}</span>
                                    </div>
                                )}
                                {earnedRewards.chemistry > 0 && (
                                    <div className="bg-slate-800/90 p-3 rounded-xl border border-purple-500/40">
                                        <span className="text-[10px] uppercase font-bold text-gray-400 block">Section Hype</span>
                                        <span className="text-lg font-black text-purple-400 font-mono">+{earnedRewards.chemistry}</span>
                                    </div>
                                )}
                                <div className="bg-slate-800/90 p-3 rounded-xl border border-red-500/40">
                                    <span className="text-[10px] uppercase font-bold text-gray-400 block">Energy Used</span>
                                    <span className="text-lg font-black text-red-400 font-mono">-{earnedRewards.energy}</span>
                                </div>
                            </div>

                            <div className="pt-4">
                                <Button
                                    onClick={handleFinalConfirm}
                                    className="w-full max-w-sm py-3 text-sm font-black bg-yellow-500 hover:bg-yellow-400 text-black border-2 border-white shadow-[0_0_15px_rgba(234,179,8,0.5)] cursor-pointer"
                                >
                                    RETURN TO CAMPUS &rarr;
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
