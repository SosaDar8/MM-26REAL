
import React, { useState } from 'react';
import { MusicTrack, DrumTuningSettings } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { DrumTuningLab } from './DrumTuningLab';
import { DEFAULT_DRUM_TUNING } from '../constants';

interface MusicLibraryProps {
    tracks: MusicTrack[];
    drumTuning?: DrumTuningSettings;
    onSaveTuning?: (tuning: DrumTuningSettings) => void;
    onImport: (track: MusicTrack) => void;
    onDelete?: (id: string) => void;
    onBack: () => void;
}

export const MusicLibrary: React.FC<MusicLibraryProps> = ({ tracks, drumTuning, onSaveTuning, onImport, onDelete, onBack }) => {
    // Note: The Sequencer has been moved to the Director's Laptop (FuseCore app).
    // This component now serves as a playback library viewer.
    const [pendingDelete, setPendingDelete] = useState<string | null>(null);
    const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
    const playingTrackIdRef = React.useRef<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
    const [previewMode, setPreviewMode] = useState<'FULL_BAND' | 'MY_ROSTER'>('FULL_BAND');
    const [showDrumTuningModal, setShowDrumTuningModal] = useState<boolean>(false);
    const [viewingScoreTrack, setViewingScoreTrack] = useState<MusicTrack | null>(null);
    const chantTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

    React.useEffect(() => {
        return () => {
            if (chantTimerRef.current) clearTimeout(chantTimerRef.current);
            playingTrackIdRef.current = null;
            soundManager.stopSpeech();
            soundManager.stopSequence();
            soundManager.stopAudioUrl();
            soundManager.resumeBGMAfterPlayback();
        };
    }, []);

    const filteredTracks = tracks.filter(t => {
        if (selectedCategory === 'SECRET') return !!t.isSecret;
        if (t.isSecret) return false; // Hide secret tracks from standard library views
        if (selectedCategory === 'ALL') return true;
        if (selectedCategory === 'TUBA_BREAKS') return t.category === 'HYPE' || t.title.toLowerCase().includes('tuba') || t.title.toLowerCase().includes('sousa');
        return t.category === selectedCategory;
    });

    const startTrackPlayback = (track: MusicTrack, mode: 'FULL_BAND' | 'MY_ROSTER') => {
        if (chantTimerRef.current) {
            clearTimeout(chantTimerRef.current);
            chantTimerRef.current = null;
        }
        soundManager.pauseBGMForPlayback();
        soundManager.stopSpeech();
        soundManager.stopSequence();
        soundManager.stopAudioUrl();
        playingTrackIdRef.current = track.id;
        setPlayingTrackId(track.id);

        if (track.audioUrl && track.audioUrl.trim() !== '') {
            soundManager.playAudioUrl(track.audioUrl, () => {
                if (playingTrackIdRef.current === track.id) {
                    playingTrackIdRef.current = null;
                    setPlayingTrackId(null);
                }
            });
        } else if (track.lyrics && track.lyrics.trim() !== '') {
            const seq = (track.sequence && track.sequence.length > 0)
                ? track.sequence
                : getCustomTrackSequence(track.category, track.bpm || 120, track.id, track.schoolMusicKey);
            soundManager.startSequence(seq, track.bpm || 120, true, undefined, false);
            soundManager.speakMultiVoiceDialogue(track.lyrics, () => {
                if (playingTrackIdRef.current === track.id) {
                    playingTrackIdRef.current = null;
                    setPlayingTrackId(null);
                }
                soundManager.stopSequence();
                soundManager.resumeBGMAfterPlayback();
            });
        } else if (track.category === 'CHANT') {
            soundManager.playDefenseChant();
            chantTimerRef.current = setTimeout(() => {
                if (playingTrackIdRef.current === track.id) {
                    playingTrackIdRef.current = null;
                    setPlayingTrackId(null);
                    soundManager.resumeBGMAfterPlayback();
                }
            }, 2400);
        } else {
            const seq = (track.sequence && track.sequence.length > 0)
                ? track.sequence
                : getCustomTrackSequence(track.category, track.bpm || 120, track.id, track.schoolMusicKey);
            soundManager.startSequence(seq, track.bpm || 120, true, undefined, mode === 'MY_ROSTER');
        }
    };

    const handleTogglePlay = (track: MusicTrack) => {
        if (playingTrackId === track.id) {
            if (chantTimerRef.current) {
                clearTimeout(chantTimerRef.current);
                chantTimerRef.current = null;
            }
            playingTrackIdRef.current = null;
            soundManager.stopSpeech();
            soundManager.stopSequence();
            soundManager.stopAudioUrl();
            soundManager.resumeBGMAfterPlayback();
            setPlayingTrackId(null);
        } else {
            startTrackPlayback(track, previewMode);
        }
    };

    const handleTogglePreviewMode = () => {
        const nextMode = previewMode === 'FULL_BAND' ? 'MY_ROSTER' : 'FULL_BAND';
        setPreviewMode(nextMode);
        if (playingTrackId) {
            const activeTrack = tracks.find(t => t.id === playingTrackId);
            if (activeTrack) {
                startTrackPlayback(activeTrack, nextMode);
            }
        }
    };

    return (
        <div className="h-full bg-slate-900 text-white p-6 sm:p-8 overflow-hidden flex flex-col">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 pb-4 border-b border-gray-700 gap-3">
                <div>
                    <h1 className="text-3xl sm:text-4xl text-orange-500 font-mono font-black">MUSIC LIBRARY</h1>
                    <p className="text-xs text-gray-400 mt-0.5">
                        Authentic show songs, heavy tuba breaks, groovy cadences, and section callouts
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={handleTogglePreviewMode}
                        className={`text-xs py-2 px-3 rounded font-mono font-bold border cursor-pointer transition-all ${
                            previewMode === 'FULL_BAND'
                                ? 'bg-indigo-700 hover:bg-indigo-600 text-white border-indigo-400'
                                : 'bg-emerald-700 hover:bg-emerald-600 text-white border-emerald-400'
                        }`}
                        title="Switch between hearing the full 14-section arrangement or only sections currently on your roster"
                    >
                        {previewMode === 'FULL_BAND' ? '🎷 FULL BAND' : '👥 MY ROSTER'}
                    </button>
                    <Button 
                        onClick={() => setShowDrumTuningModal(true)} 
                        className="bg-amber-600 hover:bg-amber-500 text-black font-bold flex items-center gap-1.5 text-xs py-2 px-3 border border-amber-300"
                    >
                        <span>🥁</span>
                        <span>TUNE DRUMS</span>
                    </Button>
                    <Button onClick={onBack} variant="secondary">BACK</Button>
                </div>
            </header>

            {/* Category Filter Tabs */}
            <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1 text-xs">
                {[
                    { id: 'ALL', label: 'ALL TRACKS', icon: '🎵' },
                    { id: 'CADENCE', label: 'GROOVY CADENCES', icon: '🥁' },
                    { id: 'TUBA_BREAKS', label: 'TUBA BREAKS & HYPE', icon: '📯' },
                    { id: 'CALLOUT', label: 'INSTRUMENT CALLOUTS', icon: '📢' },
                    { id: 'SHOW', label: 'FIELD SHOWS', icon: '🎺' },
                    { id: 'CHANT', label: 'CHANTS', icon: '📣' },
                    { id: 'SECRET', label: 'SECRET MIXTAPES & PODCASTS', icon: '🎧' }
                ].map(cat => (
                    <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-lg font-bold font-mono whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                            selectedCategory === cat.id
                                ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/30'
                                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                    >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                    </button>
                ))}
            </div>

            <div className="flex-grow bg-slate-950 border-2 border-gray-800 rounded-lg overflow-y-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-900 text-gray-400 text-xs font-mono sticky top-0 z-10">
                        <tr>
                            <th className="p-3 sm:p-4">TITLE</th>
                            <th className="p-3 sm:p-4">SECTION / ARTIST</th>
                            <th className="p-3 sm:p-4">BPM</th>
                            <th className="p-3 sm:p-4">CATEGORY</th>
                            <th className="p-3 sm:p-4">ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {filteredTracks.map(track => {
                            const isTubaSpecial = track.title.toLowerCase().includes('tuba') || track.title.toLowerCase().includes('sousa');
                            const isCallout = track.category === 'CALLOUT';
                            const isCadence = track.category === 'CADENCE';

                            return (
                                <tr key={track.id} className="hover:bg-white/5 transition-colors group">
                                    <td className="p-3 sm:p-4 font-bold text-white">
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={() => handleTogglePlay(track)} 
                                                className={`text-xs px-2.5 py-1 rounded font-black cursor-pointer transition-all shadow ${
                                                    playingTrackId === track.id 
                                                        ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' 
                                                        : 'bg-green-500 hover:bg-green-400 text-black'
                                                }`}
                                            >
                                                {playingTrackId === track.id ? '⏸ STOP' : '▶ PLAY'}
                                            </button>
                                            <span className="text-sm sm:text-base">{track.title}</span>
                                            {track.audioUrl && (
                                                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded font-mono">
                                                    ♪ MP3
                                                </span>
                                            )}
                                            {isTubaSpecial && (
                                                <span className="text-[10px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 px-1.5 py-0.5 rounded font-mono">
                                                    📯 TUBA BREAK
                                                </span>
                                            )}
                                            {track.id === 't_fight_song' && (
                                                <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-1.5 py-0.5 rounded font-mono">
                                                    🏫 FIGHT SONG
                                                </span>
                                            )}
                                            {track.cadenceSeriesName && (
                                                <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded font-mono">
                                                    {track.cadenceSeriesName}
                                                </span>
                                            )}
                                            {isCadence && !track.cadenceSeriesName && (
                                                <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-1.5 py-0.5 rounded font-mono">
                                                    🥁 SIGNATURE
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-3 sm:p-4 text-xs text-gray-300 font-mono">{track.artist}</td>
                                    <td className="p-3 sm:p-4 font-mono text-yellow-500 text-xs">{track.bpm || '---'}</td>
                                    <td className="p-3 sm:p-4">
                                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                            isCallout ? 'bg-red-900 text-red-300 border border-red-700' :
                                            isCadence ? 'bg-purple-900 text-purple-300 border border-purple-700' :
                                            track.category === 'HYPE' ? 'bg-amber-900 text-amber-300 border border-amber-700' :
                                            track.category === 'SHOW' ? 'bg-blue-900 text-blue-300 border border-blue-700' :
                                            'bg-emerald-900 text-emerald-300 border border-emerald-700'
                                        }`}>
                                            {track.category}
                                        </span>
                                    </td>
                                    <td className="p-3 sm:p-4">
                                        <div className="flex gap-2 items-center">
                                            {track.sheetMusicUrl && (
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingScoreTrack(track)}
                                                    className="text-[10px] bg-sky-700 hover:bg-sky-600 text-white border border-sky-400 px-2 py-1 rounded font-mono font-bold cursor-pointer"
                                                >
                                                    📄 SCORE
                                                </button>
                                            )}
                                            {track.isCustom && (
                                                <>
                                                    <span className="text-xs text-gray-500 font-mono">Custom Track</span>
                                                    {onDelete && (
                                                        <button onClick={() => setPendingDelete(track.id)} className="text-red-500 text-xs uppercase hover:text-red-400 font-bold ml-2">
                                                            Delete
                                                        </button>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <div className="mt-4 text-xs text-gray-500 text-center">
                Go to the Director's Office {'>'} Workstation {'>'} FuseCore to create new tracks.
            </div>

            {pendingDelete && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm">
                    <div className="bg-[#111] border-2 border-red-500 p-8 max-w-sm w-full rounded shadow-[0_0_30px_rgba(239,68,68,0.3)]">
                        <h3 className="text-2xl font-black text-red-500 mb-4 uppercase text-center">Delete Track?</h3>
                        <p className="text-gray-400 text-sm text-center mb-8">Are you sure you want to delete this track? This cannot be undone.</p>
                        <div className="flex gap-4">
                            <Button onClick={() => setPendingDelete(null)} variant="secondary" className="flex-1">CANCEL</Button>
                            <Button onClick={() => {
                                if (onDelete) onDelete(pendingDelete);
                                setPendingDelete(null);
                            }} className="flex-1 bg-red-600 hover:bg-red-500 border-red-400 text-white">DELETE</Button>
                        </div>
                    </div>
                </div>
            )}

            {/* DRUM TUNING LAB MODAL */}
            {showDrumTuningModal && (
                <DrumTuningLab 
                    currentTuning={drumTuning || DEFAULT_DRUM_TUNING}
                    onSave={(newTuning) => {
                        soundManager.setDrumTuning(newTuning);
                        if (onSaveTuning) onSaveTuning(newTuning);
                    }}
                    onClose={() => setShowDrumTuningModal(false)}
                />
            )}

            {/* SHEET MUSIC SCORE VIEWER MODAL */}
            {viewingScoreTrack && viewingScoreTrack.sheetMusicUrl && (
                <div className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm">
                    <div className="bg-slate-950 border-2 border-sky-500 rounded-lg w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl">
                        <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-gray-800">
                            <div>
                                <h3 className="text-lg font-black text-white">{viewingScoreTrack.title}</h3>
                                <p className="text-xs text-gray-400 font-mono">{viewingScoreTrack.artist} • {viewingScoreTrack.bpm} BPM</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={viewingScoreTrack.sheetMusicUrl}
                                    download
                                    className="text-xs bg-sky-700 hover:bg-sky-600 text-white border border-sky-400 px-3 py-1.5 rounded font-mono font-bold"
                                >
                                    DOWNLOAD PDF
                                </a>
                                <Button onClick={() => setViewingScoreTrack(null)} variant="secondary" className="text-xs py-1.5 px-3">
                                    CLOSE
                                </Button>
                            </div>
                        </div>
                        <iframe
                            src={viewingScoreTrack.sheetMusicUrl}
                            title={`${viewingScoreTrack.title} Score`}
                            className="w-full flex-grow bg-white"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
