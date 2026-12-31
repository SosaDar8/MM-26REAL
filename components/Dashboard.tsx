
import React, { useState, useEffect } from 'react';
import { GameState, GamePhase, BandStyle, EventType, BandDilemma, BandDilemmaChoice } from '../types';
import { Button } from './Button';
import { generateBandName } from '../services/geminiService';
import { HackerMenu } from './HackerMenu';
import { FeedbackModal } from './FeedbackModal';
import { RebrandModal, RebrandTab } from './RebrandModal';
import { DrumTuningLab } from './DrumTuningLab';
import { DEFAULT_DRUM_TUNING } from '../constants';
import { soundManager } from '../services/soundManager';
import { BandDilemmaModal } from './BandDilemmaModal';
import { getRandomDilemma } from '../services/dilemmaData';
import { ICONIC_HBCU_QUOTES } from '../services/artAssets';
import { getPlayerRankFromPoll } from '../services/worldSimEngine';
import { getDynastyOverview } from '../services/progressionEngine';
import { SizzlBrickBadge } from './SizzlBrickBadge';
import { SchoolImportModal } from './SchoolImportModal';

interface DashboardProps {
  gameState: GameState;
  setPhase: (phase: GamePhase) => void;
  onUpdateName: (name: string) => void;
  onStartEvent: (eventId: string) => void;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

export const Dashboard: React.FC<DashboardProps> = ({ gameState, setPhase, onUpdateName, onStartEvent, setGameState }) => {
  const [showHUD, setShowHUD] = useState(true);
  const [hideUI, setHideUI] = useState(false);
  const [showSideMenu, setShowSideMenu] = useState(false);
  const [randomEvent, setRandomEvent] = useState<string | null>(null);
  const [showHackerMenu, setShowHackerMenu] = useState(false);
  const [showBandStats, setShowBandStats] = useState(false);
  const [showWeeklyOverview, setShowWeeklyOverview] = useState(false);
  const [showNewsFeed, setShowNewsFeed] = useState(true);
  const [showBugReport, setShowBugReport] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [bugDescription, setBugDescription] = useState("");
  const [bugReported, setBugReported] = useState(false);
  const [location, setLocation] = useState<'CAMPUS' | 'CITY' | 'BANDHALL' | 'RESTAURANT'>('CAMPUS');
  const [timeOfDay, setTimeOfDay] = useState<'DAY' | 'SUNSET' | 'NIGHT' | 'DAWN'>('DAY');
  const [weather, setWeather] = useState<'CLEAR' | 'RAIN' | 'STORM'>('CLEAR');
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [dailyRewardClaimed, setDailyRewardClaimed] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showRebrandModal, setShowRebrandModal] = useState(false);
  const [rebrandTab, setRebrandTab] = useState<RebrandTab>('BAND');
  const [showDrumTuningModal, setShowDrumTuningModal] = useState(false);
  const [showSchoolLocker, setShowSchoolLocker] = useState(false);
  const [activeDilemma, setActiveDilemma] = useState<BandDilemma | null>(null);

  const handleResolveDilemma = (choice: BandDilemmaChoice) => {
      setGameState(prev => {
          const updatedFunds = prev.funds + (choice.fundsDelta || 0);
          const updatedFans = prev.fans + (choice.fansDelta || 0);
          const updatedRep = prev.reputation + (choice.reputationDelta || 0);
          const updatedBuff = choice.buffGranted ? choice.buffGranted : prev.activeBuff;

          const updatedTransactions = choice.fundsDelta ? [
              {
                  id: `tx-${Date.now()}`,
                  date: `Week ${prev.schedule.findIndex(e => e.id === prev.activeEventId) + 1}`,
                  type: (choice.fundsDelta > 0 ? 'INCOME' : 'EXPENSE') as 'INCOME' | 'EXPENSE',
                  category: 'DONATION' as const,
                  amount: Math.abs(choice.fundsDelta),
                  description: choice.text
              },
              ...prev.transactions
          ] : prev.transactions;

          const updatedMembers = choice.moraleDelta ? prev.members.map(m => ({
              ...m,
              chemistry: Math.max(10, Math.min(100, (m.chemistry ?? 75) + (choice.moraleDelta || 0)))
          })) : prev.members;

          const resolved = prev.resolvedDilemmas || [];
          const dilemmaId = activeDilemma?.id || 'unknown';

          return {
              ...prev,
              funds: Math.max(0, updatedFunds),
              fans: Math.max(0, updatedFans),
              reputation: Math.max(0, updatedRep),
              activeBuff: updatedBuff,
              transactions: updatedTransactions,
              members: updatedMembers,
              resolvedDilemmas: resolved.includes(dilemmaId) ? resolved : [...resolved, dilemmaId]
          };
      });
  };

