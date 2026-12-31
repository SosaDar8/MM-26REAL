
import React, { useState, useEffect, useMemo } from 'react';
import { RhythmGame, RhythmPerformanceStats } from './RhythmGame';
import { Button } from './Button';
import { generateAnnouncerCommentary } from '../services/geminiService';
import { DirectorTrait, Uniform, BandIdentity, BattleMove, BattleMoveType, BandMember, InstrumentType, GameState, MusicTrack } from '../types';
import { BandMemberVisual } from './BandMemberVisual';
import { getRandomAppearance, generateOpponentIdentity, BATTLE_MOVES, DEFAULT_UNIFORMS, getSectionDisplayName } from '../constants';
import { soundManager } from '../services/soundManager';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { applySchoolSignatureTracks } from '../services/schoolMusicEngine';
import { HackerMenu } from './HackerMenu';
import { PerformanceGradeOverview } from './PerformanceGradeOverview';
import { evaluatePerformance } from '../services/gradeEvaluator';
import { PerformanceGradeOverviewData } from '../types';
import { stadiumClassicArt, drumlineCloseupArt } from '../services/artAssets';

interface StandBattleProps {
  onWin: (reward: number) => void;
  onLose: () => void;
  directorTrait?: DirectorTrait; 
  playerUniform?: Uniform;
  dmUniform?: Uniform;
  majoretteUniform?: Uniform;
  guardUniform?: Uniform;
  identity?: BandIdentity;
  opponentName?: string;
  members?: BandMember[]; // Pass in actual members for visualization
  gameState?: GameState;
  setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
  battleType?: string;
  onExit?: () => void;
  isArcade?: boolean;
}

