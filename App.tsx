
import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { PhoneUI } from './components/PhoneUI';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { LagDetector } from './components/LagDetector';
import { setGlobalArmMetrics } from './components/BandMemberVisual';
import { MiniRadioBar } from './components/MiniRadioBar';
import { SizzlBrickSplash } from './components/SizzlBrickSplash';
import { BoardMeeting } from './components/BoardMeeting';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProfileMenu } from './components/ProfileMenu';
import { sizzlbrickAccount } from './services/sizzlbrickAccount';

const lazyLoaders = new Set<() => void>();

const loadWithRetry = async <T,>(
  loader: () => Promise<T>,
  attempts = 3
): Promise<T> => {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await loader();
    } catch (err) {
      lastError = err;
      if (i < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1) * (i + 1)));
      }
    }
  }
  throw lastError;
};

const lazyNamed = <T extends Record<string, any>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K
) => {
  const createLazy = () =>
    lazy(() =>
      loadWithRetry(loader).then((mod) => ({
        default: mod[exportName] as React.ComponentType<any>,
      }))
    );

  let CurrentLazy = createLazy();
  lazyLoaders.add(() => {
    CurrentLazy = createLazy();
  });

  const LazyWrapper: React.FC<any> = (props) => <CurrentLazy {...props} />;
  return LazyWrapper;
};

const resetFailedLazyComponents = () => {
  lazyLoaders.forEach((reset) => reset());
};

const Dashboard = lazyNamed(() => import('./components/Dashboard'), 'Dashboard');
const FormationEditor = lazyNamed(() => import('./components/FormationEditor'), 'FormationEditor');
const StandBattle = lazyNamed(() => import('./components/StandBattle'), 'StandBattle');
const Management = lazyNamed(() => import('./components/Management'), 'Management');
const BandOffice = lazyNamed(() => import('./components/BandOffice'), 'BandOffice');
const RecruitmentMenu = lazyNamed(() => import('./components/RecruitmentMenu'), 'RecruitmentMenu');
const Customization = lazyNamed(() => import('./components/Customization'), 'Customization');
const Tutorial = lazyNamed(() => import('./components/Tutorial'), 'Tutorial');
const AvatarEditor = lazyNamed(() => import('./components/AvatarEditor'), 'AvatarEditor');
const UniformEditor = lazyNamed(() => import('./components/UniformEditor'), 'UniformEditor');
const LogoEditor = lazyNamed(() => import('./components/LogoEditor'), 'LogoEditor');
const BannerEditor = lazyNamed(() => import('./components/BannerEditor'), 'BannerEditor');
const InstrumentDesigner = lazyNamed(() => import('./components/InstrumentDesigner'), 'InstrumentDesigner');
const GameDay = lazyNamed(() => import('./components/GameDay'), 'GameDay');
const PracticeMode = lazyNamed(() => import('./components/PracticeMode'), 'PracticeMode');
const QuestMenu = lazyNamed(() => import('./components/QuestMenu'), 'QuestMenu');
const AchievementsMenu = lazyNamed(() => import('./components/AchievementsMenu'), 'AchievementsMenu');
const MusicLibrary = lazyNamed(() => import('./components/MusicLibrary'), 'MusicLibrary');
const BandMedia = lazyNamed(() => import('./components/BandMedia'), 'BandMedia');
const VideoApp = lazyNamed(() => import('./components/VideoApp'), 'VideoApp');
const MomentsGallery = lazyNamed(() => import('./components/MomentsGallery'), 'MomentsGallery');
const CareerSetup = lazyNamed(() => import('./components/CareerSetup'), 'CareerSetup');
const CareerHub = lazyNamed(() => import('./components/CareerHub'), 'CareerHub');
const PepTalk = lazyNamed(() => import('./components/PepTalk'), 'PepTalk');
const BookerStore = lazyNamed(() => import('./components/BookerStore'), 'BookerStore');
const CampusMap = lazyNamed(() => import('./components/CampusMap'), 'CampusMap');
const AdvisorOffice = lazyNamed(() => import('./components/AdvisorOffice'), 'AdvisorOffice');
const Credits = lazyNamed(() => import('./components/Credits'), 'Credits');
const AuditionScene = lazyNamed(() => import('./components/AuditionScene'), 'AuditionScene');
const AlumniHub = lazyNamed(() => import('./components/AlumniHub'), 'AlumniHub');
const SeasonEndMeeting = lazyNamed(() => import('./components/SeasonEndMeeting'), 'SeasonEndMeeting');
const DirectorWalkIn = lazyNamed(() => import('./components/DirectorWalkIn'), 'DirectorWalkIn');
const BusRide = lazyNamed(() => import('./components/BusRide'), 'BusRide');
const CommunityHub = lazyNamed(() => import('./components/CommunityHub'), 'CommunityHub');
const MassBandMode = lazyNamed(() => import('./components/MassBandMode'), 'MassBandMode');
const OnlineLeagueMode = lazyNamed(() => import('./components/OnlineLeagueMode'), 'OnlineLeagueMode');
const CreatorMenu = lazyNamed(() => import('./components/CreatorMenu'), 'CreatorMenu');
const ThemeStudioModal = lazyNamed(() => import('./components/ThemeStudioModal'), 'ThemeStudioModal');
const BandRadioModal = lazyNamed(() => import('./components/BandRadioModal'), 'BandRadioModal');
const NationalLeagueModal = lazyNamed(() => import('./components/NationalLeagueModal'), 'NationalLeagueModal');
const AccomplishmentModal = lazyNamed(() => import('./components/AccomplishmentModal'), 'AccomplishmentModal');

import { GamePhase, GameState, BandStyle, BandMember, Drill, Director, BandIdentity, DirectorTrait, Uniform, Settings, CareerState, GameBuff, Transaction, Moment, Message, CutsceneData, PhoneSettings, InstrumentType, ShopItem, Job, CampusLocationId, MusicTrack, EventType, ScheduleEvent, VideoContent, Notification, SequencerTrack, SongCategory, StaffMember, Skin, UITheme, RadioStationId, RadioBroadcastItem, CelebrationPayload } from './types';
import { getEffectiveUiTheme, getThemeCssVars, saveLastUsedThemeToStorage } from './services/uiThemeEngine';
import { RADIO_STATIONS, getTracksForStation, generateDjBroadcast } from './services/radioEngine';
import { advanceLeagueWeek, buildInitialNationalPoll, generateAccomplishmentCelebration, getPlayerRankFromPoll } from './services/worldSimEngine';
import { evaluateLiveQuests, getSponsorContracts } from './services/progressionEngine';
import { OG_MEMBERS, INITIAL_FUNDS, INITIAL_FANS, DEFAULT_APPEARANCE, DEFAULT_UNIFORMS, DEFAULT_OUTFITS, INITIAL_SETTINGS, INITIAL_DRILL, BASE_HS_SCHEDULE, BASE_COLLEGE_SCHEDULE, INITIAL_QUESTS, INITIAL_ACHIEVEMENTS, INITIAL_TRACKS, INITIAL_MEDIA, INITIAL_MOMENTS, INITIAL_PHONE_SETTINGS, generateBalancedRoster, getRandomAppearance, MOCK_RECRUITS, DEFAULT_INSTRUMENT_DESIGNS, DEFAULT_DRUM_TUNING, DEFAULT_DM_UNIFORM, DEFAULT_MAJORETTE_UNIFORM, DEFAULT_GUARD_UNIFORM, DEFAULT_SECTION_NAMES, DEFAULT_PC_WALLPAPER, SCHOOLS_DATA, RECRUIT_NAMES, RECRUIT_SURNAMES, GAME_NAME, generateRandomSchedule, GAME_VERSION, MINI_ACHIEVEMENTS, generateOpponentIdentity, generateProceduralLogo, getSchoolRoleUniforms, RIVAL_DIRECTOR_NAMES, SCHOOL_PREFIXES, SCHOOL_NOUNS } from './constants';
import { generateBatchPosts, generatePost } from './services/socialGenerator';
import { INITIAL_DIRECTOR_MESSAGES, INITIAL_CAREER_MESSAGES, generateRandomMessage, generateCareerContextualReply } from './services/messageGenerator';
import { soundManager } from './services/soundManager';
import { getCustomTrackSequence } from './services/musicSequencer';
import { applySchoolSignatureTracks } from './services/schoolMusicEngine';
import {
    AUTO_SAVE_KEY,
    buildSessionMusicLibrary,
    hydrateLoadedGameState,
    recompactExistingLocalStorageSlots,
    readSaveKeyAsync,
    restoreIdbBlobsInState,
    writeAutoSaveSync,
} from './services/saveStorage';

// Helper to generate rich procedural sequences with dedicated compositions for every song and cadence
const generateProceduralMusic = (category: SongCategory, bpm: number, trackId?: string, schoolKey?: string): SequencerTrack[] => {
    return getCustomTrackSequence(category, bpm, trackId, schoolKey);
};

