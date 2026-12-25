import React, { useState } from 'react';
import { GameState, MusicTrack, RadioBroadcastItem, RadioStationId } from '../types';
import { getStationInfo, getTracksForStation, RADIO_STATIONS } from '../services/radioEngine';
import { Button } from './Button';

interface BandRadioModalProps {
    isOpen: boolean;
    onClose: () => void;
    gameState: GameState;
    isPlaying: boolean;
    stationId: RadioStationId;
    currentTrack: MusicTrack | null;
    broadcastLog: RadioBroadcastItem[];
    onSelectStation: (stationId: RadioStationId) => void;
    onTogglePlay: () => void;
    onPlayTrack: (track: MusicTrack) => void;
    onNextTrack: () => void;
    onPrevTrack: () => void;
    onSubmitDedication: (message: string, requestTrackId?: string) => void;
}

export const BandRadioModal: React.FC<BandRadioModalProps> = ({
    isOpen,
    onClose,
    gameState,
    isPlaying,
    stationId,
    currentTrack,
    broadcastLog,
    onSelectStation,
    onTogglePlay,
    onPlayTrack,
    onNextTrack,
    onPrevTrack,
    onSubmitDedication
}) => {
    const [dedicationText, setDedicationText] = useState('');
    const [requestedTrackId, setRequestedTrackId] = useState<string>('');
    const [sentFeedback, setSentFeedback] = useState<string | null>(null);

    if (!isOpen) return null;

    const activeStation = getStationInfo(stationId);
    const stationQueue = getTracksForStation(stationId, gameState.musicLibrary);
    const allPlayableTracks = (gameState.musicLibrary || []).filter(
        t => (t.sequence && t.sequence.length > 0) || (t.audioUrl && t.audioUrl.trim() !== '')
    );

    const handleSendShoutout = (e: React.FormEvent) => {
        e.preventDefault();
        if (!dedicationText.trim() && !requestedTrackId) return;
        onSubmitDedication(dedicationText.trim(), requestedTrackId || undefined);
        setDedicationText('');
        setRequestedTrackId('');
        setSentFeedback('Live on the airwaves! Your bandmates & fans heard your shoutout (+Fans).');
        setTimeout(() => setSentFeedback(null), 4000);
    };

    return (
        <div className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
            <div
                className="w-full max-w-5xl max-h-[90vh] flex flex-col border-4 overflow-hidden shadow-2xl"
                style={{
                    backgroundColor: 'var(--ui-bg, #090d16)',
                    borderColor: activeStation.accentColor,
                    color: 'var(--ui-text, #f8fafc)',
                    borderRadius: 'var(--ui-panel-radius, 12px)'
                }}
            >
                {/* Header */}
                <div
                    className="px-6 py-4 flex items-center justify-between gap-4 border-b border-white/15 shrink-0"
                    style={{ backgroundColor: 'var(--ui-panel, #111827)' }}
                >
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">📻</span>
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black tracking-wide uppercase">
                                Yard FM Broadcast Studio
                            </h2>
                            <p className="text-xs" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                5 Live Marching Band &amp; HBCU Radio Stations &middot; DJs React to Your Season
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button onClick={onTogglePlay} variant={isPlaying ? 'success' : 'primary'} className="!py-2 !px-4 text-xs whitespace-nowrap">
                            {isPlaying ? '⏸ PAUSE RADIO' : '▶ TUNE IN LIVE'}
                        </Button>
                        <Button onClick={onClose} variant="secondary" className="!py-2 !px-4 text-xs whitespace-nowrap">
                            CLOSE
                        </Button>
                    </div>
                </div>

                {/* Station Presets Bar */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 p-4 border-b border-white/10 shrink-0" style={{ backgroundColor: 'var(--ui-subtle, #060911)' }}>
                    {RADIO_STATIONS.map(st => {
                        const selected = st.id === stationId;
                        return (
                            <button
                                key={st.id}
                                type="button"
                                onClick={() => onSelectStation(st.id)}
                                className={`p-3 text-left border-2 transition-all cursor-pointer flex flex-col justify-between ${
                                    selected ? 'scale-[1.01] shadow-lg' : 'opacity-75 hover:opacity-100'
                                }`}
                                style={{
                                    backgroundColor: selected ? 'var(--ui-panel, #1e293b)' : 'transparent',
                                    borderColor: selected ? st.accentColor : 'rgba(255,255,255,0.14)',
                                    borderRadius: 'var(--ui-panel-radius, 8px)'
                                }}
                            >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="text-base font-black tabular-nums" style={{ color: st.accentColor }}>
                                        {st.dial}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase opacity-75">{st.vibe}</span>
                                </div>
                                <div className="font-bold text-sm truncate">{st.name}</div>
                                <div className="text-[11px] truncate opacity-75">{st.djName}</div>
                            </button>
                        );
                    })}
                </div>

                {/* Body 2 Columns */}
                <div className="flex-grow overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left: Now Playing Tuner & Dedication Booth */}
                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <div
                            className="p-5 border-2 flex flex-col gap-4"
                            style={{
                                backgroundColor: 'var(--ui-panel, #111827)',
                                borderColor: activeStation.accentColor,
                                borderRadius: 'var(--ui-panel-radius, 10px)'
                            }}
                        >
                            <div className="flex items-center justify-between text-xs uppercase tracking-wider font-bold">
                                <span style={{ color: activeStation.accentColor }}>
                                    {activeStation.dial} &middot; {activeStation.name}
                                </span>
                                <span className={isPlaying ? 'text-emerald-400' : 'text-amber-300'}>
                                    {isPlaying ? '● ON AIR' : '○ STANDBY'}
                                </span>
                            </div>

                            <div>
                                <div className="text-2xl font-black leading-tight">
                                    {currentTrack ? currentTrack.title : 'Select a Track to Spin'}
                                </div>
                                <div className="text-xs mt-1" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                    {currentTrack
                                        ? `${currentTrack.artist} · ${currentTrack.bpm} BPM · ${currentTrack.category}`
                                        : activeStation.tagline}
                                </div>
                            </div>

                            {/* Equalizer Visualizer Bars */}
                            <div className="h-14 bg-black/50 border border-white/10 rounded px-3 flex items-end justify-between gap-1 py-2" aria-hidden="true">
                                {[35, 70, 55, 92, 64, 80, 48, 95, 72, 58, 86, 42, 76, 62, 88, 50].map((h, idx) => (
                                    <div
                                        key={idx}
                                        className={`flex-1 rounded-t transition-all ${isPlaying ? 'animate-pulse' : 'opacity-30'}`}
                                        style={{
                                            height: isPlaying ? `${Math.max(20, ((h + idx * 7) % 90) + 10)}%` : '22%',
                                            backgroundColor: activeStation.accentColor,
                                            animationDelay: `${idx * 65}ms`
                                        }}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center gap-2">
                                <Button onClick={onPrevTrack} variant="secondary" className="flex-1 !py-2 text-xs whitespace-nowrap">
                                    ⏮ PREV
                                </Button>
                                <Button onClick={onTogglePlay} variant="primary" className="flex-1 !py-2 text-xs whitespace-nowrap">
                                    {isPlaying ? '⏸ PAUSE' : '▶ PLAY'}
                                </Button>
                                <Button onClick={onNextTrack} variant="secondary" className="flex-1 !py-2 text-xs whitespace-nowrap">
                                    NEXT ⏭
                                </Button>
                            </div>
                        </div>

                        {/* Live Dedication & Song Request Booth */}
                        <form
                            onSubmit={handleSendShoutout}
                            className="p-4 border border-white/15 flex flex-col gap-3"
                            style={{
                                backgroundColor: 'var(--ui-panel, #111827)',
                                borderRadius: 'var(--ui-panel-radius, 10px)'
                            }}
                        >
                            <div>
                                <h3 className="text-sm font-black uppercase">Call Into Studio (Live Shoutout)</h3>
                                <p className="text-[11px]" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                    Dedicate a track to your section or hype up your fans across the campus airwaves.
                                </p>
                            </div>

                            <select
                                value={requestedTrackId}
                                onChange={(e) => setRequestedTrackId(e.target.value)}
                                className="w-full bg-black/50 border border-white/20 px-3 py-2 text-xs text-white rounded"
                            >
                                <option value="">Auto-pick station rotation track...</option>
                                {allPlayableTracks.map(track => (
                                    <option key={track.id} value={track.id}>
                                        {track.title} ({track.category} · {track.bpm} BPM){track.isCustom ? ' ★ Custom' : ''}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="text"
                                maxLength={120}
                                value={dedicationText}
                                onChange={(e) => setDedicationText(e.target.value)}
                                placeholder="e.g. Shoutout to the Snare Line & Tubas after that Homecoming W!"
                                className="w-full bg-black/50 border border-white/20 px-3 py-2 text-xs text-white rounded outline-none focus:border-amber-400"
                            />

                            <Button type="submit" variant="success" className="w-full !py-2 text-xs font-black uppercase">
                                🎙️ BROADCAST ON AIR &amp; REQUEST
                            </Button>

                            {sentFeedback && (
                                <div className="text-xs text-emerald-400 font-bold text-center">
                                    ✓ {sentFeedback}
                                </div>
                            )}
                        </form>
                    </div>

                    {/* Right: Station Track Queue + Live On-Air Feed */}
                    <div className="lg:col-span-7 flex flex-col gap-4">
                        <div
                            className="p-4 border border-white/15 flex flex-col gap-2"
                            style={{
                                backgroundColor: 'var(--ui-panel, #111827)',
                                borderRadius: 'var(--ui-panel-radius, 10px)'
                            }}
                        >
                            <div className="flex items-center justify-between mb-1">
                                <h3 className="text-sm font-black uppercase">Station Rotation ({stationQueue.length} Tracks)</h3>
                                <span className="text-[11px]" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                    Click any track to spin immediately
                                </span>
                            </div>
                            <div className="max-h-52 overflow-y-auto divide-y divide-white/10 pr-1">
                                {stationQueue.map(track => {
                                    const active = currentTrack?.id === track.id;
                                    return (
                                        <button
                                            key={track.id}
                                            type="button"
                                            onClick={() => onPlayTrack(track)}
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between gap-3 hover:bg-white/10 transition-colors cursor-pointer ${
                                                active ? 'bg-white/10' : ''
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="text-xs font-bold truncate" style={{ color: active ? activeStation.accentColor : 'inherit' }}>
                                                    {active && isPlaying ? '▶ ' : ''}{track.title}
                                                    {track.isCustom ? ' ★' : ''}
                                                </div>
                                                <div className="text-[10px]" style={{ color: 'var(--ui-muted, #94a3b8)' }}>
                                                    {track.artist} &middot; {track.category}
                                                </div>
                                            </div>
                                            <span className="text-[11px] font-mono tabular-nums shrink-0 opacity-80">
                                                {track.bpm} BPM &middot; {track.duration}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div
                            className="p-4 border border-white/15 flex flex-col gap-2 flex-grow"
                            style={{
                                backgroundColor: 'var(--ui-panel, #111827)',
                                borderRadius: 'var(--ui-panel-radius, 10px)'
                            }}
                        >
                            <h3 className="text-sm font-black uppercase">Live DJ Desk &amp; Caller Wall</h3>
                            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                                {broadcastLog.length === 0 ? (
                                    <div className="text-xs opacity-60 py-6 text-center">
                                        Tune into any station or send a dedication to light up the Yard FM broadcast feed.
                                    </div>
                                ) : (
                                    broadcastLog.map(item => (
                                        <div
                                            key={item.id}
                                            className="p-3 bg-black/40 border border-white/10 rounded text-xs space-y-1"
                                        >
                                            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                                                <span style={{ color: getStationInfo(item.stationId).accentColor }}>
                                                    🎙️ {item.djName} ({getStationInfo(item.stationId).dial})
                                                </span>
                                                <span className="opacity-60 tabular-nums">{item.timestamp}</span>
                                            </div>
                                            <p className="leading-relaxed">{item.message}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
