import React, { useEffect, useState } from 'react';
import { CutsceneData } from '../types';
import { ActivityCutsceneSVG } from './SceneArtwork';

interface CutsceneOverlayProps {
    data: CutsceneData;
    onComplete: () => void;
}

const CUTSCENE_COPY: Record<string, { title: string; subtitle: string; accent: string }> = {
    CLASS: { title: 'Attending Lecture', subtitle: 'Scoring harmony & keeping academics sharp', accent: 'text-yellow-300' },
    STUDY: { title: 'Quiet Study Hall', subtitle: 'Locking in grades & drill charts', accent: 'text-blue-300' },
    EAT: { title: 'Quick Fuel Break', subtitle: 'Stamina Recharged!', accent: 'text-amber-300' },
    DINNER: { title: 'Section Bonding Dinner', subtitle: 'Section Hype Increased!', accent: 'text-orange-300' },
    WORK_BURGER: { title: 'Flipping Burgers (+$$$)', subtitle: 'Working a campus shift at Big Burger Shack', accent: 'text-yellow-300' },
    NAP: { title: 'Recharging in Dorm', subtitle: 'Energy +40', accent: 'text-sky-300' },
    CLUB: { title: 'Party Night', subtitle: 'Hype +20 | Energy -30', accent: 'text-pink-400' },
    PARTY: { title: 'Party Night', subtitle: 'Hype +20 | Energy -30', accent: 'text-pink-400' },
    STAFF_MEETING: { title: 'Staff Strategy Meeting', subtitle: 'Aligning rehearsal blocks & show charts', accent: 'text-cyan-300' },
    PAPERWORK: { title: 'Filing Band Paperwork', subtitle: 'Clearing bus vouchers & budget requests', accent: 'text-emerald-300' },
    RECORD_CLIP: { title: 'Recording Feature Clip', subtitle: 'Capturing crisp studio & horn footage', accent: 'text-red-400' },
};

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({ data, onComplete }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (data.type !== 'PRACTICE') {
            const timer = setTimeout(onComplete, data.duration);
            return () => clearTimeout(timer);
        }
    }, [data, onComplete]);

    const handleInteraction = () => {
        if (data.type !== 'PRACTICE') return;
        const newProgress = Math.min(100, progress + 8);
        setProgress(newProgress);
        if (newProgress >= 100) {
            setTimeout(onComplete, 500);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                handleInteraction();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [progress, data.type]);

    const meta = CUTSCENE_COPY[data.type] || {
        title: data.text || 'In Progress...',
        subtitle: 'Campus & Band Schedule',
        accent: 'text-yellow-300',
    };

    return (
        <div
            className={`fixed inset-0 z-[100] bg-black flex flex-col justify-end relative overflow-hidden ${data.type === 'PRACTICE' ? 'cursor-pointer select-none' : ''}`}
            onClick={handleInteraction}
        >
            <div className="absolute inset-0">
                <ActivityCutsceneSVG type={data.type} customText={data.text} />
                <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/85 pointer-events-none" />
            </div>

            {data.type === 'RECORD_CLIP' && (
                <div className="absolute top-8 right-10 z-20 flex items-center gap-2 bg-black/80 px-3 py-1.5 border border-red-500 animate-pulse">
                    <div className="w-3.5 h-3.5 bg-red-500 rounded-full" />
                    <span className="text-red-400 font-bold font-mono text-sm">REC</span>
                </div>
            )}

            <div className="relative z-20 p-6 sm:p-10 w-full flex flex-col items-center">
                {data.type === 'PRACTICE' ? (
                    <div className="w-full max-w-xl bg-slate-950/90 border-4 border-yellow-400 p-6 text-center shadow-2xl">
                        <h2 className="text-3xl sm:text-4xl font-black text-white uppercase italic tracking-tight mb-4">
                            {data.text || 'DRILL THE SETS'}
                        </h2>
                        <div className="w-full h-7 bg-black border-2 border-white rounded-full overflow-hidden relative shadow-xl">
                            <div
                                className="h-full bg-gradient-to-r from-green-400 to-emerald-600 transition-all duration-200 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                            <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
                                {Math.floor(progress)}%
                            </div>
                        </div>
                        <p className="text-green-300 font-bold mt-3 animate-pulse text-base sm:text-lg">
                            TAP OR PRESS SPACE TO PROGRESS
                        </p>
                    </div>
                ) : (
                    <div className="w-full max-w-2xl bg-slate-950/92 border-4 border-white/80 p-5 sm:p-6 shadow-2xl">
                        <h2 className={`text-2xl sm:text-4xl font-black uppercase italic ${meta.accent}`}>
                            {data.text || meta.title}
                        </h2>
                        <p className="text-sm sm:text-base text-slate-200 font-mono mt-1">{meta.subtitle}</p>
                    </div>
                )}
            </div>
        </div>
    );
};