const GameScaler: React.FC<{ 
    children: React.ReactNode, 
    gameState: GameState,
    activeTheme: UITheme,
    showControls?: boolean,
    onSetDeviceMode?: (mode: 'PC' | 'MOBILE' | 'TABLET') => void,
    onSetUiScale?: (scale: number) => void
}> = ({ children, gameState, activeTheme, showControls = true, onSetDeviceMode, onSetUiScale }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [controlsOpen, setControlsOpen] = useState(false);
    const currentMode = (gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC') as 'PC' | 'MOBILE' | 'TABLET';
    const uiScalePercent = Math.max(70, Math.min(140, gameState.settings?.uiScale || 100));
    const themeCssVars = getThemeCssVars(activeTheme);

    return (
        <div
            className={`fixed inset-0 w-full h-full overflow-hidden bg-[#0a0a0c] themed-game-shell ${gameState.activeSkinId ? `skin-${gameState.activeSkinId}` : ''}`}
            data-ui-theme={activeTheme.id}
            data-btn-shape={activeTheme.buttonShape}
            data-btn-style={activeTheme.buttonStyle}
            data-font-vibe={activeTheme.fontVibe}
            data-light-theme={activeTheme.isLight ? 'true' : 'false'}
            style={themeCssVars as React.CSSProperties}
        >
            <div 
                ref={containerRef}
                className={`w-full h-full relative overflow-hidden ${gameState.settings?.partyMode ? 'party-active' : ''} ${typeof gameState.activeCrazyFeature === 'string' ? gameState.activeCrazyFeature.toLowerCase().replace(/_/g, '-') : ''}`}
                style={
                    uiScalePercent !== 100
                        ? { zoom: `${uiScalePercent}%` } as React.CSSProperties
                        : undefined
                }
            >
                {children}
            </div>

            {/* Collapsible Single-Button Device & UI Scale Control */}
            {showControls && (onSetDeviceMode || onSetUiScale) && (
                <div
                    className="fixed right-2.5 z-[9999] flex items-center justify-end gap-1.5 select-none"
                    style={{ bottom: 'max(0.55rem, env(safe-area-inset-bottom))' }}
                >
                    {controlsOpen && (
                        <div className="bg-gray-900/95 backdrop-blur-md border border-gray-600/90 px-2 py-1.5 rounded-full flex items-center gap-1 shadow-2xl text-[10px] sm:text-[11px] max-w-[calc(100vw-3.75rem)] overflow-x-auto">
                            {onSetDeviceMode && (
                                <>
                                    <span className="text-gray-400 font-bold uppercase tracking-wider text-[9px] mr-0.5 hidden sm:inline">Device:</span>
                                    {(['PC', 'MOBILE', 'TABLET'] as const).map(m => (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => onSetDeviceMode(m)}
                                            className={`px-1.5 sm:px-2 py-0.5 rounded-full font-bold transition-all flex items-center gap-0.5 cursor-pointer shrink-0 ${
                                                currentMode === m 
                                                    ? 'bg-blue-600 text-white shadow-sm' 
                                                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                                            }`}
                                            title={`Switch input mode to ${m}`}
                                        >
                                            <span>{m === 'PC' ? '🖥️' : m === 'MOBILE' ? '📱' : '📲'}</span>
                                            <span className="hidden sm:inline">{m}</span>
                                        </button>
                                    ))}
                                </>
                            )}

                            {onSetUiScale && (
                                <>
                                    <div className="h-3.5 w-px bg-gray-700 mx-0.5 shrink-0"></div>
                                    <button
                                        type="button"
                                        onClick={() => onSetUiScale(Math.max(70, uiScalePercent - 10))}
                                        className="w-6 h-6 rounded-full flex items-center justify-center text-gray-200 hover:text-white bg-gray-800/80 hover:bg-gray-700 font-black cursor-pointer text-xs shrink-0"
                                        title="Make UI Smaller"
                                    >
                                        −
                                    </button>
                                    <span className="text-blue-400 font-mono font-bold text-[10px] min-w-[30px] text-center shrink-0">
                                        {uiScalePercent}%
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => onSetUiScale(Math.min(140, uiScalePercent + 10))}
                                        className="w-6 h-6 rounded-full flex items-center justify-center text-gray-200 hover:text-white bg-gray-800/80 hover:bg-gray-700 font-black cursor-pointer text-xs shrink-0"
                                        title="Make UI Bigger"
                                    >
                                        +
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setControlsOpen(open => !open)}
                        className={`w-9 h-9 rounded-full border shadow-2xl flex items-center justify-center text-sm cursor-pointer transition-all shrink-0 backdrop-blur-md ${
                            controlsOpen
                                ? 'bg-blue-600 border-blue-300 text-white'
                                : 'bg-gray-900/90 hover:bg-gray-800 border-gray-600 text-gray-200'
                        }`}
                        title={controlsOpen ? 'Collapse Display & Zoom Controls' : `Display & Zoom (${uiScalePercent}%)`}
                        aria-label="Toggle Display & Zoom Controls"
                        aria-expanded={controlsOpen}
                    >
                        {controlsOpen ? '✕' : '🔍'}
                    </button>
                </div>
            )}
        </div>
    );
};

const sanitizeMessages = (rawMsgs: any[], defaultFallback: Message[] = INITIAL_DIRECTOR_MESSAGES): Message[] => {
    if (!Array.isArray(rawMsgs) || rawMsgs.length === 0) return defaultFallback;
    const seenTexts = new Set<string>();
    const contactCounts: Record<string, number> = {};
    const cleaned: Message[] = [];
    // Walk from newest to oldest
    for (let i = rawMsgs.length - 1; i >= 0; i--) {
        const m = rawMsgs[i];
        if (!m || !m.id) continue;
        const contact = m.contactId || 'unknown';
        const key = `${contact}_${(m.text || m.body || '').trim()}`;
        if (seenTexts.has(key)) continue;
        
        // Strict cap of max 12 messages per contact thread to eliminate 100+ message spam
        const count = contactCounts[contact] || 0;
        if (count >= 12) continue;
        contactCounts[contact] = count + 1;

        seenTexts.add(key);
        cleaned.unshift(m);
    }
    return cleaned.length > 0 ? cleaned : defaultFallback;
};

const generateContextualRivalReply = (userText: string, rivalName: string, rivalSchool: string, playerBand: string, isEmail: boolean): { text: string, body?: string } => {
    const textLower = userText.toLowerCase();

    // 1. Drumline / Percussion / Cadence / Tempo / Rhythm
    if (textLower.includes('drum') || textLower.includes('snare') || textLower.includes('quad') || textLower.includes('cadence') || textLower.includes('tempo') || textLower.includes('bpm') || textLower.includes('beat') || textLower.includes('percussion') || textLower.includes('rhythm')) {
        const texts = [
            `You talking about drumline? Our snareline is playing double-stroke rolls at 144 BPM in their sleep. Good luck catching up 🥁`,
            `Our percussion caption head heard your battery's latest cadence and asked if they were practicing with oven mitts on 💀`,
            `Tempo consistency is earned, not texted. Make sure your center snare practices with a metronome before Saturday.`
        ];
        const emails = [
            `Director,\n\nRegarding percussion: We noticed your battery struggled with stick height consistency during your opener. Our snareline has been running 140+ BPM cadences daily. We'd be happy to share our warm-up packet if your line needs fundamental drills.\n\nBest,\n${rivalName}\n${rivalSchool} Department of Bands`,
            `Director,\n\nReceived your comments on tempo. When your battery can cleanly execute five-stroke rolls without dragging the ensemble back 8 counts, we can have a real conversation about percussion.\n\nRegards,\n${rivalName}`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 2. Trumpets / Brass / Screamer / High Notes / Low Brass / Horns / Volume / Intonation / Tone
    if (textLower.includes('trumpet') || textLower.includes('brass') || textLower.includes('tuba') || textLower.includes('sousa') || textLower.includes('horn') || textLower.includes('tone') || textLower.includes('loud') || textLower.includes('volume') || textLower.includes('pitch') || textLower.includes('screamer') || textLower.includes('note') || textLower.includes('tune')) {
        const texts = [
            `Talking about hornline power? Our lead trumpets hit double high Gs while your brass is still looking for their tuning slides 🎺🔥`,
            `Volume means nothing without intonation. We could hear your mellophones clashing from three zip codes away 💀`,
            `Our low brass produces pure sonic power. Tell your sousaphones to do some lung exercises before the 50-yard line.`
        ];
        const emails = [
            `Director,\n\nRegarding your brass section: Decibels without centered intonation simply amounts to organized noise. Our hornline will demonstrate what true core tone sounds like at the stadium this weekend.\n\nRespectfully,\n${rivalName}\n${rivalSchool} Department of Bands`,
            `Director,\n\nI appreciate your brass section's enthusiasm. However, until your trumpets can play above the staff without pinching their embouchures, I suggest focusing on Remington warm-ups.\n\nBest,\n${rivalName}`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 3. Drill / Formations / Halftime / Marching / Spacing / Sets / Field Show
    if (textLower.includes('drill') || textLower.includes('formation') || textLower.includes('step') || textLower.includes('interval') || textLower.includes('march') || textLower.includes('field') || textLower.includes('show') || textLower.includes('set') || textLower.includes('yard') || textLower.includes('halftime')) {
        const texts = [
            `You want to talk drill charts? Set 16 in your halftime show had members marching in three different directions at once 📐💀`,
            `Our field show transitions are calculated down to the millimeter. Make sure your freshmen don't collide on the 50-yard line.`,
            `Nice formation ideas, but execution matters. You can't hide 4-step interval mistakes under stadium floodlights.`
        ];
        const emails = [
            `Director,\n\nRegarding field drill: Precision geometry and consistent step sizes require discipline. We observed several diagonal alignment flaws in your recent halftime rehearsal. Adjudicators won't be as forgiving as your local fans.\n\nCordially,\n${rivalName}\n${rivalSchool} Department of Bands`,
            `Director,\n\nOur drill design has been recognized across the conference. When your band can transition through 24 sets without dragging intervals, you may critique our charts.\n\nRegards,\n${rivalName}`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 4. Videos / MeTube / InstaTweet / Social Media / Media / Comments
    if (textLower.includes('metube') || textLower.includes('video') || textLower.includes('clip') || textLower.includes('tweet') || textLower.includes('post') || textLower.includes('comment') || textLower.includes('view') || textLower.includes('viral')) {
        const texts = [
            `Checked your latest MeTube upload. Our freshman JV band gets more views in 10 minutes than your full channel 📱🥱`,
            `You're spending too much time reading InstaTweet comments and not enough time running rehearsal blocks 😂`,
            `We just uploaded another stadium recap on MeTube. Feel free to leave a like and subscribe 🍿`
        ];
        const emails = [
            `Director,\n\nRegarding media coverage: While digital engagement is commendable, championships are won on the turf, not in comment sections. Focus on your rehearsal schedule.\n\nBest,\n${rivalName}\n${rivalSchool} Department of Bands`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 5. Friendly / Respectful / Professional / Good Luck
    if (textLower.includes('good luck') || textLower.includes('respect') || textLower.includes('great') || textLower.includes('congrat') || textLower.includes('hello') || textLower.includes('thank') || textLower.includes('friend') || textLower.includes('peace')) {
        const texts = [
            `Appreciate the professional courtesy, Director. May the best sound win on Saturday 🤝`,
            `Respect acknowledged. We'll still bring maximum heat to the 50-yard line, but looking forward to a great contest.`,
            `Classy message. Let's give the stadium fans a show they won't forget.`
        ];
        const emails = [
            `Director,\n\nThank you for the note. While our rivalry remains fierce, I respect the dedication you and your staff invest into ${playerBand || 'your band'}. We look forward to a memorable showcase this weekend.\n\nSincerely,\n${rivalName}\n${rivalSchool} Department of Bands`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 6. Trash talk / Battle / Winning / Beat / Loss / Trophy / Champions / Trash / Silver / Excuses / Clapback
    if (textLower.includes('win') || textLower.includes('beat') || textLower.includes('lose') || textLower.includes('loss') || textLower.includes('trash') || textLower.includes('trophy') || textLower.includes('destroy') || textLower.includes('smoke') || textLower.includes('easy') || textLower.includes('5th quarter') || textLower.includes('battle') || textLower.includes('worry') || textLower.includes('clapback')) {
        const texts = [
            `Big talk from ${playerBand || 'your program'}. Keep that exact same energy when the 5th quarter battle starts Saturday 😉`,
            `Save the speeches for the bus ride home. Silver medals still look shiny in your trophy case 🥈`,
            `Bold claim. We'll see if your students can back up their director's confidence under stadium lights 🔥`
        ];
        const emails = [
            `Director,\n\nI admire your tenacity. Most programs in your position would feel humbled by our scores, but your confidence is entertaining. We will let the crowd and adjudicators settle this on the yard.\n\nBest,\n${rivalName}\n${rivalSchool} Department of Bands`
        ];
        return {
            text: texts[Math.floor(Math.random() * texts.length)],
            body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
        };
    }

    // 7. General / Question / Statement
    const texts = [
        `Director, ${playerBand || 'your band'} has potential, but potential doesn't win 5th quarter battles. See you on the yard.`,
        `Received your message. Our staff is focused on Saturday's performance. Make sure your students are ready.`,
        `Noted. Let's see how your show translates to 60,000 screaming fans this weekend.`
    ];
    const emails = [
        `Director,\n\nThank you for reaching out. Our program is in the final stages of pre-game preparation. We will address all matters on the 50-yard line Saturday.\n\nBest regards,\n${rivalName}\n${rivalSchool} Department of Bands`
    ];
    return {
        text: texts[Math.floor(Math.random() * texts.length)],
        body: isEmail ? emails[Math.floor(Math.random() * emails.length)] : undefined
    };
};

const dedupeMemberList = (list: BandMember[], prefix: string = 'm'): BandMember[] => {
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list.map((m, idx) => {
        let id = m?.id || `${prefix}-missing-${idx}`;
        if (seen.has(id)) {
            id = `${id}-dedup-${idx}-${Math.random().toString(36).slice(2, 6)}`;
        }
        seen.add(id);
        return id === m?.id ? m : { ...m, id };
    });
};

const loadState = (): GameState => {
      // Compact any pre-existing bloated localStorage save slots immediately
      recompactExistingLocalStorageSlots();

      // 1. Generate unique music for this session (prevents staleness)
      const sessionMusic: MusicTrack[] = buildSessionMusicLibrary(undefined, {
          schoolId: 'col1',
          schoolName: 'Pixel University',
          mascot: 'Marchers',
      });

      try {
          const saved = localStorage.getItem(AUTO_SAVE_KEY);
          if (saved) {
              const rawParsed = JSON.parse(saved);
              if (rawParsed && !rawParsed.__idbSave) {
                  const parsed = hydrateLoadedGameState(rawParsed);
                  // Merge saved tracks with session tracks (preserve user custom tracks, update system tracks)
                  const mergedLibrary = buildSessionMusicLibrary(parsed.musicLibrary);
                  // Migration: Ensure new fields exist
                  const defaultIdentity = { schoolName: 'Pixel University', schoolType: 'College', mascot: 'Marchers', primaryColor: '#ef4444', secondaryColor: '#ffffff', useSchoolLogo: false };
                  
                  const isCareer = parsed.mode === 'CAREER' && Boolean(parsed.career);
                  let effectiveDirector = parsed.director || { name: 'New Director', gender: 'MALE', trait: DirectorTrait.SHOWMAN, appearance: DEFAULT_APPEARANCE, outfits: DEFAULT_OUTFITS, currentOutfitId: DEFAULT_OUTFITS[0].id };
                  let effectiveUniforms = (parsed.uniforms && parsed.uniforms.length > 0) ? parsed.uniforms : [...DEFAULT_UNIFORMS, DEFAULT_DM_UNIFORM, DEFAULT_MAJORETTE_UNIFORM, DEFAULT_GUARD_UNIFORM];
                  let effectiveCurrentUniformId = parsed.currentUniformId || DEFAULT_UNIFORMS[0].id;
                  let effectiveIdentity = { ...defaultIdentity, ...(parsed.identity || {}), useSchoolLogo: parsed.identity?.useSchoolLogo ?? false };
                  let effectiveBandName = parsed.bandName || "";
                  let effectiveMusicLibrary = mergedLibrary;

              if (isCareer) {
                  // Strictly isolate Career Mode from Director Mode: enforce school band, school director, official uniform
                  const school = SCHOOLS_DATA.find(s => s.id === parsed.career?.schoolId) ||
                                 SCHOOLS_DATA.find(s => s.name === parsed.identity?.schoolName) ||
                                 SCHOOLS_DATA.find(s => s.id === 'col_southern') ||
                                 SCHOOLS_DATA[0];

                  const schoolDirectorName = school.directorName || 'Dr. Kedric Taylor';
                  const schoolBandName = school.bandName || `${school.name} Band`;

                  const { band: schoolUniform, dm: schoolDmUniform, majorette: schoolMajoretteUniform, guard: schoolGuardUniform } = getSchoolRoleUniforms(school);

                  effectiveDirector = {
                      name: schoolDirectorName,
                      gender: 'MALE',
                      trait: DirectorTrait.SHOWMAN,
                      appearance: {
                          ...DEFAULT_APPEARANCE,
                          skinColor: '#5D4037',
                          hairColor: '#000000',
                          hairStyle: 1,
                          bodyType: 'average',
                          height: 1.05
                      },
                      currentOutfitId: 'dir_school_suit',
                      outfits: [
                          {
                              id: 'dir_school_suit',
                              name: `${school.name} Director Attire`,
                              topColor: school.colors[0],
                              bottomColor: '#0f172a',
                              secondaryColor: school.colors[1],
                              hatColor: school.colors[0],
                              style: 'suit',
                              topId: 'top_suit',
                              bottomId: 'bot_slacks'
                          }
                      ]
                  };

                  effectiveBandName = schoolBandName;
                  effectiveUniforms = [schoolUniform, schoolDmUniform, schoolMajoretteUniform, schoolGuardUniform];
                  effectiveCurrentUniformId = schoolUniform.id;
                  effectiveMusicLibrary = sessionMusic.map(t => ({ ...t }));
                  const schoolInitials = school.name
                      .replace(/University|College|High School|High|Institute|Academy|Men's/gi, ' ')
                      .replace(/[^a-zA-Z0-9\s]/g, ' ')
                      .trim()
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map(w => w[0])
                      .join('')
                      .toUpperCase() || 'MB';
                  const upgradedSchoolLogo = generateProceduralLogo(school.colors[0], school.colors[1], schoolInitials, school.id);
                  const schoolSections = school.sectionNames
                      ? { ...school.sectionNames }
                      : { ...DEFAULT_SECTION_NAMES };
                  effectiveIdentity = {
                      schoolName: school.name,
                      schoolType: school.type,
                      foundingYear: 1881,
                      mascot: school.mascot || 'Marchers',
                      primaryColor: school.colors[0],
                      secondaryColor: school.colors[1],
                      schoolLogo: upgradedSchoolLogo,
                      bandLogo: upgradedSchoolLogo,
                      schoolLogoText: schoolInitials,
                      bandLogoText: schoolInitials,
                      useSchoolLogo: true,
                      bandName: schoolBandName,
                      directorName: schoolDirectorName,
                      schoolLocation: school.location || 'Campus',
                      schoolStyle: school.style,
                      sectionNames: schoolSections
                  };
                  effectiveMusicLibrary = buildSessionMusicLibrary(parsed.musicLibrary, {
                      schoolId: school.id,
                      schoolName: school.name,
                      bandName: schoolBandName,
                      mascot: school.mascot,
                      style: school.style,
                      drumlineName: schoolSections?.DRUMLINE,
                  });
              } else {
                  effectiveMusicLibrary = buildSessionMusicLibrary(parsed.musicLibrary, {
                      schoolName: effectiveIdentity.schoolName,
                      bandName: effectiveBandName,
                      mascot: effectiveIdentity.mascot,
                      style: effectiveIdentity.schoolStyle,
                      drumlineName: (parsed.sectionNames as any)?.DRUMLINE,
                  });
              }

              return { 
                  ...parsed, 
                  year: parsed.year || 1,
                  funds: isCareer ? 0 : (typeof parsed.funds === 'number' ? parsed.funds : INITIAL_FUNDS),
                  fans: isCareer ? 500 : (typeof parsed.fans === 'number' ? parsed.fans : INITIAL_FANS),
                  bandName: effectiveBandName,
                  musicLibrary: effectiveMusicLibrary,
                  trophies: parsed.trophies || [],
                  assistant: isCareer ? undefined : (parsed.assistant || undefined),
                  staff: isCareer ? [] : (parsed.staff || []),
                  inbox: parsed.inbox || [],
                  members: dedupeMemberList((parsed.members && parsed.members.length > 0) ? parsed.members : OG_MEMBERS, 'mem'),
                  recruitPool: dedupeMemberList((parsed.recruitPool && parsed.recruitPool.length > 0) ? parsed.recruitPool : MOCK_RECRUITS, 'rec'),
                  drills: isCareer ? [INITIAL_DRILL] : ((parsed.drills && parsed.drills.length > 0) ? parsed.drills : [INITIAL_DRILL]),
                  schedule: (parsed.schedule && parsed.schedule.length > 0) ? parsed.schedule : BASE_COLLEGE_SCHEDULE,
                  transactions: parsed.transactions || [],
                  quests: parsed.quests || INITIAL_QUESTS,
                  achievements: parsed.achievements || INITIAL_ACHIEVEMENTS,
                  mediaFeed: (parsed.mediaFeed && parsed.mediaFeed.length > 0) ? parsed.mediaFeed : INITIAL_MEDIA,
                  moments: parsed.moments || INITIAL_MOMENTS,
                  messages: sanitizeMessages(parsed.messages),
                  uniforms: effectiveUniforms,
                  currentUniformId: effectiveCurrentUniformId,
                  dmUniformId: isCareer ? effectiveUniforms[1]?.id : (parsed.dmUniformId || DEFAULT_DM_UNIFORM.id),
                  majoretteUniformId: isCareer ? effectiveUniforms[2]?.id : (parsed.majoretteUniformId || DEFAULT_MAJORETTE_UNIFORM.id),
                  guardUniformId: isCareer ? effectiveUniforms[3]?.id : (parsed.guardUniformId || DEFAULT_GUARD_UNIFORM.id),
                  instrumentDesigns: parsed.instrumentDesigns || DEFAULT_INSTRUMENT_DESIGNS,
                  drumTuning: parsed.drumTuning || DEFAULT_DRUM_TUNING,
                  skins: parsed.skins || [],
                  uploadedVideos: parsed.uploadedVideos || [],
                  shownNotifications: parsed.shownNotifications || [],
                  unlockedItems: parsed.unlockedItems || [],
                  placedDecorations: isCareer ? [] : (parsed.placedDecorations || []),
                  lastDailyReward: parsed.lastDailyReward || 0,
                  identity: effectiveIdentity,
                  settings: { ...INITIAL_SETTINGS, ...(parsed.settings || {}) },
                  phoneSettings: { ...INITIAL_PHONE_SETTINGS, ...(parsed.phoneSettings || {}) },
                  bandNameChanges: parsed.bandNameChanges || 0,
                  schoolNameChanges: parsed.schoolNameChanges || 0,
                  sectionNames: (() => {
                      const rawSections = parsed.sectionNames || parsed.identity?.sectionNames;
                      const enrolledSchool = isCareer && parsed.career?.schoolId
                          ? SCHOOLS_DATA.find(s => s.id === parsed.career.schoolId)
                          : undefined;
                      const isLegacyDefault = !rawSections || !rawSections.SNARE || rawSections.SNARE === 'Kevlar Snareline';
                      if (enrolledSchool?.sectionNames && isLegacyDefault) {
                          return { ...enrolledSchool.sectionNames };
                      }
                      const merged = { ...DEFAULT_SECTION_NAMES, ...(rawSections || {}) };
                      if (merged.SNARE === 'Kevlar Snareline') {
                          merged.SNARE = DEFAULT_SECTION_NAMES.SNARE;
                      }
                      return merged;
                  })(),
                  director: effectiveDirector,
                  bandRoom: parsed.bandRoom || {
                      wallColor: '#333333',
                      floorColor: '#444444',
                      decorations: [
                          { id: 'default_poster', type: 'POSTER', x: 20, y: 30, scale: 1, rotation: 0 },
                          { id: 'default_rack', type: 'INSTRUMENT_RACK', x: 80, y: 80, scale: 1, rotation: 0 },
                          { id: 'default_plant', type: 'PLANT', x: 10, y: 90, scale: 1, rotation: 0 },
                          { id: 'default_trophy', type: 'TROPHY', x: 50, y: 20, scale: 1, rotation: 0 }
                      ]
                  },
                  career: parsed.career ? {
                      ...parsed.career,
                      messages: sanitizeMessages(parsed.career.messages || [], INITIAL_CAREER_MESSAGES)
                  } : undefined,
                  activeUiThemeId: parsed.activeUiThemeId || 'theme_classic_arcade',
                  unlockedUiThemeIds: Array.from(new Set(['theme_classic_arcade', 'theme_school_auto', ...(parsed.unlockedUiThemeIds || [])])),
                  customUiTheme: parsed.customUiTheme,
                  pcWallpaper: { ...DEFAULT_PC_WALLPAPER, ...(parsed.pcWallpaper || {}) },
                  pcFont: parsed.pcFont || 'mono',
                  claimedQuestIds: parsed.claimedQuestIds || [],
                  claimedContractIds: parsed.claimedContractIds || [],
                  totalPracticeSessions: parsed.totalPracticeSessions || 0,
                  halftimeShowsCompleted: parsed.halftimeShowsCompleted || 0,
                  perfectRhythmSegments: parsed.perfectRhythmSegments || 0
              };
              }
          }
      } catch (e) {}
      
      return { 
        mode: 'DIRECTOR', year: 1, funds: INITIAL_FUNDS, transactions: [], fans: INITIAL_FANS, reputation: 0, bandName: "", style: BandStyle.SHOW,
        bandNameChanges: 0, schoolNameChanges: 0,
        sectionNames: { ...DEFAULT_SECTION_NAMES },
        members: OG_MEMBERS, recruitPool: MOCK_RECRUITS, staff: [], drills: [INITIAL_DRILL], activeDrillId: INITIAL_DRILL.id, schedule: BASE_COLLEGE_SCHEDULE,
        activeEventId: null, activeBuff: { type: 'NONE', value: 0, description: '' }, quests: INITIAL_QUESTS, achievements: INITIAL_ACHIEVEMENTS,
        musicLibrary: sessionMusic, // Use generated music
        mediaFeed: INITIAL_MEDIA, moments: INITIAL_MOMENTS, messages: INITIAL_DIRECTOR_MESSAGES, inbox: [], lastDailyReward: 0, tutorialStep: 0, skins: [],
        director: { name: 'New Director', gender: 'MALE', trait: DirectorTrait.SHOWMAN, appearance: DEFAULT_APPEARANCE, outfits: DEFAULT_OUTFITS, currentOutfitId: DEFAULT_OUTFITS[0].id },
        identity: { schoolName: 'Pixel University', schoolType: 'College', mascot: 'Marchers', primaryColor: '#ef4444', secondaryColor: '#ffffff', useSchoolLogo: false },
        uniforms: [...DEFAULT_UNIFORMS, DEFAULT_DM_UNIFORM, DEFAULT_MAJORETTE_UNIFORM, DEFAULT_GUARD_UNIFORM], 
        currentUniformId: DEFAULT_UNIFORMS[0].id, 
        dmUniformId: DEFAULT_DM_UNIFORM.id,
        majoretteUniformId: DEFAULT_MAJORETTE_UNIFORM.id,
        guardUniformId: DEFAULT_GUARD_UNIFORM.id,
        instrumentDesigns: DEFAULT_INSTRUMENT_DESIGNS,
        drumTuning: DEFAULT_DRUM_TUNING,
        settings: INITIAL_SETTINGS, phoneSettings: INITIAL_PHONE_SETTINGS, unlockedItems: [], placedDecorations: [], phoneGameHighScores: { career: 0, director: 0 },
        alumniDonations: 0,
        uploadedVideos: [],
        clips: 0,
        shownNotifications: [],
        trophies: [],
        assistant: undefined,
        bandRoom: {
            wallColor: '#333333',
            floorColor: '#444444',
            decorations: [
                { id: 'default_poster', type: 'POSTER', x: 20, y: 30, scale: 1, rotation: 0 },
                { id: 'default_rack', type: 'INSTRUMENT_RACK', x: 80, y: 80, scale: 1, rotation: 0 },
                { id: 'default_plant', type: 'PLANT', x: 10, y: 90, scale: 1, rotation: 0 },
                { id: 'default_trophy', type: 'TROPHY', x: 50, y: 20, scale: 1, rotation: 0 },
                { id: 'default_chairs', type: 'CHAIRS', x: 50, y: 60, scale: 1, rotation: 0 },
                { id: 'default_podium', type: 'PODIUM', x: 50, y: 80, scale: 1, rotation: 0 },
                { id: 'default_shelves', type: 'SHELVES', x: 90, y: 50, scale: 1, rotation: 0 },
                { id: 'default_frat', type: 'FRAT_LETTERS', x: 10, y: 10, scale: 1, rotation: 0 },
                { id: 'default_pics', type: 'OLD_PICTURES', x: 80, y: 20, scale: 1, rotation: 0 },
                { id: 'default_banner', type: 'BANNER', x: 50, y: 10, scale: 1, rotation: 0 }
            ]
        },
        activeUiThemeId: 'theme_classic_arcade',
        unlockedUiThemeIds: ['theme_classic_arcade', 'theme_school_auto'],
        pcWallpaper: { ...DEFAULT_PC_WALLPAPER },
        pcFont: 'mono',
        claimedQuestIds: [],
        claimedContractIds: [],
        totalPracticeSessions: 0,
        halftimeShowsCompleted: 0,
        perfectRhythmSegments: 0
      };
  };

const App: React.FC = () => {

  const [gameState, setGameState] = useState<GameState>(() => loadState());
  const [currentPhase, setCurrentPhase] = useState<GamePhase | 'SETUP_AVATAR'>(GamePhase.TITLE);
  const [bootStage, setBootStage] = useState<'loading' | 'splash' | 'ready'>('loading');
  const [auditionCandidate, setAuditionCandidate] = useState<BandMember | null>(null);
  
  const [tempDirectorName, setTempDirectorName] = useState("Director Smith");
  const [loyaltyFactor, setLoyaltyFactor] = useState(1.0);
  const [wantsTutorial, setWantsTutorial] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showRivalReveal, setShowRivalReveal] = useState(false);
  const [showCreatorMenu, setShowCreatorMenu] = useState(false);
  const [showThemeStudio, setShowThemeStudio] = useState(false);
  const [themeStudioTab, setThemeStudioTab] = useState<'BOUTIQUE' | 'CUSTOM'>('BOUTIQUE');
  const [previewUiTheme, setPreviewUiTheme] = useState<UITheme | null>(null);
  const [showRadioModal, setShowRadioModal] = useState(false);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioTrack, setRadioTrack] = useState<MusicTrack | null>(null);
  const [radioCollapsed, setRadioCollapsed] = useState(false);
  const [showLeagueModal, setShowLeagueModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [activeCelebration, setActiveCelebration] = useState<CelebrationPayload | null>(null);
  const [appToast, setAppToast] = useState<{ id: number; title: string; subtitle?: string; tone: 'info' | 'warn' | 'success' } | null>(null);
  const [difficulty, setDifficulty] = useState<'NORMAL' | 'HARD' | 'HACKER'>('NORMAL');
  const [arcadeOpponent, setArcadeOpponent] = useState<string>('Bayou Crest Panthers');
  const [arcadeBattleType, setArcadeBattleType] = useState<'STAND_BATTLE' | 'DRUMLINE'>('STAND_BATTLE');
  const [onlineLeagueBackPhase, setOnlineLeagueBackPhase] = useState<GamePhase>(GamePhase.TITLE);
  const [phaseRenderKey, setPhaseRenderKey] = useState(0);

  useEffect(() => {
    if (bootStage !== 'ready') return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      void Promise.allSettled([
        import('./components/CareerSetup'),
        import('./components/Customization'),
        import('./components/Dashboard'),
        import('./components/CareerHub'),
        import('./components/StandBattle'),
        import('./components/CommunityHub'),
      ]);
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [bootStage]);

  const showToast = (title: string, subtitle?: string, tone: 'info' | 'warn' | 'success' = 'info') => {
      const id = Date.now();
      setAppToast({ id, title, subtitle, tone });
      setTimeout(() => {
          setAppToast(prev => (prev?.id === id ? null : prev));
      }, 4200);
  };

  const activeStationId: RadioStationId = gameState.radioStationId || 'FM_98_7';
  const radioStateRef = useRef({ radioPlaying, radioTrack, activeStationId, gameState });
  radioStateRef.current = { radioPlaying, radioTrack, activeStationId, gameState };

  const activeUiTheme = getEffectiveUiTheme(gameState, null, previewUiTheme);
  const latestGameStateRef = useRef<GameState>(gameState);
  latestGameStateRef.current = gameState;

  useEffect(() => {
      // Runtime safety guard: if an external save load introduces duplicate member/recruit IDs, deduplicate them cleanly
      const hasDupMembers = (() => {
          const seen = new Set<string>();
          for (const m of gameState.members || []) {
              if (!m.id || seen.has(m.id)) return true;
              seen.add(m.id);
          }
          return false;
      })();
      const hasDupRecruits = (() => {
          const seen = new Set<string>();
          for (const r of gameState.recruitPool || []) {
              if (!r.id || seen.has(r.id)) return true;
              seen.add(r.id);
          }
          return false;
      })();
      if (hasDupMembers || hasDupRecruits) {
          setGameState(prev => ({
              ...prev,
              members: hasDupMembers ? dedupeMemberList(prev.members, 'mem') : prev.members,
              recruitPool: hasDupRecruits ? dedupeMemberList(prev.recruitPool, 'rec') : prev.recruitPool
          }));
      }
  }, [gameState.members, gameState.recruitPool]);

  useEffect(() => {
      setGlobalArmMetrics(gameState.settings?.defaultArmLength, gameState.settings?.defaultArmWidth);
  }, [gameState.settings?.defaultArmLength, gameState.settings?.defaultArmWidth]);

  useEffect(() => {
      // Restore any IndexedDB-backed save or heavy media blobs asynchronously on boot
      let cancelled = false;
      (async () => {
          try {
              const raw = localStorage.getItem(AUTO_SAVE_KEY);
              if (!raw) return;
              const parsed = JSON.parse(raw);
              if (parsed?.__idbSave) {
                  const full = await readSaveKeyAsync(AUTO_SAVE_KEY);
                  if (full && !cancelled) {
                      setGameState(prev => ({ ...prev, ...hydrateLoadedGameState(full) }));
                  }
              } else if (raw.includes('__idb_blob:')) {
                  const restored = await restoreIdbBlobsInState(latestGameStateRef.current);
                  if (!cancelled) {
                      setGameState(prev => ({
                          ...prev,
                          musicLibrary: restored.musicLibrary ?? prev.musicLibrary,
                          uploadedVideos: restored.uploadedVideos ?? prev.uploadedVideos,
                          pcWallpaper: restored.pcWallpaper ?? prev.pcWallpaper,
                          moments: restored.moments ?? prev.moments,
                      }));
                  }
              }
          } catch {
              // ignore async hydration errors
          }
      })();
      return () => { cancelled = true; };
  }, []);

  useEffect(() => {
      const timer = setTimeout(() => {
          writeAutoSaveSync(latestGameStateRef.current);
      }, 750);
      return () => clearTimeout(timer);
  }, [gameState]);

  useEffect(() => {
      const flushSave = () => {
          writeAutoSaveSync(latestGameStateRef.current);
      };
      window.addEventListener('beforeunload', flushSave);
      window.addEventListener('pagehide', flushSave);
      return () => {
          window.removeEventListener('beforeunload', flushSave);
          window.removeEventListener('pagehide', flushSave);
      };
  }, []);

  useEffect(() => {
      saveLastUsedThemeToStorage(activeUiTheme);
      const vars = getThemeCssVars(activeUiTheme);
      Object.entries(vars).forEach(([k, v]) => {
          document.documentElement.style.setProperty(k, v);
      });
  }, [activeUiTheme]);

  const userPausedRadioRef = useRef(false);
  const prevPhaseRef = useRef<GamePhase | null>(null);

  const startRadioTrackPlayback = (track: MusicTrack, stationId: RadioStationId, dedicationText?: string) => {
      userPausedRadioRef.current = false;
      soundManager.setCurrentStation(stationId);
      const isCampusWave = stationId === 'FM_106_5';
      const seq = (track.sequence && track.sequence.length > 0)
          ? track.sequence
          : getCustomTrackSequence(
                track.category,
                track.bpm || 120,
                track.id,
                track.schoolMusicKey || gameState.career?.schoolId || gameState.identity?.schoolName
            );

      radioStateRef.current.radioPlaying = true;
      radioStateRef.current.activeStationId = stationId;
      radioStateRef.current.radioTrack = track;
      setRadioTrack(track);
      setRadioPlaying(true);
      soundManager.playRadioTuneJingle();

      const broadcast = generateDjBroadcast(stationId, radioStateRef.current.gameState, track, dedicationText);
      setGameState(prev => ({
          ...prev,
          radioStationId: stationId,
          radioHistory: [broadcast, ...(prev.radioHistory || [])].slice(0, 25),
          fans: dedicationText ? prev.fans + 25 : prev.fans
      }));

      soundManager.playRadioTrack(seq, track.bpm || 120, track.audioUrl, () => {
          const cur = radioStateRef.current;
          if (!cur.radioPlaying) return;
          const queue = getTracksForStation(cur.activeStationId, cur.gameState.musicLibrary);
          if (queue.length === 0) return;
          const idx = cur.radioTrack ? queue.findIndex(t => t.id === cur.radioTrack!.id) : -1;
          const next = queue[(idx + 1) % queue.length];
          startRadioTrackPlayback(next, cur.activeStationId);
      }, track.lyrics, isCampusWave);
  };

  const toggleRadioPlayback = () => {
      if (radioPlaying) {
          userPausedRadioRef.current = true;
          radioStateRef.current.radioPlaying = false;
          setRadioPlaying(false);
          soundManager.stopRadio(true);
      } else {
          userPausedRadioRef.current = false;
          const queue = getTracksForStation(activeStationId, gameState.musicLibrary);
          const pick = radioTrack || queue[0] || gameState.musicLibrary[0];
          if (pick) startRadioTrackPlayback(pick, activeStationId);
      }
  };

  const stepRadioTrack = (direction: 1 | -1) => {
      const queue = getTracksForStation(activeStationId, gameState.musicLibrary);
      if (queue.length === 0) return;
      const idx = radioTrack ? queue.findIndex(t => t.id === radioTrack.id) : 0;
      const nextIdx = (idx + direction + queue.length) % queue.length;
      startRadioTrackPlayback(queue[nextIdx], activeStationId);
  };

  const switchRadioStation = (nextStation: RadioStationId) => {
      setGameState(prev => ({ ...prev, radioStationId: nextStation }));
      const queue = getTracksForStation(nextStation, gameState.musicLibrary);
      if (queue.length > 0) {
          startRadioTrackPlayback(queue[0], nextStation);
      }
  };

  useEffect(() => {
      const handleOpenStudio = (e: Event) => {
          const customEv = e as CustomEvent<{ tab?: 'BOUTIQUE' | 'CUSTOM' }>;
          setThemeStudioTab(customEv?.detail?.tab === 'CUSTOM' ? 'CUSTOM' : 'BOUTIQUE');
          setShowThemeStudio(true);
      };
      const handleOpenRadio = () => setShowRadioModal(true);
      const handleOpenLeague = () => setShowLeagueModal(true);
      const handleOpenAccount = () => setShowAccountModal(true);
      sizzlbrickAccount.init();
      const handleRadioCmd = (e: Event) => {
          const action = (e as CustomEvent<{ action?: string }>)?.detail?.action;
          const cur = radioStateRef.current;
          if (action === 'TOGGLE') {
              if (cur.radioPlaying) {
                  userPausedRadioRef.current = true;
                  radioStateRef.current.radioPlaying = false;
                  setRadioPlaying(false);
                  soundManager.stopRadio(true);
              } else {
                  userPausedRadioRef.current = false;
                  const q = getTracksForStation(cur.activeStationId, cur.gameState.musicLibrary);
                  if (q[0]) startRadioTrackPlayback(cur.radioTrack || q[0], cur.activeStationId);
              }
          } else if (action === 'NEXT' || action === 'RESUME_AFTER_EVENT') {
              if (action === 'RESUME_AFTER_EVENT' && !cur.radioPlaying) return;
              const q = getTracksForStation(cur.activeStationId, cur.gameState.musicLibrary);
              if (q.length > 0) {
                  const idx = cur.radioTrack ? q.findIndex(t => t.id === cur.radioTrack!.id) : -1;
                  startRadioTrackPlayback(q[(idx + 1) % q.length], cur.activeStationId);
              }
          } else if (action === 'CYCLE_STATION') {
              const idx = RADIO_STATIONS.findIndex(s => s.id === cur.activeStationId);
              const nextSt = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length].id;
              const q = getTracksForStation(nextSt, cur.gameState.musicLibrary);
              setGameState(prev => ({ ...prev, radioStationId: nextSt }));
              if (q[0]) startRadioTrackPlayback(q[0], nextSt);
          }
      };
      const handleTriggerCelebration = (e: Event) => {
          const payload = (e as CustomEvent<CelebrationPayload>)?.detail;
          if (payload) {
              soundManager.playSuccess();
              setActiveCelebration(payload);
              setGameState(prev => ({
                  ...prev,
                  crewActivity: [...(payload.crewReactions || []), ...(prev.crewActivity || [])].slice(0, 25),
                  radioHistory: [{
                      id: `rad-cel-${Date.now()}`,
                      stationId: 'FM_104_1',
                      djName: 'Tasha Bell & DJ Quickstep',
                      message: payload.radioShoutout,
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                      isPlayerHighlight: true
                  }, ...(prev.radioHistory || [])].slice(0, 25)
              }));
          }
      };

      const handleAppToast = (e: Event) => {
          const d = (e as CustomEvent<{ title?: string; subtitle?: string; tone?: 'info' | 'warn' | 'success' }>)?.detail;
          if (d?.title) {
              showToast(d.title, d.subtitle, d.tone || 'info');
          }
      };

      window.addEventListener('mf-open-theme-studio', handleOpenStudio);
      window.addEventListener('mf-open-radio', handleOpenRadio);
      window.addEventListener('mf-open-league', handleOpenLeague);
      window.addEventListener('mf-open-account', handleOpenAccount);
      window.addEventListener('mf-radio-command', handleRadioCmd);
      window.addEventListener('mf-trigger-celebration', handleTriggerCelebration);
      window.addEventListener('mf-app-toast', handleAppToast);
      return () => {
          window.removeEventListener('mf-open-theme-studio', handleOpenStudio);
          window.removeEventListener('mf-open-radio', handleOpenRadio);
          window.removeEventListener('mf-open-league', handleOpenLeague);
          window.removeEventListener('mf-open-account', handleOpenAccount);
          window.removeEventListener('mf-radio-command', handleRadioCmd);
          window.removeEventListener('mf-trigger-celebration', handleTriggerCelebration);
          window.removeEventListener('mf-app-toast', handleAppToast);
      };
  }, []);
  
  // AUDIO MANAGER SYNC
  useEffect(() => {
      // Resume context on first interaction
      const resumeAudio = () => {
          soundManager.init();
          window.removeEventListener('click', resumeAudio);
      };
      window.addEventListener('click', resumeAudio);

      const isLiveStage = (p: GamePhase | null) =>
          p === GamePhase.GAME_DAY ||
          p === GamePhase.STAND_BATTLE ||
          p === GamePhase.PRACTICE ||
          p === GamePhase.VIDEO_APP;

      const isLiveAudioStage = isLiveStage(currentPhase);
      const wasLiveAudioStage = isLiveStage(prevPhaseRef.current);
      prevPhaseRef.current = currentPhase;

      if (isLiveAudioStage) {
          soundManager.stopMusicCycle(false);
          soundManager.stopAudioUrl();
          soundManager.stopRadio(false);
      } else if (radioStateRef.current.radioPlaying) {
          if (wasLiveAudioStage || !soundManager.isRadioMode()) {
              const cur = radioStateRef.current;
              soundManager.setCurrentStation(cur.activeStationId);
              const isCampusWave = cur.activeStationId === 'FM_106_5';
              const q = getTracksForStation(cur.activeStationId, cur.gameState.musicLibrary);
              const trackToResume = cur.radioTrack || q[0];
              if (trackToResume) {
                  const seq = (trackToResume.sequence && trackToResume.sequence.length > 0)
                      ? trackToResume.sequence
                      : getCustomTrackSequence(
                            trackToResume.category,
                            trackToResume.bpm || 120,
                            trackToResume.id,
                            trackToResume.schoolMusicKey || cur.gameState.career?.schoolId || cur.gameState.identity?.schoolName
                        );
                  soundManager.playRadioTrack(seq, trackToResume.bpm || 120, trackToResume.audioUrl, () => {
                      const c = radioStateRef.current;
                      if (!c.radioPlaying) return;
                      const queue = getTracksForStation(c.activeStationId, c.gameState.musicLibrary);
                      if (queue.length === 0) return;
                      const idx = c.radioTrack ? queue.findIndex(t => t.id === c.radioTrack!.id) : -1;
                      const next = queue[(idx + 1) % queue.length];
                      startRadioTrackPlayback(next, c.activeStationId);
                  }, trackToResume.lyrics, isCampusWave);
              }
          }
      } else if (currentPhase === GamePhase.TITLE) {
          soundManager.setCurrentStation(activeStationId);
          soundManager.playBGM('title');
      } else {
          soundManager.setCurrentStation(activeStationId);
          if (activeStationId === 'FM_106_5') {
              if (!userPausedRadioRef.current && !soundManager.isRadioMode()) {
                  const q = getTracksForStation('FM_106_5', gameState.musicLibrary);
                  if (q.length > 0) {
                      startRadioTrackPlayback(radioTrack || q[0], 'FM_106_5');
                  }
              }
          } else {
              soundManager.playBGM('menu');
          }
      }
      
      return () => {
          window.removeEventListener('click', resumeAudio);
      };
  }, [currentPhase]);

  useEffect(() => {
      if (gameState.drumTuning) {
          soundManager.setDrumTuning(gameState.drumTuning);
      }
  }, [gameState.drumTuning]);

  useEffect(() => {
      if (gameState.members) {
          soundManager.setRosterMembers(gameState.members);
      }
  }, [gameState.members]);

  useEffect(() => {
      const master = (gameState.settings?.masterVolume ?? 80) / 100;
      const sfx = (gameState.settings?.sfxVolume ?? 100) * master;
      const music = (gameState.settings?.musicVolume ?? 60) * master;
      soundManager.setVolume(sfx, music);
  }, [gameState.settings?.masterVolume, gameState.settings?.sfxVolume, gameState.settings?.musicVolume]);

  // Check if we have a valid save to continue
  const hasValidSave = gameState.bandName !== "" || !!gameState.career;

  useEffect(() => {
      const handleRepair = (e: any) => {
          const { trackId, newUrl } = e.detail;
          setGameState(p => ({
              ...p,
              musicLibrary: p.musicLibrary.map(t => t.id === trackId ? { ...t, audioUrl: newUrl } : t)
          }));
      };
      window.addEventListener('REPAIR_TRACK', handleRepair);
      return () => window.removeEventListener('REPAIR_TRACK', handleRepair);
  }, []);

  // Listener for global events from Phone/Office components
  useEffect(() => {
      const handleAction = (e: CustomEvent) => {
          const { action, data } = e.detail;
          if (action === 'UPLOAD_VIDEO' && data) {
              setGameState(p => ({
                  ...p, 
                  clips: Math.max(0, (p.clips || 0) - 1),
                  uploadedVideos: [data, ...p.uploadedVideos],
                  // Add a notification/post about the video
                  mediaFeed: [{
                      id: `notif-${Date.now()}`,
                      author: "MeTube",
                      handle: "@system",
                      content: `New video uploaded: "${data.title}"`,
                      likes: 0,
                      timestamp: "Just now",
                      type: 'SOCIAL'
                  }, ...p.mediaFeed]
              }));
              triggerNotification('video_upload');
          } else if (action === 'ADD_FUNDS' && typeof data === 'number') {
              setGameState(p => ({
                  ...p,
                  funds: p.funds + data,
                  transactions: [...p.transactions, { id: `tx-donation-${Date.now()}`, date: 'Today', type: 'INCOME', category: 'DONATION', amount: data, description: "Alumni Donation" }]
              }));
          } else if (action === 'SAVE_TRACK' && data) {
              // Handle saving new track from Laptop
              setGameState(p => ({
                  ...p,
                  musicLibrary: [...p.musicLibrary, data]
              }));
          } else if (action === 'DELETE_TRACK' && data) {
              // Handle deleting a track by ID
              setGameState(p => ({
                  ...p,
                  musicLibrary: p.musicLibrary.filter(t => t.id !== data.toString())
              }));
          } else if (action === 'BULK_DELETE_TRACKS' && data) {
              const idsToDelete = data as string[];
              setGameState(p => ({
                  ...p,
                  musicLibrary: p.musicLibrary.filter(t => !idsToDelete.includes(t.id))
              }));
          } else if (action === 'HIRE_MEMBER' && data) {
              // Hire from Laptop Recruit App (direct hire, no audition)
              const member = data;
              setGameState(prev => ({
                  ...prev,
                  funds: prev.funds - member.salary,
                  members: [...prev.members, { ...member, status: 'P4' }], // Default to alternate
                  recruitPool: prev.recruitPool.filter(r => r.id !== member.id),
                  transactions: [...prev.transactions, { id: `tx-rec-${Date.now()}`, date: 'Today', type: 'EXPENSE', category: 'RECRUITMENT', amount: member.salary, description: `Hired ${member.name}` }]
              }));
              triggerNotification('first_recruit');
          } else if (action === 'ADD_CLIPS' && typeof data === 'number') {
              setGameState(p => ({
                  ...p,
                  clips: (p.clips || 0) + data
              }));
          } else if (action === 'ADD_BATTLE_VIDEO' && data) {
              setGameState(p => ({
                  ...p,
                  uploadedVideos: [data, ...p.uploadedVideos],
                  mediaFeed: [{
                      id: `notif-battle-${Date.now()}`,
                      author: "MeTube",
                      handle: "@system",
                      content: `New Battle Video: "${data.title}" is trending!`,
                      likes: Math.floor(Math.random() * 500) + 100,
                      timestamp: "Just now",
                      type: 'SOCIAL'
                  }, ...p.mediaFeed]
              }));
          }
      };
      
      const handleDecor = (e: CustomEvent) => {
          const { itemId } = e.detail;
          setGameState(prev => {
              const current = prev.placedDecorations || [];
              const exists = current.includes(itemId);
              const updated = exists ? current.filter(id => id !== itemId) : [...current, itemId];
              return { ...prev, placedDecorations: updated };
          });
      };

      window.addEventListener('mf-phone-action', handleAction as EventListener);
      window.addEventListener('mf-place-decoration', handleDecor as EventListener);
      return () => {
          window.removeEventListener('mf-phone-action', handleAction as EventListener);
          window.removeEventListener('mf-place-decoration', handleDecor as EventListener);
      };
  }, []);

  // CREATOR MODE & PARTY MODE LISTENER
  useEffect(() => {
      let sequence = "";
      const creatorTarget = "sosadagr8";
      const partyTarget = "partymode";
      
      const handleKeyDown = (e: KeyboardEvent) => {
          if (!e || !e.key) return;
          sequence += e.key.toLowerCase();
          if (sequence.length > Math.max(creatorTarget.length, partyTarget.length)) {
              sequence = sequence.slice(-Math.max(creatorTarget.length, partyTarget.length));
          }
          
          if (sequence.endsWith(creatorTarget)) {
              setGameState(prev => ({
                  ...prev,
                  funds: 999999999,
                  fans: 999999999,
                  members: prev.members.map(m => ({
                      ...m,
                      marchSkill: 100,
                      playSkill: 100,
                      stamina: 100
                  })),
                  settings: {
                      ...prev.settings,
                      difficulty: 'HACKER',
                      enableUniformCost: false
                  },
                  isCreatorMode: true
              }));
              setShowCreatorMenu(true);
              showToast("CREATOR MODE ACTIVATED", "Welcome back, sosadagr8! Infinite funds, fans, and maxed band granted.", "success");
              sequence = "";
          } else if (sequence.endsWith(partyTarget)) {
              const newPartyMode = !gameState.settings.partyMode;
              setGameState(prev => ({
                  ...prev,
                  settings: { ...prev.settings, partyMode: newPartyMode }
              }));
              soundManager.setPartyMode(newPartyMode);
              showToast(`PARTY MODE ${newPartyMode ? 'ACTIVATED' : 'DEACTIVATED'}`, "The band is feeling festive!", "info");
              sequence = "";
          }
      };
      
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState.settings?.partyMode]);

  // PASSIVE BACKGROUND ACTIVITY GENERATOR (RIVAL SYSTEM & VIEWS)
  useEffect(() => {
      if (currentPhase === GamePhase.TITLE) return;

      const interval = setInterval(() => {
          const rnd = Math.random();
          
          // 1. UPDATE VIDEO STATS (only mutate state if videos actually exist)
          setGameState(prev => {
              if (!prev.uploadedVideos || prev.uploadedVideos.length === 0) return prev;
              return {
                  ...prev,
                  uploadedVideos: prev.uploadedVideos.map(vid => {
                      const ageHours = (Date.now() - vid.uploadedAt) / (1000 * 60 * 60);
                      const viewGrowth = Math.floor(Math.random() * (100 / (ageHours + 1)));
                      const commentGrowth = Math.random() < 0.2 ? 1 : 0;
                      return {
                          ...vid,
                          views: vid.views + viewGrowth,
                          comments: vid.comments + commentGrowth
                      };
                  })
              };
          });

          // 2. RIVAL INTERACTION (1% chance, capped to prevent spam) - ONLY IN DIRECTOR MODE
          if (rnd < 0.01 && gameState.rivalDirector && gameState.mode === 'DIRECTOR') {
              const rivalName = gameState.rivalDirector;
              const rivalSchool = gameState.rivalIdentity?.schoolName || "Rival School";
              
              const unreadRivalCount = (gameState.messages || []).filter(m => (m.contactId === 'rival_dir' || m.contactId === 'rival_director') && !m.read).length;
              const totalRivalCount = (gameState.messages || []).filter(m => (m.contactId === 'rival_dir' || m.contactId === 'rival_director')).length;

              if (unreadRivalCount < 2 && totalRivalCount < 10) {
                  if (Math.random() > 0.5) {
                      // Text Message
                      const newMessage: Message = {
                          id: `msg-rival-${Date.now()}`,
                          contactId: 'rival_dir',
                          sender: rivalName,
                          text: [
                              `Heard you're struggling with the woodwinds. Need some tips?`,
                              `My band just hit a 99.8 score. Try to keep up.`,
                              `See you at the ${rivalSchool} Classic. Bring your A-game.`,
                              `Nice uniform update. Almost looks professional.`
                          ][Math.floor(Math.random() * 4)],
                          timestamp: 'Now',
                          read: false,
                          type: 'TEXT',
                          replies: [{ label: 'Focus on your own band.', action: 'REPLY_NEUTRAL' }]
                      };
                      setGameState(prev => ({ ...prev, messages: sanitizeMessages([...prev.messages, newMessage]) }));
                      triggerNotification('lost_game');
                  } else {
                      // Social Media Post
                      const newPost = generatePost(gameState.bandName, rivalSchool, 'TRASH', undefined, gameState.identity.mascot);
                      setGameState(prev => ({ ...prev, mediaFeed: [newPost, ...prev.mediaFeed].slice(0, 100) }));
                  }
              }
          }

          // 2b. CAREER STUDENT MESSAGES (ONLY IN CAREER MODE)
          if (rnd < 0.02 && gameState.mode === 'CAREER' && gameState.career) {
              const activeCareerMsgs = gameState.career.messages || [];
              const unreadCareer = activeCareerMsgs.filter(m => !m.read).length;
              if (unreadCareer < 2 && activeCareerMsgs.length < 20) {
                  const studentRandom = generateRandomMessage(gameState);
                  if (studentRandom) {
                      setGameState(prev => ({
                          ...prev,
                          career: prev.career ? {
                              ...prev.career,
                              messages: sanitizeMessages([...(prev.career.messages || []), studentRandom], INITIAL_CAREER_MESSAGES)
                          } : undefined
                      }));
                  }
              }
          }

          // 3. REGULAR MESSAGES/POSTS
          if (rnd > 0.8) {
              const newPost = generatePost(gameState.bandName, undefined, 'HYPE', undefined, gameState.identity.mascot);
              setGameState(prev => ({ ...prev, mediaFeed: [newPost, ...prev.mediaFeed].slice(0, 100) }));
          }
      }, 30000); 

      return () => clearInterval(interval);
  }, [currentPhase, gameState.bandName, gameState.identity.mascot, gameState.mode]);

  const triggerNotification = (achievementId: string) => {
      // Check if already shown this session or in history
      if (gameState.shownNotifications?.includes(achievementId)) return;

      const ach = MINI_ACHIEVEMENTS.find(a => a.id === achievementId);
      if (ach) {
          const notif: Notification = {
              id: `n-${Date.now()}`,
              title: ach.title,
              icon: ach.icon,
              color: 'bg-yellow-500'
          };
          setNotifications(prev => [...prev, notif]);
          
          // Update game state to remember it was shown
          setGameState(prev => ({
              ...prev,
              shownNotifications: [...(prev.shownNotifications || []), achievementId]
          }));

          setTimeout(() => {
              setNotifications(prev => prev.filter(n => n.id !== notif.id));
          }, 4000);
      }
  };

  const handleStartGame = (mode: 'DIRECTOR' | 'CAREER' | 'COMMUNITY_HUB' | 'MASS_BAND' | 'ONLINE_LEAGUE' | 'QUICK_PLAY', quickPlayType?: 'STAND_BATTLE' | 'DRUMLINE') => {
      if (mode === 'QUICK_PLAY') {
          const rivals = [
              'Bayou Crest Brass Hurricane',
              'Suncoast Viper Strike',
              'Magnolia Delta Thunder',
              'Piedmont Royal Sound',
              'Red River Golden Sound',
              'Coral Ridge Tideway',
              'Cumberland Crown Jewel',
              'Tidewater Emerald Legion',
              'Brazos Lightning Storm',
              'Blackbelt Golden Hornets'
          ];
          const randomRival = rivals[Math.floor(Math.random() * rivals.length)];
          setArcadeOpponent(randomRival);
          setArcadeBattleType(quickPlayType || 'STAND_BATTLE');
          setCurrentPhase(GamePhase.STAND_BATTLE);
          soundManager.playSuccess();
      } else if (mode === 'CAREER') {
          setGameState(prev => ({ ...prev, mode: 'CAREER' }));
          setCurrentPhase(GamePhase.CAREER_SETUP);
      } else if (mode === 'COMMUNITY_HUB') {
          setCurrentPhase(GamePhase.COMMUNITY_HUB);
      } else if (mode === 'MASS_BAND') {
          soundManager.stopRadio(false);
          setRadioPlaying(false);
          setCurrentPhase(GamePhase.MASS_BAND);
      } else if (mode === 'ONLINE_LEAGUE') {
          soundManager.stopRadio(false);
          setRadioPlaying(false);
          setOnlineLeagueBackPhase(GamePhase.TITLE);
          setCurrentPhase(GamePhase.ONLINE_LEAGUE);
      } else {
          setGameState(prev => ({ ...prev, mode: 'DIRECTOR', career: undefined }));
          setCurrentPhase(GamePhase.BOARD_MEETING); 
      }
  };

  const handleSeasonEndComplete = () => {
      // Advance Year
      const newYear = gameState.year + 1;
      
      // Simulate seniors graduating (remove some non-OG members, or randomly reduce roster)
      const newMembers = gameState.members.filter(m => m.isOG || Math.random() > 0.25); // 25% leave (seniors)
      
      // Increase skill of returning members
      const improvedMembers = newMembers.map(m => ({
          ...m,
          marchSkill: Math.min(100, m.marchSkill + 5),
          playSkill: Math.min(100, m.playSkill + 5)
      }));

      // Generate a new schedule
      const newSchedule = generateRandomSchedule(gameState.identity.schoolType === 'High School' ? 'HS' : 'COLLEGE').map(e => ({
          ...e,
          reward: Math.floor(e.reward * 1.2), // Increase rewards
      }));

      // Refresh recruit pool (freshmen)
      const newRecruits = generateBalancedRoster(12);

      // Add a nice cash bonus for next year based on reputation
      const bonusFunds = gameState.reputation * 50;
      
      // Increase expectations (reputation drops slightly at start of new year)
      const newRep = Math.max(0, gameState.reputation - 20);

      setGameState(prev => ({
          ...prev,
          year: newYear,
          members: improvedMembers,
          recruitPool: newRecruits,
          schedule: newSchedule,
          funds: prev.funds + bonusFunds,
          reputation: newRep,
          career: prev.career ? {
              ...prev.career,
              level: `Year ${newYear}`,
              energy: 100 // Reset energy for the new year
          } : prev.career,
          messages: [{
              id: `msg-board-${Date.now()}`,
              contactId: 'board',
              sender: 'School Board',
              text: `Welcome to Year ${newYear}! We expect even greater things from the band this season. Make us proud.`,
              timestamp: "Just now",
              read: false,
              type: 'TEXT'
          }, ...prev.messages]
      }));

      setCurrentPhase(gameState.mode === 'CAREER' ? GamePhase.CAREER_HUB : GamePhase.HOME);
  };



  const handleBoardMeetingComplete = (name: string, loyalty: number, tutorial: boolean, diff: 'NORMAL' | 'HARD' | 'HACKER') => {
      setTempDirectorName(name);
      setLoyaltyFactor(loyalty);
      setWantsTutorial(tutorial);
      setDifficulty(diff);
      setCurrentPhase(GamePhase.CUSTOMIZATION);
  };

  const handleCustomizationComplete = (director: Director, identity: BandIdentity, bandName: string, initialLineup?: BandMember[], initialUniform?: Uniform) => {
      const schedule = generateRandomSchedule(identity.schoolType === 'High School' ? 'HS' : 'COLLEGE');
      
      // GENERATE PERSISTENT RIVAL WITH CORRECT SCHOOL LEVEL AND RANDOMNESS
      let rivalSchoolName = "";
      if (identity.schoolType === 'High School') {
          // Dynamic HS Name Generation
          const prefix = SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)];
          // Force high school suffixes
          const suffix = Math.random() > 0.5 ? "High School" : "Academy";
          rivalSchoolName = `${prefix} ${suffix}`;
      } else {
          // Dynamic College Name Generation
          const prefix = SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)];
          // Force college nouns (exclude high school terms)
          const validNouns = SCHOOL_NOUNS.filter(n => n !== 'High' && n !== 'Academy');
          const noun = validNouns[Math.floor(Math.random() * validNouns.length)];
          rivalSchoolName = `${prefix} ${noun}`;
      }
      
      // Ensure rival isn't same as player (rare collision check)
      if (rivalSchoolName === identity.schoolName) rivalSchoolName += (identity.schoolType === 'High School' ? " North" : " A&M");

      // Update National Championship to be against the Rival
      const updatedSchedule = schedule.map(event => {
          if (event.name === "NATIONAL CHAMPIONSHIP") {
              return { ...event, opponent: rivalSchoolName, isRivalry: true };
          }
          return event;
      });

      const rivalData = generateOpponentIdentity(rivalSchoolName);
      
      // Force correct level on rival data
      rivalData.identity.schoolType = identity.schoolType;

      const rivalDirectorName = RIVAL_DIRECTOR_NAMES[Math.floor(Math.random() * RIVAL_DIRECTOR_NAMES.length)];

      let startingFunds = 5000;
      if (difficulty === 'HARD') startingFunds = 7500;
      if (difficulty === 'HACKER') startingFunds = 999999;

      let startingFans = 100;
      if (director.trait === DirectorTrait.SHOWMAN) startingFans += 100;

      setGameState(prev => ({
          ...prev,
          mode: 'DIRECTOR',
          career: undefined,
          director,
          identity: { ...identity, sectionNames: identity.sectionNames || prev.sectionNames || { ...DEFAULT_SECTION_NAMES } },
          sectionNames: identity.sectionNames || prev.sectionNames || { ...DEFAULT_SECTION_NAMES },
          bandName: bandName || identity.schoolName + " Band",
          musicLibrary: applySchoolSignatureTracks(
              prev.musicLibrary && prev.musicLibrary.length > 0 ? prev.musicLibrary : INITIAL_TRACKS,
              {
                  schoolId: SCHOOLS_DATA.find(s => s.name.toLowerCase() === (identity.schoolName || '').toLowerCase())?.id,
                  schoolName: identity.schoolName,
                  bandName: bandName || identity.schoolName + " Band",
                  mascot: identity.mascot,
                  style: identity.schoolStyle,
                  drumlineName: identity.sectionNames?.DRUMLINE || prev.sectionNames?.DRUMLINE,
              }
          ),
          members: initialLineup || OG_MEMBERS,
          schedule: updatedSchedule,
          uniforms: initialUniform ? [initialUniform] : prev.uniforms,
          currentUniformId: initialUniform ? initialUniform.id : prev.currentUniformId,
          instrumentDesigns: {
              ...prev.instrumentDesigns,
              percussion: { ...prev.instrumentDesigns.percussion, primaryColor: identity.primaryColor, secondaryColor: identity.secondaryColor },
              mace: { ...prev.instrumentDesigns.mace, headColor: identity.primaryColor, shaftColor: identity.secondaryColor, cordPrimary: identity.primaryColor, cordSecondary: identity.secondaryColor, ferruleColor: identity.primaryColor }
          },
          rivalIdentity: rivalData.identity,
          rivalDirector: rivalDirectorName,
          settings: {
              ...prev.settings,
              difficulty: difficulty,
              enableUniformCost: difficulty !== 'HACKER' // Disable cost for Hacker
          },
          funds: startingFunds,
          fans: startingFans
      }));
      
      if (difficulty === 'HACKER') {
          triggerNotification('a7'); // Trigger achievement popup for hacker mode
      }

      // New Flow: Customization -> Avatar Setup -> Walk In
      setCurrentPhase('SETUP_AVATAR');
  };

  const handleWalkInComplete = (bonus: 'FUNDS' | 'FANS' | 'SKILL') => {
      setGameState(prev => {
          let updates = { ...prev };
          if (bonus === 'FUNDS') updates.funds += 500;
          else if (bonus === 'FANS') updates.fans += 100;
          else if (bonus === 'SKILL') {
              updates.members = prev.members.map(m => ({ ...m, marchSkill: Math.min(100, m.marchSkill + 10) }));
          }
          return updates;
      });
      
      // Show Rival Reveal before starting properly
      setShowRivalReveal(true);
  };

  const closeRivalReveal = () => {
      setShowRivalReveal(false);
      if (wantsTutorial) {
          setCurrentPhase(GamePhase.TUTORIAL);
      } else {
          setCurrentPhase(GamePhase.HOME);
      }
  };

  const handleCareerComplete = (careerState: CareerState, identity: BandIdentity) => {
      const roster = generateBalancedRoster(20); 
      // Use dynamic schedule generation here too
      const schedule = generateRandomSchedule(identity.schoolType === 'High School' ? 'HS' : 'COLLEGE');
      
      const effectiveBandName = (identity as any).bandName || `${identity.schoolName} Band`;
      const schoolDirectorName = (identity as any).directorName || 'Dr. Taylor';

      // Tailored signature uniforms for the enrolled school (band, DM, majorettes, guard)
      const matchedSchool = SCHOOLS_DATA.find(s => s.id === careerState.schoolId)
          || SCHOOLS_DATA.find(s => s.name === identity.schoolName);
      const { band: schoolUniform, dm: schoolDmUniform, majorette: schoolMajoretteUniform, guard: schoolGuardUniform } = matchedSchool
          ? getSchoolRoleUniforms(matchedSchool)
          : getSchoolRoleUniforms({
              id: 'custom_school',
              name: identity.schoolName,
              type: identity.schoolType,
              prestige: 4,
              style: BandStyle.SHOW,
              colors: [identity.primaryColor, identity.secondaryColor],
              description: ''
          });

      // Clean School Director (NOT the user's director avatar from Director Mode)
      const schoolDirector: Director = {
          name: schoolDirectorName,
          gender: 'MALE',
          trait: DirectorTrait.SHOWMAN,
          appearance: {
              ...DEFAULT_APPEARANCE,
              skinColor: '#5D4037',
              hairColor: '#000000',
              hairStyle: 1,
              bodyType: 'average',
              height: 1.05
          },
          currentOutfitId: 'dir_school_suit',
          outfits: [
              {
                  id: 'dir_school_suit',
                  name: `${identity.schoolName} Director Attire`,
                  topColor: identity.primaryColor,
                  bottomColor: '#0f172a',
                  secondaryColor: identity.secondaryColor,
                  hatColor: identity.primaryColor,
                  style: 'suit',
                  topId: 'top_suit',
                  bottomId: 'bot_slacks'
              }
          ]
      };

      // Clean rival tailored to this school
      const rivalSchoolName = identity.schoolName.includes('Bayou') 
          ? 'Red River State University' 
          : (identity.schoolName.includes('Suncoast') 
              ? 'Coral Ridge University' 
              : (identity.schoolType === 'High School' ? 'Metro Arts Academy' : 'Bayou Crest University'));
      const rivalData = generateOpponentIdentity(rivalSchoolName);
      
      setGameState(prev => ({ 
          ...prev, 
          mode: 'CAREER',
          career: careerState, 
          identity: { ...identity, sectionNames: identity.sectionNames || prev.sectionNames || { ...DEFAULT_SECTION_NAMES } },
          sectionNames: identity.sectionNames || prev.sectionNames || { ...DEFAULT_SECTION_NAMES },
          bandName: effectiveBandName,
          director: schoolDirector,
          uniforms: [schoolUniform, schoolDmUniform, schoolMajoretteUniform, schoolGuardUniform],
          currentUniformId: schoolUniform.id,
          dmUniformId: schoolDmUniform.id,
          majoretteUniformId: schoolMajoretteUniform.id,
          guardUniformId: schoolGuardUniform.id,
          musicLibrary: applySchoolSignatureTracks(
              INITIAL_TRACKS.map(t => ({
                  ...t,
                  sequence: t.category === 'CHANT' ? undefined : generateProceduralMusic(t.category, t.bpm, t.id)
              })),
              {
                  schoolId: matchedSchool?.id || careerState.schoolId,
                  schoolName: matchedSchool?.name || identity.schoolName,
                  bandName: effectiveBandName,
                  mascot: matchedSchool?.mascot || identity.mascot,
                  style: matchedSchool?.style || identity.schoolStyle,
                  drumlineName: matchedSchool?.sectionNames?.DRUMLINE || identity.sectionNames?.DRUMLINE,
              }
          ),
          instrumentDesigns: {
              ...DEFAULT_INSTRUMENT_DESIGNS,
              percussion: { ...DEFAULT_INSTRUMENT_DESIGNS.percussion, primaryColor: identity.primaryColor, secondaryColor: identity.secondaryColor },
              mace: { ...DEFAULT_INSTRUMENT_DESIGNS.mace, headColor: identity.secondaryColor, shaftColor: identity.primaryColor, cordPrimary: identity.primaryColor, cordSecondary: identity.secondaryColor, ferruleColor: identity.secondaryColor }
          },
          members: roster, 
          schedule, 
          activeEventId: null,
          rivalIdentity: rivalData.identity,
          rivalDirector: (rivalData as any).directorName || 'Rival Director',
          funds: 0, // School budget is separate from career student wallet
          fans: 500
      }));
      setCurrentPhase(GamePhase.CAREER_HUB);
  };

  const handleAuditionStart = (member: BandMember) => {
      setAuditionCandidate(member);
      setCurrentPhase(GamePhase.AUDITION);
  };

  const handleAuditionComplete = (member: BandMember, status: 'P1' | 'P2' | 'P3' | 'P4' | 'P5') => {
      if (status !== 'P5') {
          const hasRecruiter = gameState.staff.some(s => s.role === 'Recruiter');
          const finalSalary = hasRecruiter ? Math.floor(member.salary * 0.8) : member.salary;
          const hiredMember = { ...member, status, salary: finalSalary };
          setGameState(prev => ({
              ...prev,
              funds: prev.funds - finalSalary,
              members: [...prev.members, hiredMember],
              recruitPool: prev.recruitPool.filter(r => r.id !== member.id),
              transactions: [...prev.transactions, { id: `tx-rec-${Date.now()}`, date: 'Today', type: 'EXPENSE', category: 'RECRUITMENT', amount: finalSalary, description: `Hired ${member.name} (${status})` }]
          }));
          triggerNotification('first_recruit');
      }
      setAuditionCandidate(null);
      setCurrentPhase(GamePhase.BAND_OFFICE);
  };

  const handleRecruitStrategy = (cost: number, tier: 'LOW' | 'MID' | 'HIGH') => {
      const count = tier === 'HIGH' ? 3 : tier === 'MID' ? 2 : 1;
      const newRecruits = generateBalancedRoster(count);
      
      const hasRecruiter = gameState.staff.some(s => s.role === 'Recruiter');
      const finalCost = hasRecruiter ? Math.floor(cost * 0.8) : cost;
      
      setGameState(prev => ({
          ...prev,
          funds: prev.funds - finalCost,
          recruitPool: [...prev.recruitPool, ...newRecruits],
          transactions: [...prev.transactions, { id: `tx-scout-${Date.now()}`, date: 'Today', type: 'EXPENSE', category: 'RECRUITMENT', amount: finalCost, description: `Scouting: ${tier}` }]
      }));
  };

  const handleHireStaff = (staff: StaffMember) => {
      if (gameState.funds >= staff.salary) {
          setGameState(prev => ({
              ...prev,
              funds: prev.funds - staff.salary,
              staff: [...(prev.staff || []), staff]
          }));
      }
  };

  const handlePurchase = (item: ShopItem) => {
      if (gameState.mode === 'CAREER' && gameState.career) {
          setGameState(prev => ({
              ...prev,
              career: prev.career ? {
                  ...prev.career,
                  wallet: Math.max(0, (prev.career.wallet || 0) - item.price),
                  unlockedItems: [...(prev.career.unlockedItems || []), item.id],
                  transactions: [...(prev.career.transactions || []), {
                      id: `tx-shop-${Date.now()}`,
                      date: 'Today',
                      type: 'EXPENSE',
                      category: 'SHOP',
                      amount: item.price,
                      description: `Bought ${item.name}`
                  }]
              } : undefined
          }));
          triggerNotification('big_spender');
          return;
      }
      setGameState(prev => ({
          ...prev,
          funds: prev.funds - item.price,
          unlockedItems: [...prev.unlockedItems, item.id],
          transactions: [...prev.transactions, { id: `tx-shop-${Date.now()}`, date: 'Today', type: 'EXPENSE', category: 'SHOP', amount: item.price, description: `Bought ${item.name}` }]
      }));
      triggerNotification('big_spender');
  };

  const handleDrillSave = (drill: Drill) => {
      setGameState(prev => {
          const exists = prev.drills.some(d => d.id === drill.id);
          return {
              ...prev,
              drills: exists ? prev.drills.map(d => d.id === drill.id ? drill : d) : [...prev.drills, drill],
              activeDrillId: drill.id
          };
      });
      triggerNotification('first_drill');
  };

  const handleUniformSave = (uniforms: Uniform[], activeIds: { band: string, dm?: string, majorette?: string, guard?: string }, cost: number) => {
      const hasEquipManager = gameState.staff.some(s => s.role === 'Equipment Manager');
      const finalCost = hasEquipManager ? Math.floor(cost * 0.8) : cost;

      setGameState(prev => ({
          ...prev,
          uniforms,
          currentUniformId: activeIds.band,
          dmUniformId: activeIds.dm,
          majoretteUniformId: activeIds.majorette,
          guardUniformId: activeIds.guard,
          funds: prev.funds - (finalCost || 0),
          transactions: finalCost > 0 ? [...prev.transactions, { 
              id: `tx-uniform-${Date.now()}`, 
              date: 'Today', 
              type: 'EXPENSE', 
              category: 'UNIFORMS', 
              amount: finalCost, 
              description: "Uniform Purchase" 
          }] : prev.transactions
      }));
      triggerNotification('uniform_edit');
  };

  const handleLogoSave = (schoolLogo: string[], bandLogo: string[], schoolLogoText: string, bandLogoText: string, bannerText: string) => {
      setGameState(prev => ({
          ...prev,
          identity: { 
              ...prev.identity, 
              schoolLogo,
              bandLogo,
              schoolLogoText,
              bandLogoText,
              bannerText
          }
      }));
      setCurrentPhase(GamePhase.HOME);
  };

  const handleBannerSave = (bannerData: { bannerSchoolName: string, bannerBandName: string, bannerLocation: string, bannerQuote: string, bannerPrimaryColor?: string, bannerSecondaryColor?: string, bannerLogo?: string }) => {
      setGameState(prev => ({
          ...prev,
          identity: {
              ...prev.identity,
              ...bannerData
          }
      }));
      setCurrentPhase(GamePhase.HOME);
  };

  const handleEventStart = (eventId: string) => {
      setGameState(prev => ({ ...prev, activeEventId: eventId }));
      setCurrentPhase(GamePhase.BUS_RIDE); // New Flow: Bus Ride first
  };

  const handleGameDayComplete = (win: boolean, eventId: string, scores?: { us: number, them: number }, replayData?: any) => {
      const baseReward = win ? 1000 : 250;
      const isBattle = gameState.schedule.find(e => e.id === eventId)?.type === EventType.BATTLE;
      const currentEvent = gameState.schedule.find(e => e.id === eventId);
      
      let newAchievements = [...gameState.achievements];
      let newFunds = gameState.funds + baseReward;
      let newFans = gameState.fans + (win ? 140 : 15);
      let newReputation = Math.max(0, Math.min(100, (gameState.reputation || 0) + (win ? 10 : -3)));
      let newTrophies = [...gameState.trophies];
      let newlyEarnedTrophyName: string | null = null;
      let newlyEarnedAchName: string | null = null;

      // Unlock First Win Trophy
      if (win && !newTrophies.includes('t_first_win')) {
          newTrophies.push('t_first_win');
          newlyEarnedTrophyName = 'First Victory Trophy';
          triggerNotification('trophy_unlocked');
          newAchievements = newAchievements.map(a => a.id === 'a8' && !a.unlocked ? { ...a, unlocked: true, dateUnlocked: new Date().toLocaleDateString() } : a);
      }

      // Unlock State Champ Trophy
      if (win && currentEvent?.name.includes("State Championship") && !newTrophies.includes('t_state_champ')) {
          newTrophies.push('t_state_champ');
          newlyEarnedTrophyName = 'State Championship Crown';
          newFunds += 1500;
          newFans += 450;
          triggerNotification('trophy_unlocked');
          newAchievements = newAchievements.map(a => a.id === 'a1' && !a.unlocked ? { ...a, unlocked: true, dateUnlocked: new Date().toLocaleDateString() } : a);
      }
      
      if (isBattle && win) {
          const hadA5 = newAchievements.find(a => a.id === 'a5')?.unlocked;
          if (!hadA5) newlyEarnedAchName = 'Grand Battle Champion';
          newAchievements = newAchievements.map(a => a.id === 'a5' ? { ...a, unlocked: true, dateUnlocked: new Date().toLocaleDateString() } : a);
      }

      if (newFans >= 500) {
          const hadA2 = newAchievements.find(a => a.id === 'a2')?.unlocked;
          if (!hadA2 && !newlyEarnedAchName) newlyEarnedAchName = 'Legacy Builder (500+ Fans)';
          newAchievements = newAchievements.map(a => a.id === 'a2' && !a.unlocked ? { ...a, unlocked: true, dateUnlocked: new Date().toLocaleDateString() } : a);
      }

      // Betting Payout Logic
      if (gameState.activeBet) {
          if (win) {
              const payout = gameState.activeBet.amount * 2;
              if (gameState.activeBet.type === 'FUNDS') {
                  newFunds += payout;
                  triggerNotification('big_spender'); 
              } else {
                  newFans += payout;
              }
          }
      }

      if (!win) triggerNotification('lost_game');

      const newTweets = generateBatchPosts(5, gameState.bandName, currentEvent?.opponent || 'Opponent', win ? 'WIN' : 'LOSS', gameState.identity.mascot);

      // Revenge Hook: Rival Disrespect Post
      if (!win && currentEvent?.opponent) {
          newTweets.unshift({
              id: `rival_diss_${Date.now()}`,
              author: currentEvent.opponent,
              handle: `@${currentEvent.opponent.replace(/\s/g, '')}Official`,
              content: `Imagine wearing those ${gameState.uniforms[0].jacketColor} rags and calling it a uniform. Easy W. 🗑️ #bandlife #${gameState.identity.schoolName}Sucks`,
              likes: 420,
              timestamp: 'Just now',
              type: 'RIVAL'
          });
      }

      // Generate MeTube Performance Video
      const durationSeconds = replayData?.totalDurationSeconds || (isBattle ? 260 : 495);
      const formattedDuration = `${Math.floor(durationSeconds / 60)}:${(durationSeconds % 60).toString().padStart(2, '0')}`;

      const autoVideo: VideoContent = {
          id: `vid-${Date.now()}`,
          title: `${currentEvent?.name || 'Performance'} vs ${currentEvent?.opponent || 'Opponent'} - Full Performance`,
          views: Math.floor(Math.random() * 500) + (win ? 500 : 0),
          comments: Math.floor(Math.random() * 50) + 5,
          likes: Math.floor(Math.random() * 100) + (win ? 100 : 10),
          duration: formattedDuration,
          thumbnailId: isBattle ? 3 : 2,
          uploadedAt: Date.now(),
          uniform: gameState.uniforms[0],
          replayData: replayData
      };

      const oldRank = getPlayerRankFromPoll(gameState);

      setGameState(prev => {
          const newSchedule = prev.schedule.map(e => e.id === eventId ? { 
              ...e, 
              completed: true,
              result: scores ? { us: scores.us, them: scores.them, win } : undefined
          } : e);
          
          const isSeasonOver = newSchedule.every(e => e.completed);
          
          const fbEvents = newSchedule.filter(e => e.seasonPhase === 'FOOTBALL' || e.type === EventType.FOOTBALL_GAME || e.type === EventType.HOMECOMING);
          const wasFbDone = prev.schedule.filter(e => e.seasonPhase === 'FOOTBALL' || e.type === EventType.FOOTBALL_GAME || e.type === EventType.HOMECOMING).every(e => e.completed);
          const isFbDoneNow = fbEvents.length > 0 && fbEvents.every(e => e.completed);
          const justFinishedFb = !wasFbDone && isFbDoneNow && !isSeasonOver;

          let updatedFunds = newFunds;
          let updatedFans = newFans;
          let extraMessages = [...prev.messages];
          let extraMedia = [...newTweets];

          if (justFinishedFb) {
              updatedFunds += 1500;
              updatedFans += 250;
              extraMessages = [{
                  id: `msg-offseason-${Date.now()}`,
                  contactId: 'athletic_dept',
                  sender: 'Athletic Dept & Fine Arts',
                  text: `Director, congratulations on an extraordinary football season on the gridiron! The entire campus is buzzing about the band's halftime shows and 5th quarter energy. The athletic department has wired a $1,500 Halftime Excellence stipend. We now transition directly into the OFF-SEASON: Basketball Pep Band in the arena, Symphonic Concert Band in the festival hall, and Community Parades downtown. Lead the sound!`,
                  timestamp: 'Just now',
                  read: false,
                  type: 'TEXT'
              }, ...extraMessages];

              extraMedia = [{
                  id: `post-offseason-${Date.now()}`,
                  author: 'Campus Sports Network',
                  handle: '@CampusGridiron',
                  content: `🏈 FOOTBALL SEASON IN THE BOOKS! Band puts up an all-time halftime campaign. Next stop: Arena Basketball Pep Band & Symphonic Concert Hall! 🏀🎷🎺`,
                  likes: 840,
                  timestamp: 'Just now',
                  type: 'NEWS'
              }, ...extraMedia];
          }

          const provisionalState: GameState = {
              ...prev,
              schedule: newSchedule,
              funds: updatedFunds,
              fans: updatedFans,
              reputation: newReputation,
              achievements: newAchievements,
              trophies: newTrophies
          };

          const updatedPoll = advanceLeagueWeek(prev.nationalPoll, provisionalState, win);
          const newRank = Math.max(1, updatedPoll.findIndex(e => e.isPlayer || e.id === 'player_band') + 1);

          let extraCrew = [...(prev.crewActivity || [])];
          let extraRadioHistory = [...(prev.radioHistory || [])];

          if (win || newlyEarnedTrophyName || newlyEarnedAchName) {
              const title = newlyEarnedTrophyName
                  ? `Trophy Unlocked: ${newlyEarnedTrophyName}`
                  : newlyEarnedAchName
                      ? `Milestone Reached: ${newlyEarnedAchName}`
                      : `Victory vs ${currentEvent?.opponent || currentEvent?.name || 'Rivals'}!`;
              const subtitle = scores
                  ? `Final Score ${scores.us} - ${scores.them} · ${currentEvent?.name || 'Showtime'}`
                  : `Your band owned the yard and electrified the entire stadium crowd.`;

              const celPack = generateAccomplishmentCelebration({ ...provisionalState, nationalPoll: updatedPoll }, {
                  title,
                  subtitle,
                  category: newlyEarnedTrophyName ? 'TROPHY' : newlyEarnedAchName ? 'ACHIEVEMENT' : 'WIN',
                  badgeIcon: newlyEarnedTrophyName ? '🏆' : newlyEarnedAchName ? '🎖️' : '🔥',
                  statsDelta: {
                      funds: updatedFunds - prev.funds,
                      fans: updatedFans - prev.fans,
                      rep: newReputation - (prev.reputation || 0)
                  },
                  oldRank,
                  newRank
              });

              extraMessages = [...celPack.newMessages, ...extraMessages];
              extraMedia = [...celPack.newMediaPosts, ...extraMedia];
              extraCrew = [...celPack.celebration.crewReactions, ...extraCrew].slice(0, 25);
              extraRadioHistory = [{
                  id: `rad-win-${Date.now()}`,
                  stationId: 'FM_98_7',
                  djName: 'DJ Tone "BoomBox" Jackson',
                  message: celPack.celebration.radioShoutout,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  isPlayerHighlight: true
              }, ...extraRadioHistory].slice(0, 25);

              setTimeout(() => {
                  soundManager.playSuccess();
                  setActiveCelebration(celPack.celebration);
              }, 250);
          }

          if (isSeasonOver) {
              if (gameState.mode === 'CAREER') {
                  setTimeout(() => setCurrentPhase(GamePhase.CAREER_HUB), 0);
              } else {
                  setTimeout(() => setCurrentPhase(GamePhase.SEASON_END), 0);
              }
          } else {
              setTimeout(() => setCurrentPhase(gameState.mode === 'CAREER' ? GamePhase.CAREER_HUB : GamePhase.HOME), 0);
          }

          const isHalftimeEligible = currentEvent && (
              currentEvent.type === EventType.FOOTBALL_GAME ||
              currentEvent.type === EventType.HOMECOMING ||
              currentEvent.type === EventType.BATTLE
          );
          const hitHighAccuracy = Boolean(scores && scores.us >= 90);

          return {
              ...prev,
              schedule: newSchedule,
              funds: updatedFunds,
              fans: updatedFans,
              reputation: newReputation,
              achievements: newAchievements,
              trophies: newTrophies,
              messages: extraMessages,
              mediaFeed: [...extraMedia, ...prev.mediaFeed],
              uploadedVideos: [autoVideo, ...(prev.uploadedVideos || [])],
              activeEventId: null,
              activeBet: undefined,
              nationalPoll: updatedPoll,
              lastPollRank: newRank,
              crewActivity: extraCrew,
              radioHistory: extraRadioHistory,
              halftimeShowsCompleted: (prev.halftimeShowsCompleted || 0) + (isHalftimeEligible ? 1 : 0),
              perfectRhythmSegments: (prev.perfectRhythmSegments || 0) + (hitHighAccuracy ? 1 : 0)
          };
      });
  };

  const applyPayoutRewards = (prev: GameState, title: string, rewardData: { funds?: number; fans?: number; rep?: number; wallet?: number; skillPoints?: number; xp?: number }, boostMembers?: boolean): GameState => {
      const isCareer = prev.mode === 'CAREER' && prev.career;
      const fundsAdd = isCareer ? 0 : (rewardData.funds || 0);
      const fansAdd = rewardData.fans || 0;
      const repAdd = rewardData.rep || 0;

      const updatedCareer = isCareer && prev.career ? {
          ...prev.career,
          wallet: (prev.career.wallet || 0) + (rewardData.wallet || 0),
          skillPoints: (prev.career.skillPoints || 0) + (rewardData.skillPoints || 0),
          xp: (prev.career.xp || 0) + (rewardData.xp || 0),
          skill: boostMembers ? Math.min(100, prev.career.skill + 4) : prev.career.skill,
      } : prev.career;

      const updatedMembers = boostMembers && !isCareer
          ? prev.members.map(m => ({
              ...m,
              playSkill: Math.min(100, m.playSkill + 3),
              marchSkill: Math.min(100, m.marchSkill + 3),
          }))
          : prev.members;

      const txList = fundsAdd > 0
          ? [{
              id: `tx-quest-${Date.now()}`,
              date: `Year ${prev.year}`,
              type: 'INCOME' as const,
              category: 'SPONSORSHIP' as const,
              amount: fundsAdd,
              description: `Objective Payout: ${title}`
          }, ...prev.transactions]
          : prev.transactions;

      return {
          ...prev,
          funds: prev.funds + fundsAdd,
          fans: prev.fans + fansAdd,
          reputation: Math.min(100, (prev.reputation || 0) + repAdd),
          members: updatedMembers,
          career: updatedCareer,
          transactions: txList,
      };
  };

  const handleClaimQuest = (questId: string) => {
      setGameState(prev => {
          const already = (prev.claimedQuestIds || []).includes(questId);
          if (already) return prev;
          const { quests } = evaluateLiveQuests(prev);
          const quest = quests.find(q => q.id === questId);
          if (!quest || !quest.canClaim) return prev;

          const paid = applyPayoutRewards(prev, quest.title, quest.rewardData || { funds: 400, fans: 40 }, quest.id === 'q6');
          return {
              ...paid,
              claimedQuestIds: [...(prev.claimedQuestIds || []), questId],
          };
      });
  };

  const handleClaimContract = (contractId: string) => {
      setGameState(prev => {
          const already = (prev.claimedContractIds || []).includes(contractId);
          if (already) return prev;
          const { contracts } = getSponsorContracts(prev);
          const contract = contracts.find(c => c.id === contractId);
          if (!contract || !contract.canClaim) return prev;

          const paid = applyPayoutRewards(prev, contract.title, contract.rewardData || { funds: 750, rep: 5 });
          return {
              ...paid,
              claimedContractIds: [...(prev.claimedContractIds || []), contractId],
          };
      });
  };

  const handleMessageAction = (action: string, message: Message) => {
      const isEmail = message.type === 'EMAIL';
      const isCareer = gameState.mode === 'CAREER';
      const sourceMessages = isCareer ? (gameState.career?.messages || []) : gameState.messages;
      const updatedMessages = sourceMessages.map(m => m.id === message.id ? { ...m, read: true } : m);
      const replyText = message.replies?.find(r => r.action === action)?.label || "Ok";
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const replyMsg: Message = {
          id: `reply-${Date.now()}`,
          contactId: message.contactId,
          sender: isCareer ? (gameState.career?.playerName || "You") : "You",
          text: replyText,
          body: replyText,
          subject: isEmail ? `Re: ${message.subject || 'Notice'}` : undefined,
          timestamp: nowStr,
          read: true,
          type: isEmail ? 'EMAIL' : 'TEXT',
          isReply: true
      };

      if (isCareer) {
          setGameState(prev => ({
              ...prev,
              career: prev.career ? {
                  ...prev.career,
                  messages: [...updatedMessages, replyMsg]
              } : undefined
          }));

          // Career auto reply
          setTimeout(() => {
              const careerReply = generateCareerContextualReply(
                  replyText,
                  message.contactId,
                  message.sender,
                  gameState.career?.instrument || 'Instrument',
                  isEmail
              );
              const senderMsg: Message = {
                  id: `career-reply-${Date.now()}`,
                  contactId: message.contactId,
                  sender: message.sender,
                  text: careerReply.text,
                  body: careerReply.body,
                  subject: isEmail ? `Re: ${message.subject || 'Notice'}` : undefined,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  read: false,
                  type: isEmail ? 'EMAIL' : 'TEXT'
              };
              setGameState(p => ({
                  ...p,
                  career: p.career ? {
                      ...p.career,
                      messages: [...(p.career.messages || []), senderMsg]
                  } : undefined
              }));
          }, 1000);
          return;
      }

      setGameState(prev => ({
          ...prev,
          messages: [...updatedMessages, replyMsg]
      }));

      if (action === 'FIX_TIRE') {
          if (gameState.funds >= 100) {
              setGameState(prev => ({ ...prev, funds: prev.funds - 100 }));
              showToast("Tire Fixed", "Bus back on the road (-$100 funds).", "success");
          } else {
              showToast("Insufficient Funds", "Need $100 to repair the band bus tire.", "warn");
          }
      }

      // If replying to the rival director, trigger an authentic contextual sneak diss response
      const isRival = message.contactId === 'rival_dir' || message.contactId === 'rival_director';
      if (isRival) {
          setTimeout(() => {
              const rivalName = gameState.rivalDirector || 'Rival Director';
              const rivalSchool = gameState.rivalIdentity?.schoolName || 'Rival High/Univ';
              const contextualReply = generateContextualRivalReply(replyText, rivalName, rivalSchool, gameState.bandName, isEmail);

              const rivalResponseMsg: Message = {
                  id: `rival-reply-${Date.now()}`,
                  contactId: 'rival_dir',
                  sender: rivalName,
                  text: contextualReply.text,
                  body: contextualReply.body,
                  subject: isEmail ? `Re: ${message.subject || 'Notice'}` : undefined,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  read: false,
                  type: isEmail ? 'EMAIL' : 'TEXT'
              };

              setGameState(p => ({
                  ...p,
                  messages: sanitizeMessages([...p.messages, rivalResponseMsg])
              }));
          }, 1200);
      }
  };

  const handleSendMessage = (text: string, contactId: string) => {
      const isCareer = gameState.mode === 'CAREER';
      const sourceMessages = isCareer ? (gameState.career?.messages || []) : gameState.messages;
      const existingMsg = [...sourceMessages].reverse().find(m => m.contactId === contactId);
      const isEmail = existingMsg?.type === 'EMAIL' || contactId.includes('email') || contactId.includes('advisor');
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const userMsg: Message = {
          id: `msg-user-${Date.now()}`,
          contactId,
          sender: isCareer ? (gameState.career?.playerName || "You") : "You",
          text,
          body: text,
          subject: isEmail ? `Re: ${existingMsg?.subject || 'Message'}` : undefined,
          timestamp: nowStr,
          read: true,
          type: isEmail ? 'EMAIL' : 'TEXT',
          isReply: true
      };

      if (isCareer) {
          setGameState(prev => ({
              ...prev,
              career: prev.career ? {
                  ...prev.career,
                  messages: sanitizeMessages([...(prev.career?.messages || []), userMsg], INITIAL_CAREER_MESSAGES)
              } : undefined
          }));

          // Career Contextual Reply
          setTimeout(() => {
              const contactName = existingMsg?.sender || contactId;
              const careerReply = generateCareerContextualReply(
                  text,
                  contactId,
                  contactName,
                  gameState.career?.instrument || 'Instrument',
                  isEmail
              );
              const senderMsg: Message = {
                  id: `career-reply-${Date.now()}`,
                  contactId,
                  sender: contactName,
                  text: careerReply.text,
                  body: careerReply.body,
                  subject: isEmail ? `Re: ${existingMsg?.subject || 'Message'}` : undefined,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  read: false,
                  type: isEmail ? 'EMAIL' : 'TEXT'
              };
              setGameState(p => ({
                  ...p,
                  career: p.career ? {
                      ...p.career,
                      messages: sanitizeMessages([...(p.career?.messages || []), senderMsg], INITIAL_CAREER_MESSAGES)
                  } : undefined
              }));
          }, 1000);
          return;
      }

      setGameState(prev => ({
          ...prev,
          messages: sanitizeMessages([...prev.messages, userMsg])
      }));

      // Director Mode Contextual Reply
      setTimeout(() => {
          const isRival = contactId === 'rival_dir' || contactId === 'rival_director';
          let senderName = existingMsg?.sender || 'Contact';
          let replyText = "Received your note. The department will review and proceed accordingly.";
          let replyBody = isEmail ? `Director,\n\nThank you for following up. We have documented your input.\n\nBest regards,\n${senderName}` : undefined;

          if (isRival) {
              const rivalName = gameState.rivalDirector || 'Rival Director';
              const rivalSchool = gameState.rivalIdentity?.schoolName || 'Rival High/Univ';
              const contextualReply = generateContextualRivalReply(text, rivalName, rivalSchool, gameState.bandName, isEmail);
              senderName = rivalName;
              replyText = contextualReply.text;
              replyBody = contextualReply.body;
          } else if (contactId === 'principal' || contactId.includes('dean')) {
              senderName = 'Dean / Administration';
              replyText = text.toLowerCase().includes('budget') || text.toLowerCase().includes('fund')
                  ? "We are monitoring the department's ledger closely. Keep performance standards high."
                  : "Understood, Director. The Board expects strong results this season.";
          } else if (contactId === 'athletics_dir') {
              senderName = 'Athletics Director';
              replyText = "Great. Make sure the student section is shaking when the team runs out of the tunnel!";
          } else if (contactId === 'staff') {
              senderName = 'Assistant Director';
              replyText = "Copy that! The equipment truck is packed and sectionals sheets are distributed.";
          } else if (contactId === 'alumni_rep') {
              senderName = 'Alumni Chair';
              replyText = "The alumni association loves the dedication. We'll have a big crowd at the game!";
          }

          const responseMsg: Message = {
              id: `dir-reply-${Date.now()}`,
              contactId,
              sender: senderName,
              text: replyText,
              body: replyBody,
              subject: isEmail ? `Re: ${existingMsg?.subject || 'Notice'}` : undefined,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              read: false,
              type: isEmail ? 'EMAIL' : 'TEXT'
          };

          setGameState(p => ({
              ...p,
              messages: sanitizeMessages([...p.messages, responseMsg])
          }));
      }, 1100);
  };

  const activeUniform = gameState.uniforms.find(u => u.id === gameState.currentUniformId);

  const renderPhase = () => {
    const isCareerMode = gameState.mode === 'CAREER';
    const homePhase = isCareerMode ? GamePhase.CAREER_HUB : GamePhase.HOME;

    switch (currentPhase) {
      case GamePhase.TITLE: 
          return (
            <TitleScreen 
                onStart={handleStartGame} 
                onLoad={(s) => { const hydrated = hydrateLoadedGameState(s); setGameState(hydrated); setCurrentPhase(hydrated.mode === 'CAREER' ? GamePhase.CAREER_HUB : GamePhase.HOME); }} 
                hasSave={hasValidSave} 
                currentSettings={gameState.settings} 
                onSettingsChange={(s) => setGameState(p=>({...p, settings: s}))} 
                onCredits={() => setCurrentPhase(GamePhase.CREDITS)}
            />
          );
      
      case GamePhase.COMMUNITY_HUB:
          return <CommunityHub gameState={gameState} setGameState={setGameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} />;

      case GamePhase.MASS_BAND:
          return <MassBandMode gameState={gameState} onBack={() => setCurrentPhase(GamePhase.TITLE)} />;

      case GamePhase.ONLINE_LEAGUE:
          return <OnlineLeagueMode gameState={gameState} setGameState={setGameState} onBack={() => setCurrentPhase(onlineLeagueBackPhase)} />;
      
      case GamePhase.BOARD_MEETING:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <BoardMeeting identity={gameState.identity} onComplete={handleBoardMeetingComplete} />;

      case GamePhase.SEASON_END:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <SeasonEndMeeting gameState={gameState} onComplete={handleSeasonEndComplete} />;

      case GamePhase.CUSTOMIZATION: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <Customization onComplete={handleCustomizationComplete} preSetDirectorName={tempDirectorName} loyaltyMod={loyaltyFactor} />;
      
      case 'SETUP_AVATAR':
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <AvatarEditor director={gameState.director} bandIdentity={gameState.identity} onSave={(d) => { setGameState(p => ({...p, director: d})); setCurrentPhase(GamePhase.WALK_IN); }} onBack={() => {}} unlockedItems={gameState.unlockedItems} customAssets={gameState.customAssets} customShopItems={gameState.customShopItems} />;

      case GamePhase.WALK_IN:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <DirectorWalkIn director={gameState.director} identity={gameState.identity} onComplete={handleWalkInComplete} />;

      case GamePhase.CAREER_SETUP: 
          return <CareerSetup onComplete={handleCareerComplete} onBack={() => setCurrentPhase(GamePhase.TITLE)} />;
      
      case GamePhase.CAREER_HUB: 
          if (!isCareerMode || !gameState.career) {
              return <Dashboard gameState={gameState} setPhase={(p) => { const next = p as GamePhase; if (next === GamePhase.ONLINE_LEAGUE) { soundManager.stopRadio(false); setRadioPlaying(false); setOnlineLeagueBackPhase(GamePhase.HOME); } setCurrentPhase(next); }} onUpdateName={(n)=>setGameState(p=>({...p, bandName: n}))} onStartEvent={handleEventStart} setGameState={setGameState} />;
          }
          return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
      
      case GamePhase.HOME: 
          if (isCareerMode) {
              return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          }
          return <Dashboard gameState={gameState} setPhase={(p) => { const next = p as GamePhase; if (next === GamePhase.ONLINE_LEAGUE) { soundManager.stopRadio(false); setRadioPlaying(false); setOnlineLeagueBackPhase(GamePhase.HOME); } setCurrentPhase(next); }} onUpdateName={(n)=>setGameState(p=>({...p, bandName: n}))} onStartEvent={handleEventStart} setGameState={setGameState} />;
      
      case GamePhase.BAND_OFFICE: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <BandOffice gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onBack={() => setCurrentPhase(GamePhase.HOME)} setGameState={setGameState} onClaimQuest={handleClaimQuest} onClaimContract={handleClaimContract} />;
      case GamePhase.RECRUITMENT: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <RecruitmentMenu gameState={gameState} onRecruit={(m, c) => handleAuditionStart(m)} onRunStrategy={handleRecruitStrategy} onBack={() => setCurrentPhase(GamePhase.BAND_OFFICE)} />;
      case GamePhase.AUDITION:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return auditionCandidate ? <AuditionScene candidate={auditionCandidate} onDecision={handleAuditionComplete} /> : <div/>;
      case GamePhase.MANAGEMENT: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <Management gameState={gameState} setGameState={setGameState} onRecruit={(m) => handleAuditionStart(m)} onHireStaff={handleHireStaff} onBack={() => setCurrentPhase(GamePhase.BAND_OFFICE)} />;
      case GamePhase.STORE: 
          return <BookerStore gameState={gameState} onPurchase={handlePurchase} onBack={() => setCurrentPhase(homePhase)} onEquip={(item) => { 
              if(item.category === 'CLOTHING') setCurrentPhase(isCareerMode ? GamePhase.CAREER_HUB : GamePhase.AVATAR_EDITOR); 
              else if(item.category === 'DECOR') setCurrentPhase(isCareerMode ? GamePhase.CAREER_HUB : GamePhase.BAND_OFFICE); 
          }} />;
      case GamePhase.ALUMNI_HUB:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <AlumniHub gameState={gameState} onBack={() => setCurrentPhase(GamePhase.HOME)} />;

      case GamePhase.EDITOR: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <FormationEditor gameState={gameState} onSave={handleDrillSave} onBack={() => setCurrentPhase(GamePhase.HOME)} />;
      case GamePhase.UNIFORM_EDITOR: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <UniformEditor 
              uniforms={gameState.uniforms} 
              activeIds={{ band: gameState.currentUniformId, dm: gameState.dmUniformId, majorette: gameState.majoretteUniformId, guard: gameState.guardUniformId }} 
              onSave={handleUniformSave} 
              onBack={() => setCurrentPhase(GamePhase.HOME)} 
              identity={gameState.identity} 
              budget={gameState.funds} 
              isCostEnabled={gameState.settings.enableUniformCost} 
              customAssets={gameState.customAssets} 
              hasEquipManager={gameState.staff.some(s => s.role === 'Equipment Manager')}
          />;
      case GamePhase.LOGO_EDITOR: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <LogoEditor 
              schoolLogo={gameState.identity.schoolLogo} 
              bandLogo={gameState.identity.bandLogo} 
              schoolLogoText={gameState.identity.schoolLogoText}
              bandLogoText={gameState.identity.bandLogoText}
              bannerText={gameState.identity.bannerText}
              primaryColor={gameState.identity.primaryColor} 
              secondaryColor={gameState.identity.secondaryColor} 
              onSave={handleLogoSave} 
              onBack={() => setCurrentPhase(GamePhase.HOME)} 
          />;
      case GamePhase.BANNER_EDITOR:
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <BannerEditor
              identity={gameState.identity}
              onSave={handleBannerSave}
              onBack={() => setCurrentPhase(GamePhase.HOME)}
          />;
      case GamePhase.AVATAR_EDITOR: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <AvatarEditor director={gameState.director} bandIdentity={gameState.identity} onSave={(d) => { setGameState(p => ({...p, director: d})); setCurrentPhase(GamePhase.HOME); }} onBack={() => setCurrentPhase(GamePhase.HOME)} unlockedItems={gameState.unlockedItems} customAssets={gameState.customAssets} customShopItems={gameState.customShopItems} />;
      case GamePhase.INSTRUMENT_DESIGNER: 
          if (isCareerMode) return <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} />;
          return <InstrumentDesigner gameState={gameState} onSave={(d, u, dt) => { 
              setGameState(p => ({ 
                  ...p, 
                  instrumentDesigns: d, 
                  uniforms: p.uniforms.map(un => un.id === p.currentUniformId ? {...un, ...u} : un),
                  drumTuning: dt || p.drumTuning
              })); 
              if (dt) soundManager.setDrumTuning(dt);
              setCurrentPhase(GamePhase.HOME); 
          }} onBack={() => setCurrentPhase(GamePhase.HOME)} />;

      case GamePhase.PRACTICE: 
          return <PracticeMode 
              gameState={gameState} 
              onBack={() => setCurrentPhase(homePhase)} 
              onComplete={(skillGain, energyCost, specificBonuses, extra) => {
                  const newTracks = extra?.newTracks || [];
                  const fansGain = extra?.fansGain || 0;
                  const chemistryGain = extra?.chemistryGain || 0;
                  setGameState(prev => {
                      const existingIds = new Set(prev.musicLibrary.map(t => t.id));
                      const uniqueNewTracks = newTracks.filter(t => !existingIds.has(t.id));
                      return {
                          ...prev,
                          totalPracticeSessions: (prev.totalPracticeSessions || 0) + 1,
                          fans: prev.fans + fansGain,
                          musicLibrary: uniqueNewTracks.length > 0 ? [...prev.musicLibrary, ...uniqueNewTracks] : prev.musicLibrary,
                          members: prev.members.map(m => {
                              let extraBonus = 0;
                              if ([InstrumentType.SNARE, InstrumentType.TENOR_QUADS, InstrumentType.TENOR_CHEST, InstrumentType.TENOR_WAIST, InstrumentType.BASS, InstrumentType.CYMBAL].includes(m.instrument)) extraBonus = specificBonuses.percussion;
                              if (m.instrument === InstrumentType.GUARD || m.instrument === InstrumentType.MAJORETTE) extraBonus = specificBonuses.guard;
                              if ([InstrumentType.TRUMPET, InstrumentType.TROMBONE, InstrumentType.TUBA, InstrumentType.MELLOPHONE, InstrumentType.BARITONE].includes(m.instrument)) extraBonus = specificBonuses.brass;
                              
                              return {
                                  ...m,
                                  playSkill: Math.min(100, m.playSkill + skillGain + extraBonus),
                                  marchSkill: Math.min(100, m.marchSkill + skillGain + extraBonus),
                                  chemistry: Math.max(10, Math.min(100, (m.chemistry ?? 75) + chemistryGain))
                              };
                          }),
                          career: prev.career ? {
                              ...prev.career,
                              energy: Math.max(0, prev.career.energy - energyCost),
                              practiceStats: {
                                  totalSessions: (prev.career.practiceStats?.totalSessions || 0) + 1,
                                  highScore: prev.career.practiceStats?.highScore || 0,
                                  streak: (prev.career.practiceStats?.streak || 0) + 1,
                              }
                          } : prev.career
                      };
                  });
                  if (newTracks.length > 0) {
                      showToast(
                          `${newTracks.length} Student Track${newTracks.length > 1 ? 's' : ''} Added!`,
                          newTracks.map(t => t.title).join(' · '),
                          'success'
                      );
                  }
                  setCurrentPhase(homePhase);
              }}
          />;
      
      case GamePhase.BUS_RIDE:
          return <BusRide gameState={gameState} onComplete={() => setCurrentPhase(GamePhase.PEP_TALK)} />;

      case GamePhase.PEP_TALK: 
          return <PepTalk 
                    director={gameState.director} 
                    identity={gameState.identity} 
                    opponentName={gameState.schedule.find(e => e.id === gameState.activeEventId)?.opponent || "Rivals"} 
                    onComplete={(buff) => { setGameState(p => ({...p, activeBuff: buff})); setCurrentPhase(GamePhase.GAME_DAY); }} 
                    mode={gameState.mode}
                    activeUniform={activeUniform}
                 />;
      case GamePhase.GAME_DAY: 
          return <GameDay gameState={gameState} onEndGame={handleGameDayComplete} setGameState={setGameState} />;
      
      case GamePhase.MEDIA: 
          return (
              <BandMedia 
                  media={gameState.mediaFeed} 
                  gameState={gameState}
                  onUpdateMedia={(updated) => setGameState(p => ({ ...p, mediaFeed: updated }))}
                  onSaveMoment={(moment) => setGameState(p => ({ ...p, moments: [moment, ...(p.moments || [])] }))}
                  onBack={() => setCurrentPhase(homePhase)} 
                  isCareerMode={isCareerMode}
                  playerName={gameState.career?.playerName}
                  sectionNames={gameState.sectionNames || gameState.identity?.sectionNames}
              />
          );
      case GamePhase.VIDEO_APP: 
          return <VideoApp gameState={gameState} onBack={() => setCurrentPhase(homePhase)} />;
      case GamePhase.QUESTS: 
          return (
              <QuestMenu
                  gameState={gameState}
                  onBack={() => setCurrentPhase(homePhase)}
                  onClaimQuest={handleClaimQuest}
                  onClaimContract={handleClaimContract}
                  onNavigate={(p) => setCurrentPhase(p)}
              />
          );
      case GamePhase.ACHIEVEMENTS: 
          return <AchievementsMenu gameState={gameState} onBack={() => setCurrentPhase(homePhase)} />;
      case GamePhase.MUSIC_LIBRARY: 
          return <MusicLibrary 
                    tracks={gameState.musicLibrary} 
                    drumTuning={gameState.drumTuning}
                    onSaveTuning={(t) => setGameState(p => ({ ...p, drumTuning: t }))}
                    onImport={(t) => setGameState(p => ({
                        ...p, 
                        musicLibrary: p.musicLibrary.some(tr => tr.id === t.id) 
                            ? p.musicLibrary.map(tr => tr.id === t.id ? t : tr) 
                            : [...p.musicLibrary, t]
                    }))} 
                    onDelete={(id) => setGameState(p => ({
                        ...p,
                        musicLibrary: p.musicLibrary.filter(t => t.id !== id)
                    }))}
                    onBack={() => setCurrentPhase(homePhase)} 
                 />;
      case GamePhase.MOMENTS: 
          return <MomentsGallery moments={gameState.moments} onBack={() => setCurrentPhase(homePhase)} />;
      case GamePhase.CREDITS: 
          return <Credits onBack={() => setCurrentPhase(GamePhase.TITLE)} />;
      
      case GamePhase.CAMPUS_MAP: 
          if (!isCareerMode) return <Dashboard gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onUpdateName={(n)=>setGameState(p=>({...p, bandName: n}))} onStartEvent={handleEventStart} setGameState={setGameState} />;
          return <CampusMap careerState={gameState.career!} onTravel={(loc) => { setGameState(p => ({...p, career: {...p.career!, currentLocation: loc}})); setCurrentPhase(GamePhase.CAREER_HUB); }} onBack={() => setCurrentPhase(GamePhase.CAREER_HUB)} />;
      case GamePhase.ADVISOR: 
          if (!isCareerMode) return <Dashboard gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onUpdateName={(n)=>setGameState(p=>({...p, bandName: n}))} onStartEvent={handleEventStart} setGameState={setGameState} />;
          return <AdvisorOffice careerState={gameState.career!} onTakeJob={(job) => { setGameState(p => ({...p, career: {...p.career!, currentJob: job}})); setCurrentPhase(GamePhase.CAREER_HUB); }} onLeave={() => setCurrentPhase(GamePhase.CAREER_HUB)} />;
      
      case GamePhase.TUTORIAL:
          return <Tutorial gameState={gameState} onComplete={(r) => { handleAuditionStart(r); setCurrentPhase(GamePhase.HOME); }} />;

      case GamePhase.STAND_BATTLE: 
          return (
              <StandBattle 
                  onWin={() => {
                      soundManager.playCrowdCheer();
                      setCurrentPhase(GamePhase.TITLE);
                  }}
                  onLose={() => {
                      soundManager.playCrowdBoo();
                      setCurrentPhase(GamePhase.TITLE);
                  }}
                  onExit={() => {
                      soundManager.stopSequence();
                      soundManager.stopOpponentBand();
                      setCurrentPhase(GamePhase.TITLE);
                  }}
                  isArcade={true}
                  battleType={arcadeBattleType || 'STAND_BATTLE'}
                  opponentName={arcadeOpponent || 'RIVAL STATE'}
                  playerUniform={gameState.uniforms.find(u => u.id === gameState.currentUniformId) || gameState.uniforms[0]}
                  dmUniform={gameState.uniforms.find(u => u.id === gameState.dmUniformId) || gameState.uniforms[0]}
                  majoretteUniform={gameState.uniforms.find(u => u.id === gameState.majoretteUniformId)}
                  guardUniform={gameState.uniforms.find(u => u.id === gameState.guardUniformId)}
                  identity={gameState.identity}
                  members={gameState.members.length > 0 ? gameState.members : undefined}
                  gameState={gameState}
                  setGameState={setGameState}
              />
          );

      case GamePhase.LOADING: 
          return <LoadingScreen onComplete={() => setCurrentPhase(homePhase)} />;

      default: return isCareerMode ? <CareerHub gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onStartEvent={handleEventStart} updateCareerState={(u)=>setGameState(p=>({...p, career: {...p.career!, ...u}}))} setGameState={setGameState} /> : <Dashboard gameState={gameState} setPhase={(p) => setCurrentPhase(p as GamePhase)} onUpdateName={(n)=>setGameState(p=>({...p, bandName: n}))} onStartEvent={handleEventStart} setGameState={setGameState} />;
    }
  };

  const isPhoneHidden = () => {
      const hiddenPhases: (GamePhase | string)[] = [
          GamePhase.TITLE,
          GamePhase.COMMUNITY_HUB,
          GamePhase.BOARD_MEETING,
          GamePhase.CUSTOMIZATION,
          'SETUP_AVATAR',
          GamePhase.WALK_IN,
          GamePhase.CAREER_SETUP,
          GamePhase.LOADING,
          GamePhase.CREDITS,
          GamePhase.TUTORIAL,
          GamePhase.BAND_OFFICE,
          GamePhase.STAND_BATTLE,
          GamePhase.MASS_BAND,
          GamePhase.ONLINE_LEAGUE
      ];
      return hiddenPhases.includes(currentPhase);
  };

  const toggleFullscreen = () => {
      const docElm = document.documentElement as any;
      const doc = document as any;
      
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isIOS && !('standalone' in window.navigator && (window.navigator as any).standalone)) {
          showToast("Fullscreen on iPhone/iPad", "Tap Safari's Share icon and choose 'Add to Home Screen'.", "info");
          return;
      }

      if (!document.fullscreenElement && !doc.webkitFullscreenElement && !doc.msFullscreenElement) {
          if (docElm.requestFullscreen && typeof docElm.requestFullscreen === 'function') {
              docElm.requestFullscreen().catch((err: any) => {
                  console.error(`Error attempting to enable fullscreen: ${err.message} (${err.name})`);
              });
          } else if (docElm.webkitRequestFullscreen && typeof docElm.webkitRequestFullscreen === 'function') {
              docElm.webkitRequestFullscreen();
          } else if (docElm.msRequestFullscreen && typeof docElm.msRequestFullscreen === 'function') {
              docElm.msRequestFullscreen();
          } else {
              showToast("Fullscreen Unavailable", "Fullscreen mode is not supported inside this embedded viewer.", "warn");
          }
      } else {
          if (doc.exitFullscreen) {
              doc.exitFullscreen();
          } else if (doc.webkitExitFullscreen) {
              doc.webkitExitFullscreen();
          } else if (doc.msExitFullscreen) {
              doc.msExitFullscreen();
          }
      }
  };

  const handleSetDeviceMode = (mode: 'PC' | 'MOBILE' | 'TABLET') => {
      setGameState(prev => ({
          ...prev,
          settings: {
              ...prev.settings,
              inputMode: mode,
              deviceMode: mode
          }
      }));
  };

  return (
    <GameScaler 
        gameState={gameState}
        activeTheme={activeUiTheme}
        showControls={bootStage === 'ready'}
        onSetDeviceMode={handleSetDeviceMode}
        onSetUiScale={(newScale) => setGameState(p => ({ ...p, settings: { ...p.settings, uiScale: newScale } }))}
    >
       <div
           className={`w-full h-full overflow-hidden select-none relative ${gameState.settings.retroMode ? 'retro-active' : ''}`}
           style={{ backgroundColor: 'var(--ui-bg)', color: 'var(--ui-text)' }}
       >
          <LagDetector 
              onEnableRetroMode={() => setGameState(p => ({...p, settings: {...p.settings, retroMode: true}}))} 
              isRetroMode={gameState.settings.retroMode} 
          />
          
          {/* Fullscreen Toggle */}
          {bootStage === 'ready' && (
              <button 
                  onClick={toggleFullscreen}
                  className="absolute top-2.5 sm:top-4 left-2.5 sm:left-20 z-[999] bg-gray-800/80 hover:bg-gray-700 text-white p-1.5 sm:p-2 rounded shadow-lg border border-gray-600 transition-colors flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 text-sm sm:text-base"
                  title="Toggle Fullscreen"
              >
                  ⛶
              </button>
          )}

          {/* Notification System */}
          <div className="absolute top-3 right-3 z-[999] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-1.5rem)]">
              {appToast && (
                  <div className={`pointer-events-auto border-l-4 p-2.5 sm:p-3 shadow-2xl flex items-start justify-between gap-2 sm:gap-3 w-[min(18rem,calc(100vw-1.5rem))] bg-gray-950/95 backdrop-blur-md ${
                      appToast.tone === 'success' ? 'border-emerald-400' : appToast.tone === 'warn' ? 'border-red-500' : 'border-cyan-400'
                  }`}>
                      <div className="min-w-0">
                          <div className={`text-[10px] font-black uppercase tracking-wider ${
                              appToast.tone === 'success' ? 'text-emerald-400' : appToast.tone === 'warn' ? 'text-red-400' : 'text-cyan-400'
                          }`}>
                              {appToast.title}
                          </div>
                          {appToast.subtitle && (
                              <div className="text-xs text-gray-200 mt-0.5 leading-snug">{appToast.subtitle}</div>
                          )}
                      </div>
                      <button onClick={() => setAppToast(null)} className="text-gray-400 hover:text-white text-xs font-bold cursor-pointer">✕</button>
                  </div>
              )}
              {notifications.map(n => (
                  <div key={n.id} className="bg-gray-900 border-l-4 border-yellow-500 p-2.5 sm:p-3 shadow-lg animate-bounce-in flex items-center gap-2.5 sm:gap-3 w-[min(16rem,calc(100vw-1.5rem))]">
                      <div className="text-2xl">{n.icon}</div>
                      <div>
                          <div className="text-[10px] text-gray-400 font-bold uppercase">Achievement</div>
                          <div className="font-bold text-sm text-yellow-400">{n.title}</div>
                      </div>
                  </div>
              ))}
          </div>

          {/* Rival Reveal Modal */}
          {showRivalReveal && (
              <div className="absolute inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-8 animate-fade-in">
                  <h2 className="text-4xl font-black text-red-600 mb-2 italic">RIVALRY ESTABLISHED</h2>
                  <div className="w-full max-w-lg bg-gray-900 border-4 border-red-600 p-8 text-center shadow-[0_0_50px_rgba(220,38,38,0.5)]">
                      <div className="text-6xl mb-4">🆚</div>
                      <h3 className="text-2xl font-bold text-white mb-1">{gameState.rivalIdentity?.schoolName}</h3>
                      <p className="text-gray-400 text-sm mb-6">Directed by {gameState.rivalDirector}</p>
                      <div className="text-sm text-gray-300 italic mb-8">
                          "You think you can handle this conference? Cute. Stay out of our way."
                      </div>
                      <button onClick={closeRivalReveal} className="bg-red-600 text-white font-bold py-3 px-8 text-xl hover:bg-red-500 w-full uppercase">
                          BRING IT ON
                      </button>
                  </div>
              </div>
          )}

          {/* Boot Sequence & Active Phase Screen */}
          {bootStage === 'loading' ? (
              <LoadingScreen mode="pregame" onComplete={() => setBootStage('splash')} />
          ) : bootStage === 'splash' ? (
              <SizzlBrickSplash onComplete={() => setBootStage('ready')} />
          ) : (
              <div key={phaseRenderKey} className="w-full h-full relative">
                  <ErrorBoundary
                      onRetry={() => {
                          resetFailedLazyComponents();
                          setPhaseRenderKey((k) => k + 1);
                      }}
                  >
                      <Suspense fallback={
                          <div className="w-full h-full bg-slate-950 flex flex-col items-center justify-center gap-3 text-amber-400 font-mono">
                              <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
                              <span className="text-xs tracking-widest uppercase">Loading stage...</span>
                          </div>
                      }>
                          {renderPhase()}
                      </Suspense>
                  </ErrorBoundary>
              </div>
          )}
          
          {bootStage === 'ready' && !isPhoneHidden() && (
              <PhoneUI 
                   gameState={gameState} 
                   setPhase={(p) => setCurrentPhase(p as GamePhase)} 
                   onTransaction={(t)=>setGameState(p=>({...p, funds: p.funds + (t.type==='INCOME'?t.amount:-t.amount), transactions: [...p.transactions, t]}))} 
                   onStartEvent={handleEventStart}
                   onUpdateSettings={(s) => setGameState(p => ({...p, phoneSettings: s}))}
                   onUpdateGameSettings={(s) => setGameState(p => ({...p, settings: s}))}
                   onMessageAction={handleMessageAction}
                   onSendMessage={handleSendMessage}
                   setGameState={setGameState}
              />
          )}
           {/* CREATOR MODE UI */}
           {gameState.isCreatorMode && (
               <>
                   <button 
                       onClick={() => setShowCreatorMenu(true)}
                       className="absolute top-2.5 sm:top-4 left-12 sm:left-32 z-[999] bg-purple-600 hover:bg-purple-500 text-white w-8 h-8 sm:w-10 sm:h-10 rounded-lg shadow-lg border-2 border-white animate-pulse text-xs sm:text-sm font-bold flex items-center justify-center"
                       title="Open Creator Menu"
                   >
                       🛠️
                   </button>
                   
                   {showCreatorMenu && (
                       <ErrorBoundary compact onRetry={() => { resetFailedLazyComponents(); setPhaseRenderKey((k) => k + 1); }}>
                           <Suspense fallback={null}>
                               <CreatorMenu 
                                   gameState={gameState} 
                                   setGameState={setGameState} 
                                   onClose={() => setShowCreatorMenu(false)}
                               />
                           </Suspense>
                       </ErrorBoundary>
                   )}
               </>
           )}

           {/* GLOBAL UI THEME BOUTIQUE & CUSTOMIZER MODAL */}
           {showThemeStudio && (
               <ErrorBoundary compact onRetry={() => { resetFailedLazyComponents(); setPhaseRenderKey((k) => k + 1); }}>
                   <Suspense fallback={null}>
                       <ThemeStudioModal
                           isOpen={showThemeStudio}
                           initialTab={themeStudioTab}
                           gameState={gameState}
                           setGameState={setGameState}
                           onClose={() => { setShowThemeStudio(false); setPreviewUiTheme(null); }}
                           onPreviewTheme={setPreviewUiTheme}
                       />
                   </Suspense>
               </ErrorBoundary>
           )}

           {/* MINI YARD FM RADIO BAR (Hidden during boot intro & active Rhythm/Battle/GameDay stages) */}
           <MiniRadioBar
               isOpen={
                   bootStage === 'ready' &&
                   currentPhase !== GamePhase.GAME_DAY &&
                   currentPhase !== GamePhase.STAND_BATTLE &&
                   currentPhase !== GamePhase.PRACTICE &&
                   currentPhase !== GamePhase.VIDEO_APP &&
                   currentPhase !== GamePhase.MASS_BAND
               }
               isPlaying={radioPlaying}
               stationId={activeStationId}
               currentTrack={radioTrack}
               latestHeadline={gameState.radioHistory?.[0]?.message || ''}
               onTogglePlay={toggleRadioPlayback}
               onNextTrack={() => stepRadioTrack(1)}
               onCycleStation={() => {
                   const idx = RADIO_STATIONS.findIndex(s => s.id === activeStationId);
                   switchRadioStation(RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length].id);
               }}
               onOpenStudio={() => setShowRadioModal(true)}
               collapsed={radioCollapsed}
               onToggleCollapse={() => setRadioCollapsed(c => !c)}
           />

           {/* YARD FM RADIO STUDIO CONSOLE MODAL */}
           {showRadioModal && (
               <ErrorBoundary compact onRetry={() => { resetFailedLazyComponents(); setPhaseRenderKey((k) => k + 1); }}>
                   <Suspense fallback={null}>
                       <BandRadioModal
                           isOpen={showRadioModal}
                           onClose={() => setShowRadioModal(false)}
                           gameState={gameState}
                           isPlaying={radioPlaying}
                           stationId={activeStationId}
                           currentTrack={radioTrack}
                           broadcastLog={gameState.radioHistory || []}
                           onSelectStation={switchRadioStation}
                           onTogglePlay={toggleRadioPlayback}
                           onPlayTrack={(track) => startRadioTrackPlayback(track, activeStationId)}
                           onNextTrack={() => stepRadioTrack(1)}
                           onPrevTrack={() => stepRadioTrack(-1)}
                           onSubmitDedication={(message, reqTrackId) => {
                               const queue = getTracksForStation(activeStationId, gameState.musicLibrary);
                               const picked = (reqTrackId && gameState.musicLibrary.find(t => t.id === reqTrackId))
                                   || radioTrack
                                   || queue[0]
                                   || gameState.musicLibrary[0];
                               if (picked) startRadioTrackPlayback(picked, activeStationId, message || 'Big love to the whole band!');
                           }}
                       />
                   </Suspense>
               </ErrorBoundary>
           )}

           {/* NATIONAL YARD POLL & BAND CREW NETWORK MODAL */}
           {showLeagueModal && (
               <ErrorBoundary compact onRetry={() => { resetFailedLazyComponents(); setPhaseRenderKey((k) => k + 1); }}>
                   <Suspense fallback={null}>
                       <NationalLeagueModal
                           isOpen={showLeagueModal}
                           onClose={() => setShowLeagueModal(false)}
                           gameState={gameState}
                           setGameState={setGameState}
                       />
                   </Suspense>
               </ErrorBoundary>
           )}

           {/* ACCOMPLISHMENT SPOTLIGHT CELEBRATION MODAL */}
           {activeCelebration && (
               <ErrorBoundary compact onRetry={() => { resetFailedLazyComponents(); setPhaseRenderKey((k) => k + 1); }}>
                   <Suspense fallback={null}>
                       <AccomplishmentModal
                           celebration={activeCelebration}
                           bandName={gameState.bandName || gameState.identity?.bandName || gameState.identity?.schoolName || 'Our Band'}
                           onClose={() => setActiveCelebration(null)}
                           onOpenLeague={() => setShowLeagueModal(true)}
                           onTuneRadio={() => setShowRadioModal(true)}
                       />
                   </Suspense>
               </ErrorBoundary>
           )}
            {/* UNIFIED SIZZLBRICK ACCOUNT & CLOUD PASSPORT MODAL */}
            {showAccountModal && (
                <ProfileMenu onClose={() => setShowAccountModal(false)} />
            )}
       </div>
    </GameScaler>
  );
};
export default App;
