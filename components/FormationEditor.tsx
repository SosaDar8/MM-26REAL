import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GameState, FormationPoint, BandMember, Drill, DrillFrame, InstrumentType } from '../types';
import { GRID_SIZE } from '../constants';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';

interface FormationEditorProps {
  gameState: GameState;
  onSave: (drill: Drill) => void;
  onBack: () => void;
  isTutorial?: boolean;
}

// Section styling helper
const getInstrumentColor = (instrument: string) => {
    const inst = (instrument || '').toUpperCase();
    if (inst.includes('TUBA') || inst.includes('SOUSA')) return { bg: '#1e3a8a', text: '#93c5fd', border: '#60a5fa', name: 'Low Brass' };
    if (inst.includes('TROMBONE') || inst.includes('BARITONE') || inst.includes('EUPHONIUM')) return { bg: '#1d4ed8', text: '#bfdbfe', border: '#93c5fd', name: 'Baritones' };
    if (inst.includes('TRUMPET') || inst.includes('CORNET')) return { bg: '#b45309', text: '#fde68a', border: '#fbbf24', name: 'Trumpets' };
    if (inst.includes('MELLO') || inst.includes('HORN')) return { bg: '#d97706', text: '#fef3c7', border: '#fcd34d', name: 'Mellophones' };
    if (inst.includes('SNARE')) return { bg: '#b91c1c', text: '#fecaca', border: '#f87171', name: 'Snares' };
    if (inst.includes('QUAD') || inst.includes('TENOR')) return { bg: '#991b1b', text: '#fee2e2', border: '#ef4444', name: 'Quads' };
    if (inst.includes('BASS')) return { bg: '#7f1d1d', text: '#fee2e2', border: '#fca5a5', name: 'Bass Drums' };
    if (inst.includes('CYMBAL')) return { bg: '#ca8a04', text: '#fef08a', border: '#facc15', name: 'Cymbals' };
    if (inst.includes('SAX') || inst.includes('CLARINET') || inst.includes('FLUTE') || inst.includes('PICCOLO')) return { bg: '#047857', text: '#a7f3d0', border: '#34d399', name: 'Woodwinds' };
    if (inst.includes('MAJORETTE') || inst.includes('DANCE')) return { bg: '#7e22ce', text: '#e9d5ff', border: '#c084fc', name: 'Majorettes' };
    if (inst.includes('GUARD') || inst.includes('FLAG')) return { bg: '#0f766e', text: '#99f6e4', border: '#2dd4bf', name: 'Color Guard' };
    if (inst.includes('MACE') || inst.includes('MAJOR')) return { bg: '#e11d48', text: '#ffe4e6', border: '#fb7185', name: 'Drum Major' };
    return { bg: '#374151', text: '#f3f4f6', border: '#9ca3af', name: 'Band' };
};