  useEffect(() => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTimestamp = today.getTime();
      
      if (!gameState.lastDailyReward || gameState.lastDailyReward < todayTimestamp) {
          setShowDailyReward(true);
      }
  }, []);

  useEffect(() => {
      const interval = setInterval(() => {
          setTimeOfDay(prev => prev === 'DAY' ? 'SUNSET' : prev === 'SUNSET' ? 'NIGHT' : prev === 'NIGHT' ? 'DAWN' : 'DAY');
          if (Math.random() < 0.2) {
              setWeather(prev => prev === 'CLEAR' ? 'RAIN' : prev === 'RAIN' ? 'STORM' : 'CLEAR');
          }
      }, 10000);
      return () => clearInterval(interval);
  }, []);


  const newsItems = [
      "BREAKING: Magnolia State's 'Thunder of the Delta' announces surprise tour!",
      `HERITAGE: "${ICONIC_HBCU_QUOTES[0].quote}" — ${ICONIC_HBCU_QUOTES[0].attribution}`,
      `WEATHER: ${gameState.settings.difficulty === 'HARD' ? 'Storm warning in effect' : 'Clear skies expected for Friday night game'}`,
      "BLACK EXCELLENCE: High-step precision & polyrhythmic percussion echo across HBCU quads nationwide!",
      `LOCAL: ${gameState.bandName} ticket sales up 15% this week!`,
      "ALUMNI: Visit the HBCU Heritage & Alumni Hub to view commemorative art exhibits and recruit donor grants!"
  ];

  // Random Event Logic
  useEffect(() => {
      // 10% chance on dashboard load to trigger event
      if (Math.random() < 0.1) {
          const events = [
              "A trumpet player lost their mouthpiece! -Precision",
              "Bus broke down! Paid $50 for repairs.",
              "Alumni dropped off snacks! +Energy",
              "Sudden rainstorm ruined practice! -Skill",
              "Local news interviewed you! +Fans"
          ];
          setRandomEvent(events[Math.floor(Math.random() * events.length)]);
      }
  }, []);
    
  const handleGenerateName = async () => {
      const newName = await generateBandName(gameState.style);
      onUpdateName(newName);
  };

  const primaryColor = gameState.identity?.primaryColor || '#ef4444';
  const secondaryColor = gameState.identity?.secondaryColor || '#ffffff';
  const schoolLogoGrid = gameState.identity?.schoolLogo;
  const bandLogoGrid = gameState.identity?.bandLogo;

  // Sort schedule: Completed first, then by date
  const upcomingEvents = gameState.schedule.sort((a, b) => a.date - b.date);
  
  // Strict Progression: Find the first uncompleted event
  const firstUncompletedIndex = upcomingEvents.findIndex(e => !e.completed);
  const nextEventId = firstUncompletedIndex !== -1 ? upcomingEvents[firstUncompletedIndex].id : null;

  const renderLogo = (size: number = 64, isBandLogo: boolean = false) => {
      const grid = isBandLogo ? bandLogoGrid : schoolLogoGrid;
      const text = isBandLogo ? gameState.identity?.bandLogoText : gameState.identity?.schoolLogoText;
      if (!grid) return null;
      const cols = Math.sqrt(grid.length);
      const pixelSize = size / cols;
      return (
          <div className="relative" style={{ width: size, height: size }}>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, width: size, height: size }}>
                  {grid.map((c, i) => (
                      <div key={i} style={{ backgroundColor: c, width: pixelSize, height: pixelSize }}></div>
                  ))}
              </div>
              {text && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: size * 0.4, WebkitTextStroke: '1px black' }}>
                          {text}
                      </span>
                  </div>
              )}
          </div>
      );
  };

  const dynasty = getDynastyOverview(gameState);

  const getBandStatus = () => {
      if (gameState.reputation < 20) return "FRESHMEN WALK-ONS";
      if (gameState.reputation < 40) return "CAMPUS FAVORITES";
      if (gameState.reputation < 60) return "SECTION LEADERS";
      if (gameState.reputation < 80) return "HBCU LEGENDS";
      return "NATIONAL CHAMPIONS";
  };

  return (
    <div className="h-full bg-sky-900 flex flex-col items-center justify-center p-1 text-white relative font-mono overflow-hidden">
      
      {/* DAILY REWARD MODAL */}
      {showDailyReward && (
        <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
            <div className="bg-gray-900 border-4 border-yellow-500 p-8 max-w-md w-full shadow-[0_0_30px_rgba(234,179,8,0.3)] animate-bounce-in relative text-center">
                <h2 className="text-4xl font-pixel text-yellow-400 mb-4">DAILY REWARD</h2>
                <p className="text-gray-300 mb-6">Welcome back, Director! Here's your daily bonus.</p>
                
                {!dailyRewardClaimed ? (
                    <div className="flex flex-col items-center gap-4">
                        <div className="bg-black border border-gray-700 p-6 rounded-xl w-full flex flex-col items-center justify-center gap-2">
                            <span className="text-5xl">💰</span>
                            <span className="text-2xl text-green-400 font-bold">+1000 Funds</span>
                        </div>
                        <Button 
                            onClick={() => {
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                setGameState(prev => ({
                                    ...prev,
                                    funds: prev.funds + 1000,
                                    lastDailyReward: today.getTime()
                                }));
                                setDailyRewardClaimed(true);
                                setTimeout(() => setShowDailyReward(false), 2000);
                            }}
                            className="w-full bg-yellow-600 hover:bg-yellow-500 text-white font-bold py-3 text-xl"
                        >
                            CLAIM REWARD
                        </Button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-4 animate-fade-in">
                        <div className="bg-green-900/50 border border-green-500 p-6 rounded-xl w-full flex flex-col items-center justify-center gap-2">
                            <span className="text-5xl">✅</span>
                            <span className="text-xl text-green-400 font-bold">Claimed!</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
      )}

      {/* BAND STATS MODAL */}
      {showBandStats && (
        <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
            <div className="bg-gray-900 border-4 border-yellow-500 p-8 max-w-2xl w-full shadow-[0_0_30px_rgba(234,179,8,0.3)] animate-fade-in relative">
                <button onClick={() => setShowBandStats(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl">×</button>
                <h2 className="text-4xl font-pixel text-yellow-400 mb-6 text-center">BAND STATS</h2>
                <div className="grid grid-cols-2 gap-6">
                    <div className="bg-black p-4 border border-gray-700">
                        <div className="text-gray-500 text-xs mb-1">AVG MARCH SKILL</div>
                        <div className="text-3xl text-white font-mono">{(gameState.members.reduce((acc, m) => acc + m.marchSkill, 0) / Math.max(1, gameState.members.length)).toFixed(1)}</div>
                    </div>
                    <div className="bg-black p-4 border border-gray-700">
                        <div className="text-gray-500 text-xs mb-1">AVG PLAY SKILL</div>
                        <div className="text-3xl text-white font-mono">{(gameState.members.reduce((acc, m) => acc + m.playSkill, 0) / Math.max(1, gameState.members.length)).toFixed(1)}</div>
                    </div>
                    <div className="bg-black p-4 border border-gray-700">
                        <div className="text-gray-500 text-xs mb-1">TOTAL FANS</div>
                        <div className="text-3xl text-pink-400 font-mono">{gameState.fans}</div>
                    </div>
                    <div className="bg-black p-4 border border-gray-700">
                        <div className="text-gray-500 text-xs mb-1">REPUTATION</div>
                        <div className="text-3xl text-yellow-400 font-mono">{gameState.reputation}/100</div>
                    </div>
                </div>
            </div>
        </div>
      )}
      
      {/* CAMPUS BACKGROUND SCENE */}
      <div className="absolute inset-0 z-0 overflow-hidden" onClick={() => setShowSideMenu(false)}>
          {/* Sky */}
          <div className={`absolute inset-0 h-[70%] transition-colors duration-1000 ${
              timeOfDay === 'DAY' ? 'bg-gradient-to-b from-sky-300 via-sky-500 to-sky-800' :
              timeOfDay === 'SUNSET' ? 'bg-gradient-to-b from-orange-400 via-red-500 to-purple-900' :
              timeOfDay === 'NIGHT' ? 'bg-gradient-to-b from-slate-900 via-indigo-950 to-black' :
              'bg-gradient-to-b from-pink-200 via-orange-200 to-sky-400'
          }`}></div>
          
          {/* Weather Overlay */}
          {weather !== 'CLEAR' && (
              <div className={`absolute inset-0 z-10 pointer-events-none ${weather === 'RAIN' ? 'bg-blue-900/20' : 'bg-black/40'}`}>
                  {weather === 'RAIN' && <div className="absolute inset-0 opacity-30 animate-pulse">🌧️🌧️🌧️🌧️</div>}
              </div>
          )}

          
          {/* Sun/Moon */}
          <div className="absolute top-10 right-20 w-24 h-24 bg-yellow-300 rounded-full blur-xl opacity-80 animate-pulse"></div>

          {/* Clouds */}
          <div className="absolute top-20 left-0 w-full h-full pointer-events-none opacity-60">
              <div className="absolute top-10 left-10 w-32 h-12 bg-white rounded-full blur-xl animate-[float_20s_linear_infinite]"></div>
              <div className="absolute top-32 left-1/2 w-48 h-16 bg-white rounded-full blur-xl animate-[float_25s_linear_infinite_reverse]"></div>
              <div className="absolute top-5 right-20 w-40 h-14 bg-white rounded-full blur-xl animate-[float_30s_linear_infinite]"></div>
          </div>

          {/* Hand-Drawn Distant Stadium Silhouette & Lights */}
          <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" className="absolute bottom-[30%] inset-x-0 w-full h-52 opacity-40 pointer-events-none" aria-hidden="true">
              <path d="M 0 320 L 0 230 L 140 190 L 340 215 L 490 155 L 710 155 L 860 215 L 1060 190 L 1200 230 L 1200 320 Z" fill="#0f172a" />
              <line x1="210" y1="205" x2="210" y2="118" stroke="#cbd5e1" strokeWidth="5" />
              <rect x="190" y="108" width="40" height="16" rx="3" fill="#fef08a" />
              <line x1="990" y1="205" x2="990" y2="118" stroke="#cbd5e1" strokeWidth="5" />
              <rect x="970" y="108" width="40" height="16" rx="3" fill="#fef08a" />
          </svg>

          {/* Ground */}
          <div className="absolute bottom-0 left-0 right-0 h-[30%] bg-gradient-to-b from-green-800 to-green-950">
              <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 36px)' }}></div>
          </div>
          
          {/* Campus Buildings & Backgrounds */}
          <div className="absolute bottom-[30%] left-0 right-0 flex justify-center items-end px-10 gap-4 opacity-90">
              {location === 'CAMPUS' && (
                  <>
                    {/* Background Trees */}
                    <div className="absolute bottom-0 left-10 w-16 h-32 bg-green-900 rounded-t-full opacity-80"></div>
                    <div className="absolute bottom-0 right-20 w-20 h-40 bg-green-900 rounded-t-full opacity-80"></div>
                    <div className="absolute bottom-0 left-1/4 w-12 h-24 bg-green-800 rounded-t-full opacity-70"></div>
                    
                    {/* Stadium in distance */}
                    <div className="absolute bottom-0 right-1/4 w-64 h-32 bg-gray-400 rounded-t-3xl opacity-60 flex flex-col items-center justify-end overflow-hidden">
                        <div className="w-full h-4 bg-gray-500 mb-2"></div>
                        <div className="w-full h-4 bg-gray-500 mb-2"></div>
                        <div className="w-full h-4 bg-gray-500"></div>
                        <div className="absolute top-4 w-full flex justify-around px-4">
                            <div className="w-2 h-16 bg-gray-300"></div>
                            <div className="w-2 h-16 bg-gray-300"></div>
                        </div>
                    </div>

                    {/* Band Hall */}
                    <div className="w-64 h-40 bg-stone-700 relative shadow-2xl flex flex-col items-center justify-end z-10 border-t-4 border-stone-600">
                        <div className="w-full h-4 bg-stone-800 absolute top-0 flex justify-between px-2 items-center">
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                        </div>
                        <div className="w-full h-full grid grid-cols-4 gap-2 p-4">
                            {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="bg-sky-900/50 border border-stone-600 shadow-inner"></div>)}
                        </div>
                        <div className="bg-red-900 text-white text-[8px] px-2 py-0.5 mb-2 font-bold uppercase tracking-widest border border-red-700 shadow-md">Band Hall</div>
                        {/* Door */}
                        <div className="absolute bottom-0 w-12 h-16 bg-stone-900 border-t-2 border-x-2 border-stone-600 flex justify-center">
                            <div className="w-1 h-full bg-stone-950"></div>
                        </div>
                    </div>
                    {/* Main School */}
                    <div className="w-96 h-64 bg-red-900 relative shadow-2xl flex flex-col items-center z-10 border-t-4 border-red-950">
                        <div className="w-full h-8 bg-stone-800 absolute top-0 flex justify-center items-center shadow-md">
                            <div className="w-24 h-12 bg-stone-800 -mt-12 rounded-t-full flex items-center justify-center border-t-4 border-stone-600">
                                <div className="w-16 h-16 bg-white/10 rounded-full text-2xl flex items-center justify-center shadow-inner">🏫</div>
                            </div>
                        </div>
                        <div className="w-full h-full grid grid-cols-6 gap-3 p-6 mt-4">
                            {[...Array(18)].map((_, i) => <div key={i} className="bg-sky-200/20 border border-red-950 shadow-inner relative">
                                {Math.random() > 0.7 && <div className="absolute inset-0 bg-yellow-200/20"></div>}
                            </div>)}
                        </div>
                        {/* Main Entrance */}
                        <div className="absolute bottom-0 w-24 h-24 bg-stone-800 border-x-4 border-t-4 border-stone-600 flex justify-center items-end pb-2">
                            <div className="w-20 h-20 bg-stone-900 flex justify-center">
                                <div className="w-1 h-full bg-black/50"></div>
                            </div>
                        </div>
                    </div>
                  </>
              )}
              {location === 'CITY' && (
                  <div className="w-full h-64 bg-slate-800 flex items-end justify-around p-4 relative overflow-hidden border-t-4 border-slate-900">
                      {/* Distant skyline */}
                      <div className="absolute bottom-0 w-full h-40 flex items-end justify-around opacity-30">
                          <div className="w-16 h-32 bg-slate-900"></div>
                          <div className="w-20 h-48 bg-slate-900"></div>
                          <div className="w-12 h-24 bg-slate-900"></div>
                          <div className="w-24 h-56 bg-slate-900"></div>
                      </div>
                      
                      {/* Foreground buildings */}
                      <div className="w-24 h-48 bg-slate-600 relative border-t-2 border-slate-500 shadow-xl z-10">
                          <div className="grid grid-cols-2 gap-2 p-2 h-full">
                              {[...Array(10)].map((_, i) => <div key={i} className={`w-full h-6 ${Math.random() > 0.5 ? 'bg-yellow-200/40' : 'bg-slate-800'}`}></div>)}
                          </div>
                      </div>
                      <div className="w-32 h-60 bg-slate-700 relative border-t-2 border-slate-600 shadow-xl z-10">
                          <div className="grid grid-cols-3 gap-2 p-2 h-full">
                              {[...Array(15)].map((_, i) => <div key={i} className={`w-full h-6 ${Math.random() > 0.3 ? 'bg-yellow-200/50' : 'bg-slate-900'}`}></div>)}
                          </div>
                          <div className="absolute top-0 w-full h-4 bg-red-500/20 flex justify-between px-2">
                              <div className="w-1 h-1 bg-red-500 rounded-full animate-pulse mt-1"></div>
                              <div className="w-1 h-1 bg-red-500 rounded-full animate-pulse mt-1"></div>
                          </div>
                      </div>
                      <div className="w-28 h-52 bg-slate-600 relative border-t-2 border-slate-500 shadow-xl z-10">
                          <div className="grid grid-cols-2 gap-3 p-3 h-full">
                              {[...Array(8)].map((_, i) => <div key={i} className={`w-full h-8 ${Math.random() > 0.6 ? 'bg-yellow-200/30' : 'bg-slate-800'}`}></div>)}
                          </div>
                      </div>
                      
                      {/* Streetlights */}
                      <div className="absolute bottom-0 left-1/4 w-1 h-20 bg-gray-500 z-20">
                          <div className="absolute -top-2 -left-2 w-4 h-2 bg-yellow-200 rounded-full blur-sm"></div>
                      </div>
                      <div className="absolute bottom-0 right-1/4 w-1 h-20 bg-gray-500 z-20">
                          <div className="absolute -top-2 -left-2 w-4 h-2 bg-yellow-200 rounded-full blur-sm"></div>
                      </div>
                  </div>
              )}
              {location === 'BANDHALL' && (
                  <div className="w-full h-64 bg-stone-900 border-t-8 border-stone-700 p-8 relative overflow-hidden shadow-inner">
                      {/* Acoustic panels */}
                      <div className="absolute inset-0 grid grid-cols-6 gap-4 p-4 opacity-20">
                          {[...Array(12)].map((_, i) => <div key={i} className="bg-stone-600 rounded-sm"></div>)}
                      </div>
                      
                      {/* Whiteboard */}
                      <div className="absolute top-8 left-1/2 -translate-x-1/2 w-64 h-32 bg-white/90 border-4 border-gray-400 rounded shadow-md z-10 flex flex-col p-2">
                          <div className="w-full h-1 bg-blue-500/30 mb-2"></div>
                          <div className="w-3/4 h-1 bg-black/30 mb-2"></div>
                          <div className="w-1/2 h-1 bg-red-500/30"></div>
                          <div className="absolute bottom-2 right-2 flex gap-1">
                              <div className="w-4 h-1 bg-black rounded"></div>
                              <div className="w-4 h-1 bg-red-500 rounded"></div>
                          </div>
                      </div>
                      
                      {/* Instrument cases */}
                      <div className="absolute bottom-0 left-10 w-20 h-16 bg-black rounded-t-lg border-2 border-gray-700 z-10"></div>
                      <div className="absolute bottom-0 left-32 w-12 h-24 bg-gray-800 rounded-t-full border-2 border-gray-600 z-10"></div>
                      <div className="absolute bottom-0 right-20 w-32 h-12 bg-stone-800 rounded-t-md border-2 border-stone-600 z-10"></div>
                      
                      <div className="absolute inset-0 flex items-center justify-center z-0 opacity-10">
                          <div className="text-stone-700 text-9xl font-black">🎵</div>
                      </div>
                  </div>
              )}
              {location === 'RESTAURANT' && (
                  <div className="w-full h-64 bg-orange-950 flex items-center justify-center relative overflow-hidden border-t-4 border-orange-900 shadow-inner">
                      {/* Checkered floor */}
                      <div className="absolute bottom-0 w-full h-20 bg-[repeating-linear-gradient(45deg,#000_0,#000_20px,#fff_20px,#fff_40px)] opacity-20 transform perspective(500px) rotateX(60deg) origin-bottom"></div>
                      
                      {/* Neon Sign */}
                      <div className="absolute top-8 left-1/2 -translate-x-1/2 border-4 border-pink-500 p-4 rounded-lg shadow-[0_0_20px_rgba(236,72,153,0.8)] z-10 bg-black/50">
                          <div className="text-pink-400 font-black text-2xl tracking-widest drop-shadow-[0_0_10px_rgba(236,72,153,1)]">DINER</div>
                      </div>
                      
                      {/* Booths */}
                      <div className="absolute bottom-10 left-10 w-32 h-24 bg-red-800 rounded-t-xl border-4 border-red-900 z-10 flex items-end justify-center">
                          <div className="w-24 h-4 bg-gray-300 mb-8 rounded-full"></div>
                      </div>
                      <div className="absolute bottom-10 right-10 w-32 h-24 bg-red-800 rounded-t-xl border-4 border-red-900 z-10 flex items-end justify-center">
                          <div className="w-24 h-4 bg-gray-300 mb-8 rounded-full"></div>
                      </div>
                      
                      <div className="absolute inset-0 flex items-center justify-center z-0 opacity-20">
                          <div className="text-orange-300 text-9xl font-black">🍔</div>
                      </div>
                  </div>
              )}
          </div>

          {/* Foreground Elements */}
          <div className="absolute bottom-[10%] left-20 w-8 h-8 bg-yellow-500 rounded-full animate-bounce"></div>
          <div className="absolute bottom-[15%] right-40 w-4 h-4 bg-white rounded-full animate-ping"></div>

          {/* School Sign */}
          <div 
              className="absolute bottom-[35%] left-10 transform -rotate-2 cursor-pointer group"
              onClick={() => { setRebrandTab('SCHOOL'); setShowRebrandModal(true); }}
              title="Click to Rename School (1st time Free!)"
          >
               <div className="bg-yellow-700 border-4 border-yellow-900 group-hover:border-yellow-400 p-2 shadow-xl rounded-sm transition-all">
                  <div className="flex items-center justify-between gap-2 border-b border-yellow-800 pb-1">
                      <span className="text-yellow-100 font-bold uppercase text-xs tracking-widest text-center">{gameState.identity?.schoolName}</span>
                      <span className="text-[9px] bg-yellow-900 text-yellow-300 px-1 py-0.5 rounded font-black group-hover:bg-yellow-500 group-hover:text-black transition-colors">
                          {(!gameState.schoolNameChanges) ? 'FREE' : '✏️ $1k'}
                      </span>
                  </div>
                  <div className="text-[8px] text-yellow-200 italic text-center pt-1">HOME OF THE {gameState.identity?.mascot?.toUpperCase()}</div>
              </div>
              <div className="w-2 h-20 bg-gray-500 mx-auto -mt-1"></div>
          </div>
      </div>

      {/* RANDOM EVENT POPUP */}
      {randomEvent && (
          <div className="absolute top-20 z-50 bg-black/90 text-white p-4 border-4 border-yellow-500 animate-bounce-in max-w-sm text-center shadow-2xl">
              <div className="text-2xl mb-2">⚠️</div>
              <h3 className="font-bold text-yellow-400 mb-2">DAILY REPORT</h3>
              <p className="text-sm">{randomEvent}</p>
              <button onClick={() => setRandomEvent(null)} className="mt-4 text-xs bg-gray-700 px-4 py-2 border border-gray-500">DISMISS</button>
          </div>
      )}

      {/* SIDE MENU */}
      <div 
        className={`absolute top-0 left-0 bottom-0 w-64 bg-gray-900 border-r-4 border-white z-50 transform transition-transform duration-300 overflow-y-auto pb-10 ${showSideMenu ? 'translate-x-0' : '-translate-x-full'}`}
      >
          <div className="p-4 bg-black border-b border-gray-700 flex justify-between items-center sticky top-0 z-10">
              <span className="font-bold text-yellow-400 uppercase">Director Ops</span>
              <button onClick={() => setShowSideMenu(false)} className="text-white text-xs bg-gray-800 p-1 rounded">❌</button>
          </div>
          <div className="p-4 space-y-2">
              <button onClick={() => setPhase(GamePhase.BAND_OFFICE)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-blue-500 bg-gray-800/50 rounded">🏢 Band Office</button>
              <button onClick={() => setPhase(GamePhase.RECRUITMENT)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-green-500 bg-gray-800/50 rounded">📋 Recruitment</button>
              <button 
                  onClick={() => { setShowSideMenu(false); window.dispatchEvent(new CustomEvent('mf-open-league')); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-amber-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span>🏆 National Poll &amp; Crew</span>
                  <span className="text-[10px] font-black text-amber-400">#{getPlayerRankFromPoll(gameState)}</span>
              </button>
              <button 
                  onClick={() => { setShowSideMenu(false); window.dispatchEvent(new CustomEvent('mf-open-radio')); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-cyan-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span>📻 Yard FM Radio Studio</span>
                  <span className="text-[10px] font-black text-cyan-400">LIVE</span>
              </button>
              <div className="border-t border-gray-700 my-4"></div>
              <div className="text-xs text-gray-500 uppercase font-bold mb-2 px-2">Customization</div>
              <button 
                  onClick={() => { setShowSideMenu(false); setRebrandTab('BAND'); setShowRebrandModal(true); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-yellow-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">🏷️ Rebrand (Band & School)</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-emerald-600 text-white">
                      {(!gameState.bandNameChanges || !gameState.schoolNameChanges) ? '1ST FREE' : '$1k'}
                  </span>
              </button>
              <button 
                  onClick={() => { setShowSideMenu(false); setRebrandTab('SECTIONS'); setShowRebrandModal(true); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-amber-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">🥁 Section Names</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-amber-500 text-black">
                      FREE
                  </span>
              </button>
              <button onClick={() => setPhase(GamePhase.INSTRUMENT_DESIGNER)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-yellow-500 bg-gray-800/50 rounded">🎺 Instrument Shop</button>
              <button 
                  onClick={() => { setShowSideMenu(false); setShowDrumTuningModal(true); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-amber-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">🥁 Drumline Tuning Lab</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-amber-600 text-white">HBCU / PWI</span>
              </button>
              <button onClick={() => setPhase(GamePhase.UNIFORM_EDITOR)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-purple-500 bg-gray-800/50 rounded">👕 Uniforms</button>
              <button onClick={() => setPhase(GamePhase.BANNER_EDITOR)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-pink-500 bg-gray-800/50 rounded">🚩 Banner Maker</button>
              <button onClick={() => setPhase(GamePhase.LOGO_EDITOR)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-indigo-500 bg-gray-800/50 rounded">🎨 Logo Maker</button>
              <button onClick={() => setPhase(GamePhase.AVATAR_EDITOR)} className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-cyan-500 bg-gray-800/50 rounded">🧑 Director Avatar</button>
              <button 
                  onClick={() => { setShowSideMenu(false); window.dispatchEvent(new CustomEvent('mf-open-theme-studio', { detail: { tab: 'BOUTIQUE' } })); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-fuchsia-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">🎨 UI Themes &amp; Studio</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-fuchsia-600 text-white">
                      BOUTIQUE
                  </span>
              </button>
              <button 
                  onClick={() => { setShowSideMenu(false); setShowSchoolLocker(true); }} 
                  className="w-full text-left p-3 hover:bg-gray-800 text-sm border-l-4 border-transparent hover:border-cyan-400 bg-gray-800/50 rounded flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">🏫 School Locker (Yard 26)</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-cyan-600 text-white">
                      SYNC
                  </span>
              </button>
              <div className="p-2 text-xs font-bold text-gray-400 uppercase">Location</div>
              <div className="flex flex-col gap-1 p-2">
                  {(['CAMPUS', 'CITY', 'BANDHALL', 'RESTAURANT'] as const).map(l => (
                      <button key={l} onClick={() => setLocation(l)} className={`py-2 text-[10px] font-bold border rounded ${location === l ? 'bg-yellow-600 border-yellow-400' : 'bg-gray-700 border-gray-600'}`}>{l}</button>
                  ))}
              </div>
              <div className="border-t border-gray-700 my-4"></div>
              <button 
                  onClick={() => { setShowSideMenu(false); setShowSettingsModal(true); }} 
                  className="w-full text-left p-3 text-cyan-300 hover:bg-gray-800 text-sm bg-gray-800/50 rounded border border-cyan-900/50 flex items-center justify-between"
              >
                  <span className="flex items-center gap-2">⚙️ System Settings</span>
                  <span className="text-[10px] bg-blue-600 text-white px-2 py-0.5 rounded font-bold uppercase">
                      {gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC'}
                  </span>
              </button>
              <button onClick={() => setShowBugReport(true)} className="w-full text-left p-3 text-yellow-400 hover:bg-gray-800 text-sm bg-gray-800/50 rounded border border-yellow-900/50">🐛 Report Bug</button>
              <button onClick={() => setShowFeedback(true)} className="w-full text-left p-3 text-blue-400 hover:bg-gray-800 text-sm bg-gray-800/50 rounded border border-blue-900/50">💡 Feedback & Suggestions</button>
              <button onClick={() => setPhase(GamePhase.TITLE)} className="w-full text-left p-3 text-red-400 hover:bg-gray-800 text-sm bg-red-900/20 rounded border border-red-900/50 font-bold">🚪 Quit to Title</button>
          </div>
      </div>

      <div className="absolute top-2.5 sm:top-4 left-12 sm:left-4 right-2.5 sm:right-auto z-40 flex flex-wrap gap-1.5 sm:gap-2 max-w-[calc(100vw-3.5rem)]">
          {gameState.settings.partyMode && (
              <div className="bg-purple-600 border-2 border-purple-300 p-2 text-white font-bold animate-pulse shadow-lg">
                  🎉 PARTY MODE
              </div>
          )}
          <button 
            onClick={() => setShowSideMenu(!showSideMenu)}
            className="bg-black border-2 border-white p-2 text-white shadow-lg hover:bg-gray-800"
          >
              ☰ MENU
          </button>
          <button 
              onClick={() => setHideUI(!hideUI)}
              className="bg-black/50 border-2 border-white/50 p-2 text-white/80 hover:bg-black hover:text-white text-xs"
          >
              {hideUI ? 'SHOW UI' : 'HIDE UI'}
          </button>
          <button 
              onClick={() => setShowNewsFeed(!showNewsFeed)}
              className={`bg-black/50 border-2 border-white/50 p-2 text-white/80 hover:bg-black hover:text-white text-xs ${!showNewsFeed ? 'opacity-50' : ''}`}
          >
              {showNewsFeed ? 'HIDE NEWS' : 'SHOW NEWS'}
          </button>
          <button 
              onClick={() => setActiveDilemma(getRandomDilemma(gameState.resolvedDilemmas || []))}
              className="bg-amber-950/90 border-2 border-amber-500 hover:bg-amber-900 text-amber-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 animate-pulse cursor-pointer rounded"
              title="Review Band Room Incident & Dilemmas"
          >
              <span>🚨</span>
              <span>BAND INCIDENT</span>
              <span className="text-[9px] bg-red-600 text-white px-1.5 py-0.2 rounded-full uppercase font-mono font-black">NEW</span>
          </button>
          <button 
              onClick={() => { setRebrandTab('SECTIONS'); setShowRebrandModal(true); }}
              className="bg-slate-900/90 border-2 border-yellow-500/80 hover:border-yellow-300 text-yellow-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 cursor-pointer rounded"
              title="Name Your Sections (Used in Close-Up Video Cams & Audio Priority)"
          >
              <span>🥁</span>
              <span>SECTIONS</span>
          </button>
          <button 
              onClick={() => window.dispatchEvent(new CustomEvent('mf-open-theme-studio', { detail: { tab: 'BOUTIQUE' } }))}
              className="bg-slate-900/90 border-2 border-fuchsia-500/80 hover:border-fuchsia-300 text-fuchsia-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 cursor-pointer rounded"
              title="Open UI Theme Boutique, Auto-School Signature & Custom Theme Studio"
          >
              <span>🎨</span>
              <span>UI THEMES</span>
          </button>
          <button 
              onClick={() => window.dispatchEvent(new CustomEvent('mf-open-league'))}
              className="bg-slate-900/90 border-2 border-amber-400/85 hover:border-amber-200 text-amber-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 cursor-pointer rounded whitespace-nowrap"
              title="National Top-16 Yard Poll, Crew Reactions & Accomplishments"
          >
              <span>🏆</span>
              <span>POLL #{getPlayerRankFromPoll(gameState)}</span>
          </button>
          <button 
              onClick={() => setPhase(GamePhase.ONLINE_LEAGUE)}
              className="bg-slate-900/90 border-2 border-emerald-400/85 hover:border-emerald-200 text-emerald-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 cursor-pointer rounded whitespace-nowrap"
              title="Enter Online Seasonal Leagues with your band and school"
          >
              <span>🌐</span>
              <span>ONLINE LEAGUE</span>
          </button>
          <button 
              onClick={() => window.dispatchEvent(new CustomEvent('mf-open-radio'))}
              className="bg-slate-900/90 border-2 border-cyan-400/85 hover:border-cyan-200 text-cyan-300 font-bold px-3 py-1 text-xs shadow-lg flex items-center gap-1.5 cursor-pointer rounded whitespace-nowrap"
              title="Open Yard FM Marching Band Radio Studio"
          >
              <span>📻</span>
              <span>RADIO</span>
          </button>
          <SizzlBrickBadge compact className="!py-1" />
          {gameState.settings.difficulty === 'HACKER' && (
              <button 
                  onClick={() => setShowHackerMenu(true)}
                  className="bg-green-900 border-2 border-green-500 p-2 text-green-400 shadow-lg hover:bg-green-800 font-mono animate-pulse"
              >
                  👾 HACKER
              </button>
          )}
      </div>

      {showHackerMenu && (
          <HackerMenu gameState={gameState} setGameState={setGameState} onClose={() => setShowHackerMenu(false)} />
      )}

      {showHUD && !hideUI && (
        <div className="z-10 w-full max-w-7xl flex flex-col h-full md:max-h-[680px] pt-20 sm:pt-14 md:pt-12 pb-16 sm:pb-12 px-2 animate-fade-in overflow-y-auto md:overflow-hidden">
            <div className="flex-grow flex flex-col md:flex-row gap-3 sm:gap-4 min-h-0 md:overflow-hidden">
            <div className="w-full md:w-1/3 flex flex-col gap-2 min-h-0 shrink-0">
                <div className="bg-[#111] border-4 border-white shadow-[6px_6px_0_0_#000] p-3 flex-grow flex flex-col items-center text-center relative overflow-hidden group">
                    <div className="absolute top-0 left-0 w-full h-3 border-b-2 border-white" style={{ backgroundColor: primaryColor }}></div>
                    <div className="w-20 h-20 bg-gray-800 border-4 border-white mb-1.5 overflow-hidden relative shadow-lg mt-1 flex items-center justify-center shrink-0">
                        <div className="w-full h-full flex items-center justify-center text-2xl overflow-hidden" style={{ backgroundColor: secondaryColor }}>
                            {bandLogoGrid ? (
                                <div className="transform scale-[2] image-pixelated">{renderLogo(32, true)}</div>
                            ) : schoolLogoGrid ? (
                                <div className="transform scale-[2] image-pixelated">{renderLogo(32, false)}</div>
                            ) : (
                                <div className="w-14 h-14 rounded-full border-2 border-black" style={{ backgroundColor: gameState.director?.appearance?.skinColor || '#5D4037' }}></div>
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col items-center mb-0.5">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white uppercase drop-shadow-md font-pixel leading-tight">
                                {gameState.bandName || gameState.identity?.schoolName || "UNNAMED"}
                            </h2>
                            <button 
                                onClick={() => { setRebrandTab('BAND'); setShowRebrandModal(true); }}
                                className="text-[9px] bg-yellow-500/20 hover:bg-yellow-500 border border-yellow-500 hover:text-black text-yellow-300 font-bold px-1.5 py-0.5 rounded transition-all flex items-center gap-1 shadow cursor-pointer"
                                title="Change Band Name"
                            >
                                <span>✏️</span>
                                <span>{(!gameState.bandNameChanges) ? 'RENAME (FREE)' : 'RENAME'}</span>
                            </button>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.dispatchEvent(new CustomEvent('mf-open-league'))}
                        className="text-[10px] bg-yellow-600 hover:bg-yellow-500 text-black px-2.5 py-0.5 font-black rounded mb-1 cursor-pointer transition-colors"
                        title="Open National Poll & Band Crew Locker Room"
                    >
                        {getBandStatus()} &middot; NATIONAL #{getPlayerRankFromPoll(gameState)}
                    </button>
                    <div className="text-xs font-bold mb-1.5 uppercase tracking-widest opacity-80" style={{ color: primaryColor }}>{gameState.identity?.mascot || "TEAM"}</div>
                    <div className="w-full bg-[#000] p-2 border-2 border-gray-600 mb-auto font-mono text-[10px]">
                        <div className="flex justify-between items-center mb-1 border-b border-gray-800 pb-1"><span className="text-gray-500">DIRECTOR</span><span className="text-yellow-400 font-bold uppercase truncate max-w-[110px]">{gameState.director?.name}</span></div>
                        <div className="flex justify-between items-center"><span className="text-gray-500">STYLE</span><span className="text-cyan-400 font-bold uppercase">{gameState.style === BandStyle.SHOW ? 'SHOW' : 'CORPS'}</span></div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-full mt-1.5 shrink-0">
                        <div className="bg-green-900/30 p-1.5 border-2 border-green-600 text-center"><div className="text-[9px] text-green-400">FUNDS</div><div className="text-base text-white font-pixel">${gameState.funds}</div></div>
                        <div className="bg-pink-900/30 p-1.5 border-2 border-pink-600 text-center"><div className="text-[9px] text-pink-400">FANS</div><div className="text-base text-white font-pixel">{gameState.fans}</div></div>
                    </div>
                </div>
                <div className="flex gap-2 shrink-0">
                    <Button onClick={() => setPhase(GamePhase.BAND_OFFICE)} className="h-9 text-[11px] flex-1 py-0" variant="secondary">BAND OFFICE</Button>
                    <Button onClick={() => setShowBandStats(true)} className="h-9 text-[11px] flex-1 py-0" variant="secondary">BAND STATS</Button>
                </div>
            </div>

            <div className="w-full md:w-2/3 flex flex-col gap-2 min-h-0 shrink-0 md:shrink">
                <div className="flex flex-wrap justify-between items-center gap-1.5 bg-[#111] p-2 border-4 border-white shadow-[4px_4px_0_0_#000] shrink-0">
                    <h1 className="text-sm sm:text-lg font-pixel text-yellow-400 tracking-wider">YEAR {gameState.year || 1} SCHEDULE</h1>
                    <div className="flex gap-1.5">
                        <button onClick={() => setShowWeeklyOverview(true)} className="px-2 py-0.5 bg-green-900 border-2 border-green-500 hover:bg-green-800 text-[10px] text-white shadow-lg font-bold">WEEKLY OVERVIEW</button>
                        <button
                            onClick={() => setPhase(GamePhase.QUESTS)}
                            className={`px-2 py-0.5 border-2 text-[10px] font-bold cursor-pointer ${
                                dynasty.claimableTotal > 0
                                    ? 'bg-emerald-600 border-emerald-300 text-black animate-pulse'
                                    : 'bg-purple-900 border-purple-500 hover:bg-purple-800 text-white'
                            }`}
                        >
                            {dynasty.claimableTotal > 0 ? `QUESTS (${dynasty.claimableTotal} READY)` : 'QUESTS'}
                        </button>
                        <button onClick={() => setPhase(GamePhase.ACHIEVEMENTS)} className="px-2 py-0.5 bg-blue-900 border-2 border-blue-500 hover:bg-blue-800 text-[10px] text-white font-bold">AWARDS</button>
                    </div>
                </div>

                {/* DYNASTY MANDATE & PURPOSE STRIP */}
                <button
                    type="button"
                    onClick={() => setPhase(GamePhase.QUESTS)}
                    className="w-full text-left bg-[#0c1220] hover:bg-[#131d33] border-2 border-amber-500/60 px-3 py-1.5 flex items-center justify-between gap-3 shrink-0 transition-colors cursor-pointer"
                    title="Open Mission Control, Sponsor Contracts & Dynasty Roadmap"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{dynasty.currentTier.badge}</span>
                        <span className="text-[11px] font-black text-amber-300 uppercase tracking-wide shrink-0">
                            {dynasty.currentTier.name}
                        </span>
                        <span className="text-slate-500 text-[11px]">&middot;</span>
                        <span className="text-[11px] font-mono text-cyan-300 tabular-nums shrink-0">
                            {dynasty.powerScore}/100 PWR
                        </span>
                        <span className="text-slate-500 text-[11px] hidden sm:inline">&middot;</span>
                        <span className="text-[11px] text-slate-200 truncate hidden sm:inline">
                            {dynasty.primaryDirective}
                        </span>
                    </div>
                    <span className={`text-[10px] font-black uppercase shrink-0 ${dynasty.claimableTotal > 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                        {dynasty.claimableTotal > 0 ? `CLAIM ${dynasty.claimableTotal} ➔` : 'MISSION HUB ➔'}
                    </span>
                </button>

                {showWeeklyOverview && (
                    <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
                        <div className="bg-gray-900 border-4 border-green-500 p-6 max-w-2xl w-full shadow-[0_0_30px_rgba(34,197,94,0.3)] animate-fade-in relative">
                            <button onClick={() => setShowWeeklyOverview(false)} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl">×</button>
                            <h2 className="text-3xl font-pixel text-green-400 mb-4 text-center">WEEKLY OVERVIEW</h2>
                            
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="bg-black p-3 border border-gray-700">
                                    <div className="text-gray-500 text-xs mb-1">CURRENT FUNDS</div>
                                    <div className="text-2xl text-green-400 font-mono">${gameState.funds}</div>
                                </div>
                                <div className="bg-black p-3 border border-gray-700">
                                    <div className="text-gray-500 text-xs mb-1">TOTAL FANS</div>
                                    <div className="text-2xl text-pink-400 font-mono">{gameState.fans}</div>
                                </div>
                                <div className="bg-black p-3 border border-gray-700">
                                    <div className="text-gray-500 text-xs mb-1">REPUTATION</div>
                                    <div className="text-2xl text-yellow-400 font-mono">{gameState.reputation}/100</div>
                                </div>
                                <div className="bg-black p-3 border border-gray-700">
                                    <div className="text-gray-500 text-xs mb-1">EVENTS COMPLETED</div>
                                    <div className="text-2xl text-blue-400 font-mono">{upcomingEvents.filter(e => e.completed).length} / {upcomingEvents.length}</div>
                                </div>
                            </div>

                            <div className="bg-black p-3 border border-gray-700">
                                <div className="text-gray-500 text-xs mb-1">NEXT EVENT</div>
                                {nextEventId ? (
                                    <div className="text-lg text-white font-bold uppercase">{upcomingEvents.find(e => e.id === nextEventId)?.name}</div>
                                ) : (
                                    <div className="text-lg text-gray-500 italic">Season Complete!</div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div className="flex-grow min-h-0 bg-[#000] border-4 border-gray-700 p-1.5 overflow-y-auto font-mono">
                    {/* SEASON PHASE BANNER */}
                    {(() => {
                        const fbEvents = upcomingEvents.filter(e => e.seasonPhase === 'FOOTBALL' || e.type === EventType.FOOTBALL_GAME || e.type === EventType.HOMECOMING);
                        const isFbDone = fbEvents.length > 0 && fbEvents.every(e => e.completed);
                        return (
                            <div className={`p-1 mb-1.5 rounded border flex items-center justify-between text-[10px] font-black tracking-wider uppercase ${
                                isFbDone 
                                    ? 'bg-gradient-to-r from-purple-950 via-indigo-900 to-purple-950 border-purple-500 text-purple-200 shadow-[0_0_15px_rgba(168,85,247,0.3)]' 
                                    : 'bg-gradient-to-r from-amber-950 via-red-950 to-amber-950 border-amber-500 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                            }`}>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-base">{isFbDone ? '🏀🎺' : '🏈🥁'}</span>
                                    <span>CURRENT PHASE: {isFbDone ? 'OFF-SEASON CAMPAIGN (BASKETBALL • CONCERT • COMMUNITY)' : 'FALL FOOTBALL SEASON (HALFTIME & GRIDIRON)'}</span>
                                </div>
                                <span className={`px-1.5 py-0.5 rounded text-[8px] ${isFbDone ? 'bg-purple-600 text-white' : 'bg-amber-600 text-black'}`}>
                                    {isFbDone ? 'OFF-SEASON ACTIVE' : 'FOOTBALL SEASON'}
                                </span>
                            </div>
                        );
                    })()}

                    {!nextEventId && (
                        <div className="bg-yellow-900 border-2 border-yellow-500 p-2 mb-2 text-center cursor-pointer hover:bg-yellow-800 animate-pulse" onClick={() => setPhase(GamePhase.SEASON_END)}>
                            <div className="text-yellow-400 font-bold text-base uppercase">Full Year & Off-Season Complete!</div>
                            <div className="text-white text-[10px]">Click here to attend your end-of-year Board Meeting.</div>
                        </div>
                    )}
                    <table className="w-full text-left border-collapse text-[11px]">
                        <thead className="text-gray-500 bg-[#111] sticky top-0 z-10">
                            <tr><th className="p-1 border-b-2 border-gray-700">STATUS</th><th className="p-1 border-b-2 border-gray-700">EVENT</th><th className="p-1 border-b-2 border-gray-700">TYPE</th><th className="p-1 border-b-2 border-gray-700">OPPONENT</th><th className="p-1 border-b-2 border-gray-700">RESULT</th></tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                            {upcomingEvents.map(event => {
                                const isLocked = !event.completed && event.id !== nextEventId;
                                const isNext = event.id === nextEventId;
                                const isOffSeason = event.seasonPhase === 'OFF_SEASON' || event.type === EventType.BASKETBALL_GAME || event.type === EventType.CONCERT || event.type === EventType.COMMUNITY;
                                return (
                                    <tr key={event.id} className={`transition-colors ${event.completed ? 'opacity-70' : isNext ? 'bg-white/10' : 'opacity-30'}`}>
                                        <td className="p-1.5">{event.completed ? <span className="text-green-500 font-bold">[DONE]</span> : isLocked ? <span className="text-gray-500">🔒</span> : <span className="text-yellow-500 animate-pulse">{">>>"}</span>}</td>
                                        <td className="font-bold text-white">
                                            <div className="flex items-center gap-1.5">
                                                <span>{event.name.toUpperCase()}</span>
                                                {isOffSeason && (
                                                    <span className={`text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider ${
                                                        event.type === EventType.BASKETBALL_GAME 
                                                            ? 'bg-amber-600/40 text-amber-300 border border-amber-500/50' 
                                                            : event.type === EventType.CONCERT 
                                                                ? 'bg-purple-600/40 text-purple-300 border border-purple-500/50' 
                                                                : 'bg-emerald-600/40 text-emerald-300 border border-emerald-500/50'
                                                    }`}>
                                                        {event.type === EventType.BASKETBALL_GAME ? '🏀 BASKETBALL' : event.type === EventType.CONCERT ? '🎼 CONCERT' : '🎉 COMMUNITY'}
                                                    </span>
                                                )}
                                                {event.name.includes("Championship") && <span className="ml-1 text-[8px] bg-red-600 text-white px-1 rounded animate-pulse">LIMITED TIME</span>}
                                            </div>
                                        </td>
                                        <td className="text-[11px] text-cyan-400">{event.type}</td>
                                        <td className="text-[11px] text-gray-300">{event.opponent || "---"}</td>
                                        <td>
                                            {!event.completed ? (
                                                <button onClick={() => onStartEvent(event.id)} disabled={isLocked} className={`px-2 py-0.5 font-bold text-[10px] border ${isLocked ? 'bg-gray-800 text-gray-600 border-gray-600 cursor-not-allowed' : 'bg-green-600 text-black hover:bg-green-400 border-green-300'}`}>{isLocked ? 'LOCKED' : 'START'}</button>
                                            ) : (
                                                event.result ? (
                                                    <span className={`font-bold text-[10px] ${event.result.win ? 'text-green-400' : 'text-red-400'}`}>
                                                        {event.result.win ? 'W' : 'L'} {event.result.us}-{event.result.them}
                                                    </span>
                                                ) : <span className="text-gray-500 text-[10px]">COMPLETED</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="shrink-0 h-[110px] grid grid-cols-4 gap-2">
                    {/* ALUMNI & HBCU HERITAGE Button */}
                    <div 
                        className="col-span-1 relative overflow-hidden bg-blue-950 border-2 border-amber-400 hover:border-white p-1.5 flex flex-col justify-center items-center cursor-pointer transition-all shadow-[2px_2px_0_0_#000] group"
                        onClick={() => setPhase(GamePhase.ALUMNI_HUB)}
                    >
                        <svg viewBox="0 0 200 110" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full opacity-45 group-hover:scale-105 transition-transform duration-500 pointer-events-none" aria-hidden="true">
                            <rect width="200" height="110" fill="#1e3a8a" />
                            <polygon points="0,110 100,28 200,110" fill="#0f172a" />
                            <circle cx="100" cy="48" r="26" fill="none" stroke="#facc15" strokeWidth="4" />
                            <polygon points="100,28 106,42 121,42 109,51 114,65 100,56 86,65 91,51 79,42 94,42" fill="#facc15" />
                        </svg>
                        <div className="relative z-10 flex flex-col items-center">
                            <span className="text-xl mb-0.5 group-hover:scale-110 transition-transform">✊🏾🎓</span>
                            <div className="text-[10px] font-black text-amber-300 text-center leading-tight uppercase drop-shadow">HBCU Heritage</div>
                            <div className="text-[8px] text-white/90 font-bold uppercase">&amp; Alumni Art</div>
                        </div>
                    </div>
                    
                    <div className="col-span-2 grid grid-cols-2 gap-1.5">
                        <div className="bg-[#222] border-2 border-gray-500 hover:border-yellow-400 p-1 flex flex-col items-center justify-center cursor-pointer hover:bg-[#333]" onClick={() => setPhase(GamePhase.EDITOR)}><span className="text-base leading-none mb-0.5">✎</span><span className="font-bold text-[9px] uppercase">Drill Editor</span></div>
                        <div className="bg-[#222] border-2 border-gray-500 hover:border-green-400 p-1 flex flex-col items-center justify-center cursor-pointer hover:bg-[#333]" onClick={() => setPhase(GamePhase.PRACTICE)}><span className="text-base leading-none mb-0.5">♪</span><span className="font-bold text-[9px] uppercase">Practice</span></div>
                        <div className="bg-[#222] border-2 border-gray-500 hover:border-pink-400 p-1 flex flex-col items-center justify-center cursor-pointer hover:bg-[#333]" onClick={() => setPhase(GamePhase.STORE)}><span className="text-base leading-none mb-0.5">🛍️</span><span className="font-bold text-[9px] uppercase">Booker Store</span></div>
                        <div className="bg-[#222] border-2 border-gray-500 hover:border-blue-400 p-1 flex flex-col items-center justify-center cursor-pointer hover:bg-[#333]" onClick={() => setPhase(GamePhase.MEDIA)}><span className="text-base leading-none mb-0.5">🐦</span><span className="font-bold text-[9px] uppercase">InstaTweet</span></div>
                    </div>

                    <div className="col-span-1 flex flex-col gap-1">
                        <Button onClick={() => setShowDrumTuningModal(true)} className="flex-1 text-[9px] py-0 bg-amber-500 hover:bg-amber-400 text-black font-black border-amber-300 shadow">🥁 DRUMS</Button>
                        <Button onClick={() => setPhase(GamePhase.VIDEO_APP)} className="flex-1 text-[9px] py-0 bg-red-700 border-red-500 text-white">▶ MeTube</Button>
                        <Button onClick={() => setPhase(GamePhase.UNIFORM_EDITOR)} className="flex-1 text-[9px] py-0" variant="secondary">UNIFORMS</Button>
                        <Button onClick={() => setPhase(GamePhase.BANNER_EDITOR)} className="flex-1 text-[9px] py-0 bg-pink-700 text-white border-pink-500">BANNERS</Button>
                    </div>
                </div>
            </div>
            
        </div>
      </div>
      )}

      {/* SCROLLING NEWS BANNER */}
      {!hideUI && showNewsFeed && (
        <>
            <style>{`
                @keyframes marquee {
                    0% { transform: translateX(100%); }
                    100% { transform: translateX(-100%); }
                }
                .animate-marquee {
                    animation: marquee 30s linear infinite;
                }
            `}</style>
            <div className="absolute bottom-0 left-0 w-full bg-black/90 border-t-4 border-yellow-500 z-[100] overflow-hidden py-2 flex items-center shadow-[0_-4px_10px_rgba(0,0,0,0.5)]">
                <div className="bg-red-600 text-white text-xs font-black px-4 py-1 ml-2 mr-4 z-10 shadow-lg uppercase italic border border-red-400 animate-pulse">LIVE FEED</div>
                <div className="whitespace-nowrap overflow-hidden flex-1 relative h-6">
                    <div className="absolute top-0 animate-marquee whitespace-nowrap">
                        {newsItems.map((item, i) => (
                            <span key={i} className="text-yellow-400 font-mono text-sm font-bold mx-8 uppercase tracking-wider drop-shadow-md">
                                {item} <span className="text-gray-600 mx-2">///</span>
                            </span>
                        ))}
                    </div>
                </div>
                <button onClick={() => setShowNewsFeed(false)} className="bg-red-600 text-white px-2 py-1 mx-2 text-xs font-bold border border-red-400 hover:bg-red-500 z-10">CLOSE</button>
            </div>
        </>
      )}

      {/* BUG REPORT MODAL */}
      {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}
      {showBugReport && (
          <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm animate-fade-in">
              <div className="bg-slate-800 border-4 border-yellow-500 p-8 max-w-md w-full shadow-2xl relative">
                  <h2 className="text-2xl font-black text-yellow-500 mb-6 uppercase border-b-2 border-gray-600 pb-2">Report a Bug</h2>
                  
                  {bugReported ? (
                      <div className="text-center py-8">
                          <div className="text-4xl mb-4">✅</div>
                          <h3 className="text-xl font-bold text-white mb-2">Bug Reported Successfully!</h3>
                          <p className="text-gray-400 text-sm mb-6">Thank you for your feedback. We will look into it.</p>
                          <Button onClick={() => { setShowBugReport(false); setBugReported(false); setBugDescription(""); }} className="w-full">CLOSE</Button>
                      </div>
                  ) : (
                      <div className="space-y-4">
                          <div>
                              <label className="text-xs font-bold text-gray-400 uppercase mb-2 block">Describe the issue</label>
                              <textarea 
                                  value={bugDescription}
                                  onChange={(e) => setBugDescription(e.target.value)}
                                  className="w-full h-32 bg-slate-900 border border-slate-600 text-white p-3 text-sm focus:border-yellow-500 outline-none resize-none"
                                  placeholder="What happened? What did you expect to happen?"
                              />
                          </div>
                          <div className="flex gap-4 pt-4">
                              <Button onClick={() => setShowBugReport(false)} variant="secondary" className="flex-1">CANCEL</Button>
                              <Button 
                                  onClick={() => {
                                      if (bugDescription.trim()) {
                                          setBugReported(true);
                                      }
                                  }} 
                                  className="flex-1 bg-yellow-600 hover:bg-yellow-500 text-black border-yellow-400"
                                  disabled={!bugDescription.trim()}
                              >
                                  SUBMIT
                              </Button>
                          </div>
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
          <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <div className="bg-slate-900 border-4 border-yellow-500 p-6 max-w-lg w-full shadow-2xl relative">
                  <div className="flex justify-between items-center mb-6 border-b border-gray-700 pb-3">
                      <h2 className="text-xl font-bold text-yellow-400 flex items-center gap-2">
                          <span>⚙️</span> <span>SYSTEM SETTINGS</span>
                      </h2>
                      <button 
                          onClick={() => setShowSettingsModal(false)}
                          className="text-gray-400 hover:text-white font-bold text-lg"
                      >
                          ✕
                      </button>
                  </div>

                  <div className="space-y-6">
                      {/* Platform / Device Mode */}
                      <div>
                          <label className="block text-xs font-bold text-gray-300 uppercase mb-2">
                              Platform / Device Mode
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                              {[
                                  { id: 'PC', label: 'PC / Desktop', icon: '🖥️', desc: 'Keyboard & Mouse' },
                                  { id: 'MOBILE', label: 'Mobile Phone', icon: '📱', desc: 'Touch Screen + Hold Crank' },
                                  { id: 'TABLET', label: 'Tablet', icon: '📲', desc: 'Touch-first Widescreen' },
                              ].map(m => {
                                  const currentDevMode = gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC';
                                  const isSelected = currentDevMode === m.id;
                                  return (
                                      <button
                                          key={m.id}
                                          type="button"
                                          onClick={() => {
                                              setGameState(prev => ({
                                                  ...prev,
                                                  settings: {
                                                      ...prev.settings,
                                                      inputMode: m.id as any,
                                                      deviceMode: m.id as any
                                                  }
                                              }));
                                          }}
                                          className={`p-3 border-2 rounded flex flex-col items-center gap-1 transition-all ${
                                              isSelected
                                                  ? 'border-yellow-400 bg-yellow-500/20 text-yellow-300 shadow-md'
                                                  : 'border-slate-700 bg-slate-800 text-gray-400 hover:border-slate-500 hover:text-white'
                                          }`}
                                      >
                                          <span className="text-2xl">{m.icon}</span>
                                          <span className="font-bold text-xs">{m.label}</span>
                                          <span className="text-[10px] text-gray-400 text-center leading-tight">{m.desc}</span>
                                      </button>
                                  );
                              })}
                          </div>
                      </div>

                      {/* Master Volume */}
                      <div>
                          <div className="flex justify-between text-xs font-bold text-gray-300 uppercase mb-2">
                              <span>Master Volume</span>
                              <span className="text-yellow-400">{gameState.settings.masterVolume}%</span>
                          </div>
                          <input 
                              type="range" 
                              min="0" 
                              max="100" 
                              value={gameState.settings.masterVolume}
                              onChange={(e) => setGameState(prev => ({
                                  ...prev,
                                  settings: { ...prev.settings, masterVolume: parseInt(e.target.value) }
                              }))}
                              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                          />
                      </div>

                      {/* Retro Mode */}
                      <div className="flex items-center justify-between border-t border-gray-800 pt-4">
                          <div>
                              <div className="text-sm font-bold text-white">Retro CRT Filter</div>
                              <div className="text-xs text-gray-400">Scanlines and vintage pixel simulation</div>
                          </div>
                          <button
                              type="button"
                              onClick={() => setGameState(prev => ({
                                  ...prev,
                                  settings: { ...prev.settings, retroMode: !prev.settings.retroMode }
                              }))}
                              className={`px-4 py-1.5 rounded font-bold text-xs transition-colors ${
                                  gameState.settings.retroMode 
                                      ? 'bg-green-600 text-white' 
                                      : 'bg-slate-700 text-gray-400 hover:bg-slate-600'
                              }`}
                          >
                              {gameState.settings.retroMode ? 'ENABLED' : 'DISABLED'}
                          </button>
                      </div>

                      {/* UI Theme Boutique & Studio */}
                      <div className="flex items-center justify-between border-t border-gray-800 pt-4">
                          <div>
                              <div className="text-sm font-bold text-white">Game UI Theme Boutique &amp; Studio</div>
                              <div className="text-xs text-gray-400">Switch to Black &amp; Pill, School Auto-Theme, or build your own</div>
                          </div>
                          <button
                              type="button"
                              onClick={() => {
                                  setShowSettingsModal(false);
                                  window.dispatchEvent(new CustomEvent('mf-open-theme-studio', { detail: { tab: 'BOUTIQUE' } }));
                              }}
                              className="px-4 py-1.5 rounded font-bold text-xs bg-fuchsia-600 hover:bg-fuchsia-500 text-white transition-colors"
                          >
                              🎨 OPEN STUDIO
                          </button>
                      </div>
                  </div>

                  <div className="mt-8 flex justify-end">
                      <Button 
                          onClick={() => setShowSettingsModal(false)}
                          className="w-full bg-yellow-600 hover:bg-yellow-500 text-black font-bold"
                      >
                          CLOSE & SAVE
                      </Button>
                  </div>
              </div>
          </div>
      )}

      {/* REBRAND MODAL (BAND & SCHOOL) */}
      <RebrandModal
          isOpen={showRebrandModal}
          initialTab={rebrandTab}
          gameState={gameState}
          setGameState={setGameState}
          onClose={() => setShowRebrandModal(false)}
      />

      {/* DRUM TUNING LAB MODAL */}
      {showDrumTuningModal && (
          <DrumTuningLab 
              currentTuning={gameState.drumTuning || DEFAULT_DRUM_TUNING}
              onSave={(newTuning) => {
                  setGameState(prev => ({ ...prev, drumTuning: newTuning }));
                  soundManager.setDrumTuning(newTuning);
              }}
              onClose={() => setShowDrumTuningModal(false)}
          />
      )}

      {/* BAND ROOM INCIDENT & DILEMMA MODAL */}
      {activeDilemma && (
          <BandDilemmaModal
              dilemma={activeDilemma}
              gameState={gameState}
              onResolve={handleResolveDilemma}
              onClose={() => setActiveDilemma(null)}
          />
      )}

      {/* SIZZLEBRICK SCHOOL LOCKER (THE YARD 26 CROSS-GAME SYNC) */}
      {showSchoolLocker && (
          <SchoolImportModal
              initialTab="EXPORT"
              currentIdentity={gameState.identity}
              currentBandName={gameState.bandName}
              onClose={() => setShowSchoolLocker(false)}
              onImport={(school) => {
                  setGameState((prev) => ({
                      ...prev,
                      bandName: school.bandName || prev.bandName,
                      identity: {
                          ...prev.identity,
                          schoolName: school.schoolName,
                          schoolType: school.schoolType,
                          mascot: school.mascot,
                          schoolLocation: school.location || prev.identity.schoolLocation,
                          foundingYear: school.foundingYear || prev.identity.foundingYear,
                          primaryColor: school.primaryColor,
                          secondaryColor: school.secondaryColor,
                          schoolLogoText: school.logoText || prev.identity.schoolLogoText,
                          bandLogoText: school.logoText || prev.identity.bandLogoText,
                          bannerQuote: school.bannerQuote || prev.identity.bannerQuote,
                      },
                  }));
              }}
          />
      )}
    </div>
  );
};
