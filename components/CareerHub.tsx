import React, { useState, useEffect, useRef } from 'react';
import { GameState, GamePhase, CareerState, CutsceneData, Perk, Notification, DirectorOutfit, InstrumentType, CampusLocationId } from '../types';
import { Button } from './Button';
import { SCHOOLS_DATA, SHOP_ITEMS, CLOTHING_OPTIONS, DEFAULT_STUDENT_OUTFITS, getRandomAppearance, DEFAULT_UNIFORMS, MINI_ACHIEVEMENTS, getSectionDisplayName } from '../constants';
import { CutsceneOverlay } from './CutsceneOverlay';
import { soundManager } from '../services/soundManager';
import { BandMemberVisual } from './BandMemberVisual';
import { StandBattle } from './StandBattle';
import { CampusMap } from './CampusMap';
import { DateCutsceneModal } from './DateCutsceneModal';
import { GreekLifeMiniGame, getGreekOrgById, getGreekOrgByName, getGreekTopId, getGreekOrgByTopId, ensureGreekJacketInOutfits } from './GreekLifeMiniGame';
import { AcademicCutsceneModal } from './AcademicCutsceneModal';
import { CareerIntroCutscene, CareerIntroResult } from './CareerIntroCutscene';
import { CAMPUS_JOBS, DATE_SCENARIOS, DateScenario, advanceCareerTime, INITIAL_TIME_STATE, getCampusLocationsForSchool } from '../services/campusMapData';
import { SECTION_CULTURAL_SPOTLIGHTS } from '../services/artAssets';
import { DormRoomSceneSVG } from './SceneArtwork';
import { generateAccomplishmentCelebration, getPlayerRankFromPoll } from '../services/worldSimEngine';
import { getDynastyOverview } from '../services/progressionEngine';
import { SizzlBrickBadge } from './SizzlBrickBadge';

interface CareerHubProps {
    gameState: GameState;
    setPhase: (phase: GamePhase) => void;
    onStartEvent: (eventId: string) => void;
    updateCareerState: (updates: Partial<CareerState>) => void;
    setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
}

const RANK_TITLES = ["P4 (ALTERNATE)", "P3 (RESERVE)", "P2 (CORE STARTER)", "P1 (FEATURED STARTER)", "SECTION LEADER", "DRUM MAJOR"];
const RANK_REQS = [0, 25, 45, 65, 80, 95]; // Skill requirements

const PERK_TREE: Perk[] = [
    { id: 'iron_lung', name: 'Iron Lungs', description: '+25 Max Energy Capacity', cost: 1, icon: '🫁', unlocked: false, effect: 'ENERGY', value: 25 },
    { id: 'honor_roll', name: 'Grade Curve', description: 'Academics drain 50% slower during busy game weeks', cost: 1, icon: '🎓', unlocked: false, effect: 'ACADEMIC', value: 0.5 },
    { id: 'soloist', name: 'Soloist Mastery', description: '+25% Skill & XP Gain from Practice Room sessions', cost: 2, icon: '🎺', unlocked: false, effect: 'SKILL', value: 1.25 },
    { id: 'hype_man', name: 'Hype Master', description: 'Start stand battles & challenges with +25 Momentum', cost: 2, icon: '🔥', unlocked: false, effect: 'SOCIAL', value: 25 },
    { id: 'speed_marcher', name: 'Agile Footwork', description: 'Faster marching agility and fewer drill interval penalties', cost: 2, icon: '👟', unlocked: false, effect: 'SKILL', value: 1.2 },
    { id: 'legacy', name: 'Band Legend Status', description: 'Increases fan acclaim and unlocks exclusive alumni gifts', cost: 3, icon: '🏆', unlocked: false, effect: 'SOCIAL', value: 1 }
];

const CampusFeed: React.FC<{ schoolName: string }> = ({ schoolName }) => {
    const [posts, setPosts] = useState<string[]>([]);

    useEffect(() => {
        const templates = [
            `Someone lost their mouthpiece on the field again... check the 50-yard line 🎺`,
            `${schoolName} drumline is sounding CLEAN on the quad today! 🔥`,
            `Midterms week is brutal. Group study in the library at 8 PM 📚`,
            `Who's ready for the big battle on Saturday? Stadium is gonna shake!`,
            `Sectionals at 6:30 AM? Setting 5 alarms right now ⏰`,
            `Heard the director wrote an insane 140 BPM trumpet fanfare for halftime!`,
            `Band bus seat selection is serious business. Get your spot early 🚌`,
            `Just watched a rookie nail the cadence roll on the first try! Respect 🥁`
        ];
        const shuffled = [...templates].sort(() => 0.5 - Math.random());
        setPosts(shuffled.slice(0, 3));
    }, [schoolName]);

    return (
        <div className="bg-slate-800 p-3.5 border-t-4 border-blue-500 rounded-b shadow-md">
            <div className="flex justify-between items-center mb-2">
                <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
                    <span>📡</span> <span>CAMPUS SOCIAL PULSE</span>
                </h3>
                <span className="text-[9px] text-gray-400 font-mono">Live</span>
            </div>
            <div className="space-y-2">
                {posts.map((post, i) => (
                    <div key={i} className="text-xs text-gray-300 border-b border-gray-700/60 pb-1.5 last:border-0 last:pb-0">
                        <span className="text-yellow-400 font-bold">@marcher_{i + 1}:</span> {post}
                    </div>
                ))}
            </div>
        </div>
    );
};