export const FormationEditor: React.FC<FormationEditorProps> = ({ gameState, onSave, onBack, isTutorial = false }) => {
  const initialDrill = gameState.drills.find(d => d.id === gameState.activeDrillId) || gameState.drills[0] || { id: 'default', name: 'Halftime Opener', frames: [{ id: 'f1', order: 0, points: [], name: 'Set 1' }] };
  const [editingDrillId, setEditingDrillId] = useState<string>(initialDrill.id);
  const [drillName, setDrillName] = useState<string>(initialDrill.name);
  
  const [frames, setFrames] = useState<DrillFrame[]>(initialDrill.frames && initialDrill.frames.length > 0 ? initialDrill.frames : [{ id: `f-${Date.now()}`, order: 0, points: [], name: 'Set 1' }]);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [selectedSongs, setSelectedSongs] = useState<string[]>(initialDrill.songs || []);

  // Animated Transition State
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionProgress, setTransitionProgress] = useState(0); // 0.0 to (frames.length - 1)
  const [tempoBpm, setTempoBpm] = useState(144);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [playMetronome, setPlayMetronome] = useState<boolean>(true);
  const [countsPerSet, setCountsPerSet] = useState(16);
  const [showMotionPaths, setShowMotionPaths] = useState(true);
  const [showYardNumbers, setShowYardNumbers] = useState(true);
  const [showGhostPrev, setShowGhostPrev] = useState(false);
  const [loopPlayback, setLoopPlayback] = useState(true);
  const [transitionEase, setTransitionEase] = useState<'SMOOTH' | 'LINEAR'>('SMOOTH');

  const [drillWarnings, setDrillWarnings] = useState<string[]>([]);
  const [godMode, setGodMode] = useState(false);
  const [secretCodeInput, setSecretCodeInput] = useState("");
  const [showHelp, setShowHelp] = useState(false);
  const [editorNotice, setEditorNotice] = useState<string | null>(null);
  const [confirmingSave, setConfirmingSave] = useState(false);

  const animationFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const lastCountClickRef = useRef<number>(-1);

  const currentFrame = frames[currentFrameIndex] || frames[0];

  const toggleSong = (songId: string) => {
      setSelectedSongs(prev => prev.includes(songId) ? prev.filter(s => s !== songId) : [...prev, songId]);
  };

  // Physics Check Logic
  const checkPhysics = () => {
      if (godMode) {
          setDrillWarnings([]);
          return;
      }
      const warnings: string[] = [];
      const MAX_STEP_SIZE = 8; // Max grid units per set

      for (let i = 1; i < frames.length; i++) {
          const prevPoints = frames[i-1].points || [];
          const currPoints = frames[i].points || [];

          currPoints.forEach(p => {
              const prev = prevPoints.find(prevP => prevP.memberId === p.memberId);
              if (prev) {
                  const dist = Math.sqrt(Math.pow(p.x - prev.x, 2) + Math.pow(p.y - prev.y, 2));
                  if (dist > MAX_STEP_SIZE) {
                      const member = gameState.members.find(m => m.id === p.memberId);
                      warnings.push(`Set ${i} ➔ Set ${i+1}: ${member?.name || 'Member'} moves ${dist.toFixed(1)} steps (Max safe: ${MAX_STEP_SIZE})`);
                  }
              }
          });
      }
      setDrillWarnings(warnings);
  };

  useEffect(() => {
      checkPhysics();
  }, [frames, godMode]);

  // Easing function for smooth organic marching deceleration/acceleration
  const easeInOutCubic = (t: number) => {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  // Interpolation Engine (requestAnimationFrame)
  useEffect(() => {
      if (!isTransitioning) {
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
          lastTimeRef.current = null;
          return;
      }

      const totalSets = frames.length;
      if (totalSets <= 1) {
          setIsTransitioning(false);
          return;
      }

      const durationPerSetMs = ((countsPerSet / (tempoBpm / 60)) * 1000) / playbackSpeed;

      const animate = (time: number) => {
          if (lastTimeRef.current === null) {
              lastTimeRef.current = time;
          }
          const delta = time - lastTimeRef.current;
          lastTimeRef.current = time;

          setTransitionProgress(prev => {
              const advance = (delta / durationPerSetMs);
              let next = prev + advance;
              const maxProgress = totalSets - 1;

              if (next >= maxProgress) {
                  if (loopPlayback) {
                      next = 0;
                  } else {
                      next = maxProgress;
                      setIsTransitioning(false);
                  }
              }
              // Sync current frame index with floor of transition progress
              const baseIndex = Math.min(Math.floor(next), totalSets - 1);
              setCurrentFrameIndex(baseIndex);

              // Metronome audio click on each marching count
              if (playMetronome) {
                  const currentCount = Math.floor((next - Math.floor(next)) * countsPerSet);
                  if (currentCount !== lastCountClickRef.current) {
                      lastCountClickRef.current = currentCount;
                      soundManager.playButtonSound();
                  }
              }

              return next;
          });

          animationFrameRef.current = requestAnimationFrame(animate);
      };

      animationFrameRef.current = requestAnimationFrame(animate);

      return () => {
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };
  }, [isTransitioning, frames.length, countsPerSet, tempoBpm, loopPlayback, playbackSpeed, playMetronome]);

  const handleRestart = () => {
      setIsTransitioning(false);
      setTransitionProgress(0);
      setCurrentFrameIndex(0);
  };

  const handleToggleTransition = () => {
      if (isTransitioning) {
          setIsTransitioning(false);
      } else {
          if (frames.length <= 1) {
              addFrame();
          }
          // If at the end, start from 0
          if (transitionProgress >= frames.length - 1) {
              setTransitionProgress(0);
              setCurrentFrameIndex(0);
          }
          setIsTransitioning(true);
      }
  };

  const handleGridClick = (x: number, y: number) => {
    if (!selectedMemberId || isTransitioning) return;

    const currentPoints = [...(currentFrame.points || [])];
    const filteredPoints = currentPoints.filter(p => p.memberId !== selectedMemberId);
    
    const newPoint: FormationPoint = {
      id: `${x}-${y}`,
      x,
      y,
      memberId: selectedMemberId
    };

    const newPoints = [...filteredPoints, newPoint];
    updateFramePoints(currentFrameIndex, newPoints);
    setSelectedMemberId(null);
  };

  const updateFramePoints = (index: number, points: FormationPoint[]) => {
      const newFrames = [...frames];
      newFrames[index] = { ...newFrames[index], points };
      setFrames(newFrames);
  };

  const addFrame = () => {
      const lastFrame = frames[frames.length - 1];
      const newFrame: DrillFrame = {
          id: `f-${Date.now()}-${frames.length}`,
          order: frames.length,
          points: [...(lastFrame?.points || [])],
          name: `Set ${frames.length + 1}`
      };
      setFrames([...frames, newFrame]);
      setCurrentFrameIndex(frames.length);
      setTransitionProgress(frames.length);
  };

  const duplicateFrame = (index: number) => {
      const src = frames[index];
      const newFrame: DrillFrame = {
          id: `f-${Date.now()}-dup`,
          order: index + 1,
          points: src.points ? src.points.map(p => ({ ...p })) : [],
          name: `${src.name} (Copy)`
      };
      const newFrames = [...frames.slice(0, index + 1), newFrame, ...frames.slice(index + 1)];
      setFrames(newFrames);
      setCurrentFrameIndex(index + 1);
  };

  const deleteFrame = () => {
      if (frames.length <= 1) return;
      const newFrames = frames.filter((_, i) => i !== currentFrameIndex);
      setFrames(newFrames);
      const newIdx = Math.max(0, currentFrameIndex - 1);
      setCurrentFrameIndex(newIdx);
      setTransitionProgress(newIdx);
      setIsTransitioning(false);
  };

  // Shape Generators
  const formShape = (type: 'LINE' | 'BLOCK' | 'CIRCLE' | 'WEDGE' | 'DIAGONAL') => {
      const members = gameState.members;
      const points: FormationPoint[] = [];
      const centerX = Math.floor(GRID_SIZE / 2);
      const centerY = Math.floor(GRID_SIZE / 2);

      members.forEach((m, i) => {
          let x = 0, y = 0;
          if (type === 'LINE') {
              x = Math.max(1, Math.min(GRID_SIZE - 2, 2 + i));
              y = centerY;
          } else if (type === 'BLOCK') {
              const cols = 4;
              x = centerX - 2 + (i % cols);
              y = centerY - 2 + Math.floor(i / cols);
          } else if (type === 'CIRCLE') {
              const angle = (i / members.length) * Math.PI * 2;
              const radius = 4;
              x = Math.round(centerX + Math.cos(angle) * radius);
              y = Math.round(centerY + Math.sin(angle) * radius);
          } else if (type === 'WEDGE') {
              const side = i % 2 === 0 ? 1 : -1;
              const step = Math.floor(i / 2);
              x = centerX + (side * step);
              y = centerY - 3 + step;
          } else if (type === 'DIAGONAL') {
              x = Math.max(1, Math.min(GRID_SIZE - 2, 2 + i));
              y = Math.max(1, Math.min(GRID_SIZE - 2, 2 + i));
          }
          
          x = Math.max(0, Math.min(GRID_SIZE - 1, x));
          y = Math.max(0, Math.min(GRID_SIZE - 1, y));

          points.push({ id: `${x}-${y}`, x, y, memberId: m.id });
      });

      updateFramePoints(currentFrameIndex, points);
  };

  const commitSave = () => {
      const updatedDrill: Drill = { id: editingDrillId, name: drillName, frames, songs: selectedSongs };
      onSave(updatedDrill);
      setConfirmingSave(false);
      setEditorNotice("Drill & Set Transitions Saved Successfully!");
      setTimeout(() => setEditorNotice(null), 3200);
  };

  const saveAll = () => {
      if (drillWarnings.length > 0 && !godMode) {
          setConfirmingSave(true);
          return;
      }
      commitSave();
  };

  const createNewShow = () => {
      const newId = `drill-${Date.now()}`;
      setEditingDrillId(newId);
      setDrillName(`New Show ${gameState.drills.length + 1}`);
      setFrames([{ id: `f-${Date.now()}`, order: 0, points: [], name: 'Set 1' }]);
      setCurrentFrameIndex(0);
      setTransitionProgress(0);
      setIsTransitioning(false);
  };

  const loadShow = (id: string) => {
      const drill = gameState.drills.find(d => d.id === id);
      if (drill) {
          setEditingDrillId(drill.id);
          setDrillName(drill.name);
          setFrames(drill.frames && drill.frames.length > 0 ? drill.frames : [{ id: `f-${Date.now()}`, order: 0, points: [], name: 'Set 1' }]);
          setCurrentFrameIndex(0);
          setTransitionProgress(0);
          setIsTransitioning(false);
      }
  };

  // Interpolated marchers calculation for smooth animation rendering
  const interpolatedMarchers = useMemo(() => {
      const total = frames.length;
      if (total === 0) return [];

      const currentIdx = Math.min(Math.floor(transitionProgress), total - 1);
      const nextIdx = Math.min(currentIdx + 1, total - 1);
      const localProgress = transitionProgress - currentIdx;
      const easeVal = transitionEase === 'SMOOTH' ? easeInOutCubic(localProgress) : localProgress;

      const fromFrame = frames[currentIdx] || { points: [] };
      const toFrame = frames[nextIdx] || fromFrame;

      const result: Array<{
          memberId: string;
          member?: BandMember;
          x: number;
          y: number;
          fromX: number;
          fromY: number;
          toX: number;
          toY: number;
          angle: number;
          bobY: number;
          distance: number;
          color: { bg: string; text: string; border: string; name: string };
      }> = [];

      // Collect all placed members in either frame
      const memberIds = new Set<string>();
      (fromFrame.points || []).forEach(p => memberIds.add(p.memberId));
      (toFrame.points || []).forEach(p => memberIds.add(p.memberId));

      memberIds.forEach(id => {
          const fromPt = (fromFrame.points || []).find(p => p.memberId === id);
          const toPt = (toFrame.points || []).find(p => p.memberId === id);

          const fromX = fromPt ? fromPt.x : (toPt ? toPt.x : 0);
          const fromY = fromPt ? fromPt.y : (toPt ? toPt.y : 0);
          const toX = toPt ? toPt.x : fromX;
          const toY = toPt ? toPt.y : fromY;

          const currX = fromX + (toX - fromX) * easeVal;
          const currY = fromY + (toY - fromY) * easeVal;
          const dist = Math.sqrt(Math.pow(toX - fromX, 2) + Math.pow(toY - fromY, 2));

          // Calculate rotation angle
          const angle = dist > 0.01 ? (Math.atan2(toY - fromY, toX - fromX) * 180 / Math.PI) : 0;
          // Step bobbing animation while moving
          const bobY = isTransitioning && dist > 0.1 ? Math.sin(localProgress * Math.PI * (countsPerSet / 2)) * 3 : 0;

          const member = gameState.members.find(m => m.id === id);
          const color = getInstrumentColor(member?.instrument || '');

          result.push({
              memberId: id,
              member,
              x: currX,
              y: currY,
              fromX,
              fromY,
              toX,
              toY,
              angle,
              bobY,
              distance: dist,
              color
          });
      });

      return result;
  }, [frames, transitionProgress, transitionEase, isTransitioning, countsPerSet, gameState.members]);

  const currentSetNumber = Math.min(Math.floor(transitionProgress) + 1, frames.length);
  const nextSetNumber = Math.min(currentSetNumber + 1, frames.length);
  const currentCountInSet = Math.round((transitionProgress - Math.floor(transitionProgress)) * countsPerSet);

  return (
    <div className="flex flex-col h-full bg-[#0f172a] text-white p-3 font-sans select-none overflow-hidden">
      {/* Top Header */}
      <header className="mb-2 flex justify-between items-center bg-slate-900 px-4 py-2 rounded-lg border border-slate-700 shadow-md">
        <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
                <span className="text-xl">📐</span>
                <h2 className="text-xl font-black italic tracking-wider text-yellow-400">DRILL & SET ANIMATOR</h2>
            </div>
            
            <input 
                type="text" 
                value={drillName} 
                onChange={(e) => setDrillName(e.target.value)}
                className="bg-slate-800 text-white px-3 py-1 rounded border border-slate-600 font-mono text-xs focus:border-yellow-400 outline-none w-44"
                placeholder="Show Title"
            />
            
            <select 
                value={editingDrillId} 
                onChange={(e) => loadShow(e.target.value)}
                className="bg-slate-800 text-white px-2 py-1 rounded border border-slate-600 font-mono text-xs cursor-pointer focus:border-yellow-400 outline-none"
            >
                {gameState.drills.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                ))}
                {gameState.drills.every(d => d.id !== editingDrillId) && (
                    <option value={editingDrillId}>{drillName} (Unsaved)</option>
                )}
            </select>
            
            <button onClick={createNewShow} className="bg-slate-800 hover:bg-slate-700 text-gray-200 px-2.5 py-1 rounded text-xs font-bold border border-slate-600 cursor-pointer">
                + New Show
            </button>
            <button onClick={() => setShowHelp(true)} className="bg-blue-900/80 hover:bg-blue-800 text-blue-200 px-2.5 py-1 rounded text-xs font-bold border border-blue-700 cursor-pointer">
                Help / Guide
            </button>

            {godMode && <span className="font-mono text-xs text-yellow-300 font-bold animate-pulse px-2 py-0.5 bg-yellow-900/50 rounded border border-yellow-500">⚡ GOD MODE</span>}
        </div>

        <div className="flex items-center gap-3">
            <div className="text-xs font-mono bg-slate-800 px-3 py-1 rounded border border-slate-700 flex items-center gap-2">
                <span className="text-gray-400">STATUS:</span>
                <span className="font-bold text-green-400">
                    Set {currentSetNumber} {currentSetNumber < frames.length ? `➔ Set ${nextSetNumber}` : '(Final Set)'} • Count {currentCountInSet}/{countsPerSet}
                </span>
            </div>
            {!isTutorial && <Button variant="secondary" onClick={onBack}>Exit</Button>}
            <Button variant="success" onClick={saveAll}>Save Show</Button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex flex-grow gap-3 overflow-hidden">
        
        {/* Left Sidebar: Roster & Section Toolset */}
        <div className="w-72 bg-slate-900 p-3 rounded-lg border border-slate-700 flex flex-col gap-3 overflow-y-auto">
          {/* Quick Shape Presets */}
          <div className="border-b border-slate-700 pb-3">
              <div className="flex justify-between items-center mb-1.5">
                  <h3 className="font-bold text-xs text-gray-300 uppercase tracking-wider">Formation Presets</h3>
                  <span className="text-[10px] text-gray-500 font-mono">Set {currentFrameIndex + 1}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                  <button onClick={() => formShape('LINE')} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 p-1.5 text-[11px] font-bold rounded cursor-pointer transition-colors">Line</button>
                  <button onClick={() => formShape('BLOCK')} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 p-1.5 text-[11px] font-bold rounded cursor-pointer transition-colors">Block</button>
                  <button onClick={() => formShape('CIRCLE')} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 p-1.5 text-[11px] font-bold rounded cursor-pointer transition-colors">Circle</button>
                  <button onClick={() => formShape('WEDGE')} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 p-1.5 text-[11px] font-bold rounded cursor-pointer transition-colors">Wedge</button>
                  <button onClick={() => formShape('DIAGONAL')} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 p-1.5 text-[11px] font-bold rounded cursor-pointer transition-colors">Diagonal</button>
                  <button onClick={() => duplicateFrame(currentFrameIndex)} className="bg-amber-900/60 hover:bg-amber-800 border border-amber-600 p-1.5 text-[11px] font-bold text-amber-200 rounded cursor-pointer transition-colors">Clone Set</button>
              </div>
          </div>

          {/* Animation & Interpolation Controls */}
          <div className="bg-slate-950 p-2.5 rounded border border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold uppercase text-yellow-400">Transition Settings</span>
                  <span className="text-[10px] text-gray-400 font-mono">{tempoBpm} BPM</span>
              </div>

              <div>
                  <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                      <span>Marching Tempo</span>
                      <span>{tempoBpm >= 160 ? 'Fast (160+)' : tempoBpm >= 132 ? 'Show (132-144)' : 'Cadence (120)'}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                      {[120, 132, 144, 160].map(bpm => (
                          <button
                              key={bpm}
                              onClick={() => setTempoBpm(bpm)}
                              className={`py-1 text-[10px] font-bold rounded border cursor-pointer ${tempoBpm === bpm ? 'bg-yellow-500 text-black border-yellow-400' : 'bg-slate-800 border-slate-700 text-gray-300'}`}
                          >
                              {bpm}
                          </button>
                      ))}
                  </div>
              </div>

              <div>
                  <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                      <span>Playback Speed</span>
                      <span className="text-yellow-400 font-bold">{playbackSpeed}x</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                      {[0.5, 1.0, 1.5, 2.0].map(spd => (
                          <button
                              key={spd}
                              onClick={() => setPlaybackSpeed(spd)}
                              className={`py-1 text-[10px] font-bold rounded border cursor-pointer ${playbackSpeed === spd ? 'bg-amber-500 text-black border-amber-400' : 'bg-slate-800 border-slate-700 text-gray-300'}`}
                          >
                              {spd}x
                          </button>
                      ))}
                  </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                  <label className="text-[11px] text-gray-300 font-medium">Counts / Set:</label>
                  <div className="flex gap-1">
                      {[8, 16, 24, 32].map(c => (
                          <button
                              key={c}
                              onClick={() => setCountsPerSet(c)}
                              className={`px-1.5 py-0.5 text-[10px] font-bold rounded border cursor-pointer ${countsPerSet === c ? 'bg-blue-600 text-white border-blue-400' : 'bg-slate-800 border-slate-700 text-gray-400'}`}
                          >
                              {c}
                          </button>
                      ))}
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800">
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-gray-300">
                      <input 
                          type="checkbox" 
                          checked={showMotionPaths} 
                          onChange={(e) => setShowMotionPaths(e.target.checked)} 
                          className="accent-yellow-400 cursor-pointer"
                      />
                      Motion Paths
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-gray-300">
                      <input 
                          type="checkbox" 
                          checked={playMetronome} 
                          onChange={(e) => setPlayMetronome(e.target.checked)} 
                          className="accent-yellow-400 cursor-pointer"
                      />
                      Metronome ⏱
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-gray-300">
                      <input 
                          type="checkbox" 
                          checked={loopPlayback} 
                          onChange={(e) => setLoopPlayback(e.target.checked)} 
                          className="accent-yellow-400 cursor-pointer"
                      />
                      Loop Drill
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-gray-300">
                      <input 
                          type="checkbox" 
                          checked={transitionEase === 'SMOOTH'} 
                          onChange={(e) => setTransitionEase(e.target.checked ? 'SMOOTH' : 'LINEAR')} 
                          className="accent-yellow-400 cursor-pointer"
                      />
                      Smooth Ease
                  </label>
              </div>
          </div>

          {/* Roster Placement List */}
          <div className="flex-grow flex flex-col min-h-0 border-t border-slate-700 pt-2">
              <div className="flex justify-between items-center mb-1">
                  <h3 className="font-bold text-xs text-gray-300 uppercase tracking-wider">Band Roster</h3>
                  <span className="text-[10px] text-gray-500 font-mono">
                      {(currentFrame.points || []).length} / {gameState.members.length} Placed
                  </span>
              </div>
              
              <div className="space-y-1.5 flex-grow overflow-y-auto pr-1 custom-scrollbar">
                {gameState.members.map(member => {
                  const isPlaced = (currentFrame.points || []).some(p => p.memberId === member.id);
                  const isSelected = selectedMemberId === member.id;
                  const sec = getInstrumentColor(member.instrument);
                  
                  return (
                    <div 
                      key={member.id}
                      onClick={() => !isTransitioning && setSelectedMemberId(member.id)}
                      className={`p-2 rounded cursor-pointer border transition-all font-mono text-xs flex items-center justify-between
                        ${isSelected ? 'bg-yellow-400 text-black border-white shadow-lg font-bold' : 'bg-slate-800 border-slate-700 hover:border-slate-500'}
                        ${isPlaced && !isSelected ? 'opacity-70' : 'opacity-100'}
                        ${isTransitioning ? 'cursor-not-allowed opacity-50' : ''}
                      `}
                    >
                      <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: sec.bg, borderColor: sec.border }}></div>
                          <div>
                              <div className="font-bold leading-tight">{member.name}</div>
                              <div className="text-[10px] text-gray-400">{member.instrument}</div>
                          </div>
                      </div>
                      {isPlaced ? (
                          <span className="text-[10px] font-bold text-green-400 bg-green-950/60 px-1.5 py-0.5 rounded border border-green-800">PLACED</span>
                      ) : (
                          <span className="text-[10px] text-gray-500">UNPLACED</span>
                      )}
                    </div>
                  );
                })}
              </div>
          </div>
        </div>

        {/* Center Field & Interactive Grid Area */}
        <div className="flex-grow flex flex-col items-center overflow-hidden bg-slate-900 rounded-lg border border-slate-700 p-3">
            {drillWarnings.length > 0 && (
                <div className="w-full bg-red-950/90 border border-red-500 text-white px-3 py-1.5 rounded text-xs mb-2 flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                        ⚠️ <span>PHYSICS CHECK: {drillWarnings[0]}</span>
                    </span>
                    <span className="text-[10px] text-red-300 font-mono">({drillWarnings.length} total warnings)</span>
                </div>
            )}

            {/* Field Canvas Container */}
            <div className="flex-grow flex items-center justify-center bg-[#15803d] border-4 border-white relative overflow-hidden shadow-2xl w-full rounded-md">
                
                {/* Real Marching Field Texture & Grass Stripes */}
                <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.05)_50%,transparent_50%)] bg-[length:100%_40px] pointer-events-none"></div>

                {/* Yard Lines (50, 40, 30, 20, 10) */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                    {[10, 20, 30, 40, 50, 40, 30, 20, 10].map((yd, idx) => (
                        <div key={idx} className="w-full h-px bg-white/40 relative flex justify-between px-2 text-[10px] font-bold font-mono text-white/50">
                            {showYardNumbers && idx % 2 === 0 && (
                                <>
                                    <span>{yd}</span>
                                    <span>{yd}</span>
                                </>
                            )}
                        </div>
                    ))}
                </div>
                
                {/* College / Pro Hash Marks */}
                <div className="absolute inset-0 flex justify-center pointer-events-none">
                    <div className="w-1/3 border-x-2 border-dashed border-white/30 h-full"></div>
                </div>

                {/* Center 50 Yard Crest */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-white/20 flex items-center justify-center pointer-events-none">
                    <span className="text-3xl font-black text-white/10 italic">50</span>
                </div>

                {/* Motion Path SVG Layer for smoothly connecting Sets */}
                {showMotionPaths && (
                    <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
                        <defs>
                            <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
                                <path d="M 0 0 L 10 5 L 0 10 z" fill="#facc15" opacity="0.8" />
                            </marker>
                        </defs>
                        {interpolatedMarchers.map((m) => {
                            if (m.distance < 0.05) return null;
                            const x1 = ((m.fromX + 0.5) / GRID_SIZE) * 100;
                            const y1 = ((m.fromY + 0.5) / GRID_SIZE) * 100;
                            const x2 = ((m.toX + 0.5) / GRID_SIZE) * 100;
                            const y2 = ((m.toY + 0.5) / GRID_SIZE) * 100;

                            return (
                                <g key={`path-${m.memberId}`}>
                                    <line 
                                        x1={`${x1}%`} 
                                        y1={`${y1}%`} 
                                        x2={`${x2}%`} 
                                        y2={`${y2}%`} 
                                        stroke="#facc15" 
                                        strokeWidth="2" 
                                        strokeDasharray="4 3" 
                                        strokeOpacity="0.6"
                                        markerEnd="url(#arrow)"
                                    />
                                    {/* Origin dot */}
                                    <circle cx={`${x1}%`} cy={`${y1}%`} r="3" fill="#ffffff" opacity="0.4" />
                                </g>
                            );
                        })}
                    </svg>
                )}

                {/* Grid Clickable Overlay (Active when paused) */}
                <div 
                    className="grid gap-px relative z-20 w-full h-full"
                    style={{ 
                        gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
                        gridTemplateRows: `repeat(${GRID_SIZE}, minmax(0, 1fr))`
                    }}
                >
                    {[...Array(GRID_SIZE * GRID_SIZE)].map((_, i) => {
                        const x = i % GRID_SIZE;
                        const y = Math.floor(i / GRID_SIZE);
                        
                        return (
                            <div
                                key={i}
                                onClick={() => handleGridClick(x, y)}
                                className={`border border-white/5 hover:bg-yellow-400/20 cursor-pointer transition-colors relative flex items-center justify-center`}
                                title={`Coordinate: (${x}, ${y})`}
                            >
                                {selectedMemberId && !isTransitioning && (
                                    <div className="w-1 h-1 bg-white/20 rounded-full"></div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Continuous Smooth Interpolated Marcher Dots Layer */}
                <div className="absolute inset-0 pointer-events-none z-30">
                    {interpolatedMarchers.map((m, idx) => {
                        const leftPct = ((m.x + 0.5) / GRID_SIZE) * 100;
                        const topPct = ((m.y + 0.5) / GRID_SIZE) * 100;

                        return (
                            <div 
                                key={`m-${m.memberId}-${idx}`}
                                className="absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out"
                                style={{
                                    left: `${leftPct}%`,
                                    top: `${topPct}%`,
                                    transform: `translate(-50%, calc(-50% + ${m.bobY}px))`
                                }}
                            >
                                <div 
                                    className="w-8 h-8 rounded-full flex flex-col items-center justify-center shadow-lg border-2 relative cursor-pointer"
                                    style={{
                                        backgroundColor: m.color.bg,
                                        borderColor: m.color.border,
                                        color: m.color.text
                                    }}
                                >
                                    <span className="text-[9px] font-black leading-none font-mono">
                                        {m.member?.instrument.substring(0, 2).toUpperCase() || 'BD'}
                                    </span>
                                    <span className="text-[7px] text-white/80 leading-none truncate max-w-[28px]">
                                        {m.member?.name.split(' ')[0] || ''}
                                    </span>

                                    {/* Direction pointer indicator */}
                                    {m.distance > 0.05 && isTransitioning && (
                                        <div 
                                            className="absolute -top-1 w-2 h-2 bg-yellow-400 rotate-45 pointer-events-none"
                                            style={{ transform: `rotate(${m.angle}deg)` }}
                                        ></div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Bottom Timeline & Smooth Transition Playback Controls */}
            <div className="w-full bg-slate-950 p-2.5 rounded-lg border border-slate-800 mt-2 flex flex-col gap-2">
                
                {/* Timeline Scrubbing Bar & Playback Master Controls */}
                <div className="flex flex-wrap items-center gap-2.5 px-1 bg-slate-900/90 p-2 rounded-lg border border-slate-800">
                    {/* Play, Pause, Restart Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                        <button 
                            onClick={handleToggleTransition} 
                            className={`px-3 py-1.5 rounded font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-md transition-all ${
                                isTransitioning ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                            title={isTransitioning ? "Pause Drill Animation" : "Play Smooth Drill Transition"}
                        >
                            <span>{isTransitioning ? '⏸ PAUSE' : '▶ PLAY'}</span>
                        </button>

                        <button 
                            onClick={handleRestart}
                            className="bg-slate-800 hover:bg-slate-700 text-yellow-400 border border-slate-600 px-2.5 py-1.5 rounded text-xs font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                            title="Restart Show from Set 1 Count 0"
                        >
                            <span>⏮ RESTART</span>
                        </button>
                    </div>

                    {/* Timeline Scrubbing Bar */}
                    <div className="flex-grow flex flex-col min-w-[200px]">
                        <div className="flex justify-between items-center text-[11px] font-mono text-gray-400 mb-1">
                            <span className="font-bold text-yellow-400 flex items-center gap-2">
                                <span>📐 SET {currentSetNumber} {currentSetNumber < frames.length ? `➔ SET ${nextSetNumber}` : '(END)'}</span>
                                <span className="bg-slate-800 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-900 font-bold">
                                    COUNT {String(currentCountInSet).padStart(2, '0')} / {countsPerSet}
                                </span>
                            </span>
                            <span className="text-[10px] text-gray-400">{frames.length} Sets Total</span>
                        </div>
                        
                        <input 
                            type="range"
                            min="0"
                            max={Math.max(1, frames.length - 1)}
                            step="0.01"
                            value={transitionProgress}
                            onChange={(e) => {
                                setIsTransitioning(false);
                                const val = parseFloat(e.target.value);
                                setTransitionProgress(val);
                                setCurrentFrameIndex(Math.min(Math.floor(val), frames.length - 1));
                            }}
                            className="w-full accent-yellow-400 h-2 bg-slate-800 rounded-lg cursor-pointer"
                        />
                    </div>

                    {/* Speed Controls Toolbar */}
                    <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded border border-slate-800 shrink-0">
                        <span className="text-[10px] text-gray-400 font-bold uppercase mr-1">Speed:</span>
                        {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(spd => (
                            <button
                                key={spd}
                                onClick={() => setPlaybackSpeed(spd)}
                                className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded cursor-pointer transition-colors ${
                                    playbackSpeed === spd 
                                        ? 'bg-yellow-400 text-black font-black shadow-sm' 
                                        : 'bg-slate-800 text-gray-300 hover:bg-slate-700'
                                }`}
                                title={`Set speed to ${spd}x`}
                            >
                                {spd}x
                            </button>
                        ))}
                    </div>

                    {/* Prev/Next Set & Loop Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                        <button 
                            onClick={() => {
                                setIsTransitioning(false);
                                const prev = Math.max(0, currentFrameIndex - 1);
                                setCurrentFrameIndex(prev);
                                setTransitionProgress(prev);
                            }}
                            disabled={currentFrameIndex === 0}
                            className="bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded text-xs disabled:opacity-30 cursor-pointer font-bold border border-slate-700"
                            title="Previous Set"
                        >
                            ⏮ Set
                        </button>
                        <button 
                            onClick={() => {
                                setIsTransitioning(false);
                                const next = Math.min(frames.length - 1, currentFrameIndex + 1);
                                setCurrentFrameIndex(next);
                                setTransitionProgress(next);
                            }}
                            disabled={currentFrameIndex >= frames.length - 1}
                            className="bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded text-xs disabled:opacity-30 cursor-pointer font-bold border border-slate-700"
                            title="Next Set"
                        >
                            Set ⏭
                        </button>
                        <button 
                            onClick={() => setLoopPlayback(!loopPlayback)}
                            className={`px-2 py-1 rounded text-xs font-bold border cursor-pointer transition-colors ${
                                loopPlayback ? 'bg-blue-900/80 border-blue-500 text-blue-200' : 'bg-slate-800 border-slate-700 text-gray-400'
                            }`}
                            title={loopPlayback ? "Looping Enabled" : "Play Once"}
                        >
                            🔁 {loopPlayback ? 'Loop' : 'Once'}
                        </button>
                    </div>
                </div>

                {/* Set Tiles Selector */}
                <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 custom-scrollbar">
                     {frames.map((f, i) => (
                         <div 
                            key={f.id}
                            onClick={() => { 
                                setIsTransitioning(false);
                                setCurrentFrameIndex(i); 
                                setTransitionProgress(i);
                            }}
                            className={`min-w-[75px] h-12 rounded border-2 flex flex-col items-center justify-center cursor-pointer text-xs flex-shrink-0 transition-all ${
                                currentFrameIndex === i 
                                    ? 'bg-yellow-400 text-black border-white shadow-lg font-black scale-105' 
                                    : 'bg-slate-800 text-gray-300 border-slate-700 hover:bg-slate-700'
                            }`}
                         >
                             <span className="text-[11px] uppercase font-black leading-tight">SET {i+1}</span>
                             <span className="text-[9px] opacity-80">{(f.points || []).length} dots</span>
                         </div>
                     ))}
                     <button 
                        onClick={addFrame} 
                        className="min-w-[50px] h-12 bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 hover:border-yellow-400 text-yellow-400 font-bold text-lg rounded flex items-center justify-center flex-shrink-0 cursor-pointer"
                        title="Add Next Drill Set"
                     >
                        + Set
                     </button>
                     <Button onClick={deleteFrame} variant="danger" disabled={frames.length <= 1} className="h-12 text-xs flex-shrink-0">
                         Del Set
                     </Button>
                </div>
            </div>
        </div>
      </div>

      {editorNotice && (
          <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[120] bg-emerald-950 border-2 border-emerald-400 text-emerald-100 px-5 py-2.5 rounded-lg text-xs font-black shadow-2xl">
              {editorNotice}
          </div>
      )}

      {confirmingSave && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <div className="bg-slate-900 border-2 border-amber-400 p-6 rounded-xl max-w-md shadow-2xl text-sm">
                  <h3 className="text-lg font-black text-amber-400 uppercase mb-2">Spacing & Physics Warning</h3>
                  <p className="text-gray-200 mb-4">
                      Some marchers move very far between sets ({drillWarnings.length} warning{drillWarnings.length > 1 ? 's' : ''}). Save drill transitions anyway?
                  </p>
                  <div className="flex justify-end gap-2">
                      <Button variant="secondary" onClick={() => setConfirmingSave(false)}>Cancel</Button>
                      <Button variant="primary" onClick={commitSave}>Save Anyway</Button>
                  </div>
              </div>
          </div>
      )}

      {/* Help Modal */}
      {showHelp && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
              <div className="bg-slate-900 border-2 border-yellow-500 p-6 rounded-xl max-w-lg shadow-2xl relative text-sm">
                  <h2 className="text-2xl text-yellow-400 font-black mb-3 border-b border-slate-700 pb-2">
                      How to Animate Drill Sets
                  </h2>
                  <ul className="list-disc pl-5 space-y-2 text-gray-200">
                      <li><strong>Place Marchers:</strong> Select a musician from the Roster on the left, then click any coordinate on the football field to place their dot.</li>
                      <li><strong>Create Next Set:</strong> Click <code>+ Set</code> to create Set 2. The members from Set 1 will be duplicated as your starting point. Move them to their new positions.</li>
                      <li><strong>Smooth Interpolation:</strong> Press <code>▶ PLAY TRANSITION</code>. The engine calculates the exact path every marcher takes across the yard lines and animates their marching steps in real time!</li>
                      <li><strong>Scrub Timeline:</strong> Drag the yellow scrub bar to inspect any count between sets.</li>
                      <li><strong>Tempo & Counts:</strong> Adjust marching tempo (120 to 160 BPM) and step count (8, 16, 24, or 32 counts per transition).</li>
                  </ul>
                  <div className="mt-5 flex justify-end">
                      <Button variant="primary" onClick={() => setShowHelp(false)}>Got It</Button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