export const StandBattle: React.FC<StandBattleProps> = ({ 
    onWin, 
    onLose, 
    onExit,
    directorTrait, 
    playerUniform = DEFAULT_UNIFORMS[0],
    dmUniform,
    majoretteUniform,
    guardUniform,
    identity,
    opponentName = "RIVALS",
    members = [],
    gameState,
    setGameState,
    battleType,
    isArcade = false
}) => {
  const [phase, setPhase] = useState<'SELECT_MOVE' | 'BATTLE_RESOLUTION' | 'RHYTHM_GAME' | 'OPPONENT_TURN' | 'ROUND_RESULT'>('SELECT_MOVE');
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [round, setRound] = useState(1);
  const [announcerText, setAnnouncerText] = useState(
      battleType === 'DRUMLINE' 
          ? "DRUMLINE DUEL! LAY DOWN THE CHOPS!" 
          : isArcade 
              ? "ARCADE DUEL! CHOOSE YOUR ATTACK!" 
              : "CHOOSE YOUR ATTACK!"
  );
  const [showHackerMenu, setShowHackerMenu] = useState(false);
  
  // RPG State
  const [selectedMove, setSelectedMove] = useState<BattleMove | null>(null);
  const [opponentMove, setOpponentMove] = useState<BattleMove | null>(null);
  const [advantage, setAdvantage] = useState<'PLAYER' | 'OPPONENT' | 'NEUTRAL'>('NEUTRAL');
  const [multiplier, setMultiplier] = useState(1.0);
  
  // Round results
  const [lastPlayerScore, setLastPlayerScore] = useState(0);
  const [lastOpponentScore, setLastOpponentScore] = useState(0);
  const [playedTracks, setPlayedTracks] = useState<any[]>([]);
  const [oppTrack, setOppTrack] = useState<any | undefined>(undefined);
  const [battleEvaluation, setBattleEvaluation] = useState<PerformanceGradeOverviewData | null>(null);
  const [battleWinState, setBattleWinState] = useState<boolean>(false);

  // Dynamic Groove Theft Counter-Strike State
  const [theftActive, setTheftActive] = useState(false);
  const [theftBeats, setTheftBeats] = useState<number>(0);
  const [theftSuccess, setTheftSuccess] = useState(false);
  const opponentTurnTimerRef = React.useRef<any>(null);
  const theftOpenTimerRef = React.useRef<any>(null);
  const finalScoreRef = React.useRef<{ player: number; opp: number }>({ player: 0, opp: 0 });
  const battleStatsRef = React.useRef<{
      runs: number;
      crowdEnergySum: number;
      hitNotes: number;
      totalNotes: number;
      maxCombo: number;
      perfectHits: number;
      greatHits: number;
      goodHits: number;
      missCount: number;
      earlyHits: number;
      lateHits: number;
      crankHits: number;
  }>({
      runs: 0,
      crowdEnergySum: 0,
      hitNotes: 0,
      totalNotes: 0,
      maxCombo: 0,
      perfectHits: 0,
      greatHits: 0,
      goodHits: 0,
      missCount: 0,
      earlyHits: 0,
      lateHits: 0,
      crankHits: 0
  });

  const opponentData = useMemo(() => {
      if (gameState?.rivalIdentity && gameState?.activeEventId?.startsWith('COMMUNITY_BATTLE')) {
          return {
              identity: gameState.rivalIdentity,
              uniform: { 
                  id: `opp_community`, 
                  name: gameState.rivalIdentity.schoolName, 
                  jacketColor: gameState.rivalIdentity.primaryColor, 
                  pantsColor: gameState.rivalIdentity.secondaryColor, 
                  hatColor: gameState.rivalIdentity.primaryColor, 
                  plumeColor: gameState.rivalIdentity.secondaryColor, 
                  accentColor: gameState.rivalIdentity.secondaryColor, 
                  hatStyle: 'shako', 
                  jacketStyle: 'classic', 
                  pantsStyle: 'regular', 
                  isDrumMajor: false 
              }
          };
      }
      return generateOpponentIdentity(opponentName);
  }, [opponentName, gameState?.rivalIdentity, gameState?.activeEventId]);

  useEffect(() => {
    generateAnnouncerCommentary("Stand battle starting", 0, 50).then(setAnnouncerText);
  }, []);

  useEffect(() => {
      const handleCheat = (e: any) => {
          const { action, amount } = e.detail;
          if (action === 'ADD_SCORE_US') {
              setPlayerScore(s => s + (amount * 100)); // Scale up for battle
          } else if (action === 'ADD_SCORE_THEM') {
              setOpponentScore(s => Math.max(0, s + (amount * 100)));
          } else if (action === 'END_QUARTER') {
              setPhase('ROUND_RESULT');
          }
      };
      window.addEventListener('HACKER_CHEAT', handleCheat);
      return () => window.removeEventListener('HACKER_CHEAT', handleCheat);
  }, []);

  const handleMoveSelect = (move: BattleMove) => {
      setSelectedMove(move);
      // Opponent picks move that isn't just random, maybe counter-intuitive
      const oppMove = BATTLE_MOVES[Math.floor(Math.random() * BATTLE_MOVES.length)];
      setOpponentMove(oppMove);
      
      // Determine winner
      let adv: 'PLAYER' | 'OPPONENT' | 'NEUTRAL' = 'NEUTRAL';
      let mult = 1.0;

      if (move.beats === oppMove.type) {
          adv = 'PLAYER';
          mult = 1.5; // Bonus multiplier for rhythm game
          setAnnouncerText("COUNTER! SUPER EFFECTIVE!");
          soundManager.playOrchestraHit();
      } else if (move.losesTo === oppMove.type) {
          adv = 'OPPONENT';
          mult = 0.8; // Penalty
          setAnnouncerText("COUNTERED! THEY READ YOU!");
          soundManager.playError();
      } else {
          setAnnouncerText("CLASH! EVEN MATCH!");
      }

      setAdvantage(adv);
      setMultiplier(mult);
      setPhase('BATTLE_RESOLUTION');

      setTimeout(() => {
          setPhase('RHYTHM_GAME');
      }, 3000);
  };

  const handleRhythmComplete = (score: number, energy: number, accuracy?: number, track?: MusicTrack, stats?: RhythmPerformanceStats) => {
      if (stats && stats.totalNotes > 0) {
          const agg = battleStatsRef.current;
          agg.runs += 1;
          agg.crowdEnergySum += stats.crowdEnergy;
          agg.hitNotes += stats.hitNotes;
          agg.totalNotes += stats.totalNotes;
          agg.maxCombo = Math.max(agg.maxCombo, stats.maxCombo);
          agg.perfectHits += stats.perfectHits;
          agg.greatHits += stats.greatHits;
          agg.goodHits += stats.goodHits;
          agg.missCount += stats.missCount;
          agg.earlyHits += stats.earlyHits;
          agg.lateHits += stats.lateHits;
          agg.crankHits += stats.crankHits;
      }
      // Calculate final score based on RPG outcome
      const finalPlayerScore = Math.floor(score * multiplier * (directorTrait === DirectorTrait.SHOWMAN ? 1.1 : 1.0));
      
      // Opponent Base Score varies by round difficulty
      const baseOpp = 1000 + (round * 500);
      // Opponent advantage logic
      const oppMult = advantage === 'OPPONENT' ? 1.5 : advantage === 'PLAYER' ? 0.8 : 1.0;
      const finalOppScore = Math.floor((baseOpp + Math.random() * 500) * oppMult);

      setLastPlayerScore(finalPlayerScore);
      setLastOpponentScore(finalOppScore);

      // Save the track that was played if we received one, so MeTube can replay it!
      if (track) {
          setPlayedTracks(prev => [...prev, track]);
      }

      setPhase('OPPONENT_TURN');
      setAnnouncerText("OPPONENT'S TURN!");
      
      const quality = advantage === 'PLAYER' ? 'bad' : 'good';
      const intensity = advantage === 'OPPONENT' ? 'loud' : 'low';
      const types: ('cadence' | 'song' | 'chant')[] = ['cadence', 'song', 'chant'];
      const type = types[Math.floor(Math.random() * types.length)];
      
      let customAudioUrl;
      let customSequence;
      let customBpm;
      let stolenTrackRef;

      // 30% chance for opponent to "steal" a custom track if available and they have advantage or neutral
      if (gameState?.musicLibrary && gameState.musicLibrary.filter(t => t.isCustom).length > 0 && Math.random() < 0.3 && advantage !== 'PLAYER') {
          const customTracks = gameState.musicLibrary.filter(t => t.isCustom);
          const stolenTrack = customTracks[Math.floor(Math.random() * customTracks.length)];
          customAudioUrl = stolenTrack.audioUrl;
          customSequence = stolenTrack.sequence;
          customBpm = stolenTrack.bpm;
          stolenTrackRef = stolenTrack;
          setAnnouncerText(`THEY STOLE YOUR SONG: ${stolenTrack.title}!`);
      } else {
          // Play a regular track from the library as opponent
          const stdTracks = gameState?.musicLibrary ? gameState.musicLibrary.filter(t => !t.isCustom) : [];
          if (stdTracks.length > 0) {
              const rawPick = stdTracks[Math.floor(Math.random() * stdTracks.length)];
              // Give the rival school its own unique fight song / cadence / series instead of playing the player's!
              const rivalSchool = gameState?.rivalIdentity;
              const opponentKey = rivalSchool?.schoolName || opponentName;
              stolenTrackRef = opponentKey
                  ? applySchoolSignatureTracks([rawPick], {
                        schoolName: opponentKey,
                        mascot: rivalSchool?.mascot,
                        style: rivalSchool?.schoolStyle,
                    })[0]
                  : rawPick;
          }
          if (stolenTrackRef) {
              customAudioUrl = stolenTrackRef.audioUrl;
              customSequence = stolenTrackRef.sequence || getCustomTrackSequence(stolenTrackRef.category, stolenTrackRef.bpm, stolenTrackRef.id, stolenTrackRef.schoolMusicKey);
              customBpm = stolenTrackRef.bpm;
          }
      }
      
      setOppTrack(stolenTrackRef);
      
      soundManager.startOpponentBand(intensity, quality, type, customAudioUrl, customSequence, customBpm);

       // Opponent plays for 5-7 seconds
       const playDuration = customAudioUrl || customSequence ? 7000 : 5200;
       finalScoreRef.current = { player: finalPlayerScore, opp: finalOppScore };
       setTheftActive(false);
       setTheftBeats(0);
       setTheftSuccess(false);

       // Open Groove Theft Counter-Strike Window after 1.5s
       if (theftOpenTimerRef.current) clearTimeout(theftOpenTimerRef.current);
       theftOpenTimerRef.current = setTimeout(() => {
           setTheftActive(true);
           setAnnouncerText("⚡ THEFT OPPORTUNITY: CUT 'EM OFF & STEAL THE GROOVE! ⚡");
           soundManager.playSubBassPunch(1.0);
       }, 1500);

       if (opponentTurnTimerRef.current) clearTimeout(opponentTurnTimerRef.current);
       opponentTurnTimerRef.current = setTimeout(() => {
           completeRoundResolution(finalPlayerScore, finalOppScore);
       }, playDuration);
   };

  // Complete Round Resolution (used by both normal timeout and successful theft)
  const completeRoundResolution = (finalPlayerScore: number, finalOppScore: number) => {
      soundManager.stopOpponentBand();
      setTheftActive(false);
      setPlayerScore(p => p + finalPlayerScore);
      setOpponentScore(o => o + finalOppScore);
      setLastPlayerScore(finalPlayerScore);
      setLastOpponentScore(finalOppScore);

      setPhase('ROUND_RESULT');
      
      const roundWin = finalPlayerScore > finalOppScore;
      setAnnouncerText(roundWin ? "ROUND WON!" : "ROUND LOST!");
      if(roundWin) soundManager.playSuccess(); else soundManager.playError();

      setTimeout(() => {
          if (round >= 3) {
              const isWin = playerScore + finalPlayerScore > opponentScore + finalOppScore;
              
              window.dispatchEvent(new CustomEvent('mf-phone-action', {
                  detail: { action: 'ADD_CLIPS', data: 2 }
              }));

              const prefix = battleType === 'FIFTH_QUARTER' ? '5th Quarter' : battleType === 'ZERO_QUARTER' ? 'Zero Quarter' : 'Stand Battle';
              const battleVideo = {
                  id: `battle-${Date.now()}`,
                  title: `${prefix} vs ${opponentData.identity.schoolName} (${isWin ? 'VICTORY' : 'DEFEAT'})`,
                  thumbnail: battleType === 'DRUMLINE' ? drumlineCloseupArt : stadiumClassicArt,
                  views: Math.floor(Math.random() * 5000) + 1000,
                  likes: Math.floor(Math.random() * 500) + 50,
                  duration: playedTracks.length > 0 && playedTracks[playedTracks.length - 1]?.duration ? playedTracks[playedTracks.length - 1].duration : "3:45",
                  timestamp: "Just now",
                  category: 'BATTLE',
                  track: playedTracks.length > 0 ? playedTracks[playedTracks.length - 1] : undefined,
                  replayData: playedTracks.length > 0 ? {
                      trackIds: playedTracks.map(t => t.id),
                      type: 'BATTLE',
                      totalDurationSeconds: playedTracks.reduce((total, track) => total + (track.duration ? (parseInt(track.duration.split(':')[0]) * 60 + parseInt(track.duration.split(':')[1] || '0')) : 120), 0)
                  } : undefined
              };
              window.dispatchEvent(new CustomEvent('mf-phone-action', {
                  detail: { action: 'ADD_BATTLE_VIDEO', data: battleVideo }
              }));

              setBattleWinState(isWin);
              const agg = battleStatsRef.current;
              const hasRealStats = agg.runs > 0 && agg.totalNotes > 0;
              const isCareerSoloResult = gameState?.mode === 'CAREER' && Boolean(gameState?.career);
              const careerSection = isCareerSoloResult && gameState?.career
                  ? getSectionDisplayName(gameState, gameState.career.instrument)
                  : undefined;
              const evalData = evaluatePerformance({
                  score: playerScore + finalPlayerScore,
                  opponentScore: opponentScore + finalOppScore,
                  opponentName: opponentData.identity.schoolName,
                  crowdEnergy: hasRealStats ? Math.round(agg.crowdEnergySum / agg.runs) : (isWin ? 85 : 35),
                  accuracy: hasRealStats ? Math.min(1, agg.hitNotes / agg.totalNotes) : (isWin ? 0.88 : 0.62),
                  totalNotes: hasRealStats ? agg.totalNotes : 120,
                  hitNotes: hasRealStats ? agg.hitNotes : (isWin ? 106 : 74),
                  maxCombo: hasRealStats ? agg.maxCombo : (isWin ? 35 : 14),
                  perfectHits: hasRealStats ? agg.perfectHits : undefined,
                  greatHits: hasRealStats ? agg.greatHits : undefined,
                  goodHits: hasRealStats ? agg.goodHits : undefined,
                  missCount: hasRealStats ? agg.missCount : undefined,
                  earlyHits: hasRealStats ? agg.earlyHits : undefined,
                  lateHits: hasRealStats ? agg.lateHits : undefined,
                  crankHits: hasRealStats ? agg.crankHits : (isWin ? 12 : 3),
                  directorName: gameState?.director?.name || 'DR. MARCUS PAYNE',
                  directorTitle: 'DIRECTOR OF BANDS',
                  trackTitle: playedTracks.length > 0 ? (playedTracks[playedTracks.length - 1]?.title || 'STAND BATTLE CADENCE') : 'STAND BATTLE CADENCE',
                  performanceType: prefix,
                  isCareerSolo: isCareerSoloResult,
                  playerName: gameState?.career?.playerName,
                  sectionName: careerSection
              });
              setBattleEvaluation(evalData);
          } else {
              setRound(r => r + 1);
              setPhase('SELECT_MOVE');
              setAnnouncerText("NEXT ROUND! CHOOSE WISELY.");
          }
      }, 3000);
  };

  // Execute Groove Theft Beat
  const executeTheftBeat = () => {
      if (!theftActive || theftSuccess || phase !== 'OPPONENT_TURN') return;
      const nextBeats = theftBeats + 1;
      setTheftBeats(nextBeats);
      soundManager.playSnareCalloutLive(0);
      soundManager.playSubBassPunch(1.1);

      if (nextBeats >= 3) {
          // CUT 'EM OFF!
          setTheftSuccess(true);
          setTheftActive(false);
          soundManager.stopOpponentBand();
          soundManager.playBattleCutoffChime();
          soundManager.playCrowdRoarSwell(80);

          if (opponentTurnTimerRef.current) clearTimeout(opponentTurnTimerRef.current);
          if (theftOpenTimerRef.current) clearTimeout(theftOpenTimerRef.current);

          const stolenBonus = 2200;
          setAnnouncerText(`🔥 OH MY GOODNESS! ${identity?.schoolName?.toUpperCase() || 'YOU'} CUT 'EM OFF! GROOVE STOLEN! 🔥`);
          
          setTimeout(() => {
              completeRoundResolution(finalScoreRef.current.player + stolenBonus, Math.max(0, Math.floor(finalScoreRef.current.opp * 0.25)));
          }, 1800);
      }
  };

  // Keyboard listener for Space/C/Enter to execute theft during opponent turn
  useEffect(() => {
      const handleTheftKey = (e: KeyboardEvent) => {
          if (phase === 'OPPONENT_TURN' && theftActive && !theftSuccess) {
              if (e.code === 'Space' || e.key === 'c' || e.key === 'C' || e.key === 'Enter') {
                  e.preventDefault();
                  executeTheftBeat();
              }
          }
      };
      window.addEventListener('keydown', handleTheftKey);
      return () => window.removeEventListener('keydown', handleTheftKey);
  }, [phase, theftActive, theftSuccess, theftBeats]);

  // Helper to render a group of band members
  const renderBandGroup = (isPlayer: boolean, count: number) => {
      const displayUniform = isPlayer ? playerUniform : opponentData.uniform;
      // Fixed diverse lineup for visualization
      const instruments = [InstrumentType.TUBA, InstrumentType.TROMBONE, InstrumentType.SNARE, InstrumentType.TRUMPET, InstrumentType.SAX];
      
      return (
          <div className="flex gap-4 items-end justify-center transform scale-75">
              {Array.from({length: count}).map((_, i) => {
                  let appearance = getRandomAppearance();
                  if (isPlayer && members[i]) {
                      appearance = members[i].appearance;
                  } else if (!isPlayer && gameState?.rivalMembers && gameState.rivalMembers[i]) {
                      appearance = gameState.rivalMembers[i].appearance;
                  }

                  return (
                      <div key={i} className={`transform ${isPlayer ? '' : 'scale-x-[-1]'}`}>
                          <BandMemberVisual 
                              instrument={instruments[i % instruments.length]}
                              uniform={displayUniform}
                              appearance={appearance}
                              scale={1.2}
                              isPlaying={true}
                          />
                      </div>
                  );
              })}
          </div>
      );
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-900 relative font-mono text-white">
       {/* Top Bar */}
       <div className="h-16 bg-black border-b-4 border-blue-600 flex justify-between items-center px-4 z-10 shadow-lg">
           <div className="flex items-center gap-3">
               {onExit && (
                   <button 
                       onClick={onExit}
                       className="bg-red-950/80 hover:bg-red-800 border-2 border-red-500 hover:border-red-400 text-white font-mono font-bold text-xs px-2.5 py-1.5 rounded flex items-center gap-1 shadow-lg transition-all cursor-pointer"
                       title="Exit Arcade"
                   >
                       <span>◀</span>
                       <span>EXIT</span>
                   </button>
               )}
               <div className="text-blue-400 font-black text-xl sm:text-2xl flex flex-col">
                   <span className="text-[10px] text-gray-400">YOU</span>
                   {playerScore}
               </div>
           </div>

           <div className="flex flex-col items-center">
               {isArcade && (
                   <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-500/50 -mb-1 animate-pulse">
                       ⚡ ARCADE: {battleType === 'DRUMLINE' ? 'DRUMLINE CADENCE DUEL' : 'STAND BATTLE DUEL'}
                   </span>
               )}
               <div className="text-yellow-400 font-black text-2xl sm:text-3xl animate-pulse tracking-widest bg-gray-900 px-4 py-0.5 border-2 border-yellow-600">
                   ROUND {round}/3
               </div>
           </div>

           <div className="text-red-500 font-black text-xl sm:text-2xl flex flex-col text-right">
               <span className="text-[10px] text-gray-400">{opponentData.identity.schoolName || 'RIVAL'}</span>
               {opponentScore}
           </div>
       </div>

       {/* Announcer Overlay */}
       <div className="absolute top-24 w-full text-center z-50 pointer-events-none">
           <span className="bg-yellow-400 text-black font-black text-xl px-8 py-3 border-4 border-black shadow-[8px_8px_0_0_rgba(0,0,0,1)] uppercase italic transform -rotate-1 inline-block">
               {announcerText}
           </span>
       </div>

       {/* Main Content */}
       <div className="flex-grow relative flex items-center justify-center overflow-hidden">
           <img
               src={battleType === 'DRUMLINE' ? drumlineCloseupArt : stadiumClassicArt}
               alt="Stand Battle Arena"
               className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
               style={{ imageRendering: 'pixelated' }}
           />
           <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/50 to-slate-950/80 pointer-events-none"></div>
           
           {/* RPG SELECTION PHASE */}
           {phase === 'SELECT_MOVE' && (
               <div className="w-full max-w-5xl flex flex-col gap-4 p-8 animate-fade-in relative z-10">
                   <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider">
                       <span className="bg-amber-950/90 border border-amber-400/60 text-amber-300 px-3 py-1 rounded-full">
                           🎺 {getSectionDisplayName(gameState || identity, 'BRASS')}
                       </span>
                       <span className="bg-red-950/90 border border-red-400/60 text-red-200 px-3 py-1 rounded-full">
                           🥁 {getSectionDisplayName(gameState || identity, 'DRUMLINE')}
                       </span>
                       <span className="bg-blue-950/90 border border-blue-400/60 text-blue-200 px-3 py-1 rounded-full">
                           🎶 {getSectionDisplayName(gameState || identity, 'WOODWINDS')}
                       </span>
                   </div>
                   <div className="grid grid-cols-3 gap-8">
                   {BATTLE_MOVES.map(move => (
                       <button 
                            key={move.id} 
                            onClick={() => handleMoveSelect(move)}
                            className="h-96 bg-gray-800 border-4 border-gray-600 hover:border-yellow-400 hover:scale-105 transition-all flex flex-col items-center justify-center p-6 group shadow-2xl relative overflow-hidden"
                       >
                           <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/80"></div>
                           <div className="text-8xl mb-4 transform group-hover:scale-125 transition-transform duration-500 z-10">{move.icon}</div>
                           <h3 className="text-3xl font-black uppercase mb-2 z-10 text-yellow-400">{move.name}</h3>
                           <div className="text-sm font-bold bg-white text-black px-2 py-1 mb-4 z-10">{move.type}</div>
                           <p className="text-center text-gray-300 z-10">{move.description}</p>
                           <div className="mt-6 text-xs text-gray-500 uppercase z-10">
                               Beats <span className="text-green-400 font-bold">{move.beats}</span><br/>
                               Loses to <span className="text-red-400 font-bold">{move.losesTo}</span>
                           </div>
                       </button>
                   ))}
                   </div>
               </div>
           )}

           {/* RPG RESOLUTION CINEMATIC */}
           {phase === 'BATTLE_RESOLUTION' && selectedMove && opponentMove && (
               <div className="flex flex-col items-center justify-center gap-12 w-full animate-bounce-in">
                   
                   {/* Cinematic Band Faceoff */}
                   <div className="flex justify-between w-full px-20 absolute top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                       <div className="flex flex-col items-center">
                           <div className="text-blue-400 font-black text-xl mb-4 uppercase">{identity?.schoolName || "YOUR BAND"}</div>
                           {renderBandGroup(true, 5)}
                       </div>
                       <div className="flex flex-col items-center">
                           <div className="text-red-400 font-black text-xl mb-4 uppercase">{opponentName}</div>
                           {renderBandGroup(false, 5)}
                       </div>
                   </div>

                   <div className="flex justify-center items-center gap-20 z-10">
                       {/* Player Card */}
                       <div className={`p-10 border-8 ${advantage === 'PLAYER' ? 'border-green-500 bg-green-900/90 scale-125 z-20' : 'border-gray-500 bg-gray-900/90'} text-center transition-all duration-500 shadow-2xl`}>
                           <div className="text-6xl mb-2">{selectedMove.icon}</div>
                           <div className="text-2xl font-black uppercase">{selectedMove.name}</div>
                           <div className="text-sm font-bold">{selectedMove.type}</div>
                       </div>

                       <div className="text-6xl font-black italic text-yellow-500 drop-shadow-[0_0_10px_black]">VS</div>

                       {/* Opponent Card */}
                       <div className={`p-10 border-8 ${advantage === 'OPPONENT' ? 'border-red-500 bg-red-900/90 scale-125 z-20' : 'border-gray-500 bg-gray-900/90'} text-center transition-all duration-500 shadow-2xl`}>
                           <div className="text-6xl mb-2">{opponentMove.icon}</div>
                           <div className="text-2xl font-black uppercase">{opponentMove.name}</div>
                           <div className="text-sm font-bold">{opponentMove.type}</div>
                       </div>
                   </div>
                   
                   {/* Modifier Text */}
                   {advantage !== 'NEUTRAL' && (
                       <div className={`text-3xl font-black uppercase tracking-widest px-8 py-2 border-4 z-20 ${advantage === 'PLAYER' ? 'bg-green-500 text-black border-white' : 'bg-red-600 text-white border-black'}`}>
                           {advantage === 'PLAYER' ? "TYPE ADVANTAGE! (1.5x SCORE)" : "DISADVANTAGE! (0.8x SCORE)"}
                       </div>
                   )}
               </div>
           )}

           {/* RHYTHM GAME PHASE */}
           {phase === 'RHYTHM_GAME' && (
               <div className="absolute inset-0">
                   <RhythmGame 
                     difficulty={advantage === 'OPPONENT' ? 'hard' : 'medium'} // Harder if you lost RPS
                     onComplete={handleRhythmComplete} 
                     uniform={playerUniform}
                     dmUniform={dmUniform}
                     majoretteUniform={majoretteUniform}
                     guardUniform={guardUniform}
                     tuneType="BATTLE"
                     environment="ARENA"
                     members={members} // Pass actual members so visualizer shows them
                     logoGrid={identity?.bandLogo || gameState?.identity.bandLogo}
                     logoText={identity?.bandLogoText || gameState?.identity.bandLogoText}
                     gameState={gameState} // Pass gameState for access to identity.bannerText
                     musicLibrary={gameState?.musicLibrary}
                     director={gameState?.director}
                     isMarching={false}
                   />
               </div>
           )}

            {/* OPPONENT TURN PHASE WITH DYNAMIC GROOVE THEFT */}
            {phase === 'OPPONENT_TURN' && (
                <div className="absolute inset-0 z-40">
                    <RhythmGame 
                      difficulty="medium"
                      onComplete={() => {}} 
                      uniform={opponentData.uniform}
                      tuneType="BATTLE"
                      environment="ARENA"
                      logoText={opponentName}
                      gameState={gameState}
                      musicLibrary={gameState?.musicLibrary}
                      director={undefined}
                      isMarching={false}
                      members={Array.from({ length: 20 }, (_, i) => ({ id: i, name: `Member ${i}`, instrument: [InstrumentType.TRUMPET, InstrumentType.TROMBONE, InstrumentType.SNARE, InstrumentType.BASS, InstrumentType.CYMBAL, InstrumentType.TUBA, InstrumentType.MELLOPHONE, InstrumentType.BARITONE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.MAJORETTE][i % 12], skill: 75, energy: 100, morale: 100, appearance: getRandomAppearance() }))}
                      autoPlay={true}
                      forceTrack={oppTrack}
                    />
                    
                    {/* Header Announcement */}
                    <div className="absolute top-10 left-0 right-0 flex flex-col items-center pointer-events-none z-50">
                        <h2 className="text-3xl sm:text-4xl font-black text-red-500 mb-2 animate-pulse drop-shadow-[0_2px_10px_rgba(239,68,68,0.8)]">
                            {opponentName} IS PLAYING!
                        </h2>
                        <div className="text-sm sm:text-base text-yellow-300 font-bold italic bg-black/75 px-5 py-1.5 rounded-full border border-yellow-500/50 shadow-lg">
                            {announcerText}
                        </div>
                    </div>

                    {/* DYNAMIC GROOVE THEFT COUNTER-STRIKE HUD */}
                    {theftActive && !theftSuccess && (
                        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-[70] w-11/12 max-w-lg bg-black/90 border-4 border-yellow-400 rounded-2xl p-4 shadow-[0_0_40px_rgba(234,179,8,0.7)] flex flex-col items-center text-center animate-bounce-in">
                            <div className="flex items-center gap-2 text-yellow-400 font-black text-xs sm:text-sm tracking-wider uppercase mb-1">
                                <span className="animate-pulse">⚡</span>
                                <span>GROOVE THEFT OPPORTUNITY</span>
                                <span className="animate-pulse">⚡</span>
                            </div>
                            
                            <p className="text-[11px] text-gray-300 mb-3">
                                Tap 3 beats in rhythm or press <span className="text-yellow-400 font-bold font-mono">SPACE / ENTER</span> to cut them off!
                            </p>

                            {/* 3 Beat Step Indicators */}
                            <div className="flex gap-3 mb-3">
                                {[1, 2, 3].map(beat => (
                                    <div 
                                        key={beat} 
                                        className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center font-black text-base transition-all ${
                                            theftBeats >= beat 
                                                ? 'bg-gradient-to-tr from-yellow-400 to-amber-500 text-black border-white shadow-[0_0_15px_rgba(234,179,8,1)] scale-110' 
                                                : 'bg-neutral-900 text-gray-500 border-neutral-700'
                                        }`}
                                    >
                                        {beat === 3 ? '✂️' : beat}
                                    </div>
                                ))}
                            </div>

                            {/* Big Action Tap Button */}
                            <button
                                onClick={executeTheftBeat}
                                className="w-full bg-gradient-to-r from-red-600 via-rose-500 to-yellow-500 hover:from-red-500 hover:to-yellow-400 text-white font-black text-sm sm:text-base py-3 px-6 rounded-xl border-2 border-white shadow-2xl uppercase tracking-wider transition-all transform active:scale-95 cursor-pointer animate-pulse"
                            >
                                {theftBeats === 0 && "⚡ STRIKE BEAT 1 (SPACE)"}
                                {theftBeats === 1 && "🔥 STRIKE BEAT 2 (SPACE)"}
                                {theftBeats === 2 && "✂️ CUT 'EM OFF! (SPACE)"}
                            </button>
                        </div>
                    )}

                    {/* THEFT SUCCESS FULL-SCREEN FLASH */}
                    {theftSuccess && (
                        <div className="absolute inset-0 z-[80] bg-black/85 flex flex-col items-center justify-center pointer-events-none animate-bounce-in">
                            <div className="text-5xl sm:text-7xl font-black text-yellow-400 italic tracking-tighter drop-shadow-[0_0_40px_rgba(234,179,8,1)] animate-pulse text-center">
                                🔥 GROOVE STOLEN! 🔥
                            </div>
                            <div className="text-xl sm:text-2xl text-white font-pixel uppercase tracking-widest mt-2 drop-shadow-md">
                                ✂️ RIVALS CUT OFF • +2,200 STEAL BONUS ✂️
                            </div>
                            <div className="text-sm font-mono text-cyan-400 mt-2 bg-black/70 px-4 py-1 rounded-full border border-cyan-400 animate-pulse">
                                THE STADIUM BELONGS TO US!
                            </div>
                        </div>
                    )}

                    {/* Semi-transparent backdrop when theft is not active */}
                    {!theftActive && !theftSuccess && (
                        <div className="absolute inset-0 z-[60] pointer-events-none"></div>
                    )}
                </div>
            )}

           {/* ROUND RESULT */}
           {phase === 'ROUND_RESULT' && (
               <div className="text-center animate-pulse">
                   <h2 className="text-6xl font-black text-white mb-4 drop-shadow-[0_0_20px_white]">ROUND COMPLETE</h2>
                   <p className="text-xl text-gray-400">Preparing next bout...</p>
               </div>
           )}
       </div>

       {/* Hacker Menu */}
       {gameState?.settings.difficulty === 'HACKER' && (
           <button 
               onClick={() => setShowHackerMenu(true)}
               className="absolute bottom-4 right-4 bg-green-900 border-2 border-green-500 p-2 text-green-400 shadow-lg hover:bg-green-800 font-mono animate-pulse z-50 text-xs"
           >
               👾 HACKER
           </button>
       )}
       {showHackerMenu && gameState && setGameState && (
           <HackerMenu gameState={gameState} setGameState={setGameState} onClose={() => setShowHackerMenu(false)} />
       )}

       {/* BATTLE PERFORMANCE GRADE OVERVIEW */}
       {battleEvaluation && (
           <PerformanceGradeOverview
               data={battleEvaluation}
               onContinue={() => {
                   setBattleEvaluation(null);
                   if (battleWinState) {
                       onWin(1000);
                   } else {
                       onLose();
                   }
               }}
               onRetry={isArcade ? () => {
                   setBattleEvaluation(null);
                   setPlayerScore(0);
                   setOpponentScore(0);
                   setRound(1);
                   setPhase('SELECT_MOVE');
                   setAnnouncerText(battleType === 'DRUMLINE' ? "DRUMLINE REMATCH! LAY DOWN THE CHOPS!" : "ARCADE REMATCH! ROUND 1!");
                   soundManager.playSuccess();
               } : undefined}
               performanceType={isArcade ? (battleType === 'DRUMLINE' ? 'ARCADE DRUMLINE DUEL' : 'ARCADE STAND BATTLE') : (battleType || 'STAND BATTLE')}
               schoolColors={{
                   primary: identity?.primaryColor || gameState?.identity?.primaryColor || '#1e3a8a',
                   secondary: identity?.secondaryColor || gameState?.identity?.secondaryColor || '#f59e0b'
               }}
           />
       )}
    </div>
  );
};