export const CareerHub: React.FC<CareerHubProps> = ({ gameState, setPhase, onStartEvent, updateCareerState, setGameState }) => {
    const career = gameState.career;
    const [currentCutscene, setCurrentCutscene] = useState<CutsceneData | null>(null);
    const [activeTab, setActiveTab] = useState<'DORM' | 'MAP' | 'PRACTICE' | 'SECTION' | 'DATES' | 'JOBS' | 'ACADEMICS' | 'PERKS' | 'GREEK'>(
        () => (career?.startingHubTab || 'DORM')
    );
    const [introCutsceneMode, setIntroCutsceneMode] = useState<'FULL_INTRO' | 'POST_SCHOOL_INTRO' | 'BAND_CAMP_ONLY' | null>(
        () => (career?.hasCompletedOnboarding === false ? 'POST_SCHOOL_INTRO' : null)
    );
    const [challengeActive, setChallengeActive] = useState(false);
    const [showCloset, setShowCloset] = useState(false);
    const [activeDateScenario, setActiveDateScenario] = useState<DateScenario | null>(null);
    const [showGreekLife, setShowGreekLife] = useState(false);
    const [academicWarning, setAcademicWarning] = useState<string | null>(null);
    const [hubToast, setHubToast] = useState<{ id: number; text: string; tone: 'info' | 'warn' | 'success' } | null>(null);
    
    // Study & Class Interactive Cutscene State
    const [academicCutsceneOpen, setAcademicCutsceneOpen] = useState(false);
    const [academicCutsceneType, setAcademicCutsceneType] = useState<'CLASS' | 'STUDY'>('STUDY');

    const handleIntroCutsceneComplete = (result: CareerIntroResult) => {
        const wasFullIntro = introCutsceneMode === 'FULL_INTRO' || introCutsceneMode === 'POST_SCHOOL_INTRO';
        setIntroCutsceneMode(null);
        updateCareerState(result.updates);
        if (wasFullIntro) {
            setActiveTab(result.destinationTab);
        }
        showHubToast(result.summaryText, 'success');
    };

    // Practice Room Interactive Rhythm Game State
    const [isPracticing, setIsPracticing] = useState(false);
    const [practiceScore, setPracticeScore] = useState(0);
    const [practiceCombo, setPracticeCombo] = useState(0);
    const [practiceFeedback, setPracticeFeedback] = useState<string | null>(null);
    const [practiceBpm, setPracticeBpm] = useState(132);
    const [targetBeat, setTargetBeat] = useState(0);
    const [notesHit, setNotesHit] = useState(0);
    const [practiceTimeLeft, setPracticeTimeLeft] = useState(20);
    const practiceTimerRef = useRef<{ timer?: any; beatInterval?: any } | null>(null);
    const notesHitRef = useRef(0);
    const practiceScoreRef = useRef(0);

    const showHubToast = (text: string, tone: 'info' | 'warn' | 'success' = 'info') => {
        const id = Date.now();
        setHubToast({ id, text, tone });
        setTimeout(() => {
            setHubToast(prev => (prev?.id === id ? null : prev));
        }, 4200);
    };

    // Initialize Perks & Outfits & Time if missing (runs safely above early return)
    useEffect(() => {
        if (!career) return;
        const updates: Partial<CareerState> = {};
        if (!career.perks || career.perks.length === 0) {
            updates.perks = PERK_TREE;
        }
        let workingOutfits = (!career.outfits || career.outfits.length === 0)
            ? DEFAULT_STUDENT_OUTFITS.map(o => ({ ...o }))
            : career.outfits;
        if (!career.outfits || career.outfits.length === 0) {
            updates.outfits = workingOutfits;
        }
        if (career.pledgeStage === 'CROSSED') {
            const greekOrg = getGreekOrgById(career.pledgeOrg) || getGreekOrgByName(career.socialGroup);
            if (greekOrg) {
                const { outfits: withJacket, jacket, added } = ensureGreekJacketInOutfits(workingOutfits, greekOrg);
                const expectedTopId = getGreekTopId(greekOrg.id);
                const listUpgraded = withJacket.some((o, i) => o.id === jacket.id && workingOutfits[i]?.topId !== expectedTopId);
                if (added || listUpgraded) {
                    updates.outfits = withJacket;
                    workingOutfits = withJacket;
                }
                if (career.casualOutfit?.id === jacket.id && career.casualOutfit.topId !== expectedTopId) {
                    updates.casualOutfit = jacket;
                }
            }
        }
        if (!career.casualOutfit) {
            updates.casualOutfit = { ...workingOutfits[0] };
        }
        if (!career.unlockedItems) {
            updates.unlockedItems = ['item_freshman_tee'];
        }
        if (!career.dormDecor) {
            updates.dormDecor = ['item_dorm_poster'];
        }
        if (!career.timeOfDay) {
            updates.timeOfDay = INITIAL_TIME_STATE;
        }
        if (!career.currentLocation) {
            updates.currentLocation = 'DORM';
        }
        if (!career.sectionMembers || career.sectionMembers.length === 0) {
            updates.sectionMembers = [
                { id: 'sec-1', name: 'Mike (Section Leader)', rank: 'SECTION LEADER', instrument: career.instrument, chemistry: 60, avatarColor: '#3b82f6', bio: 'Senior caption leader. Demands clean tempo and high knees.' },
                { id: 'sec-2', name: 'Jay (Roommate)', rank: 'P1 (FEATURED STARTER)', instrument: career.instrument, chemistry: 85, avatarColor: '#10b981', bio: 'Freshman roommate. Loves dining hall pizza and late-night pad sessions.' },
                { id: 'sec-3', name: 'Jessica', rank: 'P2 (CORE STARTER)', instrument: career.instrument, chemistry: 70, avatarColor: '#f59e0b', bio: 'Sophomore powerhouse. Has every drill coordinate memorized.' },
                { id: 'sec-4', name: 'Alex', rank: 'P3 (RESERVE)', instrument: career.instrument, chemistry: 55, avatarColor: '#8b5cf6', bio: 'Junior alternate working hard to regain starter chair.' }
            ];
        }
        if (Object.keys(updates).length > 0) {
            updateCareerState(updates);
        }
    }, []);

    useEffect(() => {
        return () => {
            if (practiceTimerRef.current) {
                clearInterval(practiceTimerRef.current.timer);
                clearInterval(practiceTimerRef.current.beatInterval);
            }
        };
    }, []);

    if (!career) return null;

    const upcomingEvents = (gameState.schedule || []).sort((a, b) => a.date - b.date);
    const nextEvent = upcomingEvents.find(e => !e.completed);
    const dynasty = getDynastyOverview(gameState);

    // Football Game / Gameday Attendance Handler
    const handleAttendFootballGame = () => {
        // Academic eligibility check (2.0 GPA minimum)
        if (career.academics < 50) {
            soundManager.playBuzzer();
            setAcademicWarning(
                `ACADEMIC PROBATION NOTICE ⚠️\n\nYour current academic grade is ${(career.academics / 25).toFixed(2)} GPA (minimum required is 2.0 GPA).\nThe Director and Academic Advising Office have placed marchers with low grades on travel probation!\n\nPlease visit the Library or Study Hall to complete coursework and restore your performing eligibility before game day.`
            );
            return;
        }

        if (career.energy < 15) {
            showHubToast("Too exhausted to march game day! Grab a snack or take a power nap first.", "warn");
            return;
        }

        soundManager.playSuccess();
        const eventId = nextEvent?.id || upcomingEvents[0]?.id || 'game-1';
        onStartEvent(eventId);
    };

    // Time of day
    const currentTime = career.timeOfDay || INITIAL_TIME_STATE;
    const displayHour = currentTime.hour % 12 === 0 ? 12 : currentTime.hour % 12;
    const ampm = currentTime.hour >= 12 ? 'PM' : 'AM';
    const displayMinute = currentTime.minute < 10 ? `0${currentTime.minute}` : currentTime.minute;
    const timeString = `${displayHour}:${displayMinute} ${ampm}`;

    const triggerAchievement = (id: string) => {
        if (!setGameState) return;
        if (gameState.shownNotifications?.includes(id)) return;

        const ach = MINI_ACHIEVEMENTS.find(a => a.id === id);
        if (ach) {
            setGameState(prev => ({
                ...prev,
                shownNotifications: [...(prev.shownNotifications || []), id],
            }));
            soundManager.playSuccess();
        }
    };

    const performAction = (type: 'CLASS' | 'PRACTICE' | 'REST' | 'WORK' | 'SNACK', cost: number, hoursToAdvance: number = 1) => {
        if (type !== 'SNACK' && career.timeSlots <= 0) { showHubToast("No Time Slots left today! Rest or wait for next day.", "warn"); return; }
        if (career.energy < cost && type !== 'REST' && type !== 'SNACK') { showHubToast("Too tired! Take a power nap or grab a snack.", "warn"); return; }

        const newTime = advanceCareerTime(currentTime, hoursToAdvance);

        let updates: Partial<CareerState> = { 
            timeSlots: type === 'SNACK' ? career.timeSlots : Math.max(0, career.timeSlots - 1),
            energy: Math.max(0, career.energy - cost),
            timeOfDay: newTime
        };

        if (type === 'CLASS') {
            const gain = Math.random() > 0.4 ? 12 : 8;
            updates.academics = Math.min(100, career.academics + gain);
            soundManager.playClick();
            if (updates.academics >= 100) triggerAchievement('nerd_alert');
        } else if (type === 'PRACTICE') {
            const multi = career.perks?.find(p => p.id === 'soloist' && p.unlocked) ? 1.25 : 1.0;
            const skillGain = Math.floor((Math.random() * 6 + 6) * multi);
            updates.skill = Math.min(100, career.skill + skillGain);
            updates.xp = (career.xp || 0) + 75;
            soundManager.playDrumHit();
            triggerAchievement('first_practice');
            if (updates.skill >= 100) triggerAchievement('virtuoso');
        } else if (type === 'REST') {
            const maxEnergy = 100 + (career.perks?.find(p => p.id === 'iron_lung' && p.unlocked) ? 25 : 0);
            updates.energy = Math.min(maxEnergy, career.energy + 50);
            updates.timeSlots = 4; // Refresh daily time slots
            soundManager.playSuccess();
        } else if (type === 'WORK') {
            const wage = 45;
            updates.wallet = (career.wallet || 0) + wage;
            updates.transactions = [
                ...(career.transactions || []),
                { id: `tx-work-${Date.now()}`, date: 'Today', type: 'INCOME', category: 'PERFORMANCE', amount: wage, description: `Shift: Campus Student Job` }
            ];
            soundManager.playSuccess();
            triggerAchievement('payday');
        } else if (type === 'SNACK') {
            const costCash = cost; // passed as cash cost
            if ((career.wallet || 0) < costCash) {
                showHubToast("Not enough cash in wallet!", "warn");
                return;
            }
            updates.wallet = (career.wallet || 0) - costCash;
            const maxEnergy = 100 + (career.perks?.find(p => p.id === 'iron_lung' && p.unlocked) ? 25 : 0);
            updates.energy = Math.min(maxEnergy, career.energy + 35);
            updates.transactions = [
                ...(career.transactions || []),
                { id: `tx-snack-${Date.now()}`, date: 'Today', type: 'EXPENSE', category: 'UPGRADE', amount: costCash, description: 'Campus Snack & Energy Drink' }
            ];
            soundManager.playSuccess();
        }

        updateCareerState(updates);
        setCurrentCutscene({ id: Date.now().toString(), type: type === 'REST' ? 'NAP' : (type === 'SNACK' ? 'EAT' : type as any), text: '', duration: 1200 });
    };

    // Practice Room Interactive Rhythm Session
    const startInteractivePractice = () => {
        if (career.timeSlots <= 0) { showHubToast("No Time Slots left today!", "warn"); return; }
        if (career.energy < 20) { showHubToast("Too tired to practice! Rest first.", "warn"); return; }
        
        if (practiceTimerRef.current) {
            clearInterval(practiceTimerRef.current.timer);
            clearInterval(practiceTimerRef.current.beatInterval);
        }

        notesHitRef.current = 0;
        practiceScoreRef.current = 0;
        setIsPracticing(true);
        setPracticeScore(0);
        setPracticeCombo(0);
        setNotesHit(0);
        setPracticeTimeLeft(15);
        setPracticeFeedback("GET READY! TAP ON THE DOWNBEATS 🔥");

        soundManager.init();
        soundManager.playClick();

        let beat = 0;
        const intervalMs = (60 / practiceBpm) * 1000;
        const beatInterval = setInterval(() => {
            beat = (beat + 1) % 4;
            setTargetBeat(beat);
            soundManager.playClick();
        }, intervalMs);

        const timer = setInterval(() => {
            setPracticeTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    clearInterval(beatInterval);
                    finishInteractivePractice();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        practiceTimerRef.current = { timer, beatInterval };
    };

    const handlePracticeTap = () => {
        if (!isPracticing) return;
        
        soundManager.playDrumHit();
        const isGood = targetBeat === 0 || targetBeat === 2;
        if (isGood) {
            const addedScore = 100 + practiceCombo * 20;
            practiceScoreRef.current += addedScore;
            notesHitRef.current += 1;
            setPracticeScore(practiceScoreRef.current);
            setPracticeCombo(c => c + 1);
            setNotesHit(notesHitRef.current);
            setPracticeFeedback("PERFECT! 🔥 +100");
        } else {
            setPracticeCombo(0);
            setPracticeFeedback("EARLY / LATE! ⚠️");
        }
    };

    const finishInteractivePractice = () => {
        setIsPracticing(false);
        if (practiceTimerRef.current) {
            clearInterval(practiceTimerRef.current.timer);
            clearInterval(practiceTimerRef.current.beatInterval);
        }

        const totalHit = notesHitRef.current;
        const totalScore = practiceScoreRef.current;
        const multi = career.perks?.find(p => p.id === 'soloist' && p.unlocked) ? 1.25 : 1.0;
        const skillBoost = Math.max(5, Math.floor((totalHit * 1.5) * multi));
        const xpBoost = Math.max(50, totalHit * 25);
        const earnedSkillPoints = totalHit >= 12 ? 1 : 0;
        const newTime = advanceCareerTime(currentTime, 1);

        updateCareerState({
            timeSlots: Math.max(0, career.timeSlots - 1),
            energy: Math.max(0, career.energy - 20),
            skill: Math.min(100, career.skill + skillBoost),
            xp: (career.xp || 0) + xpBoost,
            skillPoints: (career.skillPoints || 0) + earnedSkillPoints,
            directorTrust: Math.min(100, career.directorTrust + 4),
            timeOfDay: newTime,
            practiceStats: {
                totalSessions: (career.practiceStats?.totalSessions || 0) + 1,
                highScore: Math.max(career.practiceStats?.highScore || 0, totalScore),
                streak: (career.practiceStats?.streak || 0) + 1
            }
        });

        soundManager.playSuccess();
        showHubToast(
            `PRACTICE COMPLETE: ${totalHit} Notes Hit • +${skillBoost} Skill • +${xpBoost} XP${earnedSkillPoints ? ' • +1 Skill Point!' : ''}`,
            'success'
        );
    };

    const handleStudySession = () => {
        if (career.timeSlots <= 0) { showHubToast("No Time Slots left today! Rest or advance to tomorrow.", "warn"); return; }
        if (career.energy < 10) { showHubToast("Too tired to study! Grab a meal or take a nap in the dorm.", "warn"); return; }
        setAcademicCutsceneType('STUDY');
        setAcademicCutsceneOpen(true);
    };

    const handleAttendClass = () => {
        if (career.timeSlots <= 0) { showHubToast("No Time Slots left today! Rest or advance to tomorrow.", "warn"); return; }
        if (career.energy < 10) { showHubToast("Too exhausted for lecture! Recharge your stamina first.", "warn"); return; }
        setAcademicCutsceneType('CLASS');
        setAcademicCutsceneOpen(true);
    };

    const handleAcademicCutsceneComplete = (updates: {
        academicsGained: number;
        energyCost: number;
        skillGained?: number;
        xpGained: number;
        timeSpentHours: number;
        summary: string;
        sectionChemistryGained?: number;
    }) => {
        const newTime = advanceCareerTime(currentTime, updates.timeSpentHours);
        const newAcademics = Math.min(100, (career.academics || 70) + updates.academicsGained);
        const newEnergy = Math.max(0, career.energy - updates.energyCost);
        const newSkill = updates.skillGained ? Math.min(100, career.skill + updates.skillGained) : career.skill;
        const newXp = (career.xp || 0) + updates.xpGained;
        const newSectionHype = updates.sectionChemistryGained ? Math.min(100, career.sectionHype + updates.sectionChemistryGained) : career.sectionHype;

        updateCareerState({
            academics: newAcademics,
            energy: newEnergy,
            skill: newSkill,
            xp: newXp,
            sectionHype: newSectionHype,
            timeOfDay: newTime,
            history: [...(career.history || []), updates.summary]
        });
    };

    const handleChallengeWin = (reward: number) => {
        setChallengeActive(false);
        const nextRankIdx = Math.min((career.rankIndex || 0) + 1, RANK_TITLES.length - 1);
        const newRankTitle = RANK_TITLES[nextRankIdx];
        const newTime = advanceCareerTime(currentTime, 2);
        
        updateCareerState({
            rankIndex: nextRankIdx,
            rank: newRankTitle as any,
            xp: (career.xp || 0) + 500,
            skillPoints: (career.skillPoints || 0) + 2,
            directorTrust: Math.min(100, career.directorTrust + 15),
            sectionHype: Math.min(100, career.sectionHype + 20),
            timeOfDay: newTime,
            history: [...(career.history || []), `Won chair challenge duel to become ${newRankTitle}`]
        });
        triggerAchievement('rank_up');
        const oldRank = getPlayerRankFromPoll(gameState);
        const { celebration } = generateAccomplishmentCelebration(gameState, {
            title: `Promoted to ${newRankTitle}!`,
            subtitle: `${career.playerName} conquered the ${career.instrument} chair challenge duel in front of the entire section.`,
            category: 'RANK_UP',
            badgeIcon: '👑',
            statsDelta: { xp: 500, rep: 8 },
            oldRank,
            newRank: Math.max(1, oldRank - 1)
        });
        window.dispatchEvent(new CustomEvent('mf-trigger-celebration', { detail: celebration }));
    };

    const handleChallengeLoss = () => {
        setChallengeActive(false);
        const newTime = advanceCareerTime(currentTime, 1);
        updateCareerState({ energy: Math.max(0, career.energy - 25), timeOfDay: newTime });
        showHubToast("Defeat on the challenge court! Hit the Practice Pit to drill rudiments and rematch.", "warn");
    };

    const unlockPerk = (perkId: string) => {
        const perk = career.perks?.find(p => p.id === perkId);
        if (perk && !perk.unlocked && (career.skillPoints || 0) >= perk.cost) {
            const newPerks = career.perks!.map(p => p.id === perkId ? { ...p, unlocked: true } : p);
            updateCareerState({
                perks: newPerks,
                skillPoints: (career.skillPoints || 0) - perk.cost
            });
            soundManager.playSuccess();
        }
    };

    const handleEquipStudentOutfit = (outfit: DirectorOutfit) => {
        updateCareerState({ casualOutfit: outfit });
        soundManager.playClick();
    };

    const handleUpdateActiveOutfitColor = (field: 'topColor' | 'bottomColor' | 'accentColor' | 'hatColor', color: string) => {
        const current = career.casualOutfit || DEFAULT_STUDENT_OUTFITS[0];
        const updated = { ...current, [field]: color };
        const newOutfits = (career.outfits || DEFAULT_STUDENT_OUTFITS).map(o => o.id === current.id ? updated : o);
        updateCareerState({ casualOutfit: updated, outfits: newOutfits });
    };

    const handleApplySchoolColorsToOutfit = () => {
        const current = career.casualOutfit || DEFAULT_STUDENT_OUTFITS[0];
        const primary = gameState.identity?.primaryColor || '#2563eb';
        const secondary = gameState.identity?.secondaryColor || '#f59e0b';
        const updated = { 
            ...current, 
            topColor: primary, 
            bottomColor: '#0f172a', 
            hatColor: primary, 
            accentColor: secondary 
        };
        const newOutfits = (career.outfits || DEFAULT_STUDENT_OUTFITS).map(o => o.id === current.id ? updated : o);
        updateCareerState({ casualOutfit: updated, outfits: newOutfits });
        soundManager.playSuccess();
    };

    const handleUpdateActiveOutfitClothing = (field: 'topId' | 'bottomId' | 'hatId', value: string) => {
        const current = career.casualOutfit || DEFAULT_STUDENT_OUTFITS[0];
        let updated: DirectorOutfit = { ...current, [field]: value };
        if (field === 'topId') {
            const greekOrg = getGreekOrgByTopId(value);
            if (greekOrg) {
                updated = {
                    ...updated,
                    greekLetters: greekOrg.greekLetters,
                    orgType: greekOrg.orgType,
                    logoPlacement: {
                        enabled: true,
                        logoType: 'CUSTOM',
                        position: 'CHEST_CENTER',
                        size: 'MEDIUM',
                        applyTo: 'CASUAL',
                        customText: greekOrg.greekLetters,
                        fontColor: greekOrg.colors.secondary,
                    },
                };
            } else {
                const { greekLetters: _g, orgType: _o, ...rest } = updated;
                updated = {
                    ...rest,
                    logoPlacement: updated.logoPlacement?.logoType === 'CUSTOM' && updated.logoPlacement.applyTo === 'CASUAL'
                        ? undefined
                        : updated.logoPlacement,
                };
            }
        }
        const newOutfits = (career.outfits || DEFAULT_STUDENT_OUTFITS).map(o => o.id === current.id ? updated : o);
        updateCareerState({ casualOutfit: updated, outfits: newOutfits });
    };

    // Date / Hangout Completion Handler
    const handleDateComplete = (outcome: { rating: 'PERFECT' | 'GREAT' | 'OKAY'; points: number; romanceBonus: number; chemistryBonus: number; energyBonus: number }) => {
        if (!activeDateScenario) return;

        const charId = activeDateScenario.characterId;
        const currentRomance = career.romanceLevels?.[charId] || 0;
        const newRomance = currentRomance + outcome.romanceBonus;
        const newTime = advanceCareerTime(currentTime, 2);

        // Send a follow-up text to student phone
        const followUpMessage = {
            id: `date-msg-${Date.now()}`,
            contactId: charId,
            sender: activeDateScenario.characterName,
            text: outcome.rating === 'PERFECT'
                ? `I had the most amazing time with you today! Still smiling thinking about it 🥰 Let's do it again soon!`
                : `Thanks for hanging out today! Was super fun chilling with you ✨`,
            timestamp: 'Just now',
            read: false,
            type: 'TEXT' as const
        };

        updateCareerState({
            romanceLevels: {
                ...(career.romanceLevels || {}),
                [charId]: newRomance
            },
            hangoutCount: {
                ...(career.hangoutCount || {}),
                [charId]: (career.hangoutCount?.[charId] || 0) + 1
            },
            sectionHype: Math.min(100, career.sectionHype + outcome.chemistryBonus),
            energy: Math.min(100, career.energy + outcome.energyBonus),
            wallet: Math.max(0, (career.wallet || 0) - activeDateScenario.walletCost),
            timeOfDay: newTime,
            messages: [...(career.messages || []), followUpMessage],
            dateHistory: [
                ...(career.dateHistory || []),
                {
                    id: `date-hist-${Date.now()}`,
                    characterId: charId,
                    characterName: activeDateScenario.characterName,
                    locationName: activeDateScenario.locationName,
                    rating: outcome.rating,
                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }
            ]
        });

        setActiveDateScenario(null);
    };

    // Campus Map Activity Handler
    const handleCampusActivity = (activityType: string, cost: { energy: number; wallet?: number; timeHours: number; rewardDesc: string }) => {
        const newTime = advanceCareerTime(currentTime, cost.timeHours);
        let updates: Partial<CareerState> = {
            energy: Math.min(100, Math.max(0, career.energy - cost.energy)),
            wallet: Math.max(0, (career.wallet || 0) - (cost.wallet || 0)),
            timeOfDay: newTime
        };

        if (activityType === 'WORK_SHIFT') {
            const wage = 60;
            updates.wallet = (updates.wallet || 0) + wage;
            updates.transactions = [
                ...(career.transactions || []),
                { id: `tx-work-${Date.now()}`, date: 'Today', type: 'INCOME', category: 'PERFORMANCE', amount: wage, description: 'Campus Job Shift Wages' }
            ];
            triggerAchievement('payday');
        } else if (activityType === 'STUDY') {
            updates.academics = Math.min(100, career.academics + 15);
        } else if (activityType === 'REHEARSAL') {
            updates.skill = Math.min(100, career.skill + 10);
            updates.directorTrust = Math.min(100, career.directorTrust + 8);
            updates.sectionHype = Math.min(100, career.sectionHype + 10);
        } else if (activityType === 'FULL_SLEEP') {
            updates.energy = 100;
            updates.timeSlots = 4;
        }

        updateCareerState(updates);
        showHubToast(`${cost.rewardDesc} (+${cost.timeHours}h)`, "success");
    };

    const renderDorm = () => {
        const activeFit = career.casualOutfit || DEFAULT_STUDENT_OUTFITS[0];
        const STUDENT_TOP_IDS = ['top_basic_tee', 'top_freshman_tee', 'top_section_windbreaker', 'top_rehearsal_tank', 'top_campus_hoodie', 'top_hoodie', 'top_varsity', 'top_pride_shirt'];
        const STUDENT_BOTTOM_IDS = ['bot_jeans', 'bot_student_joggers', 'bot_track_pants', 'bot_rehearsal_shorts', 'bot_shorts', 'bottom_pride_pants'];
        const STUDENT_HAT_IDS = ['hat_cap', 'hat_snapback', 'hat_beanie', 'hat_bucket', 'hat_pride'];

        const studentTops = CLOTHING_OPTIONS.TOPS.filter(t => STUDENT_TOP_IDS.includes(t.id));
        const studentBottoms = CLOTHING_OPTIONS.BOTTOMS.filter(b => STUDENT_BOTTOM_IDS.includes(b.id));
        const studentHats = CLOTHING_OPTIONS.HATS.filter(h => STUDENT_HAT_IDS.includes(h.id));

        const activeGreekOrg = career.pledgeStage === 'CROSSED'
            ? (getGreekOrgById(career.pledgeOrg) || getGreekOrgByName(career.socialGroup))
            : undefined;

        const unlockedGreekTops: { id: string; name: string; greekLetters: string; primaryColor: string; secondaryColor: string }[] = [];
        const seenGreekTopIds = new Set<string>();
        const pushGreekOrg = (org?: ReturnType<typeof getGreekOrgById>) => {
            if (!org) return;
            const tid = getGreekTopId(org.id);
            if (seenGreekTopIds.has(tid)) return;
            seenGreekTopIds.add(tid);
            unlockedGreekTops.push({
                id: tid,
                name: `${org.greekLetters} Line Jacket`,
                greekLetters: org.greekLetters,
                primaryColor: org.colors.primary,
                secondaryColor: org.colors.secondary,
            });
        };
        pushGreekOrg(activeGreekOrg);
        for (const o of (career.outfits || [])) {
            const fromTop = getGreekOrgByTopId(o.topId);
            if (fromTop) pushGreekOrg(fromTop);
            else if (o.id.startsWith('greek_jacket_')) {
                pushGreekOrg(getGreekOrgById(o.id.slice('greek_jacket_'.length)));
            }
        }

        const activeGreekTopOrg = getGreekOrgByTopId(activeFit.topId);

        return (
            <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 h-full overflow-y-auto lg:overflow-hidden pb-20 lg:pb-0">
                {/* Left: Student Status & Daily Agenda */}
                <div className="w-full lg:w-1/3 flex flex-col gap-3 sm:gap-4 lg:overflow-y-auto shrink-0">
                    {/* Student ID Badge */}
                    <div className="bg-white text-black p-3 sm:p-4 border-l-8 border-yellow-500 rounded shadow-lg">
                        <div className="flex justify-between items-start gap-2">
                            <div className="min-w-0">
                                <span className="bg-yellow-400 text-black text-[9px] font-black px-1.5 py-0.5 rounded uppercase">STUDENT ID</span>
                                <h2 className="text-xl sm:text-2xl font-black uppercase italic tracking-tight mt-1 truncate">{career.playerName}</h2>
                                <div className="text-[11px] sm:text-xs text-gray-600 font-bold">
                                    {career.level} • {career.instrument} • <span className="text-amber-700">{getSectionDisplayName(gameState, career.instrument)}</span>
                                </div>
                                {activeGreekOrg && (
                                    <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black text-white shadow-sm" style={{ backgroundColor: activeGreekOrg.colors.primary }}>
                                        <span>{activeGreekOrg.greekLetters}</span>
                                        <span>•</span>
                                        <span>{activeGreekOrg.memberTitle}{career.lineName ? ` "${career.lineName}"` : ''}</span>
                                    </div>
                                )}
                            </div>
                            <div className="text-right shrink-0">
                                <div className="text-[9px] sm:text-[10px] text-gray-500 font-bold">CHAIR RANK</div>
                                <div className="text-[11px] sm:text-sm font-black text-blue-700 bg-blue-50 px-1.5 sm:px-2 py-0.5 rounded border border-blue-200 leading-tight">
                                    {RANK_TITLES[career.rankIndex || 0]}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs font-bold">
                            <div className="bg-gray-100 p-1.5 rounded">
                                <div className="text-[10px] text-gray-500">GPA</div>
                                <div className={career.academics < 50 ? 'text-red-600 font-black' : 'text-green-600 font-black'}>
                                    {(career.academics / 25).toFixed(2)}
                                </div>
                            </div>
                            <div className="bg-gray-100 p-1.5 rounded">
                                <div className="text-[10px] text-gray-500">SKILL</div>
                                <div className="text-blue-600 font-black">{career.skill}</div>
                            </div>
                            <div className="bg-gray-100 p-1.5 rounded">
                                <div className="text-[10px] text-gray-500">ENERGY</div>
                                <div className="text-purple-600 font-black">{career.energy}%</div>
                            </div>
                            <div className="bg-gray-100 p-1.5 rounded">
                                <div className="text-[10px] text-gray-500">WALLET</div>
                                <div className="text-emerald-700 font-black">${career.wallet || 0}</div>
                            </div>
                        </div>
                    </div>

                    {/* Student Legacy & Goals Strip */}
                    <button
                        type="button"
                        onClick={() => setPhase(GamePhase.QUESTS)}
                        className="w-full text-left bg-slate-900 hover:bg-slate-800 border-2 border-amber-500/60 rounded-lg px-3 py-2 flex items-center justify-between gap-2 shadow cursor-pointer transition-colors"
                    >
                        <div className="min-w-0">
                            <div className="text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                                <span>{dynasty.currentTier.badge}</span>
                                <span className="truncate">{dynasty.currentTier.name}</span>
                                <span className="text-slate-500">&middot;</span>
                                <span className="font-mono text-cyan-300 tabular-nums">{dynasty.powerScore}/100</span>
                            </div>
                            <div className="text-[10px] text-slate-300 truncate">{dynasty.primaryDirective}</div>
                        </div>
                        <span className={`text-[10px] font-black uppercase shrink-0 ${dynasty.claimableTotal > 0 ? 'text-emerald-400 animate-pulse' : 'text-amber-300'}`}>
                            {dynasty.claimableTotal > 0 ? `CLAIM ${dynasty.claimableTotal} ➔` : 'GOALS ➔'}
                        </span>
                    </button>

                    {/* Daily Actions Agenda */}
                    <div className="bg-slate-800 border-2 border-slate-700 p-4 rounded flex-grow flex flex-col shadow-md">
                        <div className="flex justify-between items-center mb-3 border-b border-gray-700 pb-2">
                            <span className="font-bold text-yellow-400 text-sm flex items-center gap-1.5">
                                <span>📅</span> <span>DAILY STUDENT AGENDA</span>
                            </span>
                            <span className="text-xs bg-black text-yellow-300 font-mono px-2.5 py-0.5 rounded-full border border-yellow-500/50">
                                {career.timeSlots} SLOTS LEFT
                            </span>
                        </div>

                        {/* GAMEDAY PERFORMANCE CALLOUT BANNER */}
                        <div className="bg-gradient-to-r from-red-800 via-amber-700 to-yellow-600 p-3.5 rounded-xl border-2 border-yellow-400 shadow-xl mb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 text-white animate-fade-in">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xl">🏈</span>
                                    <span className="text-xs font-black uppercase tracking-wider text-yellow-200">
                                        {nextEvent ? `GAMEDAY: ${nextEvent.name.toUpperCase()}` : 'VARSITY FOOTBALL GAMEDAY'}
                                    </span>
                                </div>
                                <div className="text-[10px] text-yellow-100 mt-0.5 font-sans">
                                    Travel Bus &bull; Halftime Field Show &bull; 5th Quarter Stand Battle
                                </div>
                            </div>
                            <button
                                onClick={handleAttendFootballGame}
                                className="w-full sm:w-auto bg-black hover:bg-neutral-900 text-yellow-300 font-black text-xs px-4 py-2 rounded-lg border border-yellow-400 shadow-md cursor-pointer transition-transform hover:scale-105 active:scale-95 uppercase shrink-0 flex items-center justify-center gap-1.5"
                            >
                                <span>SUIT UP & ATTEND GAME ➔</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <button 
                                onClick={handleStudySession}
                                className="bg-slate-700 hover:bg-slate-600 p-3 rounded text-left border border-gray-600 flex flex-col justify-between cursor-pointer transition-colors shadow"
                            >
                                <div className="font-bold text-blue-300">📖 Study Hall</div>
                                <div className="text-[10px] text-gray-400 mt-1">Library Session • +GPA</div>
                            </button>

                            <button 
                                onClick={handleAttendClass}
                                className="bg-slate-700 hover:bg-slate-600 p-3 rounded text-left border border-gray-600 flex flex-col justify-between cursor-pointer transition-colors shadow"
                            >
                                <div className="font-bold text-yellow-300">🏫 Lecture Class</div>
                                <div className="text-[10px] text-gray-400 mt-1">Prof Question • +XP & GPA</div>
                            </button>

                            <button 
                                onClick={() => setActiveTab('PRACTICE')}
                                className="bg-slate-700 hover:bg-slate-600 p-3 rounded text-left border border-gray-600 flex flex-col justify-between cursor-pointer transition-colors shadow"
                            >
                                <div className="font-bold text-green-300">🥁 Chops Pad</div>
                                <div className="text-[10px] text-gray-400 mt-1">-20 Energy • +Skill</div>
                            </button>

                            <button 
                                onClick={() => setShowGreekLife(true)}
                                className="bg-gradient-to-r from-purple-900 to-indigo-900 hover:from-purple-800 hover:to-indigo-800 p-3 rounded text-left border border-purple-500/60 flex flex-col justify-between cursor-pointer transition-colors shadow"
                            >
                                <div className="font-bold text-purple-200">🏛️ Greek Row & Stroll</div>
                                <div className="text-[10px] text-purple-300 mt-1">
                                    {career.pledgeStage === 'CROSSED'
                                        ? `${activeGreekOrg?.memberTitle || 'Member'}${career.lineName ? ` "${career.lineName}"` : ''} • ${activeGreekOrg?.greekLetters || career.socialGroup || 'Greek'}`
                                        : 'Pledging & Stepping'}
                                </div>
                            </button>

                            <button 
                                onClick={() => setActiveTab('MAP')}
                                className="bg-gradient-to-r from-yellow-600 to-amber-600 hover:from-yellow-500 hover:to-amber-500 p-3 rounded text-left text-black font-bold flex flex-col justify-between cursor-pointer shadow"
                            >
                                <div>🗺️ Free Roam Campus</div>
                                <div className="text-[10px] text-black/80 mt-1">Visit locations & jobs</div>
                            </button>

                            <button 
                                onClick={() => performAction('REST', -50, 4)}
                                className="col-span-2 bg-slate-700 hover:bg-slate-600 p-2.5 rounded text-left border border-gray-600 flex justify-between items-center cursor-pointer transition-colors"
                            >
                                <span className="font-bold text-purple-300">🛌 Power Nap / Rest in Dorm</span>
                                <span className="text-[10px] text-gray-400">+50 Energy • 1 Slot</span>
                            </button>
                        </div>

                        {/* Campus Feed Component */}
                        <div className="mt-4">
                            <CampusFeed schoolName={gameState.identity.schoolName} />
                        </div>
                    </div>
                </div>

                {/* Right: Dorm Room Live Visual & Wardrobe Closet */}
                <div className="w-full lg:w-2/3 flex flex-col gap-4 lg:overflow-y-auto shrink-0">
                    {/* Hand-Drawn Dorm Room Bedroom Scene */}
                    <div className="bg-slate-950 rounded-2xl border-2 sm:border-4 border-slate-700 relative overflow-hidden shadow-2xl min-h-[320px] sm:min-h-[390px] flex flex-col justify-between p-3.5 sm:p-5">
                        <div className="absolute inset-0 z-0">
                            <DormRoomSceneSVG
                                schoolName={gameState.identity.schoolName}
                                sectionName={getSectionDisplayName(gameState, career.instrument)}
                                primaryColor={gameState.identity.primaryColor || '#1d4ed8'}
                                secondaryColor={gameState.identity.secondaryColor || '#facc15'}
                                timeOfDay={
                                    (career.timeState?.hour ?? 12) < 11
                                        ? 'MORNING'
                                        : (career.timeState?.hour ?? 12) < 17
                                            ? 'AFTERNOON'
                                            : (career.timeState?.hour ?? 12) < 20
                                                ? 'EVENING'
                                                : 'NIGHT'
                                }
                                compactMode={true}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/45 pointer-events-none" />
                        </div>

                        <div className="relative z-10 flex items-center justify-between gap-2 pointer-events-none">
                            <div className="bg-slate-950/85 border border-yellow-500/40 px-2.5 py-1 rounded text-[10px] sm:text-xs font-black text-yellow-300 uppercase tracking-wider shadow">
                                🏠 {gameState.identity.schoolName} &middot; Dorm Room
                            </div>
                            <div className="bg-slate-950/85 border border-slate-600 px-2 py-1 rounded text-[10px] font-mono text-slate-200">
                                {career.timeState?.formattedTime || 'Daytime'}
                            </div>
                        </div>

                        <div className="absolute bottom-14 sm:bottom-14 right-3 sm:right-5 flex items-end gap-2 sm:gap-3 z-10">
                            <div className="w-20 sm:w-24 bg-slate-100 border-2 sm:border-4 border-slate-500 rounded-lg p-1.5 text-black shadow-2xl flex flex-col items-center relative">
                                <div className="w-full h-1 bg-slate-400 rounded mb-1" />
                                <span className="text-[7px] sm:text-[8px] font-black text-slate-700 uppercase">MINI-FRIDGE</span>
                                <span className="text-lg sm:text-2xl my-0.5">🥤</span>
                                <button
                                    onClick={() => performAction('SNACK', 10, 0)}
                                    className="w-full text-[8px] sm:text-[9px] bg-emerald-600 hover:bg-emerald-500 text-white font-black py-1 rounded cursor-pointer mt-0.5 border border-emerald-800 shadow"
                                >
                                    SNACK $10
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={() => performAction('REST', -50, 4)}
                                title="Click to Sleep & Recharge (+50 Energy)"
                                className="hidden sm:flex w-44 h-24 rounded-t-xl border-4 border-slate-900 shadow-2xl flex-col justify-between p-2 text-white cursor-pointer hover:brightness-110 transition-all relative overflow-hidden"
                                style={{ backgroundColor: gameState.identity.primaryColor || '#1d4ed8' }}
                            >
                                <div
                                    className="absolute inset-x-0 top-9 h-3"
                                    style={{ backgroundColor: gameState.identity.secondaryColor || '#facc15' }}
                                />
                                <div className="flex items-start justify-between w-full relative z-10">
                                    <div className="w-12 h-6 bg-white rounded-md border border-slate-300 shadow-inner" />
                                    <span className="text-[9px] font-black bg-black/75 text-yellow-300 px-1.5 py-0.5 rounded border border-yellow-400/50">
                                        +50 ⚡
                                    </span>
                                </div>
                                <span className="relative z-10 text-[9px] font-black tracking-widest uppercase text-center bg-black/65 rounded py-0.5">
                                    DORM BED · SLEEP
                                </span>
                            </button>
                        </div>

                        {/* Player Student Avatar on Center Stage */}
                        <div className="flex flex-col items-center justify-center my-auto z-10 py-2">
                            <div className="transform scale-105 sm:scale-125 mb-2">
                                <BandMemberVisual 
                                    appearance={career.playerAppearance}
                                    instrument={career.instrument}
                                    uniform={{
                                        id: 'u_student_dorm',
                                        name: activeGreekTopOrg ? activeGreekTopOrg.jacketName : (activeFit.name || 'Casual Student Fit'),
                                        jacketColor: activeGreekTopOrg ? activeGreekTopOrg.colors.primary : (activeFit.topColor || '#3b82f6'),
                                        pantsColor: activeFit.bottomColor || '#1e293b',
                                        hatColor: activeFit.hatColor || activeFit.topColor || '#3b82f6',
                                        plumeColor: activeGreekTopOrg ? activeGreekTopOrg.colors.secondary : (activeFit.secondaryColor || activeFit.accentColor || '#fbbf24'),
                                        accentColor: activeGreekTopOrg ? activeGreekTopOrg.colors.secondary : (activeFit.secondaryColor || activeFit.accentColor || '#fbbf24'),
                                        tieColor: activeGreekTopOrg ? activeGreekTopOrg.colors.secondary : (activeFit.secondaryColor || activeFit.accentColor || '#fbbf24'),
                                        shoeColor: activeFit.shoeColor || '#111',
                                        hatStyle: activeFit.hatId === 'hat_snapback' || activeFit.hatId === 'hat_cap' ? 'cap' : (activeFit.hatId === 'hat_beanie' ? 'beret' : (activeFit.hatId === 'hat_bucket' ? 'bucket' : (activeFit.hatId === 'hat_shako' ? 'shako' : (activeFit.hatId === 'hat_pride' ? 'pride_hat' : 'none')))),
                                        jacketStyle: activeGreekTopOrg ? 'frat_jacket' : ((activeFit.topId === 'top_hoodie' || activeFit.topId === 'top_campus_hoodie') ? 'hoodie' : (activeFit.topId === 'top_section_windbreaker' ? 'windbreaker' : (activeFit.topId === 'top_rehearsal_tank' ? 'tank_top' : (activeFit.topId === 'top_varsity' ? 'varsity' : (activeFit.topId === 'top_pride_shirt' ? 'pride_shirt' : 'tshirt'))))),
                                        pantsStyle: (activeFit.bottomId === 'bot_shorts' || activeFit.bottomId === 'bot_rehearsal_shorts') ? 'shorts' : ((activeFit.bottomId === 'bot_student_joggers' || activeFit.bottomId === 'bot_track_pants') ? 'sweatpants' : (activeFit.bottomId === 'bot_jeans' ? 'jeans' : 'regular')),
                                        topId: activeFit.topId,
                                        bottomId: activeFit.bottomId,
                                        hatId: activeFit.hatId,
                                        logoPlacement: activeGreekTopOrg ? {
                                            enabled: true,
                                            logoType: 'CUSTOM',
                                            position: 'CHEST_CENTER',
                                            size: 'MEDIUM',
                                            applyTo: 'CASUAL',
                                            customText: activeGreekTopOrg.greekLetters,
                                            fontColor: activeGreekTopOrg.colors.secondary,
                                        } : activeFit.logoPlacement
                                    }}
                                />
                            </div>
                            
                            <div className="bg-black/75 px-3 py-1 rounded-full border border-yellow-500/60 text-[10px] sm:text-xs font-bold text-yellow-300 mt-1 shadow max-w-full truncate">
                                {career.playerName} • {activeFit.name || 'Student Rehearsal Fit'}
                            </div>
                        </div>

                        {/* Closet Toggle Button */}
                        <div className="flex justify-between items-center gap-2 z-10 mt-2">
                            <Button 
                                onClick={() => setShowCloset(!showCloset)}
                                className="!py-2 !px-3 sm:!px-4 !text-[10px] sm:!text-xs !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg"
                            >
                                🚪 {showCloset ? 'CLOSE WARDROBE' : 'WARDROBE'}
                            </Button>

                            <Button
                                onClick={() => setActiveTab('MAP')}
                                className="!py-2 !px-3 sm:!px-4 !text-[10px] sm:!text-xs !bg-blue-600 hover:!bg-blue-500 !text-white !font-black shadow-lg"
                            >
                                🚶 CAMPUS &rarr;
                            </Button>
                        </div>
                    </div>

                    {/* Wardrobe Closet Drawer */}
                    {showCloset && (
                        <div className="bg-slate-900 border-2 border-yellow-500/70 p-3 sm:p-4 rounded-xl shadow-xl animate-fadeIn space-y-3 sm:space-y-4">
                            <div className="flex justify-between items-center gap-2 border-b border-gray-700 pb-2">
                                <h3 className="font-bold text-yellow-400 text-xs sm:text-sm flex items-center gap-1.5">
                                    <span>👔</span> <span>STUDENT DORM CLOSET</span>
                                </h3>
                                <span className="text-[9px] sm:text-[10px] text-gray-400 hidden sm:inline">Equip jackets, shirts &amp; caps</span>
                            </div>

                            {/* Preset Student Fits */}
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">SAVED OUTFITS</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                    {(career.outfits || DEFAULT_STUDENT_OUTFITS).map((outfit) => {
                                        const isActive = activeFit.id === outfit.id;
                                        const isGreek = Boolean(outfit.greekLetters || outfit.id.startsWith('greek_jacket_') || outfit.topId?.startsWith('top_greek_'));
                                        return (
                                            <button
                                                key={outfit.id}
                                                onClick={() => handleEquipStudentOutfit(outfit)}
                                                className={`p-2 rounded border-2 text-left text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                                                    isActive
                                                        ? 'bg-yellow-500 text-black border-white shadow-md'
                                                        : isGreek
                                                            ? 'bg-purple-950/70 text-yellow-100 border-yellow-400/70 hover:bg-purple-900/70'
                                                            : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-1 mb-0.5">
                                                    {isGreek && (
                                                        <span className={`text-[9px] font-black px-1 rounded ${isActive ? 'bg-black/20 text-black' : 'bg-black/50 text-yellow-300'}`}>
                                                            {outfit.greekLetters || 'GREEK'}
                                                        </span>
                                                    )}
                                                    {isActive && <span className="text-[9px] font-black ml-auto">✓</span>}
                                                </div>
                                                <div className="line-clamp-2 leading-tight">{outfit.name}</div>
                                                <div className="flex gap-1 mt-1.5">
                                                    <div className="w-3 h-3 rounded-full border border-black" style={{ backgroundColor: outfit.topColor }}></div>
                                                    <div className="w-3 h-3 rounded-full border border-black" style={{ backgroundColor: outfit.secondaryColor || outfit.accentColor || outfit.bottomColor }}></div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Tops Selector (includes unlocked Frat/Sorority Line Jacket tops!) */}
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">STUDENT TOPS, JACKETS &amp; JERSEYS</label>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                                    {unlockedGreekTops.map(gt => {
                                        const isSelected = activeFit.topId === gt.id;
                                        return (
                                            <button
                                                key={gt.id}
                                                onClick={() => handleUpdateActiveOutfitClothing('topId', gt.id)}
                                                className={`p-1.5 rounded text-[11px] font-black border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                                    isSelected
                                                        ? 'bg-yellow-500 text-black border-white shadow-md'
                                                        : 'text-white border-yellow-400/80 hover:brightness-110'
                                                }`}
                                                style={!isSelected ? { backgroundColor: gt.primaryColor } : undefined}
                                            >
                                                <span>🧥</span>
                                                <span className="truncate">{gt.name}</span>
                                            </button>
                                        );
                                    })}
                                    {studentTops.map(t => (
                                        <button
                                            key={t.id}
                                            onClick={() => handleUpdateActiveOutfitClothing('topId', t.id)}
                                            className={`p-1.5 rounded text-[11px] font-bold border transition-all cursor-pointer ${
                                                activeFit.topId === t.id 
                                                    ? 'bg-blue-600 text-white border-white' 
                                                    : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                            }`}
                                        >
                                            {t.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Bottoms Selector */}
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">PANTS, BIBBERS & SHORTS</label>
                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                                    {studentBottoms.map(b => (
                                        <button
                                            key={b.id}
                                            onClick={() => handleUpdateActiveOutfitClothing('bottomId', b.id)}
                                            className={`p-1.5 rounded text-[11px] font-bold border transition-all cursor-pointer ${
                                                activeFit.bottomId === b.id 
                                                    ? 'bg-blue-600 text-white border-white' 
                                                    : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                            }`}
                                        >
                                            {b.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Hats & Headwear Selector */}
                            <div>
                                <label className="text-[10px] font-bold text-gray-400 block mb-1 uppercase">CAPS & HEADWEAR</label>
                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                                    <button
                                        onClick={() => handleUpdateActiveOutfitClothing('hatId', '')}
                                        className={`p-1.5 rounded text-[11px] font-bold border transition-all cursor-pointer ${
                                            !activeFit.hatId || activeFit.hatId === 'none' 
                                                ? 'bg-blue-600 text-white border-white' 
                                                : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                        }`}
                                    >
                                        None
                                    </button>
                                    {studentHats.map(h => (
                                        <button
                                            key={h.id}
                                            onClick={() => handleUpdateActiveOutfitClothing('hatId', h.id)}
                                            className={`p-1.5 rounded text-[11px] font-bold border transition-all cursor-pointer ${
                                                activeFit.hatId === h.id 
                                                    ? 'bg-blue-600 text-white border-white' 
                                                    : 'bg-slate-800 text-gray-300 border-gray-700 hover:bg-slate-700'
                                            }`}
                                        >
                                            {h.name}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Fabric Colors & Custom Palette */}
                            <div className="pt-2 border-t border-gray-700/80 space-y-3">
                                <div className="flex justify-between items-center">
                                    <label className="text-[10px] font-bold text-yellow-400 block uppercase">🎨 CUSTOM CLOTHING COLORS</label>
                                    <button 
                                        onClick={handleApplySchoolColorsToOutfit}
                                        className="text-[10px] bg-yellow-500 hover:bg-yellow-400 text-black font-black px-2 py-0.5 rounded cursor-pointer transition-colors"
                                    >
                                        Match School Colors 🏫
                                    </button>
                                </div>

                                {/* Top Color */}
                                <div className="bg-slate-800/90 p-2 rounded border border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-gray-300 uppercase">Top Color</span>
                                        <div className="flex items-center gap-1.5">
                                            <input 
                                                type="color" 
                                                value={activeFit.topColor || '#ffffff'}
                                                onChange={(e) => handleUpdateActiveOutfitColor('topColor', e.target.value)}
                                                className="w-5 h-5 rounded cursor-pointer border border-gray-500 bg-transparent p-0"
                                                title="Pick Any Custom Color"
                                            />
                                            <span className="text-[9px] text-gray-400 font-mono uppercase">{activeFit.topColor || '#fff'}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {['#ffffff', '#0f172a', '#2563eb', '#dc2626', '#16a34a', '#ca8a04', '#9333ea', '#ea580c', '#881337', '#1e293b', gameState.identity?.primaryColor, gameState.identity?.secondaryColor].filter(Boolean).map((hex, idx) => (
                                            <button 
                                                key={idx} 
                                                onClick={() => handleUpdateActiveOutfitColor('topColor', hex as string)} 
                                                className={`w-5 h-5 rounded-sm border ${activeFit.topColor === hex ? 'border-white scale-125 ring-1 ring-yellow-400' : 'border-gray-600'}`} 
                                                style={{ backgroundColor: hex }} 
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Pants Color */}
                                <div className="bg-slate-800/90 p-2 rounded border border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-gray-300 uppercase">Pants / Bottoms Color</span>
                                        <div className="flex items-center gap-1.5">
                                            <input 
                                                type="color" 
                                                value={activeFit.bottomColor || '#1e293b'}
                                                onChange={(e) => handleUpdateActiveOutfitColor('bottomColor', e.target.value)}
                                                className="w-5 h-5 rounded cursor-pointer border border-gray-500 bg-transparent p-0"
                                                title="Pick Any Custom Color"
                                            />
                                            <span className="text-[9px] text-gray-400 font-mono uppercase">{activeFit.bottomColor || '#1e293b'}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {['#0f172a', '#1e293b', '#ffffff', '#2563eb', '#475569', '#ca8a04', '#dc2626', '#16a34a', gameState.identity?.primaryColor, gameState.identity?.secondaryColor].filter(Boolean).map((hex, idx) => (
                                            <button 
                                                key={idx} 
                                                onClick={() => handleUpdateActiveOutfitColor('bottomColor', hex as string)} 
                                                className={`w-5 h-5 rounded-sm border ${activeFit.bottomColor === hex ? 'border-white scale-125 ring-1 ring-yellow-400' : 'border-gray-600'}`} 
                                                style={{ backgroundColor: hex }} 
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Hat Color */}
                                <div className="bg-slate-800/90 p-2 rounded border border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-gray-300 uppercase">Hat / Headwear Color</span>
                                        <div className="flex items-center gap-1.5">
                                            <input 
                                                type="color" 
                                                value={activeFit.hatColor || activeFit.topColor || '#2563eb'}
                                                onChange={(e) => handleUpdateActiveOutfitColor('hatColor', e.target.value)}
                                                className="w-5 h-5 rounded cursor-pointer border border-gray-500 bg-transparent p-0"
                                                title="Pick Any Custom Color"
                                            />
                                            <span className="text-[9px] text-gray-400 font-mono uppercase">{activeFit.hatColor || activeFit.topColor || '#2563eb'}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {['#0f172a', '#ffffff', '#2563eb', '#dc2626', '#16a34a', '#ca8a04', '#9333ea', '#ea580c', gameState.identity?.primaryColor, gameState.identity?.secondaryColor].filter(Boolean).map((hex, idx) => (
                                            <button 
                                                key={idx} 
                                                onClick={() => handleUpdateActiveOutfitColor('hatColor', hex as string)} 
                                                className={`w-5 h-5 rounded-sm border ${(activeFit.hatColor || activeFit.topColor) === hex ? 'border-white scale-125 ring-1 ring-yellow-400' : 'border-gray-600'}`} 
                                                style={{ backgroundColor: hex }} 
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Accent Trim Color */}
                                <div className="bg-slate-800/90 p-2 rounded border border-gray-700">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-gray-300 uppercase">Accent Trim / Detail Color</span>
                                        <div className="flex items-center gap-1.5">
                                            <input 
                                                type="color" 
                                                value={activeFit.accentColor || '#fbbf24'}
                                                onChange={(e) => handleUpdateActiveOutfitColor('accentColor', e.target.value)}
                                                className="w-5 h-5 rounded cursor-pointer border border-gray-500 bg-transparent p-0"
                                                title="Pick Any Custom Color"
                                            />
                                            <span className="text-[9px] text-gray-400 font-mono uppercase">{activeFit.accentColor || '#fbbf24'}</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        {['#fbbf24', '#ffffff', '#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#ec4899', gameState.identity?.secondaryColor].filter(Boolean).map((hex, idx) => (
                                            <button 
                                                key={idx} 
                                                onClick={() => handleUpdateActiveOutfitColor('accentColor', hex as string)} 
                                                className={`w-5 h-5 rounded-sm border ${activeFit.accentColor === hex ? 'border-white scale-125 ring-1 ring-yellow-400' : 'border-gray-600'}`} 
                                                style={{ backgroundColor: hex }} 
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderPracticeRoom = () => (
        <div className="h-full flex flex-col lg:flex-row gap-6 overflow-hidden">
            {/* Left: Practice Pad Rhythm Stage */}
            <div className="w-full lg:w-2/3 bg-slate-900 border-4 border-yellow-500/80 rounded-2xl p-6 flex flex-col justify-between shadow-2xl relative">
                <div className="flex justify-between items-center border-b border-gray-700 pb-3">
                    <div>
                        <h2 className="text-xl font-black text-yellow-400 flex items-center gap-2">
                            <span>🥁</span> <span>THE PRACTICE PIT & CHOPS STUDIO</span>
                        </h2>
                        <p className="text-xs text-gray-400">Lock in tempo, build your musicianship chops, and earn skill points.</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400 font-bold">TEMPO:</span>
                        <div className="bg-black px-2.5 py-1 rounded text-yellow-400 font-mono font-bold text-sm">
                            {practiceBpm} BPM
                        </div>
                    </div>
                </div>

                {/* Rhythm Challenge Game Active View */}
                {isPracticing ? (
                    <div className="my-auto flex flex-col items-center justify-center text-center space-y-6">
                        {/* Metronome Beat Visualizer */}
                        <div className="flex gap-4">
                            {[0, 1, 2, 3].map((b) => (
                                <div 
                                    key={b}
                                    className={`w-14 h-14 rounded-2xl border-4 flex items-center justify-center text-xl font-black transition-all ${
                                        targetBeat === b 
                                            ? 'bg-yellow-400 border-white text-black scale-125 shadow-[0_0_25px_rgba(234,179,8,0.8)]' 
                                            : 'bg-slate-800 border-gray-700 text-gray-500'
                                    }`}
                                >
                                    {b + 1}
                                </div>
                            ))}
                        </div>

                        {/* Interactive Practice Pad Tap Target */}
                        <button
                            onClick={handlePracticeTap}
                            className="w-48 h-48 rounded-full bg-gradient-to-br from-amber-600 via-amber-700 to-yellow-800 border-8 border-yellow-300 shadow-[0_0_40px_rgba(234,179,8,0.5)] flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform"
                        >
                            <span className="text-4xl">🥁</span>
                            <span className="text-xs font-black text-white mt-2 uppercase tracking-widest">TAP BEAT!</span>
                        </button>

                        <div className="text-lg font-black text-yellow-300 animate-pulse">
                            {practiceFeedback}
                        </div>

                        {/* Stats in session */}
                        <div className="flex gap-6 bg-black/60 px-6 py-2 rounded-full border border-gray-700 font-mono text-xs">
                            <div>Score: <span className="text-yellow-400 font-bold">{practiceScore}</span></div>
                            <div>Combo: <span className="text-green-400 font-bold">{practiceCombo}x</span></div>
                            <div>Time Left: <span className="text-red-400 font-bold">{practiceTimeLeft}s</span></div>
                        </div>
                    </div>
                ) : (
                    <div className="my-auto flex flex-col items-center justify-center text-center p-8 space-y-4">
                        <span className="text-6xl">🎺</span>
                        <h3 className="text-2xl font-black text-white">READY FOR RHYTHM PRACTICE?</h3>
                        <p className="text-xs text-gray-300 max-w-md leading-relaxed">
                            Play along to the metronome downbeat to increase your chops. Perfect rhythm runs yield maximum skill gain and director recognition!
                        </p>

                        <div className="flex gap-2">
                            {[110, 120, 132, 144].map((bpm) => (
                                <button
                                    key={bpm}
                                    onClick={() => setPracticeBpm(bpm)}
                                    className={`px-3 py-1 text-xs font-bold rounded border ${
                                        practiceBpm === bpm 
                                            ? 'bg-yellow-500 text-black border-white' 
                                            : 'bg-slate-800 text-gray-300 border-gray-700'
                                    }`}
                                >
                                    {bpm} BPM
                                </button>
                            ))}
                        </div>

                        <Button 
                            onClick={startInteractivePractice}
                            className="!py-3 !px-8 !text-sm !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-xl cursor-pointer"
                        >
                            START PRACTICE DRILL (-20 Energy)
                        </Button>
                    </div>
                )}
            </div>

            {/* Right: Practice Stats & Milestones */}
            <div className="w-full lg:w-1/3 bg-slate-900 border-2 border-slate-700 rounded-xl p-4 flex flex-col justify-between overflow-y-auto">
                <div>
                    <h3 className="font-bold text-yellow-400 text-sm border-b border-gray-700 pb-2 mb-3">
                        📊 PRACTICE RECORD & STATS
                    </h3>
                    
                    <div className="space-y-2 text-xs">
                        <div className="bg-black/40 p-3 rounded border border-gray-800 flex justify-between">
                            <span className="text-gray-400">Total Practice Sessions:</span>
                            <span className="font-mono font-bold text-white">{career.practiceStats?.totalSessions || 0}</span>
                        </div>
                        <div className="bg-black/40 p-3 rounded border border-gray-800 flex justify-between">
                            <span className="text-gray-400">High Score Record:</span>
                            <span className="font-mono font-bold text-yellow-400">{career.practiceStats?.highScore || 0}</span>
                        </div>
                        <div className="bg-black/40 p-3 rounded border border-gray-800 flex justify-between">
                            <span className="text-gray-400">Practice Streak:</span>
                            <span className="font-mono font-bold text-green-400">{career.practiceStats?.streak || 0} Days</span>
                        </div>
                    </div>
                </div>

                <div className="mt-4 space-y-2.5">
                    <div className="bg-yellow-950/30 p-3 rounded border border-yellow-500/40 text-[11px] text-yellow-200">
                        💡 <strong>Director's Tip:</strong> Students with high practice consistency are 3x more likely to be promoted to 1st Chair Soloist!
                    </div>
                    <Button
                        onClick={() => setIntroCutsceneMode('BAND_CAMP_ONLY')}
                        className="w-full !text-xs !py-2.5 !bg-emerald-700 hover:!bg-emerald-600 border border-emerald-400 cursor-pointer"
                    >
                        🎺 {career.hasCompletedBandCamp ? 'REPLAY BAND CAMP DRILL' : 'START BAND CAMP'}
                    </Button>
                </div>
            </div>
        </div>
    );

    const renderSectionLadder = () => {
        const sectionTitle = getSectionDisplayName(gameState, career.instrument);
        const instStr = String(career.instrument || '').toUpperCase();
        const spotlightKey = (['TRUMPET', 'TROMBONE', 'TUBA', 'WOODWINDS', 'SNARE', 'TENOR', 'DRUMLINE', 'DRUM_MAJOR', 'MAJORETTES', 'GUARD', 'BRASS'] as const).find(
            k => instStr.includes(k) || (k === 'WOODWINDS' && (instStr.includes('FLUTE') || instStr.includes('CLARINET') || instStr.includes('SAX'))) || (k === 'DRUMLINE' && instStr.includes('BASS'))
        ) || 'BRASS';
        const spotlight = SECTION_CULTURAL_SPOTLIGHTS[spotlightKey];
        return (
        <div className="h-full p-2 overflow-y-auto space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2 border-b-2 border-yellow-500 pb-2 gap-2">
                <div>
                    <h2 className="text-2xl font-black text-yellow-400 uppercase">{sectionTitle} CHAIR LADDER</h2>
                    <p className="text-xs text-gray-400">Challenge the marchers above you in real musical duels to claim higher chairs and lead {sectionTitle}.</p>
                </div>
                <div className="bg-blue-950 px-4 py-2 rounded-lg border border-blue-500 font-bold text-sm text-blue-300 shrink-0">
                    YOUR CHAIR: {RANK_TITLES[career.rankIndex || 0]}
                </div>
            </div>

            {spotlight && (
                <div className="bg-gradient-to-r from-amber-950/70 via-slate-900 to-slate-900 border border-amber-500/40 rounded-xl p-4">
                    <div className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-1">
                        ✊🏾 BLACK EXCELLENCE SPOTLIGHT • {spotlight.tradition}
                    </div>
                    <p className="text-xs text-gray-200 leading-relaxed">{spotlight.sonicRole}</p>
                </div>
            )}

            <div className="space-y-3">
                {RANK_TITLES.map((title, idx) => {
                    const isPlayer = (career.rankIndex || 0) === idx;
                    const isPast = (career.rankIndex || 0) > idx;
                    const isNext = (career.rankIndex || 0) + 1 === idx;
                    const canChallenge = isNext && career.skill >= RANK_REQS[idx];

                    return (
                        <div 
                            key={idx}
                            className={`p-4 rounded-xl border-2 flex justify-between items-center transition-all ${
                                isPlayer 
                                    ? 'bg-yellow-950/40 border-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]' 
                                    : isPast 
                                        ? 'bg-slate-900 border-emerald-600/60 opacity-80' 
                                        : 'bg-slate-900 border-gray-700 opacity-60'
                            }`}
                        >
                            <div className="flex items-center gap-4">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-lg border-2 ${
                                    isPlayer ? 'bg-yellow-400 text-black border-white' : 'bg-black text-gray-400 border-gray-700'
                                }`}>
                                    {idx + 1}
                                </div>
                                <div>
                                    <div className="text-sm font-black text-white flex items-center gap-2">
                                        <span>{title}</span>
                                        {isPlayer && <span className="text-[10px] bg-yellow-400 text-black px-1.5 rounded font-black">YOU</span>}
                                        {isPast && <span className="text-[10px] text-green-400 font-bold">DEFEATED ✓</span>}
                                    </div>
                                    <div className="text-xs text-gray-400 mt-0.5">Required Skill: {RANK_REQS[idx]} (Your Skill: {career.skill})</div>
                                </div>
                            </div>

                            <div>
                                {canChallenge ? (
                                    <Button 
                                        onClick={() => setChallengeActive(true)}
                                        className="!py-2 !px-5 !text-xs !bg-yellow-500 hover:!bg-yellow-400 !text-black !font-black shadow-lg animate-pulse cursor-pointer"
                                    >
                                        CHALLENGE CHAIR &rarr;
                                    </Button>
                                ) : isNext ? (
                                    <span className="text-xs text-red-400 font-bold bg-red-950/60 px-3 py-1 rounded border border-red-800">
                                        Need {RANK_REQS[idx]} Skill to Duel
                                    </span>
                                ) : null}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
        );
    };

    // Dating & Hangouts Panel
    const renderDatesAndHangouts = () => (
        <div className="h-full p-2 overflow-y-auto space-y-6">
            <div className="flex justify-between items-center border-b-2 border-pink-500 pb-2">
                <div>
                    <h2 className="text-2xl font-black text-pink-400 flex items-center gap-2">
                        <span>💖</span> <span>CAMPUS DATING, ROMANCE & HANGOUTS</span>
                    </h2>
                    <p className="text-xs text-gray-400">Go on dates, deepen relationships with section mates, and unlock special story cutscenes.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {DATE_SCENARIOS.map((scenario) => {
                    const charRomance = career.romanceLevels?.[scenario.characterId] || 0;
                    const hangoutsCount = career.hangoutCount?.[scenario.characterId] || 0;

                    return (
                        <div 
                            key={scenario.id}
                            className={`p-5 rounded-2xl border-2 flex flex-col justify-between bg-gradient-to-b ${scenario.bgTheme} border-pink-500/50 shadow-xl`}
                        >
                            <div>
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex items-center gap-3">
                                        <div 
                                            className="w-12 h-12 rounded-full border-2 border-white shadow-md flex items-center justify-center text-2xl"
                                            style={{ backgroundColor: scenario.characterAvatarColor }}
                                        >
                                            {scenario.characterName.includes('Sam') ? '🎷' : scenario.characterName.includes('Mike') ? '🥁' : scenario.characterName.includes('Jay') ? '🍕' : '🧋'}
                                        </div>
                                        <div>
                                            <h3 className="text-base font-black text-white">{scenario.title}</h3>
                                            <p className="text-xs text-pink-300 font-bold">{scenario.characterName} ({scenario.characterRole})</p>
                                        </div>
                                    </div>
                                    
                                    <span className="text-[10px] font-mono font-bold bg-black/60 px-2 py-1 rounded text-yellow-300 border border-yellow-500/40">
                                        -${scenario.walletCost} &bull; -{scenario.energyCost}⚡
                                    </span>
                                </div>

                                <p className="text-xs text-gray-300 mb-4 bg-black/40 p-2.5 rounded-lg border border-gray-700">
                                    {scenario.description}
                                </p>
                            </div>

                            <div className="border-t border-gray-700/60 pt-3 flex items-center justify-between">
                                <div className="text-[10px] text-gray-400 font-mono">
                                    Affinity: <span className="text-pink-400 font-bold">{charRomance} pts</span> &bull; Hangouts: {hangoutsCount}
                                </div>

                                <button
                                    onClick={() => setActiveDateScenario(scenario)}
                                    className="bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white font-black text-xs px-4 py-2 rounded-lg shadow-lg cursor-pointer transition-all transform hover:scale-105"
                                >
                                    ASK ON {scenario.type} &rarr;
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    // Part-Time Jobs Portal
    const renderJobs = () => (
        <div className="h-full p-2 overflow-y-auto space-y-6">
            <div className="flex justify-between items-center border-b-2 border-blue-500 pb-2">
                <div>
                    <h2 className="text-2xl font-black text-blue-400 flex items-center gap-2">
                        <span>💼</span> <span>CAMPUS STUDENT JOBS & EMPLOYMENT</span>
                    </h2>
                    <p className="text-xs text-gray-400">Work part-time shifts around your rehearsal schedule to earn cash for food, gear, and dorm upgrades.</p>
                </div>
                <div className="bg-emerald-950 px-4 py-2 rounded-lg border border-emerald-500 font-bold text-sm text-emerald-300 font-mono">
                    STUDENT CASH: ${career.wallet || 0}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {CAMPUS_JOBS.map((job) => (
                    <div key={job.id} className="bg-slate-900 border-2 border-blue-500/50 rounded-2xl p-5 flex flex-col justify-between shadow-xl">
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-3xl">
                                    {job.id === 'job_burger' ? '🍔' : job.id === 'job_barista' ? '☕' : '🎓'}
                                </span>
                                <span className="bg-emerald-600 text-white text-xs font-black px-2 py-0.5 rounded font-mono">
                                    ${job.wage}/HR
                                </span>
                            </div>

                            <h3 className="text-base font-black text-white mb-1">{job.title}</h3>
                            <p className="text-xs text-gray-300 leading-relaxed bg-black/40 p-2.5 rounded-lg border border-gray-800 mb-4">
                                {job.description}
                            </p>
                        </div>

                        <div className="space-y-2 border-t border-gray-800 pt-3">
                            <div className="flex justify-between text-[10px] text-gray-400 font-mono">
                                <span>Shift Length: 2 Hours</span>
                                <span>Energy: -{job.energyCost}⚡</span>
                            </div>

                            <Button
                                onClick={() => handleCampusActivity('WORK_SHIFT', { energy: job.energyCost, timeHours: 2, rewardDesc: `Clocked out from ${job.title}! Earned $${job.wage * 2} cash.` })}
                                className="w-full !py-2.5 !text-xs !bg-blue-600 hover:!bg-blue-500 !font-black shadow-lg cursor-pointer"
                            >
                                CLOCK IN (2-HR SHIFT)
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderPerks = () => (
        <div className="h-full p-2 overflow-y-auto">
            <div className="flex justify-between items-center mb-6 border-b-2 border-purple-600 pb-2">
                <div>
                    <h2 className="text-2xl font-black text-purple-400">STUDENT SKILL TREE</h2>
                    <p className="text-xs text-gray-400">Unlock permanent abilities and buffs using Skill Points earned from practice and challenges.</p>
                </div>
                <div className="bg-purple-950 px-4 py-2 rounded-lg border border-purple-500 font-bold text-sm text-purple-300">
                    AVAILABLE SKILL POINTS: {career.skillPoints || 0}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(career.perks || PERK_TREE).map(perk => {
                    const isUnlocked = career.perks?.some(p => p.id === perk.id && p.unlocked);
                    const canUnlock = !isUnlocked && (career.skillPoints || 0) >= perk.cost;

                    return (
                        <div key={perk.id} className={`p-4 rounded-xl border-2 flex gap-4 transition-all ${isUnlocked ? 'bg-purple-950/40 border-purple-400' : 'bg-slate-800 border-gray-700 opacity-80'}`}>
                            <div className="text-3xl bg-black w-14 h-14 flex items-center justify-center rounded-xl border border-purple-500/40 shrink-0">
                                {perk.icon}
                            </div>
                            <div className="flex-grow">
                                <h3 className={`font-bold text-base ${isUnlocked ? 'text-purple-300' : 'text-gray-200'}`}>{perk.name}</h3>
                                <p className="text-xs text-gray-400 mb-3">{perk.description}</p>
                                {isUnlocked ? (
                                    <span className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded font-bold">UNLOCKED ✓</span>
                                ) : (
                                    <Button 
                                        onClick={() => unlockPerk(perk.id)} 
                                        disabled={!canUnlock}
                                        className={`text-xs py-1.5 px-4 font-bold ${canUnlock ? 'bg-yellow-500 hover:bg-yellow-400 text-black' : 'bg-gray-700 text-gray-500 cursor-not-allowed'}`}
                                    >
                                        UNLOCK ({perk.cost} PTS)
                                    </Button>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div className="h-full bg-[#0a0f1d] text-white font-mono flex flex-col relative overflow-hidden">
            {hubToast && (
                <div className={`absolute top-14 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 border-2 shadow-2xl flex items-center gap-3 max-w-lg w-[90%] ${
                    hubToast.tone === 'success'
                        ? 'bg-emerald-950/95 border-emerald-400 text-emerald-100'
                        : hubToast.tone === 'warn'
                        ? 'bg-red-950/95 border-red-400 text-red-100'
                        : 'bg-slate-900/95 border-cyan-400 text-cyan-100'
                }`}>
                    <span className="text-xs font-bold flex-1">{hubToast.text}</span>
                    <button onClick={() => setHubToast(null)} className="text-xs font-black opacity-75 hover:opacity-100 cursor-pointer">✕</button>
                </div>
            )}
            {/* Stand Battle Challenge Overlay */}
            {challengeActive && (
                <div className="absolute inset-0 z-50 bg-black">
                    <StandBattle 
                        onWin={() => handleChallengeWin(500)}
                        onLose={handleChallengeLoss}
                        directorTrait={null}
                        opponentName={`Rank ${RANK_TITLES[(career.rankIndex || 0) + 1]}`}
                        playerUniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]}
                        dmUniform={gameState.uniforms.find(u => u.id === gameState.dmUniformId) || gameState.uniforms[0]}
                        majoretteUniform={gameState.uniforms.find(u => u.id === gameState.majoretteUniformId)}
                        guardUniform={gameState.uniforms.find(u => u.id === gameState.guardUniformId)}
                        identity={gameState.identity}
                        gameState={gameState}
                        setGameState={setGameState}
                    />
                    <button onClick={() => setChallengeActive(false)} className="absolute top-4 right-4 text-xs text-gray-500 border border-gray-500 px-2 py-1 bg-black cursor-pointer">
                        EXIT BATTLE
                    </button>
                </div>
            )}

            {/* Date Cutscene Modal */}
            {activeDateScenario && (
                <DateCutsceneModal
                    scenario={activeDateScenario}
                    careerState={career}
                    onComplete={handleDateComplete}
                    onCancel={() => setActiveDateScenario(null)}
                />
            )}

            {/* Academic & Class Interactive Cutscene Modal */}
            <AcademicCutsceneModal
                isOpen={academicCutsceneOpen}
                type={academicCutsceneType}
                career={career}
                schoolName={gameState.identity?.schoolName || 'University'}
                onComplete={handleAcademicCutsceneComplete}
                onClose={() => setAcademicCutsceneOpen(false)}
            />

            {currentCutscene && <CutsceneOverlay data={currentCutscene} onComplete={() => setCurrentCutscene(null)} />}

            {/* Academic Probation Warning Modal */}
            {academicWarning && (
                <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border-4 border-red-500 p-8 rounded-2xl text-center max-w-md w-full shadow-2xl">
                        <span className="text-5xl block mb-3 animate-bounce">⚠️</span>
                        <h2 className="text-2xl font-black text-red-500 mb-2 uppercase">Academic Probation Warning</h2>
                        <p className="text-xs text-gray-200 mb-6 whitespace-pre-line leading-relaxed">
                            {academicWarning}
                        </p>
                        <div className="flex gap-3">
                            <Button 
                                onClick={() => { setAcademicWarning(null); setActiveTab('ACADEMICS'); }} 
                                className="flex-1 !bg-blue-600 hover:!bg-blue-500 !text-xs !py-3 !font-black"
                            >
                                GO TO LIBRARY 📚
                            </Button>
                            <Button 
                                onClick={() => setAcademicWarning(null)} 
                                variant="secondary" 
                                className="flex-1 !text-xs !py-3"
                            >
                                DISMISS
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Greek Life Mini-Game Overlay */}
            {showGreekLife && (
                <GreekLifeMiniGame 
                    careerState={career} 
                    onUpdateCareer={updateCareerState} 
                    onClose={() => setShowGreekLife(false)} 
                />
            )}

            {/* Family Departure, Move-In & Interactive Band Camp Cutscene */}
            {introCutsceneMode && (
                <CareerIntroCutscene
                    gameState={gameState}
                    career={career}
                    mode={introCutsceneMode}
                    onComplete={handleIntroCutsceneComplete}
                />
            )}

            {/* Career Top Bar & Clock HUD */}
            <div className="bg-slate-950 px-2.5 sm:px-4 py-2 border-b-2 border-slate-800 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1.5 sm:gap-3 shrink-0">
                <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 min-w-0">
                    <span className="text-xs sm:text-sm font-black text-yellow-400 truncate">{gameState.identity.schoolName}</span>
                    <div className="bg-black/60 px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg border border-yellow-500/40 flex items-center gap-1.5 text-[10px] sm:text-xs font-mono shrink-0">
                        <span>⏰ {timeString}</span>
                        <span className="text-gray-500">&bull;</span>
                        <span className="text-emerald-400 font-bold">{currentTime.dayOfWeek} W{career.week}</span>
                        <span className="text-gray-500 hidden md:inline">&bull;</span>
                        <span className="text-yellow-300 font-bold hidden md:inline">{currentTime.period.replace('_', ' ')}</span>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 sm:pb-0">
                    {/* Direct Football Game Attendance Button */}
                    <button
                        onClick={handleAttendFootballGame}
                        className="bg-gradient-to-r from-red-600 via-amber-600 to-yellow-500 hover:from-red-500 hover:to-yellow-400 text-black font-black text-[10px] sm:text-xs px-2.5 sm:px-3.5 py-1 rounded-lg border border-yellow-400 shadow-md cursor-pointer transition-all flex items-center gap-1 uppercase whitespace-nowrap shrink-0"
                        title="Board the travel bus and attend varsity football game"
                    >
                        <span>🏈</span> <span className="sm:hidden">GAME</span><span className="hidden sm:inline">ATTEND FOOTBALL GAME</span>
                    </button>

                    <button
                        onClick={() => setPhase(GamePhase.QUESTS)}
                        className={`text-[10px] font-bold px-2 py-1 rounded border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                            dynasty.claimableTotal > 0
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-black border-emerald-300 font-black animate-pulse'
                                : 'bg-amber-950/80 hover:bg-amber-800 text-amber-200 border-amber-400/70'
                        }`}
                        title="Open Personal Goals, Contracts & Legacy Tier Roadmap"
                    >
                        <span>🎯</span> <span>{dynasty.claimableTotal > 0 ? `(${dynasty.claimableTotal})` : 'GOALS'}</span>
                    </button>

                    <button
                        onClick={() => window.dispatchEvent(new CustomEvent('mf-open-league'))}
                        className="text-[10px] bg-amber-950/80 hover:bg-amber-800 text-amber-200 font-bold px-2 py-1 rounded border border-amber-400/70 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        title="Open National Poll, Crew Chat & Achievements"
                    >
                        <span>🏆</span> <span>#{getPlayerRankFromPoll(gameState)}</span>
                    </button>

                    <button
                        onClick={() => window.dispatchEvent(new CustomEvent('mf-open-radio'))}
                        className="text-[10px] bg-cyan-950/80 hover:bg-cyan-800 text-cyan-200 font-bold px-2 py-1 rounded border border-cyan-400/70 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        title="Open Yard FM Band Radio"
                    >
                        <span>📻</span> <span className="hidden sm:inline">RADIO</span>
                    </button>

                    <button
                        onClick={() => window.dispatchEvent(new CustomEvent('mf-open-theme-studio', { detail: { tab: 'BOUTIQUE' } }))}
                        className="text-[10px] bg-fuchsia-950/80 hover:bg-fuchsia-800 text-fuchsia-200 font-bold px-2 py-1 rounded border border-fuchsia-400/70 cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                        title="Open UI Theme Boutique & Custom Theme Studio"
                    >
                        <span>🎨</span> <span className="hidden sm:inline">THEMES</span>
                    </button>

                    <button
                        onClick={() => updateCareerState({ timeOfDay: advanceCareerTime(currentTime, 1) })}
                        className="text-[10px] bg-slate-800 hover:bg-slate-700 text-gray-300 font-bold px-2 py-1 rounded border border-gray-700 cursor-pointer whitespace-nowrap shrink-0"
                        title="Wait 1 hour"
                    >
                        +1H
                    </button>
                    <div className="text-[10px] sm:text-xs font-mono font-bold text-green-400 bg-black/40 px-2 py-1 rounded border border-green-500/30 shrink-0">
                        ${career.wallet || 0}
                    </div>
                    <SizzlBrickBadge compact className="!py-0.5 !px-1.5" />
                </div>
            </div>

            {/* Navigation Tabs Header */}
            <div className="flex border-b-2 sm:border-b-4 border-slate-800 bg-slate-950 overflow-x-auto shrink-0">
                {[
                    { id: 'DORM', label: 'DORM', icon: '🏠' },
                    { id: 'MAP', label: 'MAP', icon: '🗺️' },
                    { id: 'PRACTICE', label: 'PRACTICE', icon: '🎵' },
                    { id: 'SECTION', label: 'CHAIRS', icon: '📈' },
                    { id: 'GREEK', label: 'GREEK', icon: '🏛️' },
                    { id: 'DATES', label: 'DATES', icon: '💖' },
                    { id: 'JOBS', label: 'JOBS', icon: '💼' },
                    { id: 'PERKS', label: 'PERKS', icon: '⚡' },
                    { id: 'ACADEMICS', label: 'STUDY', icon: '📝' }
                ].map(tab => (
                    <button 
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`flex-none sm:flex-1 py-2.5 sm:py-3 px-2.5 sm:px-3 text-[10px] sm:text-xs font-bold uppercase transition-all flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                            activeTab === tab.id 
                                ? 'bg-slate-900 text-yellow-400 border-b-4 border-yellow-400 font-black' 
                                : 'text-gray-400 hover:text-white hover:bg-slate-900/60'
                        }`}
                    >
                        <span>{tab.icon}</span> <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Main Content Viewport */}
            <div className="flex-grow p-2.5 sm:p-4 overflow-hidden">
                {activeTab === 'DORM' && renderDorm()}
                {activeTab === 'MAP' && (
                    <CampusMap
                        careerState={career}
                        schoolData={SCHOOLS_DATA.find(s => s.id === career.schoolId)}
                        onTravel={(locId) => updateCareerState({ currentLocation: locId })}
                        onPerformActivity={handleCampusActivity}
                        onStartDate={(scenario) => setActiveDateScenario(scenario)}
                        onOpenGreekLife={() => setShowGreekLife(true)}
                        onStartEvent={() => handleAttendFootballGame()}
                        onBack={() => setActiveTab('DORM')}
                    />
                )}
                {activeTab === 'GREEK' && (
                    <GreekLifeMiniGame 
                        careerState={career} 
                        onUpdateCareer={updateCareerState} 
                        onClose={() => setActiveTab('DORM')} 
                    />
                )}
                {activeTab === 'PRACTICE' && renderPracticeRoom()}
                {activeTab === 'SECTION' && renderSectionLadder()}
                {activeTab === 'DATES' && renderDatesAndHangouts()}
                {activeTab === 'JOBS' && renderJobs()}
                {activeTab === 'PERKS' && renderPerks()}
                {activeTab === 'ACADEMICS' && (
                    <div className="h-full flex items-center justify-center text-center p-4">
                        <div className="bg-slate-900 p-8 border-4 border-blue-500/80 rounded-2xl shadow-2xl max-w-md w-full">
                            <span className="text-5xl block mb-4">🏛️</span>
                            <h2 className="text-2xl font-black text-blue-400 mb-2">CAMPUS LIBRARY</h2>
                            <p className="text-xs text-gray-300 mb-6 leading-relaxed">
                                Keep your GPA above 2.0 to avoid being benched by the Director. Higher GPAs unlock academic scholarships and awards!
                            </p>
                            <div className="bg-black/50 p-3 rounded border border-gray-800 mb-6">
                                <span className="text-[10px] text-gray-400 font-bold block">CURRENT ACADEMIC STANDING:</span>
                                <span className={`text-xl font-black ${career.academics < 50 ? 'text-red-500' : 'text-emerald-400'}`}>
                                    {(career.academics / 25).toFixed(2)} GPA
                                </span>
                            </div>
                            <div className="flex flex-col gap-2.5">
                                <Button onClick={handleStudySession} className="w-full text-sm py-3 bg-blue-600 hover:bg-blue-500 font-black cursor-pointer shadow-lg flex items-center justify-center gap-2">
                                    <span>📖</span> <span>HIT THE BOOKS / STUDY HALL (-15 Energy)</span>
                                </Button>
                                <Button onClick={handleAttendClass} className="w-full text-sm py-3 bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-400 hover:to-amber-400 text-black font-black cursor-pointer shadow-lg flex items-center justify-center gap-2">
                                    <span>🏫</span> <span>ATTEND LECTURE & CLASS (-15 Energy)</span>
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Career Footer Status Bar */}
            <div className="bg-slate-950 border-t border-slate-800 p-2.5 flex justify-between items-center text-xs text-gray-400 px-4 shrink-0">
                <div className="flex items-center gap-3">
                    <span className="font-bold text-white">WEEK {career.week}</span>
                    <span>•</span>
                    <span className="text-yellow-400 font-bold">{gameState.identity.schoolName}</span>
                </div>
                <div className="flex items-center gap-4">
                    <span className="font-mono text-emerald-400 font-bold">WALLET: ${career.wallet || 0}</span>
                    <button 
                        onClick={() => setPhase(GamePhase.TITLE)} 
                        className="text-red-400 hover:text-red-300 font-bold cursor-pointer"
                    >
                        MAIN MENU
                    </button>
                </div>
            </div>
        </div>
    );
};
