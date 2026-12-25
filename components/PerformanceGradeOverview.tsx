import React, { useEffect } from 'react';
import { PerformanceGradeOverviewData } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';

interface PerformanceGradeOverviewProps {
    data: PerformanceGradeOverviewData;
    onContinue: () => void;
    onRetry?: () => void;
    onSaveToVideo?: () => void;
    performanceType?: string;
    schoolColors?: { primary: string; secondary: string };
}

export const PerformanceGradeOverview: React.FC<PerformanceGradeOverviewProps> = ({
    data,
    onContinue,
    onRetry,
    onSaveToVideo,
    performanceType = 'PERFORMANCE',
    schoolColors = { primary: '#1e3a8a', secondary: '#f59e0b' }
}) => {
    const {
        letterGrade,
        rankTitle,
        isVictory,
        playerScore,
        opponentScore,
        opponentName,
        accuracy,
        maxCombo,
        hitNotes,
        totalNotes,
        crowdEnergy,
        standingOvation,
        goodParts,
        messUps,
        judgeCommentary,
        judgeName,
        fansGained,
        fundsEarned,
        trackTitle,
        perfectHits = 0,
        greatHits = 0,
        goodHits = 0,
        missCount = 0,
        earlyHits = 0,
        lateHits = 0,
        crankHits = 0,
        decibels = Math.min(125, Math.floor(75 + (crowdEnergy * 0.45))),
        crowdReactionQuote,
        directorTitle = 'DIRECTOR OF BANDS'
    } = data;

    // Trigger celebratory or disappointed sound on display
    useEffect(() => {
        if (letterGrade === 'S+' || letterGrade === 'A' || (isVictory && letterGrade !== 'F')) {
            soundManager.playTrophyFanfare();
            setTimeout(() => {
                soundManager.playCrowdCheer();
            }, 600);
        } else if (letterGrade === 'D' || letterGrade === 'F' || !isVictory) {
            soundManager.playCrowdBoo();
            setTimeout(() => {
                soundManager.playDirectorWhistle();
            }, 800);
        } else {
            soundManager.playSuccess();
            soundManager.playCrowdCheer();
        }
    }, [letterGrade, isVictory]);

    const getGradeColor = () => {
        switch (letterGrade) {
            case 'S+':
                return {
                    border: 'border-amber-400',
                    bg: 'from-amber-600/30 to-yellow-500/20',
                    text: 'text-amber-300',
                    badge: 'bg-gradient-to-r from-amber-400 to-yellow-300 text-black',
                    shadow: 'shadow-[0_0_50px_rgba(245,158,11,0.6)]'
                };
            case 'A':
                return {
                    border: 'border-emerald-500',
                    bg: 'from-emerald-900/30 to-green-600/20',
                    text: 'text-emerald-400',
                    badge: 'bg-emerald-500 text-black',
                    shadow: 'shadow-[0_0_40px_rgba(16,185,129,0.5)]'
                };
            case 'B':
                return {
                    border: 'border-cyan-500',
                    bg: 'from-cyan-900/30 to-blue-600/20',
                    text: 'text-cyan-400',
                    badge: 'bg-cyan-500 text-black',
                    shadow: 'shadow-[0_0_30px_rgba(6,182,212,0.4)]'
                };
            case 'C':
                return {
                    border: 'border-yellow-600',
                    bg: 'from-yellow-900/30 to-orange-600/20',
                    text: 'text-yellow-400',
                    badge: 'bg-yellow-600 text-white',
                    shadow: 'shadow-[0_0_20px_rgba(202,138,4,0.3)]'
                };
            case 'D':
                return {
                    border: 'border-orange-600',
                    bg: 'from-orange-950/40 to-red-900/20',
                    text: 'text-orange-500',
                    badge: 'bg-orange-600 text-white',
                    shadow: 'shadow-[0_0_20px_rgba(234,88,12,0.3)]'
                };
            case 'F':
            default:
                return {
                    border: 'border-red-600',
                    bg: 'from-red-950/60 to-black',
                    text: 'text-red-500',
                    badge: 'bg-red-600 text-white',
                    shadow: 'shadow-[0_0_40px_rgba(220,38,38,0.6)]'
                };
        }
    };

    const gradeColor = getGradeColor();

    const getCrowdStatusText = () => {
        if (crowdEnergy >= 90) return '🔥 STADIUM ERUPTION (STANDING OVATION)';
        if (crowdEnergy >= 75) return '⚡ ELECTRIC ENERGY (BLEACHERS ROCKING)';
        if (crowdEnergy >= 55) return '👏 SOLID REACTION (CROWD ENGAGED)';
        if (crowdEnergy >= 35) return '😐 LUKEWARM CLAPPING (CROWD RESTLESS)';
        return '💀 DEAD SILENCE & BOOS (OPPONENT FANS CHANTING)';
    };

    const defaultQuote = () => {
        if (crowdEnergy >= 85) {
            return letterGrade === 'S+' 
                ? `"Bruh that halftime run was HISTORIC! They blew the roof off the stadium!" — @BandHead99` 
                : `"That bass line drop had the whole upper deck vibrating!" — @HBCU_Gameday`;
        } else if (crowdEnergy >= 60) {
            return `"Solid sound and sharp lines. The battle in 4th quarter is gonna be wild." — @StandsReporter`;
        } else {
            return `"Band was all over the place on that transition... director looks ready to crash out." — @MarchingTea`;
        }
    };

    return (
        <div className="fixed inset-0 z-[250] bg-black/95 backdrop-blur-md flex flex-col justify-between overflow-y-auto p-3 sm:p-6 font-mono text-white animate-fade-in custom-scrollbar">
            {/* Top Bar / Header */}
            <div className="max-w-6xl w-full mx-auto space-y-4">
                {/* Result Title Banner */}
                <div className={`p-4 rounded-xl border-4 ${isVictory ? 'border-amber-400 bg-gradient-to-r from-amber-950/90 via-black to-yellow-950/90' : 'border-red-600 bg-gradient-to-r from-red-950/90 via-black to-red-950/90'} shadow-2xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-4`}>
                    <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-full flex items-center justify-center text-3xl font-black ${isVictory ? 'bg-amber-400 text-black animate-bounce' : 'bg-red-700 text-white'}`}>
                            {isVictory ? '🏆' : '💀'}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="bg-white/10 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest text-amber-300">
                                    {performanceType} ADJUDICATION
                                </span>
                                {trackTitle && (
                                    <span className="text-gray-400 text-xs">
                                        ♪ "{trackTitle}"
                                    </span>
                                )}
                            </div>
                            <h1 className={`text-2xl sm:text-4xl font-black tracking-tight uppercase italic ${isVictory ? 'text-amber-400' : 'text-red-500'}`}>
                                {isVictory ? 'VICTORY! STADIUM CONQUERED!' : 'DEFEAT! OUT-PLAYED IN THE STANDS'}
                            </h1>
                        </div>
                    </div>

                    {/* Head-to-Head Scores */}
                    <div className="flex items-center gap-4 bg-black/60 px-4 py-2 rounded-lg border border-gray-700">
                        <div className="text-center">
                            <div className="text-[10px] text-gray-400 uppercase font-bold">YOUR SCORE</div>
                            <div className="text-2xl sm:text-3xl font-black text-amber-400">{playerScore.toLocaleString()}</div>
                        </div>
                        {opponentScore > 0 && (
                            <>
                                <div className="text-xl font-black text-gray-600">VS</div>
                                <div className="text-center">
                                    <div className="text-[10px] text-gray-400 uppercase font-bold">{opponentName || 'RIVAL'}</div>
                                    <div className="text-2xl sm:text-3xl font-black text-red-400">{opponentScore.toLocaleString()}</div>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* Grade & Score Summary Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                    {/* Left Column: Grade Card */}
                    <div className={`md:col-span-4 bg-gradient-to-b ${gradeColor.bg} border-4 ${gradeColor.border} ${gradeColor.shadow} rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden`}>
                        <div className="absolute top-2 left-3 text-[10px] uppercase font-black tracking-widest text-gray-400">
                            OFFICIAL DIVISION RATING
                        </div>
                        
                        {/* Animated Letter Grade */}
                        <div className="my-3 relative">
                            <div className={`text-8xl sm:text-9xl font-black ${gradeColor.text} drop-shadow-[0_10px_20px_rgba(0,0,0,0.8)] tracking-tighter animate-pulse`}>
                                {letterGrade}
                            </div>
                            {standingOvation && (
                                <div className="absolute -top-3 -right-6 bg-red-600 text-white text-[9px] font-black px-2 py-1 rounded-full uppercase rotate-12 shadow-md animate-bounce">
                                    OVATION!
                                </div>
                            )}
                        </div>

                        <div className={`text-sm sm:text-base font-black px-4 py-1.5 rounded-full uppercase tracking-wider mb-3 ${gradeColor.badge}`}>
                            {rankTitle}
                        </div>

                        {/* Metric Pills */}
                        <div className="grid grid-cols-2 gap-2 w-full text-xs">
                            <div className="bg-black/60 p-2 rounded border border-gray-800">
                                <div className="text-gray-400 text-[10px]">ACCURACY</div>
                                <div className="text-base font-black text-white">{Math.round(accuracy * 100)}%</div>
                            </div>
                            <div className="bg-black/60 p-2 rounded border border-gray-800">
                                <div className="text-gray-400 text-[10px]">MAX COMBO</div>
                                <div className="text-base font-black text-amber-400">{maxCombo}x</div>
                            </div>
                            <div className="bg-black/60 p-2 rounded border border-gray-800">
                                <div className="text-gray-400 text-[10px]">NOTES HIT</div>
                                <div className="text-base font-black text-green-400">{hitNotes} / {totalNotes}</div>
                            </div>
                            <div className="bg-black/60 p-2 rounded border border-gray-800">
                                <div className="text-gray-400 text-[10px]">CRANK HITS</div>
                                <div className="text-base font-black text-yellow-400">{crankHits}</div>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Crowd Reaction & Decibel Meter */}
                    <div className="md:col-span-8 bg-gray-950 border-2 border-gray-800 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xl">
                        {/* Crowd Energy Gauge */}
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">🏟️</span>
                                    <span className="text-xs font-black uppercase text-gray-300">CROWD ENERGY & STADIUM HYPE</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40">
                                        🔊 {decibels} dB
                                    </span>
                                    <span className={`text-sm font-black ${crowdEnergy >= 75 ? 'text-green-400' : crowdEnergy >= 45 ? 'text-yellow-400' : 'text-red-400'}`}>
                                        {Math.round(crowdEnergy)}%
                                    </span>
                                </div>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full h-4 bg-gray-900 rounded-full overflow-hidden p-0.5 border border-gray-700">
                                <div 
                                    className={`h-full rounded-full transition-all duration-1000 ${
                                        crowdEnergy >= 80 
                                            ? 'bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 animate-pulse' 
                                            : crowdEnergy >= 50 
                                                ? 'bg-gradient-to-r from-cyan-500 to-green-500' 
                                                : 'bg-gradient-to-r from-red-800 to-red-500'
                                    }`}
                                    style={{ width: `${Math.max(5, Math.min(100, crowdEnergy))}%` }}
                                />
                            </div>
                            <div className="text-[11px] font-bold text-gray-400 mt-1 uppercase">
                                {getCrowdStatusText()}
                            </div>
                        </div>

                        {/* Crowd Bleacher Quote */}
                        <div className="bg-black/70 p-3 rounded-xl border border-gray-800 flex items-start gap-3">
                            <span className="text-2xl mt-0.5">📢</span>
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                    BLEACHER SOCIAL PULSE
                                </div>
                                <div className="text-xs sm:text-sm text-yellow-300 italic">
                                    {crowdReactionQuote || defaultQuote()}
                                </div>
                            </div>
                        </div>

                        {/* Rewards / Gains Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div className="bg-blue-950/40 border border-blue-600/40 p-2.5 rounded-lg text-center">
                                <div className="text-[10px] text-blue-300 font-bold uppercase">FANS GAINED</div>
                                <div className="text-lg font-black text-white">+{fansGained.toLocaleString()} 📣</div>
                            </div>
                            <div className="bg-emerald-950/40 border border-emerald-600/40 p-2.5 rounded-lg text-center">
                                <div className="text-[10px] text-emerald-300 font-bold uppercase">BAND FUNDS</div>
                                <div className="text-lg font-black text-emerald-400">+${fundsEarned.toLocaleString()} 💵</div>
                            </div>
                            <div className="col-span-2 sm:col-span-1 bg-purple-950/40 border border-purple-600/40 p-2.5 rounded-lg text-center">
                                <div className="text-[10px] text-purple-300 font-bold uppercase">REPUTATION</div>
                                <div className="text-lg font-black text-purple-300">
                                    {letterGrade === 'S+' ? '+50 EXP 🔥' : letterGrade === 'A' ? '+35 EXP 🌟' : letterGrade === 'B' ? '+20 EXP ✨' : '+5 EXP'}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Good Parts vs Messes Up Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* GOOD PARTS */}
                    <div className="bg-gray-950 border-2 border-emerald-500/50 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 border-b border-emerald-500/30 pb-2 mb-3">
                                <span className="text-xl">🌟</span>
                                <h3 className="text-base font-black text-emerald-400 uppercase tracking-wide">
                                    YOUR GOOD PARTS (SHOW HIGHLIGHTS)
                                </h3>
                            </div>
                            <div className="space-y-2">
                                {goodParts.map((part, idx) => (
                                    <div key={idx} className="flex items-start gap-2 bg-emerald-950/20 border border-emerald-500/20 p-2 rounded-lg text-xs text-gray-200">
                                        <span className="text-emerald-400 font-bold">✔</span>
                                        <span>{part}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Timing Accolades */}
                        <div className="mt-3 pt-2 border-t border-gray-800 flex justify-around text-center text-[11px]">
                            <div>
                                <span className="text-gray-400">PERFECT: </span>
                                <span className="text-emerald-400 font-bold">{perfectHits}</span>
                            </div>
                            <div>
                                <span className="text-gray-400">GREAT: </span>
                                <span className="text-cyan-400 font-bold">{greatHits}</span>
                            </div>
                            <div>
                                <span className="text-gray-400">GOOD: </span>
                                <span className="text-yellow-400 font-bold">{goodHits}</span>
                            </div>
                        </div>
                    </div>

                    {/* MESSES UP */}
                    <div className="bg-gray-950 border-2 border-red-500/50 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 border-b border-red-500/30 pb-2 mb-3">
                                <span className="text-xl">⚠️</span>
                                <h3 className="text-base font-black text-red-400 uppercase tracking-wide">
                                    YOUR MESSES UP (DIRECTOR'S RED INK)
                                </h3>
                            </div>
                            <div className="space-y-2">
                                {messUps.length > 0 ? (
                                    messUps.map((mess, idx) => (
                                        <div key={idx} className="flex items-start gap-2 bg-red-950/20 border border-red-500/20 p-2 rounded-lg text-xs text-gray-200">
                                            <span className="text-red-400 font-bold">✖</span>
                                            <span>{mess}</span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-lg text-xs text-emerald-300 text-center font-bold">
                                        FLAWLESS SHOW! NO MAJOR MISTAKES REGISTERED!
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Timing Flaws */}
                        <div className="mt-3 pt-2 border-t border-gray-800 flex justify-around text-center text-[11px]">
                            <div>
                                <span className="text-gray-400">MISSED NOTES: </span>
                                <span className="text-red-400 font-bold">{missCount}</span>
                            </div>
                            <div>
                                <span className="text-gray-400">RUSHED (EARLY): </span>
                                <span className="text-orange-400 font-bold">{earlyHits}</span>
                            </div>
                            <div>
                                <span className="text-gray-400">DRAGGED (LATE): </span>
                                <span className="text-yellow-400 font-bold">{lateHits}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Director's Critique Card */}
                <div className="bg-gradient-to-r from-gray-950 via-slate-900 to-gray-950 border-2 border-yellow-500/60 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-yellow-500/20 border-2 border-yellow-400 flex items-center justify-center text-3xl shrink-0">
                        👨🏾‍🏫
                    </div>
                    <div className="flex-1 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                            <span className="text-yellow-400 font-black text-sm uppercase">
                                {judgeName}
                            </span>
                            <span className="bg-yellow-500/20 text-yellow-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                                {directorTitle}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-gray-200 italic leading-relaxed">
                            "{judgeCommentary}"
                        </p>
                    </div>
                </div>
            </div>

            {/* Bottom Actions Bar */}
            <div className="max-w-6xl w-full mx-auto mt-6 pt-4 border-t border-gray-800 flex flex-wrap gap-3 justify-end items-center">
                {onSaveToVideo && (
                    <Button 
                        onClick={onSaveToVideo} 
                        className="bg-red-800 hover:bg-red-700 text-white font-bold text-xs sm:text-sm px-5 py-3 border border-red-500"
                    >
                        📹 POST CLIP TO METUBE
                    </Button>
                )}

                {onRetry && (
                    <Button 
                        onClick={onRetry} 
                        variant="secondary"
                        className="text-xs sm:text-sm px-5 py-3"
                    >
                        🔄 RUN IT BACK (RETRY)
                    </Button>
                )}

                <Button 
                    onClick={onContinue} 
                    className="bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-black font-black text-sm sm:text-base px-8 py-3.5 border-2 border-white shadow-[0_0_20px_rgba(34,197,94,0.6)] animate-pulse"
                >
                    CONTINUE & DISMISS ➔
                </Button>
            </div>
        </div>
    );
};
