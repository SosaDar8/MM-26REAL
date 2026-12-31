import React, { useState, useEffect, useRef } from 'react';

interface LagDetectorProps {
    onEnableRetroMode: () => void;
    isRetroMode: boolean;
}

export const LagDetector: React.FC<LagDetectorProps> = ({ onEnableRetroMode, isRetroMode }) => {
    const [isLagging, setIsLagging] = useState(false);
    const [showWarning, setShowWarning] = useState(false);
    const [hasDismissed, setHasDismissed] = useState(() => {
        try {
            return localStorage.getItem('lagWarningDismissed') === 'true';
        } catch {
            return false;
        }
    });

    const frameCount = useRef(0);
    const lastTime = useRef(performance.now());
    const lagFrames = useRef(0);

    useEffect(() => {
        if (hasDismissed || isRetroMode) return;

        let animationFrameId: number;

        const checkFPS = () => {
            if (document.hidden) {
                frameCount.current = 0;
                lastTime.current = performance.now();
                animationFrameId = requestAnimationFrame(checkFPS);
                return;
            }
            const now = performance.now();
            frameCount.current++;

            if (now - lastTime.current >= 1000) {
                const fps = frameCount.current;
                
                if (fps < 30) {
                    lagFrames.current++;
                    if (lagFrames.current > 3 && !showWarning) {
                        setIsLagging(true);
                        setShowWarning(true);
                    }
                } else {
                    lagFrames.current = 0;
                    setIsLagging(false);
                }

                frameCount.current = 0;
                lastTime.current = now;
            }
            animationFrameId = requestAnimationFrame(checkFPS);
        };

        animationFrameId = requestAnimationFrame(checkFPS);

        return () => cancelAnimationFrame(animationFrameId);
    }, [showWarning, hasDismissed, isRetroMode]);

    if (!showWarning || hasDismissed || isRetroMode) return null;

    const handleDismiss = () => {
        setShowWarning(false);
        setHasDismissed(true);
        try {
            localStorage.setItem('lagWarningDismissed', 'true');
        } catch {
            // ignore storage errors
        }
    };

    const handleRetroMode = () => {
        onEnableRetroMode();
        handleDismiss();
    };

    return (
        <div className="fixed top-4 right-4 z-[100] bg-red-900 border-2 border-red-500 p-4 text-white shadow-lg animate-bounce-in max-w-sm">
            <h3 className="font-bold text-red-300 mb-2 flex items-center gap-2">
                <span>⚠️</span> PERFORMANCE WARNING
            </h3>
            <p className="text-sm mb-4">
                We've detected significant lag. To improve performance, try the following:
            </p>
            <ul className="text-xs list-disc pl-4 mb-4 space-y-1 text-gray-300">
                <li>Close other browser tabs or applications.</li>
                <li>Turn on <strong>Retro Mode</strong> to disable complex effects.</li>
            </ul>
            <div className="flex gap-2">
                <button 
                    onClick={handleRetroMode}
                    className="flex-1 bg-yellow-600 hover:bg-yellow-500 text-black font-bold border border-yellow-400 py-2 text-xs"
                >
                    ENABLE RETRO MODE
                </button>
                <button 
                    onClick={handleDismiss}
                    className="flex-1 bg-red-800 hover:bg-red-700 border border-red-500 py-2 text-xs"
                >
                    DISMISS
                </button>
            </div>
        </div>
    );
};
