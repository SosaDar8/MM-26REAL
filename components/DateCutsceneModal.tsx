import React, { useState } from 'react';
import { DateScenario, DateDialogueChoice } from '../services/campusMapData';
import { CareerState, InstrumentType } from '../types';
import { DEFAULT_UNIFORMS } from '../constants';
import { BandMemberVisual } from './BandMemberVisual';
import { DateLocationSceneSVG } from './SceneArtwork';
import { soundManager } from '../services/soundManager';

interface DateCutsceneModalProps {
    scenario: DateScenario;
    careerState: CareerState;
    onComplete: (outcome: { rating: 'PERFECT' | 'GREAT' | 'OKAY'; points: number; romanceBonus: number; chemistryBonus: number; energyBonus: number }) => void;
    onCancel: () => void;
}

export const DateCutsceneModal: React.FC<DateCutsceneModalProps> = ({ scenario, careerState, onComplete, onCancel }) => {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [totalPoints, setTotalPoints] = useState(0);
    const [selectedChoice, setSelectedChoice] = useState<DateDialogueChoice | null>(null);
    const [showingReaction, setShowingReaction] = useState(false);
    const [currentEmotion, setCurrentEmotion] = useState(scenario.dialogueSteps[0].speakerEmotion);
    const [isFinished, setIsFinished] = useState(false);

    const currentStep = scenario.dialogueSteps[currentStepIndex];

    const handleSelectChoice = (choice: DateDialogueChoice) => {
        setSelectedChoice(choice);
        setShowingReaction(true);
        setCurrentEmotion(choice.expression);
        setTotalPoints(prev => prev + choice.points);
        soundManager.playClick();
    };

    const handleNextStep = () => {
        setShowingReaction(false);
        setSelectedChoice(null);

        if (currentStepIndex + 1 < scenario.dialogueSteps.length) {
            const nextIndex = currentStepIndex + 1;
            setCurrentStepIndex(nextIndex);
            setCurrentEmotion(scenario.dialogueSteps[nextIndex].speakerEmotion);
        } else {
            setIsFinished(true);
            soundManager.playSuccess();
        }
    };

    const getFinalRating = () => {
        const maxPossible = scenario.dialogueSteps.length * 25;
        const ratio = totalPoints / maxPossible;
        if (ratio >= 0.75) return 'PERFECT';
        if (ratio >= 0.45) return 'GREAT';
        return 'OKAY';
    };

    const handleFinish = () => {
        const rating = getFinalRating();
        const outcomeData = scenario.outcomes[rating === 'PERFECT' ? 'perfect' : rating === 'GREAT' ? 'great' : 'okay'];
        onComplete({
            rating,
            points: totalPoints,
            romanceBonus: outcomeData.bonusRomance,
            chemistryBonus: outcomeData.bonusChemistry,
            energyBonus: (outcomeData as any).energyBonus || 0
        });
    };

    // Emotion avatar icon & styling
    const renderEmotionBadge = () => {
        switch (currentEmotion) {
            case 'BLUSHING': return <span className="animate-bounce">🥰</span>;
            case 'FLIRTY': return <span className="animate-pulse">😘</span>;
            case 'LAUGHING': return <span className="animate-spin">😂</span>;
            case 'HAPPY': return <span>✨</span>;
            case 'SURPRISED': return <span className="animate-ping">😲</span>;
            case 'THINKING': return <span>🤔</span>;
            default: return <span>💬</span>;
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className={`relative w-full max-w-4xl h-[620px] bg-gradient-to-b ${scenario.bgTheme} border-4 border-yellow-500 rounded-2xl shadow-[0_0_50px_rgba(234,179,8,0.3)] overflow-hidden flex flex-col font-sans`}>
                
                {/* Header Bar */}
                <div className="bg-black/60 px-6 py-3 border-b border-yellow-500/50 flex justify-between items-center z-20">
                    <div className="flex items-center gap-3">
                        <span className="text-2xl">{scenario.type === 'DATE' ? '💖' : '🎉'}</span>
                        <div>
                            <h2 className="text-lg font-black text-yellow-400 tracking-wide">{scenario.title}</h2>
                            <p className="text-xs text-gray-300">📍 {scenario.locationName} &bull; With <span className="text-white font-bold">{scenario.characterName}</span> ({scenario.characterRole})</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                        <div className="bg-slate-900/80 px-3 py-1.5 rounded-full border border-yellow-500/40 flex items-center gap-2">
                            <span className="text-xs text-yellow-400 font-bold">Vibe Meter:</span>
                            <div className="w-24 h-2.5 bg-slate-700 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-yellow-500 to-pink-500 transition-all duration-500"
                                    style={{ width: `${Math.min(100, (totalPoints / (scenario.dialogueSteps.length * 25)) * 100)}%` }}
                                ></div>
                            </div>
                            <span className="text-xs font-mono font-bold text-pink-400">{totalPoints} pts</span>
                        </div>
                        <button onClick={onCancel} className="text-gray-400 hover:text-white text-xs bg-black/40 px-2.5 py-1 rounded cursor-pointer">Exit</button>
                    </div>
                </div>

                {!isFinished ? (
                    <div className="flex-1 flex flex-col justify-between p-6 relative overflow-hidden">
                        <div className="absolute inset-0 pointer-events-none">
                            <DateLocationSceneSVG locationId={scenario.locationId} locationName={scenario.locationName} />
                            <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/75" />
                        </div>

                        <div className="flex items-center justify-center my-auto z-10">
                            <div className="relative flex flex-col items-center">
                                <div className="transform scale-[1.55] origin-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]">
                                    <BandMemberVisual
                                        instrument={
                                            scenario.characterName.includes('Mike')
                                                ? InstrumentType.SNARE
                                                : scenario.characterName.includes('Sam')
                                                    ? InstrumentType.SAX
                                                    : InstrumentType.TRUMPET
                                        }
                                        showInstrument={false}
                                        uniform={{
                                            ...DEFAULT_UNIFORMS[0],
                                            id: 'date_char',
                                            jacketColor: scenario.characterAvatarColor || '#7c3aed',
                                            pantsColor: '#0f172a',
                                            hatStyle: 'none',
                                            jacketStyle: 'hoodie',
                                            accentColor: '#facc15',
                                        }}
                                        appearance={{
                                            skinColor: scenario.characterName.includes('Tina') ? '#a66a38' : scenario.characterName.includes('Sam') ? '#c68642' : '#7a4b2b',
                                            hairColor: '#1a110b',
                                            hairStyle: scenario.characterName.includes('Tina') ? 3 : 1,
                                            bodyType: 'average',
                                            accessoryId: 0,
                                            height: 1.0,
                                        }}
                                        scale={1.0}
                                    />
                                </div>

                                <div className="absolute -top-6 -right-8 bg-yellow-400 text-black text-2xl p-2 rounded-full border-2 border-black shadow-lg">
                                    {renderEmotionBadge()}
                                </div>

                                <div className="mt-2 bg-black/85 px-4 py-1 rounded-full border border-yellow-500/60 text-xs font-bold text-yellow-300 shadow">
                                    {scenario.characterName} &bull; <span className="text-gray-300">{currentEmotion}</span>
                                </div>
                            </div>
                        </div>

                        {/* Dialogue & Choices Area */}
                        <div className="z-10 bg-slate-900/90 border-2 border-yellow-500/70 rounded-xl p-5 shadow-2xl backdrop-blur-md">
                            {/* Dialogue text */}
                            {!showingReaction ? (
                                <div>
                                    <div className="flex items-center gap-2 mb-2">
                                        <span className="text-yellow-400 font-bold text-sm uppercase tracking-wider">{scenario.characterName}</span>
                                        <span className="text-[10px] text-gray-400">Step {currentStepIndex + 1} of {scenario.dialogueSteps.length}</span>
                                    </div>
                                    <p className="text-base text-white font-medium mb-4 leading-relaxed bg-black/40 p-3.5 rounded-lg border border-gray-700">
                                        "{currentStep.speakerText}"
                                    </p>

                                    {/* Choices */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                        {currentStep.choices.map((choice) => (
                                            <button
                                                key={choice.id}
                                                onClick={() => handleSelectChoice(choice)}
                                                className="text-left bg-slate-800 hover:bg-yellow-600 hover:text-black transition-all p-3 rounded-lg border border-gray-600 hover:border-white shadow-sm flex flex-col justify-between group cursor-pointer"
                                            >
                                                <span className="text-xs font-bold leading-snug group-hover:text-black text-gray-200">{choice.text}</span>
                                                <span className="text-[9px] mt-2 font-mono uppercase px-1.5 py-0.5 rounded bg-black/40 text-yellow-400 group-hover:bg-black group-hover:text-yellow-300 w-fit">
                                                    {choice.tone}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <span className="text-yellow-400 font-bold text-sm uppercase">{scenario.characterName}'s Reaction</span>
                                            <span className="text-xs text-pink-400 font-bold">+{selectedChoice?.points} Affinity</span>
                                        </div>
                                    </div>
                                    <div className="bg-black/50 p-4 rounded-lg border border-pink-500/40 mb-4">
                                        <p className="text-sm text-pink-200 italic mb-2">
                                            You said: "{selectedChoice?.text}"
                                        </p>
                                        <p className="text-base text-white font-medium">
                                            {selectedChoice?.reactionText}
                                        </p>
                                    </div>
                                    <button
                                        onClick={handleNextStep}
                                        className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black text-sm py-2.5 rounded-lg shadow-lg cursor-pointer transition-all"
                                    >
                                        {currentStepIndex + 1 < scenario.dialogueSteps.length ? "CONTINUE CONVERSATION &rarr;" : "COMPLETE DATE & WRAP UP &rarr;"}
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    /* Final Results Summary Card */
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center z-10">
                        <div className="text-7xl mb-3 animate-bounce">
                            {getFinalRating() === 'PERFECT' ? '💖' : getFinalRating() === 'GREAT' ? '✨' : '☕'}
                        </div>
                        
                        <h2 className="text-3xl font-black text-yellow-400 uppercase tracking-widest mb-1">
                            {getFinalRating()} {scenario.type === 'DATE' ? 'DATE' : 'HANGOUT'}!
                        </h2>

                        <p className="text-sm text-gray-200 max-w-lg mb-6 leading-relaxed">
                            {scenario.outcomes[getFinalRating() === 'PERFECT' ? 'perfect' : getFinalRating() === 'GREAT' ? 'great' : 'okay'].text}
                        </p>

                        <div className="grid grid-cols-3 gap-4 bg-slate-900/80 p-4 rounded-xl border border-yellow-500/50 mb-6 w-full max-w-md">
                            <div>
                                <div className="text-[10px] text-gray-400 uppercase font-bold">Vibe Score</div>
                                <div className="text-2xl font-mono font-bold text-yellow-400">{totalPoints} pts</div>
                            </div>
                            <div>
                                <div className="text-[10px] text-gray-400 uppercase font-bold">Romance / Affinity</div>
                                <div className="text-2xl font-mono font-bold text-pink-400">+{scenario.outcomes[getFinalRating() === 'PERFECT' ? 'perfect' : getFinalRating() === 'GREAT' ? 'great' : 'okay'].bonusRomance}</div>
                            </div>
                            <div>
                                <div className="text-[10px] text-gray-400 uppercase font-bold">Band Chemistry</div>
                                <div className="text-2xl font-mono font-bold text-green-400">+{scenario.outcomes[getFinalRating() === 'PERFECT' ? 'perfect' : getFinalRating() === 'GREAT' ? 'great' : 'okay'].bonusChemistry}</div>
                            </div>
                        </div>

                        <button
                            onClick={handleFinish}
                            className="bg-yellow-500 hover:bg-yellow-400 text-black font-black text-base px-8 py-3 rounded-xl shadow-[0_0_20px_rgba(234,179,8,0.5)] cursor-pointer transition-all transform hover:scale-105"
                        >
                            RETURN TO CAMPUS
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
