import React, { useState } from 'react';
import { BandDilemma, BandDilemmaChoice, GameState } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';

interface BandDilemmaModalProps {
    dilemma: BandDilemma;
    gameState: GameState;
    onResolve: (choice: BandDilemmaChoice) => void;
    onClose: () => void;
}

export const BandDilemmaModal: React.FC<BandDilemmaModalProps> = ({
    dilemma,
    gameState,
    onResolve,
    onClose
}) => {
    const [selectedChoice, setSelectedChoice] = useState<BandDilemmaChoice | null>(null);
    const [resolved, setResolved] = useState(false);

    const handleSelect = (choice: BandDilemmaChoice) => {
        setSelectedChoice(choice);
        setResolved(true);
        if (choice.fundsDelta && choice.fundsDelta > 0) {
            soundManager.playSuccess();
        } else if (choice.buffGranted) {
            soundManager.playAirhorn();
            soundManager.playSubBassPunch(1.3);
        } else {
            soundManager.playButtonSound();
        }
        onResolve(choice);
    };

    const getSeverityBadge = () => {
        switch (dilemma.severity) {
            case 'CRISIS':
                return 'bg-red-600 text-white border-red-400 animate-pulse';
            case 'HIGH':
                return 'bg-amber-600 text-white border-amber-400';
            default:
                return 'bg-blue-600 text-white border-blue-400';
        }
    };

    const getCategoryTheme = () => {
        switch (dilemma.category) {
            case 'BATTERY': return { bg: 'from-amber-950 via-neutral-900 to-black', border: 'border-amber-500', accent: 'text-amber-400' };
            case 'BRASS': return { bg: 'from-yellow-950 via-neutral-900 to-black', border: 'border-yellow-500', accent: 'text-yellow-400' };
            case 'TRAVEL': return { bg: 'from-blue-950 via-neutral-900 to-black', border: 'border-blue-500', accent: 'text-blue-400' };
            case 'RIVALRY': return { bg: 'from-red-950 via-neutral-900 to-black', border: 'border-red-500', accent: 'text-red-400' };
            case 'ACADEMIC': return { bg: 'from-emerald-950 via-neutral-900 to-black', border: 'border-emerald-500', accent: 'text-emerald-400' };
            default: return { bg: 'from-purple-950 via-neutral-900 to-black', border: 'border-purple-500', accent: 'text-purple-400' };
        }
    };

    const theme = getCategoryTheme();

    return (
        <div className="fixed inset-0 z-[250] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in font-sans">
            <div className={`bg-[#121214] border-4 ${theme.border} rounded-2xl max-w-xl w-full shadow-[0_0_60px_rgba(234,179,8,0.35)] overflow-hidden flex flex-col`}>
                {/* Header Banner */}
                <div className={`bg-gradient-to-r ${theme.bg} p-4 border-b-2 ${theme.border}/60 flex items-center justify-between relative overflow-hidden`}>
                    {/* Decorative Pixel Grid Accent */}
                    <div className="absolute right-0 top-0 bottom-0 w-32 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none"></div>

                    <div className="flex items-center gap-3.5 z-10">
                        <div className="w-14 h-14 rounded-xl bg-black/80 border-2 border-yellow-400 flex items-center justify-center text-3xl shadow-lg transform -rotate-2">
                            {dilemma.icon}
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-yellow-400/50 bg-black/85 text-yellow-300 font-mono">
                                    🚨 BAND ROOM INCIDENT
                                </span>
                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${getSeverityBadge()}`}>
                                    {dilemma.severity}
                                </span>
                                <span className="text-[9px] font-mono text-gray-400 uppercase hidden sm:inline">
                                    • {dilemma.category}
                                </span>
                            </div>
                            <h2 className="text-base sm:text-xl font-black text-white uppercase tracking-tight">
                                {dilemma.title}
                            </h2>
                        </div>
                    </div>
                    {!resolved && (
                        <button 
                            onClick={onClose}
                            className="text-gray-400 hover:text-white bg-black/40 hover:bg-black/80 w-8 h-8 rounded-full border border-gray-700 flex items-center justify-center font-bold text-sm z-10 cursor-pointer"
                            title="Review later"
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Content Body */}
                <div className="p-4 sm:p-6 space-y-4 max-h-[540px] overflow-y-auto">
                    {/* Speaker Quote Box */}
                    <div className="bg-black/70 border-l-4 border-yellow-400 p-3.5 rounded-r-xl shadow-inner">
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="font-black text-xs text-yellow-400 uppercase tracking-wide">
                                🗣️ {dilemma.speakerName}
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                                • {dilemma.speakerRole}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-200 italic leading-relaxed font-sans">
                            "{dilemma.speakerQuote}"
                        </p>
                    </div>

                    {/* Situation Description */}
                    <div className="bg-[#1c1c20] p-3 rounded-lg border border-neutral-800 text-xs text-gray-300 leading-relaxed font-sans">
                        <span className="font-bold text-white uppercase text-[10px] block mb-1 tracking-wider text-amber-400 font-mono">
                            SITUATION BRIEFING:
                        </span>
                        {dilemma.description}
                    </div>

                    {/* Choices / Actions */}
                    {!resolved ? (
                        <div className="space-y-3 pt-2">
                            <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 font-mono">
                                DIRECTOR'S EXECUTIVE DECISION:
                            </h3>
                            {dilemma.choices.map((choice, idx) => (
                                <button
                                    key={choice.id}
                                    onClick={() => handleSelect(choice)}
                                    className="w-full text-left p-3.5 rounded-xl border-2 border-neutral-700 hover:border-yellow-400 bg-neutral-900/90 hover:bg-neutral-800 transition-all flex flex-col gap-1.5 group shadow-md cursor-pointer transform hover:-translate-x-1"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-black text-sm text-white group-hover:text-yellow-300 transition-colors">
                                            {idx + 1}. {choice.text}
                                        </span>
                                        <span className="text-xs opacity-0 group-hover:opacity-100 text-yellow-400 font-mono font-bold transition-opacity flex items-center gap-1">
                                            <span>EXECUTE</span>
                                            <span>→</span>
                                        </span>
                                    </div>
                                    <div className="text-[11px] font-mono text-amber-400/90 flex items-center gap-1.5">
                                        <span>📊</span>
                                        <span>{choice.impactSummary}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        /* Resolution Outcome Screen */
                        <div className="bg-gradient-to-b from-neutral-900 to-black p-4 sm:p-5 rounded-xl border-2 border-green-500/80 space-y-3 animate-fade-in shadow-xl">
                            <div className="flex items-center gap-2 text-green-400 font-black text-sm uppercase tracking-wide">
                                <span className="animate-bounce">✅</span>
                                <span>DECISION EXECUTED SUCCESSFULLY</span>
                            </div>

                            <p className="text-xs sm:text-sm text-gray-200 leading-relaxed font-sans bg-black/40 p-3 rounded-lg border border-green-500/30">
                                {selectedChoice?.outcomeNote}
                            </p>

                            {/* Stat impacts badges */}
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-neutral-800">
                                {selectedChoice?.fundsDelta !== undefined && selectedChoice.fundsDelta !== 0 && (
                                    <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md ${
                                        selectedChoice.fundsDelta > 0 ? 'bg-green-950 text-green-400 border border-green-600' : 'bg-red-950 text-red-400 border border-red-600'
                                    }`}>
                                        {selectedChoice.fundsDelta > 0 ? `+` : ``}${selectedChoice.fundsDelta.toLocaleString()} FUNDS
                                    </span>
                                )}

                                {selectedChoice?.fansDelta !== undefined && selectedChoice.fansDelta !== 0 && (
                                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-blue-950 text-blue-400 border border-blue-600">
                                        +{selectedChoice.fansDelta.toLocaleString()} FANS
                                    </span>
                                )}

                                {selectedChoice?.buffGranted && (
                                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-amber-950 text-amber-300 border border-amber-500 animate-pulse">
                                        ⚡ BUFF: {selectedChoice.buffGranted.description}
                                    </span>
                                )}
                            </div>

                            <div className="pt-3 flex justify-end">
                                <Button onClick={onClose} variant="success" className="px-6 py-2 text-xs font-black uppercase tracking-wider shadow-lg">
                                    RETURN TO OFFICE
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
