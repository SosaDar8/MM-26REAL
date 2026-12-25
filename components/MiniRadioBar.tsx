import React from 'react';
import { GameState, MusicTrack, RadioStationId } from '../types';
import { getStationInfo, RADIO_STATIONS } from '../services/radioEngine';

interface MiniRadioBarProps {
    isOpen: boolean;
    isPlaying: boolean;
    stationId: RadioStationId;
    currentTrack: MusicTrack | null;
    latestHeadline: string;
    onTogglePlay: () => void;
    onNextTrack: () => void;
    onCycleStation: () => void;
    onOpenStudio: () => void;
    onToggleCollapse: () => void;
    collapsed: boolean;
}

export const MiniRadioBar: React.FC<MiniRadioBarProps> = ({
    isOpen,
    isPlaying,
    stationId,
    currentTrack,
    latestHeadline,
    onTogglePlay,
    onNextTrack,
    onCycleStation,
    onOpenStudio,
    onToggleCollapse,
    collapsed
}) => {
    if (!isOpen) return null;

    const station = getStationInfo(stationId) || RADIO_STATIONS[0];

    if (collapsed) {
        return (
            <button
                type="button"
                onClick={onToggleCollapse}
                className="fixed left-2.5 z-[90] px-2.5 py-1.5 border-2 flex items-center gap-1.5 shadow-xl cursor-pointer transition-transform hover:scale-105"
                style={{
                    bottom: 'max(0.55rem, env(safe-area-inset-bottom))',
                    backgroundColor: 'var(--ui-panel, #0f172a)',
                    borderColor: station.accentColor,
                    color: 'var(--ui-text, #f8fafc)',
                    borderRadius: 'var(--ui-btn-radius, 10px)'
                }}
                title="Expand Yard FM Radio Tuner"
            >
                <span className="text-sm">📻</span>
                <span className="text-[11px] font-black tabular-nums whitespace-nowrap" style={{ color: station.accentColor }}>
                    {station.dial}
                </span>
                {isPlaying && (
                    <span className="flex items-end gap-0.5 h-3" aria-hidden="true">
                        <span className="w-0.5 h-2 bg-emerald-400 animate-pulse" />
                        <span className="w-0.5 h-3 bg-emerald-400 animate-bounce" />
                        <span className="w-0.5 h-1.5 bg-emerald-400 animate-pulse" />
                    </span>
                )}
            </button>
        );
    }

    return (
        <div
            className="fixed left-2.5 z-[90] w-[min(360px,calc(100vw-4.25rem))] border-2 px-2.5 sm:px-3 py-2 shadow-2xl backdrop-blur-md flex flex-col gap-1.5"
            style={{
                bottom: 'max(0.55rem, env(safe-area-inset-bottom))',
                backgroundColor: 'var(--ui-panel, rgba(15, 23, 42, 0.94))',
                borderColor: station.accentColor,
                color: 'var(--ui-text, #f8fafc)',
                borderRadius: 'var(--ui-panel-radius, 12px)'
            }}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <button
                        type="button"
                        onClick={onCycleStation}
                        className="px-2 py-0.5 text-[11px] font-black text-black uppercase whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110"
                        style={{ backgroundColor: station.accentColor, borderRadius: 'var(--ui-btn-radius, 6px)' }}
                        title="Switch FM Station"
                    >
                        {station.dial}
                    </button>
                    <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                            {currentTrack ? currentTrack.title : station.name}
                        </div>
                        <div className="text-[10px] truncate" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                            {station.name} &middot; {isPlaying ? 'On Air' : 'Standby'}
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={onTogglePlay}
                        className="px-2 py-1 text-xs font-bold border border-white/20 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                        title={isPlaying ? 'Pause Radio' : 'Listen Live'}
                    >
                        {isPlaying ? '⏸' : '▶'}
                    </button>
                    <button
                        type="button"
                        onClick={onNextTrack}
                        className="px-2 py-1 text-xs font-bold border border-white/20 hover:bg-white/10 cursor-pointer whitespace-nowrap"
                        title="Next Track"
                    >
                        ⏭
                    </button>
                    <button
                        type="button"
                        onClick={onOpenStudio}
                        className="px-2.5 py-1 text-[10px] font-black uppercase bg-white/10 hover:bg-white/20 border border-white/25 cursor-pointer whitespace-nowrap"
                        title="Open Full Yard FM Radio Studio"
                    >
                        TUNER
                    </button>
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className="px-1.5 py-1 text-[10px] opacity-70 hover:opacity-100 cursor-pointer"
                        title="Minimize Radio"
                    >
                        ▾
                    </button>
                </div>
            </div>

            {latestHeadline && (
                <div
                    className="text-[10px] truncate pt-1 border-t border-white/10"
                    style={{ color: 'var(--ui-muted, #cbd5e1)' }}
                    title={latestHeadline}
                >
                    🎙️ {latestHeadline}
                </div>
            )}
        </div>
    );
};
