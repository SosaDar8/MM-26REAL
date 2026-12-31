import React, { useEffect, useMemo, useState } from 'react';
import { GameState, InstrumentType, MusicTrack } from '../types';
import { BandMemberVisual } from './BandMemberVisual';
import { Button } from './Button';
import { PracticeMode } from './PracticeMode';
import { RhythmGame, RhythmPerformanceStats } from './RhythmGame';
import { SizzlBrickAvatar } from './SizzlBrickAvatar';
import { SizzlBrickBadge } from './SizzlBrickBadge';
import {
  DEFAULT_UNIFORMS,
  INITIAL_TRACKS,
  SCHOOL_NOUNS,
  SCHOOL_PREFIXES,
  getRandomAppearance,
} from '../constants';
import {
  GameDayScoreBreakdown,
  LeagueRivalryPair,
  LeagueStandingRow,
  LeagueVisibility,
  MyBandCreatePayload,
  OnlineLeague,
  OnlineLeagueMatchup,
  OnlineLeagueTeam,
  UserLeagueMembership,
  calculateGameDayBattleScore,
  computeHalftimeSpotlight,
  computeLeagueRivalries,
  computeLeagueStandings,
  normalizeInviteCode,
  onlineLeagueService,
} from '../services/onlineLeagueEngine';
import {
  SizzlBrickAccountState,
  StudioFriendEdge,
  sizzlbrickAccount,
} from '../services/sizzlbrickAccount';
import { soundManager } from '../services/soundManager';
import {
  LeagueChatMessage,
  LeagueReaction,
  LeagueRecruit,
  LeagueRecruitBid,
  LeagueVote,
  SizzlBrickBlockEdge,
  onlineLeagueSocialService,
} from '../services/onlineLeagueSocial';
import {
  BandProfileModal,
  LockerChatPanel,
  RecruitingBattlesPanel,
  SeasonRewardsPanel,
  SpectateVotePanel,
} from './OnlineLeaguePhase3Panels';
import { ImportedSchoolPayload, SchoolImportModal } from './SchoolImportModal';

interface OnlineLeagueModeProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onBack: () => void;
}

interface WeeklyProspect {
  id: string;
  name: string;
  instrument: InstrumentType;
  ovrBonus: number;
  recruitScoreGain: number;
  hometown: string;
  pitch: string;
}

const PROSPECT_POOL: Array<{ name: string; inst: InstrumentType; hometown: string; pitch: string }> = [
  { name: 'Jaylen Vance', inst: InstrumentType.TRUMPET, hometown: 'Atlanta, GA', pitch: 'Screamer lead high-C range' },
  { name: 'Nia Sterling', inst: InstrumentType.SNARE, hometown: 'Jackson, MS', pitch: 'Clean double-strokes & stick control' },
  { name: 'Malik Brooks', inst: InstrumentType.TUBA, hometown: 'Baton Rouge, LA', pitch: 'Thunderous stadium low-end' },
  { name: 'Zara Jenkins', inst: InstrumentType.MAJORETTE, hometown: 'Tallahassee, FL', pitch: 'Precision high-energy field choreography' },
  { name: 'Devon Carter', inst: InstrumentType.TROMBONE, hometown: 'Houston, TX', pitch: 'Slide power on Fifth Quarter features' },
  { name: 'Kendall Price', inst: InstrumentType.TENOR_QUADS, hometown: 'Charlotte, NC', pitch: 'Explosive quad sweeps & visuals' },
];

const SHOW_THEMES = [
  'Golden Dynasty',
  'Southern Thunder',
  'Midnight Brass',
  'Heritage Celebration',
  'Stadium Takeover',
  'Fifth Quarter Crown',
];

const PRESET_COLORS = [
  { label: 'Crimson Gold', primary: '#b91c1c', secondary: '#fbbf24' },
  { label: 'Royal Electric', primary: '#1d4ed8', secondary: '#f8fafc' },
  { label: 'Violet Crown', primary: '#6d28d9', secondary: '#f59e0b' },
  { label: 'Emerald Blaze', primary: '#047857', secondary: '#fde047' },
  { label: 'Midnight Copper', primary: '#0f172a', secondary: '#ea580c' },
];

export const OnlineLeagueMode: React.FC<OnlineLeagueModeProps> = ({
  gameState,
  setGameState,
  onBack,
}) => {
  const [account, setAccount] = useState<SizzlBrickAccountState>(() => sizzlbrickAccount.getSnapshot());
  const [topView, setTopView] = useState<'DIRECTORY' | 'FRIENDS'>('DIRECTORY');
  const [dirTab, setDirTab] = useState<'MY_LEAGUES' | 'PUBLIC' | 'CREATE' | 'JOIN_CODE'>('MY_LEAGUES');

  // Directory state
  const [publicLeagues, setPublicLeagues] = useState<OnlineLeague[]>([]);
  const [myLeagues, setMyLeagues] = useState<UserLeagueMembership[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Friends & Rivals social graph state
  const [friends, setFriends] = useState<StudioFriendEdge[]>([]);
  const [friendHandleInput, setFriendHandleInput] = useState('');
  const [friendRelation, setFriendRelation] = useState<'FRIEND' | 'RIVAL'>('FRIEND');
  const [friendBusy, setFriendBusy] = useState(false);

  // League Band builder (Join / Create)
  const hasActiveDirectorBand = Boolean(
    gameState.bandName &&
      gameState.bandName !== 'My Band' &&
      gameState.identity?.schoolName
  );
  const [bandSource, setBandSource] = useState<'ACTIVE' | 'CUSTOM'>(hasActiveDirectorBand ? 'ACTIVE' : 'CUSTOM');
  const [customBandName, setCustomBandName] = useState(
    hasActiveDirectorBand ? gameState.bandName : 'Sonic Legion Marching Sound'
  );
  const [customSchoolName, setCustomSchoolName] = useState(
    hasActiveDirectorBand ? gameState.identity.schoolName : 'Magnolia State University'
  );
  const [customMascot, setCustomMascot] = useState(
    hasActiveDirectorBand ? gameState.identity.mascot : 'Tigers'
  );
  const [customStyle, setCustomStyle] = useState<'Show-Style' | 'Traditional/Military'>(
    gameState.style === 'Traditional/Military' ? 'Traditional/Military' : 'Show-Style'
  );
  const [customPrimaryColor, setCustomPrimaryColor] = useState(gameState.identity?.primaryColor || '#b91c1c');
  const [customSecondaryColor, setCustomSecondaryColor] = useState(gameState.identity?.secondaryColor || '#fbbf24');

  // Create League form
  const [createName, setCreateName] = useState('SizzlBrick Premier Conference');
  const [createVisibility, setCreateVisibility] = useState<LeagueVisibility>('PUBLIC');
  const [createWeeks, setCreateWeeks] = useState<number>(6);
  const [createMaxTeams, setCreateMaxTeams] = useState<number>(8);
  const [actionBusy, setActionBusy] = useState(false);

  // Join by Invite Code form
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [inviteLookup, setInviteLookup] = useState<{
    leagueId: string;
    leagueName: string;
    visibility: LeagueVisibility;
  } | null>(null);

  // Active League Workspace
  const [activeLeagueId, setActiveLeagueId] = useState<string | null>(null);
  const [leagueData, setLeagueData] = useState<{
    league: OnlineLeague;
    teams: OnlineLeagueTeam[];
    matchups: OnlineLeagueMatchup[];
  } | null>(null);
  const [leagueSubTab, setLeagueSubTab] = useState<'THIS_WEEK' | 'STANDINGS' | 'SCHEDULE' | 'SPECTATE' | 'RECRUITING' | 'CHAT' | 'REWARDS'>('THIS_WEEK');
  const [scheduleWeekFilter, setScheduleWeekFilter] = useState<number>(1);
  const [prepPanel, setPrepPanel] = useState<'NONE' | 'PRACTICE_GAME' | 'RECRUIT' | 'SHOW_DESIGN'>('NONE');

  // Phase 3 Live State & School Locker
  const [reactions, setReactions] = useState<LeagueReaction[]>([]);
  const [votes, setVotes] = useState<LeagueVote[]>([]);
  const [starRecruits, setStarRecruits] = useState<LeagueRecruit[]>([]);
  const [recruitBids, setRecruitBids] = useState<LeagueRecruitBid[]>([]);
  const [chatMessages, setChatMessages] = useState<LeagueChatMessage[]>([]);
  const [blockedEdges, setBlockedEdges] = useState<SizzlBrickBlockEdge[]>([]);
  const [profileTeam, setProfileTeam] = useState<OnlineLeagueTeam | null>(null);
  const [showSchoolLocker, setShowSchoolLocker] = useState(false);

  const blockedUidSet = useMemo(() => new Set(blockedEdges.map((b) => b.targetUid)), [blockedEdges]);

  const refreshBlocks = async () => {
    try {
      const list = await onlineLeagueSocialService.listBlockedUsers();
      setBlockedEdges(list);
    } catch {
      // ignore if guest
    }
  };

  useEffect(() => {
    if (!activeLeagueId) {
      setReactions([]);
      setVotes([]);
      setStarRecruits([]);
      setRecruitBids([]);
      setChatMessages([]);
      return;
    }
    const unsubRx = onlineLeagueSocialService.subscribeReactions(activeLeagueId, setReactions);
    const unsubVotes = onlineLeagueSocialService.subscribeVotes(activeLeagueId, setVotes);
    const unsubRecruits = onlineLeagueSocialService.subscribeRecruits(activeLeagueId, setStarRecruits);
    const unsubBids = onlineLeagueSocialService.subscribeRecruitBids(activeLeagueId, setRecruitBids);
    const unsubChat = onlineLeagueSocialService.subscribeChat(activeLeagueId, setChatMessages);
    void refreshBlocks();
    return () => {
      unsubRx();
      unsubVotes();
      unsubRecruits();
      unsubBids();
      unsubChat();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLeagueId, account.uid]);

  const handleApplyImportedSchool = (school: ImportedSchoolPayload) => {
    setBandSource('CUSTOM');
    setCustomSchoolName(school.schoolName);
    setCustomBandName(school.bandName || `${school.schoolName} Marching ${school.mascot}`);
    setCustomMascot(school.mascot);
    setCustomPrimaryColor(school.primaryColor);
    setCustomSecondaryColor(school.secondaryColor);
    setCustomStyle(school.schoolStyle === 'Traditional/Military' ? 'Traditional/Military' : 'Show-Style');
    setStatusNotice(`Imported "${school.schoolName}" from SizzlBrick School Locker!`);
  };

  // Show Designer Form
  const availableTracks = useMemo(() => {
    const lib = (gameState.musicLibrary || []).filter((t) => t.category !== 'CHANT');
    return lib.length > 0 ? lib : INITIAL_TRACKS.filter((t) => t.category !== 'CHANT');
  }, [gameState.musicLibrary]);

  const [showThemeInput, setShowThemeInput] = useState(SHOW_THEMES[0]);
  const [showSongIdInput, setShowSongIdInput] = useState<string>(() => availableTracks[0]?.id || 't1');
  const [showComplexityInput, setShowComplexityInput] = useState<number>(72);

  // Recruiting Weekly Choices
  const [signedWeekRecruit, setSignedWeekRecruit] = useState<string | null>(null);

  // Live Game Day Battle Mode
  const [liveBattle, setLiveBattle] = useState<{
    matchup: OnlineLeagueMatchup;
    myTeam: OnlineLeagueTeam;
    oppTeam: OnlineLeagueTeam;
    track: MusicTrack;
  } | null>(null);
  const [battleRecap, setBattleRecap] = useState<{
    breakdown: GameDayScoreBreakdown;
    accuracyPct: number;
    oppBandName: string;
    oppScore: number | null;
    resolved: boolean;
    won: boolean | null;
    songTitle: string;
  } | null>(null);
  const [honorClaimed, setHonorClaimed] = useState(false);

  const staticPreviewUniform = useMemo(
    () => ({
      ...DEFAULT_UNIFORMS[0],
      jacketColor: customPrimaryColor,
      pantsColor: customSecondaryColor,
      hatColor: customPrimaryColor,
      plumeColor: customSecondaryColor,
      accentColor: customSecondaryColor,
    }),
    [customPrimaryColor, customSecondaryColor]
  );

  const previewMembers = useMemo(
    () =>
      (gameState.members && gameState.members.length > 0
        ? gameState.members.slice(0, 4)
        : [
            { id: 'p1', name: 'Lead Brass', instrument: InstrumentType.TRUMPET, marchSkill: 78, playSkill: 80, appearance: getRandomAppearance() },
            { id: 'p2', name: 'Snare Cap', instrument: InstrumentType.SNARE, marchSkill: 78, playSkill: 82, appearance: getRandomAppearance() },
            { id: 'p3', name: 'Sousa Anchor', instrument: InstrumentType.TUBA, marchSkill: 75, playSkill: 79, appearance: getRandomAppearance() },
          ] as any),
    [gameState.members]
  );

  useEffect(() => {
    const unsub = sizzlbrickAccount.subscribe((snap) => {
      setAccount(snap);
    });
    return () => unsub();
  }, []);

  const refreshDirectory = async () => {
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const [pub, mine, social] = await Promise.all([
        onlineLeagueService.listPublicLeagues(),
        account.uid ? onlineLeagueService.listMyLeagues(account.uid) : Promise.resolve([]),
        account.uid ? sizzlbrickAccount.listFriendsAndRivals() : Promise.resolve([]),
      ]);
      setPublicLeagues(pub);
      setMyLeagues(mine);
      setFriends(social);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load Online Leagues.');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void refreshDirectory();
  }, [account.uid]);

  const openLeague = async (leagueId: string) => {
    setActionBusy(true);
    setErrorMsg(null);
    setBattleRecap(null);
    setPrepPanel('NONE');
    try {
      const data = await onlineLeagueService.loadLeagueWorkspace(leagueId);
      setLeagueData(data);
      setActiveLeagueId(leagueId);
      setScheduleWeekFilter(data.league.currentWeek || 1);
      const mine = data.teams.find((t) => t.teamId === account.uid);
      if (mine) {
        setShowThemeInput(mine.showTheme || SHOW_THEMES[0]);
        setShowComplexityInput(mine.showComplexity || 70);
        const matchSong = availableTracks.find((tr) => tr.title === mine.showSongTitle);
        if (matchSong) setShowSongIdInput(matchSong.id);
      }
      setHonorClaimed(false);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to open league.');
    } finally {
      setActionBusy(false);
    }
  };

  const buildMyBandPayload = (): MyBandCreatePayload => {
    if (bandSource === 'ACTIVE' && hasActiveDirectorBand) {
      const members = gameState.members || [];
      const avgSkill =
        members.length > 0
          ? Math.round(
              members.reduce((sum, m) => sum + ((m.playSkill || 72) + (m.marchSkill || 72)) / 2, 0) / members.length
            )
          : 75;
      return {
        bandName: gameState.bandName || 'My Band',
        schoolName: gameState.identity?.schoolName || 'State University',
        mascot: gameState.identity?.mascot || 'Tigers',
        style: gameState.style || 'Show-Style',
        primaryColor: gameState.identity?.primaryColor || '#b91c1c',
        secondaryColor: gameState.identity?.secondaryColor || '#fbbf24',
        ovrSkill: Math.max(58, Math.min(96, avgSkill)),
        rosterSize: Math.max(18, members.length || 32),
        username: account.username,
        displayName: account.displayName,
        photoURL: account.photoURL,
        showSongTitle: availableTracks[0]?.title || 'Wipe Me Down',
      };
    }

    return {
      bandName: customBandName.trim() || 'Sonic Legion Marching Sound',
      schoolName: customSchoolName.trim() || 'Magnolia State University',
      mascot: customMascot.trim() || 'Tigers',
      style: customStyle,
      primaryColor: customPrimaryColor,
      secondaryColor: customSecondaryColor,
      ovrSkill: 74,
      rosterSize: 34,
      username: account.username,
      displayName: account.displayName,
      photoURL: account.photoURL,
      showSongTitle: availableTracks[0]?.title || 'Wipe Me Down',
    };
  };

  const handleRandomizeFreshBand = () => {
    const p = SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)];
    const n = SCHOOL_NOUNS[Math.floor(Math.random() * SCHOOL_NOUNS.length)];
    const mascot = ['Tigers', 'Panthers', 'Hornets', 'Hurricanes', 'Sound', 'Eagles'][Math.floor(Math.random() * 6)];
    const palette = PRESET_COLORS[Math.floor(Math.random() * PRESET_COLORS.length)];
    setCustomSchoolName(`${p} ${n}`);
    setCustomBandName(`${p} Marching ${mascot}`);
    setCustomMascot(mascot);
    setCustomPrimaryColor(palette.primary);
    setCustomSecondaryColor(palette.secondary);
  };

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const { league, inviteCode } = await onlineLeagueService.createLeague({
        name: createName,
        visibility: createVisibility,
        totalWeeks: createWeeks,
        maxTeams: createMaxTeams,
        myBand: buildMyBandPayload(),
      });
      setStatusNotice(`League "${league.name}" created! Invite Code: ${inviteCode}`);
      await refreshDirectory();
      await openLeague(league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not create league.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleJoinPublicLeague = async (league: OnlineLeague) => {
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await onlineLeagueService.joinLeague({
        leagueId: league.leagueId,
        inviteCode: league.inviteCode,
        myBand: buildMyBandPayload(),
      });
      setStatusNotice(`Joined ${league.name}!`);
      await refreshDirectory();
      await openLeague(league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not join league.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLookupInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    setErrorMsg(null);
    setInviteLookup(null);
    try {
      const res = await onlineLeagueService.lookupInviteCode(inviteCodeInput);
      if (!res) {
        setErrorMsg(`No league found with invite code "${normalizeInviteCode(inviteCodeInput)}".`);
      } else {
        setInviteLookup(res);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invite lookup failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleJoinViaInvite = async () => {
    if (!inviteLookup) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await onlineLeagueService.joinLeague({
        leagueId: inviteLookup.leagueId,
        inviteCode: normalizeInviteCode(inviteCodeInput),
        myBand: buildMyBandPayload(),
      });
      setInviteLookup(null);
      setInviteCodeInput('');
      await refreshDirectory();
      await openLeague(inviteLookup.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not join private league.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddFriendOrRival = async (e: React.FormEvent) => {
    e.preventDefault();
    setFriendBusy(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const edge = await sizzlbrickAccount.addFriendOrRival(friendHandleInput, friendRelation);
      setFriendHandleInput('');
      setFriends((prev) => [edge, ...prev.filter((x) => x.targetUid !== edge.targetUid)]);
      setStatusNotice(`Added @${edge.targetUsername} as ${edge.relation === 'FRIEND' ? 'Studio Friend' : 'Rival'}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not find player handle.');
    } finally {
      setFriendBusy(false);
    }
  };

  const handleRemoveFriend = async (targetUid: string) => {
    await sizzlbrickAccount.removeFriendOrRival(targetUid);
    setFriends((prev) => prev.filter((x) => x.targetUid !== targetUid));
  };

  // Derived active league stats
  const myTeam = useMemo(() => {
    if (!leagueData || !account.uid) return null;
    return leagueData.teams.find((t) => t.teamId === account.uid) || null;
  }, [leagueData, account.uid]);

  const isCommissioner = Boolean(
    leagueData && account.uid && leagueData.league.commissionerUid === account.uid
  );

  const standings: LeagueStandingRow[] = useMemo(() => {
    if (!leagueData) return [];
    return computeLeagueStandings(leagueData.teams, leagueData.matchups);
  }, [leagueData]);

  const rivalries: LeagueRivalryPair[] = useMemo(() => {
    if (!leagueData) return [];
    return computeLeagueRivalries(leagueData.teams, leagueData.matchups);
  }, [leagueData]);

  const spotlightText = useMemo(() => {
    if (!leagueData) return '';
    return leagueData.league.spotlightSummary || computeHalftimeSpotlight(leagueData.teams, leagueData.matchups);
  }, [leagueData]);

  const myCurrentMatchup = useMemo(() => {
    if (!leagueData || !myTeam) return null;
    return (
      leagueData.matchups.find(
        (m) =>
          m.week === leagueData.league.currentWeek &&
          (m.homeTeamId === myTeam.teamId || m.awayTeamId === myTeam.teamId)
      ) || null
    );
  }, [leagueData, myTeam]);

  const myOpponentTeam = useMemo(() => {
    if (!leagueData || !myTeam || !myCurrentMatchup) return null;
    const oppId =
      myCurrentMatchup.homeTeamId === myTeam.teamId ? myCurrentMatchup.awayTeamId : myCurrentMatchup.homeTeamId;
    return leagueData.teams.find((t) => t.teamId === oppId) || null;
  }, [leagueData, myTeam, myCurrentMatchup]);

  const weeklyProspects: WeeklyProspect[] = useMemo(() => {
    const wk = leagueData?.league.currentWeek || 1;
    return [0, 1, 2].map((offset) => {
      const p = PROSPECT_POOL[(wk * 2 + offset) % PROSPECT_POOL.length];
      return {
        id: `prospect_w${wk}_${offset}`,
        name: p.name,
        instrument: p.inst,
        ovrBonus: offset === 0 ? 2 : offset === 1 ? 1 : 3,
        recruitScoreGain: offset === 0 ? 18 : offset === 1 ? 14 : 22,
        hometown: p.hometown,
        pitch: p.pitch,
      };
    });
  }, [leagueData?.league.currentWeek]);

  // Actions inside Active League
  const handleStartSeason = async (fillWithCpu: boolean) => {
    if (!leagueData) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await onlineLeagueService.startSeason({
        league: leagueData.league,
        teams: leagueData.teams,
        fillWithCpu,
      });
      await openLeague(leagueData.league.leagueId);
      setStatusNotice('Week 1 kickoff! Complete Practice, Recruit, and Show Design before Game Day.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to start season.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleQuickPractice = async () => {
    if (!leagueData || !myTeam) return;
    setActionBusy(true);
    try {
      const nextPractice = Math.min(100, myTeam.prepPracticeScore + 16);
      const nextOvr = Math.min(99, myTeam.ovrSkill + 1);
      await onlineLeagueService.updateWeeklyPrep({
        leagueId: leagueData.league.leagueId,
        teamId: myTeam.teamId,
        patch: {
          prepPracticeScore: nextPractice,
          ovrSkill: nextOvr,
          lastWeekPrepDone: leagueData.league.currentWeek,
        },
      });
      setStatusNotice(`Sectional Practice complete! Practice Rating ${nextPractice}/100 · Band OVR ${nextOvr}`);
      await openLeague(leagueData.league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save practice.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLivePracticeComplete = async (
    skillGain: number,
    _energyCost: number,
    specificBonuses: { percussion: number; guard: number; brass: number }
  ) => {
    if (!leagueData || !myTeam) {
      setPrepPanel('NONE');
      return;
    }
    const bonusAvg = Math.round((specificBonuses.percussion + specificBonuses.guard + specificBonuses.brass) / 3);
    const totalGain = Math.max(12, skillGain * 8 + bonusAvg * 6);
    const nextPractice = Math.min(100, myTeam.prepPracticeScore + totalGain);
    const nextOvr = Math.min(99, myTeam.ovrSkill + (skillGain >= 2 ? 2 : 1));
    await onlineLeagueService.updateWeeklyPrep({
      leagueId: leagueData.league.leagueId,
      teamId: myTeam.teamId,
      patch: {
        prepPracticeScore: nextPractice,
        ovrSkill: nextOvr,
        lastWeekPrepDone: leagueData.league.currentWeek,
      },
    });
    setPrepPanel('NONE');
    setStatusNotice(`Live Rehearsal logged! Practice Prep boosted to ${nextPractice}/100.`);
    await openLeague(leagueData.league.leagueId);
  };

  const handleSignRecruit = async (prospect: WeeklyProspect) => {
    if (!leagueData || !myTeam) return;
    setActionBusy(true);
    try {
      const nextRecruit = Math.min(100, myTeam.prepRecruitScore + prospect.recruitScoreGain);
      const nextOvr = Math.min(99, myTeam.ovrSkill + prospect.ovrBonus);
      const nextSize = Math.min(200, myTeam.rosterSize + 1);
      await onlineLeagueService.updateWeeklyPrep({
        leagueId: leagueData.league.leagueId,
        teamId: myTeam.teamId,
        patch: {
          prepRecruitScore: nextRecruit,
          ovrSkill: nextOvr,
          rosterSize: nextSize,
          lastWeekPrepDone: leagueData.league.currentWeek,
        },
      });
      setSignedWeekRecruit(prospect.name);
      setPrepPanel('NONE');
      setStatusNotice(`Signed ${prospect.name} (${prospect.instrument})! Roster now ${nextSize} · OVR ${nextOvr}`);
      await openLeague(leagueData.league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to sign recruit.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveShowDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leagueData || !myTeam) return;
    setActionBusy(true);
    try {
      const chosenTrack = availableTracks.find((t) => t.id === showSongIdInput) || availableTracks[0];
      const complexityGain = Math.round(showComplexityInput * 0.25);
      const nextShowScore = Math.min(100, Math.max(myTeam.prepShowScore, 52) + complexityGain);
      await onlineLeagueService.updateWeeklyPrep({
        leagueId: leagueData.league.leagueId,
        teamId: myTeam.teamId,
        patch: {
          showTheme: showThemeInput.trim().slice(0, 80) || 'Golden Dynasty',
          showSongTitle: (chosenTrack?.title || 'Wipe Me Down').slice(0, 80),
          showComplexity: Math.max(10, Math.min(100, showComplexityInput)),
          prepShowScore: nextShowScore,
          lastWeekPrepDone: leagueData.league.currentWeek,
        },
      });
      setPrepPanel('NONE');
      setStatusNotice(`Show Design locked in: "${showThemeInput}" featuring "${chosenTrack?.title || 'Show Tune'}"!`);
      await openLeague(leagueData.league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save show design.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleTagRival = async (targetTeam: OnlineLeagueTeam) => {
    if (!leagueData || !myTeam || targetTeam.teamId === myTeam.teamId) return;
    setActionBusy(true);
    try {
      await onlineLeagueService.updateWeeklyPrep({
        leagueId: leagueData.league.leagueId,
        teamId: myTeam.teamId,
        patch: { rivalTeamId: targetTeam.teamId },
      });
      setStatusNotice(`Declared ${targetTeam.bandName} as your League Rival (+2.5 Rivalry Bonus on Game Day!).`);
      await openLeague(leagueData.league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update rival.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleLaunchGameDayBattle = () => {
    if (!leagueData || !myTeam || !myOpponentTeam || !myCurrentMatchup) return;
    const chosenTrack =
      availableTracks.find((t) => t.title === myTeam.showSongTitle) ||
      availableTracks[0] ||
      INITIAL_TRACKS[0];
    soundManager.playSuccess();
    setBattleRecap(null);
    setLiveBattle({
      matchup: myCurrentMatchup,
      myTeam,
      oppTeam: myOpponentTeam,
      track: chosenTrack,
    });
  };

  const handleRhythmBattleComplete = async (
    score: number,
    crowdEnergy: number,
    accuracy = 82,
    playedTrack?: MusicTrack,
    _stats?: RhythmPerformanceStats
  ) => {
    if (!liveBattle || !leagueData) return;
    const { matchup, myTeam: mine, oppTeam: opp, track } = liveBattle;
    setLiveBattle(null);
    setActionBusy(true);
    setErrorMsg(null);

    try {
      const accPct = accuracy <= 1 ? Math.round(accuracy * 100) : Math.round(accuracy);
      const isRivalry =
        matchup.rivalryBoost || mine.rivalTeamId === opp.teamId || opp.rivalTeamId === mine.teamId;

      const breakdown = calculateGameDayBattleScore({
        ovrSkill: mine.ovrSkill,
        prepPracticeScore: mine.prepPracticeScore,
        prepRecruitScore: mine.prepRecruitScore,
        prepShowScore: mine.prepShowScore,
        rhythmRawScore: score,
        accuracyPct: accPct,
        crowdEnergy,
        isRivalry,
      });

      const songTitle = playedTrack?.title || track.title;
      const result = await onlineLeagueService.submitMatchupPerformance({
        league: leagueData.league,
        matchup,
        myTeam: mine,
        oppTeam: opp,
        breakdown,
        accuracyPct: accPct,
        songTitle,
      });

      setBattleRecap({
        breakdown,
        accuracyPct: accPct,
        oppBandName: opp.bandName,
        oppScore: result.oppFinalScore,
        resolved: result.resolved,
        won: result.resolved && result.oppFinalScore !== null ? breakdown.totalScore >= result.oppFinalScore : null,
        songTitle,
      });

      await openLeague(leagueData.league.leagueId);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit Game Day Battle score.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdvanceWeek = async () => {
    if (!leagueData) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const { cpuSimulatedCount, nextStatus } = await onlineLeagueService.advanceWeekWithCpuFallback({
        league: leagueData.league,
        teams: leagueData.teams,
        matchups: leagueData.matchups,
      });
      setSignedWeekRecruit(null);
      await openLeague(leagueData.league.leagueId);
      setStatusNotice(
        nextStatus === 'COMPLETED'
          ? 'Championship Finale complete! Season champion crowned.'
          : nextStatus === 'CHAMPIONSHIP'
            ? `Championship Bowl set!${cpuSimulatedCount > 0 ? ` (${cpuSimulatedCount} missed bands CPU-simulated)` : ''}`
            : `Advanced to next week!${cpuSimulatedCount > 0 ? ` (${cpuSimulatedCount} missed band performances CPU-simulated)` : ''}`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to advance week.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleClaimPassportHonor = async () => {
    if (!leagueData || !myTeam) return;
    const isChamp = leagueData.league.championUid === account.uid || leagueData.league.championBandName === myTeam.bandName;
    const title = isChamp
      ? `${leagueData.league.name} Champion (${myTeam.bandName})`
      : `${leagueData.league.name} Finalist (${myTeam.bandName})`;
    await sizzlbrickAccount.awardLeagueHonor({
      honorTitle: title,
      isChampionship: isChamp,
    });
    setHonorClaimed(true);
    setStatusNotice(`Trophy saved to your SizzlBrick Account Passport: ${title}`);
  };

  // Full-screen Gameplay Overlays (Live Practice OR Live Game Day Rhythm Battle)
  if (prepPanel === 'PRACTICE_GAME') {
    return (
      <PracticeMode
        gameState={gameState}
        onBack={() => setPrepPanel('NONE')}
        onComplete={(skillGain, energyCost, specificBonuses) => {
          void handleLivePracticeComplete(skillGain, energyCost, specificBonuses);
        }}
      />
    );
  }

  if (liveBattle) {
    const teamUniform = {
      ...DEFAULT_UNIFORMS[0],
      jacketColor: liveBattle.myTeam.primaryColor || '#b91c1c',
      pantsColor: liveBattle.myTeam.secondaryColor || '#fbbf24',
      hatColor: liveBattle.myTeam.primaryColor || '#b91c1c',
      plumeColor: liveBattle.myTeam.secondaryColor || '#fbbf24',
      accentColor: liveBattle.myTeam.secondaryColor || '#fbbf24',
    };
    return (
      <div className="w-full h-full relative bg-black">
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[120] bg-slate-950/90 border border-amber-400/60 px-4 py-1.5 rounded-lg flex items-center gap-4 text-xs text-white shadow-lg">
          <span className="font-bold text-amber-300">
            Week {liveBattle.matchup.week}{liveBattle.matchup.isChampionship ? ' Championship' : ''}
          </span>
          <span className="text-slate-400">·</span>
          <span>{liveBattle.myTeam.bandName} vs {liveBattle.oppTeam.bandName}</span>
          <button
            type="button"
            onClick={() => setLiveBattle(null)}
            className="ml-2 px-2 py-0.5 text-[11px] bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded cursor-pointer"
          >
            Forfeit / Back
          </button>
        </div>
        <RhythmGame
          onComplete={handleRhythmBattleComplete}
          difficulty={gameState.settings?.difficulty === 'HARD' ? 'hard' : 'medium'}
          uniform={teamUniform}
          dmUniform={gameState.uniforms?.[1]}
          majoretteUniform={gameState.uniforms?.[2]}
          guardUniform={gameState.uniforms?.[3]}
          members={gameState.members}
          isHalftime={true}
          activeDrill={gameState.drills?.[0]}
          environment="STADIUM"
          inputMode={gameState.settings?.deviceMode || gameState.settings?.inputMode || 'PC'}
          instrumentDesigns={gameState.instrumentDesigns}
          logoGrid={gameState.identity?.schoolLogo}
          logoText={gameState.identity?.schoolLogoText}
          musicLibrary={gameState.musicLibrary}
          forceTrack={liveBattle.track}
          skill={liveBattle.myTeam.ovrSkill}
          gameState={gameState}
          director={gameState.director}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 flex flex-col overflow-hidden select-none">
      {/* Clean 3-Zone Top Bar */}
      <header className="flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            onClick={() => {
              if (activeLeagueId) {
                setActiveLeagueId(null);
                setLeagueData(null);
              } else {
                onBack();
              }
            }}
            variant="secondary"
            className="text-xs px-3 py-1.5 whitespace-nowrap shrink-0"
          >
            {activeLeagueId ? '← Directory' : '← Main Menu'}
          </Button>
          <span className="text-base sm:text-xl font-black tracking-tight text-white whitespace-nowrap shrink-0">
            Online League
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setActiveLeagueId(null);
              setLeagueData(null);
              setTopView('DIRECTORY');
            }}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
              !activeLeagueId && topView === 'DIRECTORY'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Leagues
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveLeagueId(null);
              setLeagueData(null);
              setTopView('FRIENDS');
            }}
            className={`whitespace-nowrap shrink-0 cursor-pointer pb-0.5 transition-colors ${
              !activeLeagueId && topView === 'FRIENDS'
                ? 'text-amber-300 border-b-2 border-amber-400'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Friends & Rivals ({friends.length})
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <SizzlBrickBadge compact onClick={() => window.dispatchEvent(new CustomEvent('mf-open-account'))} />
        </div>
      </header>

      {/* Main Scrollable Viewport */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Status / Error Feedback */}
          {errorMsg && (
            <div className="bg-red-950/70 border border-red-500/70 text-red-100 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-xs text-red-300 hover:text-white ml-4 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}
          {statusNotice && (
            <div className="bg-emerald-950/70 border border-emerald-500/60 text-emerald-100 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-xs text-emerald-300 hover:text-white ml-4 cursor-pointer"
              >
                Close
              </button>
            </div>
          )}

          {/* Guest Auth Prompt Banner (if local Guest without Firebase Auth session yet) */}
          {!account.uid && (
            <div className="bg-slate-900 border border-amber-500/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-amber-300 text-sm">Sign In or Start a Cloud Guest Session to Play Online</h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  You can browse Public Leagues as a guest, or sign in / upgrade your SizzlBrick Account to join seasons and save trophies.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  onClick={() => void sizzlbrickAccount.startAnonymousCloudGuest()}
                  variant="secondary"
                  className="text-xs px-3 py-2 whitespace-nowrap"
                >
                  Quick Cloud Guest
                </Button>
                <Button
                  onClick={() => window.dispatchEvent(new CustomEvent('mf-open-account'))}
                  className="text-xs px-3 py-2 whitespace-nowrap"
                >
                  SizzlBrick Sign In
                </Button>
              </div>
            </div>
          )}

          {/* ==================== VIEW A: ACTIVE LEAGUE WORKSPACE ==================== */}
          {activeLeagueId && leagueData ? (
            <div className="space-y-5">
              {/* League Summary Header */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                    <span>{leagueData.league.visibility === 'PUBLIC' ? 'Public League' : 'Private League'}</span>
                    <span>·</span>
                    <span>
                      {leagueData.league.status === 'RECRUITING'
                        ? 'Recruiting'
                        : leagueData.league.status === 'COMPLETED'
                          ? 'Season Complete'
                          : leagueData.league.status === 'CHAMPIONSHIP'
                            ? 'Championship Bowl'
                            : `Week ${leagueData.league.currentWeek} of ${leagueData.league.totalWeeks}`}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {leagueData.teams.length}/{leagueData.league.maxTeams} Bands
                    </span>
                    <span>·</span>
                    <span className="font-mono text-amber-300">Code: {leagueData.league.inviteCode}</span>
                  </div>
                  <h2 className="text-2xl font-black text-white">{leagueData.league.name}</h2>
                  <p className="text-xs text-amber-300/90">{spotlightText}</p>
                  {leagueData.league.rivalryHeadline && (
                    <p className="text-xs text-slate-300">{leagueData.league.rivalryHeadline}</p>
                  )}
                </div>

                {/* Commissioner & Refresh Controls */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Button
                    onClick={() => void openLeague(leagueData.league.leagueId)}
                    variant="secondary"
                    disabled={actionBusy}
                    className="text-xs px-3 py-2"
                  >
                    Refresh
                  </Button>

                  {leagueData.league.commissionerUid === account.uid &&
                    leagueData.league.status === 'RECRUITING' && (
                      <>
                        <Button
                          onClick={() => void handleStartSeason(true)}
                          disabled={actionBusy}
                          className="text-xs px-3 py-2 bg-emerald-600 hover:bg-emerald-500 border-emerald-400"
                        >
                          Start Week 1 (Fill CPU)
                        </Button>
                        {leagueData.teams.length >= 2 && (
                          <Button
                            onClick={() => void handleStartSeason(false)}
                            disabled={actionBusy}
                            variant="secondary"
                            className="text-xs px-3 py-2"
                          >
                            Start With Joined Bands
                          </Button>
                        )}
                      </>
                    )}

                  {leagueData.league.commissionerUid === account.uid &&
                    (leagueData.league.status === 'ACTIVE' || leagueData.league.status === 'CHAMPIONSHIP') && (
                      <Button
                        onClick={() => void handleAdvanceWeek()}
                        disabled={actionBusy}
                        className="text-xs px-3 py-2 bg-amber-600 hover:bg-amber-500 border-amber-400 text-black font-bold"
                      >
                        {leagueData.league.currentWeek > leagueData.league.totalWeeks
                          ? 'Crown Season Champion'
                          : leagueData.league.currentWeek === leagueData.league.totalWeeks
                            ? 'Advance to Championship Bowl'
                            : `Advance to Week ${leagueData.league.currentWeek + 1} (CPU-Sim Missed)`}
                      </Button>
                    )}
                </div>
              </div>

              {/* Championship Celebration Banner */}
              {leagueData.league.status === 'COMPLETED' && (
                <div className="bg-gradient-to-r from-amber-950/90 via-slate-900 to-amber-950/90 border border-amber-400 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-amber-400">League Championship Trophy</div>
                    <h3 className="text-2xl font-black text-white mt-0.5">
                      {leagueData.league.championBandName} — Season Champion
                    </h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Sync your season finish directly to your cross-game SizzlBrick Account Passport!
                    </p>
                  </div>
                  {myTeam && !honorClaimed && (
                    <Button
                      onClick={() => void handleClaimPassportHonor()}
                      className="text-xs px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold shrink-0"
                    >
                      Save Trophy to SizzlBrick Passport
                    </Button>
                  )}
                  {honorClaimed && (
                    <span className="text-xs font-bold text-emerald-300 shrink-0">
                      Trophy Recorded on Passport
                    </span>
                  )}
                </div>
              )}

              {/* Sub-Navigation */}
              <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit max-w-full overflow-x-auto">
                {[
                  { id: 'THIS_WEEK', label: 'This Week' },
                  { id: 'SPECTATE', label: 'Spectate & Vote' },
                  { id: 'STANDINGS', label: 'Standings' },
                  { id: 'RECRUITING', label: 'Recruiting Battles' },
                  { id: 'CHAT', label: 'Locker Chat' },
                  { id: 'REWARDS', label: 'Season Rewards' },
                  { id: 'SCHEDULE', label: 'Schedule' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeagueSubTab(tab.id as any)}
                    className={`px-3 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      leagueSubTab === tab.id
                        ? 'bg-amber-500 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* SUB-TAB 1: WEEKLY SCHEDULE (PRACTICE · RECRUIT · DESIGN SHOW -> GAME DAY) */}
              {leagueSubTab === 'THIS_WEEK' && (
                <div className="space-y-5">
                  {leagueData.league.status === 'RECRUITING' ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
                      <h3 className="text-lg font-bold text-white">Preseason Lobby — Waiting for Week 1 Kickoff</h3>
                      <p className="text-sm text-slate-300">
                        Share invite code <span className="font-mono font-bold text-amber-300">{leagueData.league.inviteCode}</span> with
                        friends, or the commissioner can click <strong>Start Week 1 (Fill CPU)</strong> to launch immediately with CPU-controlled rival bands.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {leagueData.teams.map((t) => (
                          <div key={t.teamId} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center gap-3">
                            <SizzlBrickAvatar photoURL={t.photoURL} displayName={t.displayName} size="md" />
                            <div className="min-w-0">
                              <div className="font-bold text-sm text-white truncate">{t.bandName}</div>
                              <div className="text-xs text-slate-400 truncate">
                                {t.schoolName} · @{t.username}
                              </div>
                              <div className="text-[11px] text-amber-300 tabular-nums mt-0.5">
                                {t.ovrSkill} OVR · {t.rosterSize} Members
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : !myTeam ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-sm text-slate-300">
                      You are viewing this league as a spectator. Browse Standings, Rivalries, and Matchup Scores across the tabs!
                    </div>
                  ) : (
                    <>
                      {/* Post-Battle Summary Card */}
                      {battleRecap && (
                        <div className="bg-slate-900 border border-amber-500/60 rounded-xl p-5 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="text-xs text-amber-300 font-bold">Game Day Scorecard Posted</div>
                              <h3 className="text-xl font-black text-white">
                                {myTeam.bandName}: {battleRecap.breakdown.totalScore.toFixed(1)} pts
                                {battleRecap.resolved && battleRecap.oppScore !== null
                                  ? ` vs ${battleRecap.oppBandName}: ${battleRecap.oppScore.toFixed(1)} pts (${battleRecap.won ? 'VICTORY' : 'DEFEAT'})`
                                  : ` · Waiting on ${battleRecap.oppBandName}`}
                              </h3>
                            </div>
                            <Button
                              onClick={() => setBattleRecap(null)}
                              variant="secondary"
                              className="text-xs px-3 py-1.5"
                            >
                              Dismiss
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-2 border-t border-slate-800">
                            <div>
                              <div className="text-slate-400">Band Skill</div>
                              <div className="font-bold text-white tabular-nums">{battleRecap.breakdown.skillComponent.toFixed(1)}</div>
                            </div>
                            <div>
                              <div className="text-slate-400">Weekly Prep</div>
                              <div className="font-bold text-emerald-300 tabular-nums">{battleRecap.breakdown.prepComponent.toFixed(1)}</div>
                            </div>
                            <div>
                              <div className="text-slate-400">Show Design</div>
                              <div className="font-bold text-sky-300 tabular-nums">{battleRecap.breakdown.showComponent.toFixed(1)}</div>
                            </div>
                            <div>
                              <div className="text-slate-400">Live Rhythm ({battleRecap.accuracyPct}%)</div>
                              <div className="font-bold text-amber-300 tabular-nums">{battleRecap.breakdown.rhythmComponent.toFixed(1)}</div>
                            </div>
                            <div>
                              <div className="text-slate-400">Rivalry Bonus</div>
                              <div className="font-bold text-rose-300 tabular-nums">+{battleRecap.breakdown.rivalryBonus.toFixed(1)}</div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Weekly 3-Step Preparation Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Step 1: Practice */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span>1. Weekly Practice</span>
                              <span className="font-mono font-bold text-emerald-300 tabular-nums">
                                {myTeam.prepPracticeScore}/100
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-white">Rehearsal & Tightness</h4>
                            <p className="text-xs text-slate-300">
                              Sharpen brass power and percussion timing before Game Day. Current Band Skill: <strong className="tabular-nums">{myTeam.ovrSkill} OVR</strong>.
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => setPrepPanel('PRACTICE_GAME')}
                              disabled={actionBusy}
                              className="flex-1 text-xs py-2"
                            >
                              Play Practice
                            </Button>
                            <Button
                              onClick={() => void handleQuickPractice()}
                              disabled={actionBusy}
                              variant="secondary"
                              className="text-xs px-3 py-2"
                            >
                              Quick Drill
                            </Button>
                          </div>
                        </div>

                        {/* Step 2: Recruit */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span>2. Weekly Recruiting</span>
                              <span className="font-mono font-bold text-sky-300 tabular-nums">
                                {myTeam.prepRecruitScore}/100
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-white">Sign Weekly Prospects</h4>
                            <p className="text-xs text-slate-300">
                              Active Roster: <strong className="tabular-nums">{myTeam.rosterSize} Members</strong>.
                              {signedWeekRecruit ? ` Signed ${signedWeekRecruit} this week.` : ' Scout top regional talent to boost OVR.'}
                            </p>
                          </div>
                          <Button
                            onClick={() => setPrepPanel(prepPanel === 'RECRUIT' ? 'NONE' : 'RECRUIT')}
                            variant={prepPanel === 'RECRUIT' ? 'secondary' : 'primary'}
                            className="w-full text-xs py-2"
                          >
                            {prepPanel === 'RECRUIT' ? 'Hide Scouts' : 'Scout Prospects'}
                          </Button>
                        </div>

                        {/* Step 3: Design Your Show */}
                        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span>3. Design Your Show</span>
                              <span className="font-mono font-bold text-amber-300 tabular-nums">
                                {myTeam.prepShowScore}/100
                              </span>
                            </div>
                            <h4 className="text-base font-bold text-white truncate">{myTeam.showTheme}</h4>
                            <p className="text-xs text-slate-300 truncate">
                              Feature Song: <strong>{myTeam.showSongTitle}</strong> · Complexity {myTeam.showComplexity}
                            </p>
                          </div>
                          <Button
                            onClick={() => setPrepPanel(prepPanel === 'SHOW_DESIGN' ? 'NONE' : 'SHOW_DESIGN')}
                            variant={prepPanel === 'SHOW_DESIGN' ? 'secondary' : 'primary'}
                            className="w-full text-xs py-2"
                          >
                            {prepPanel === 'SHOW_DESIGN' ? 'Close Show Designer' : 'Design Field Show'}
                          </Button>
                        </div>
                      </div>

                      {/* Expandable Scout Prospects Drawer */}
                      {prepPanel === 'RECRUIT' && (
                        <div className="bg-slate-900 border border-sky-500/50 rounded-xl p-5 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-white">Week {leagueData.league.currentWeek} Recruiting Board</h4>
                            <button
                              type="button"
                              onClick={() => setPrepPanel('NONE')}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            {weeklyProspects.map((p) => (
                              <div key={p.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex flex-col justify-between gap-3">
                                <div>
                                  <div className="font-bold text-white text-sm">{p.name}</div>
                                  <div className="text-xs text-sky-300">{p.instrument} · {p.hometown}</div>
                                  <div className="text-xs text-slate-400 mt-1">{p.pitch}</div>
                                  <div className="text-xs font-bold text-emerald-300 mt-2 tabular-nums">
                                    +{p.ovrBonus} Band OVR · +{p.recruitScoreGain} Recruit Prep
                                  </div>
                                </div>
                                <Button
                                  onClick={() => void handleSignRecruit(p)}
                                  disabled={actionBusy}
                                  className="w-full text-xs py-2"
                                >
                                  Sign to Roster
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Expandable Design Show Drawer */}
                      {prepPanel === 'SHOW_DESIGN' && (
                        <form onSubmit={handleSaveShowDesign} className="bg-slate-900 border border-amber-500/50 rounded-xl p-5 space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-white">Design Your Game Day Show</h4>
                            <button
                              type="button"
                              onClick={() => setPrepPanel('NONE')}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              Close
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-xs text-slate-300 mb-1">Show Theme</label>
                              <input
                                type="text"
                                value={showThemeInput}
                                onChange={(e) => setShowThemeInput(e.target.value)}
                                maxLength={80}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                              />
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {SHOW_THEMES.slice(0, 3).map((th) => (
                                  <button
                                    key={th}
                                    type="button"
                                    onClick={() => setShowThemeInput(th)}
                                    className="text-[11px] px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
                                  >
                                    {th}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs text-slate-300 mb-1">Feature Battle Song</label>
                              <select
                                value={showSongIdInput}
                                onChange={(e) => setShowSongIdInput(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                              >
                                {availableTracks.map((tr) => (
                                  <option key={tr.id} value={tr.id}>
                                    {tr.title} ({tr.bpm} BPM)
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs text-slate-300 mb-1">
                                Drill & Visual Complexity: <strong className="tabular-nums">{showComplexityInput}</strong>
                              </label>
                              <input
                                type="range"
                                min={40}
                                max={100}
                                value={showComplexityInput}
                                onChange={(e) => setShowComplexityInput(Number(e.target.value))}
                                className="w-full accent-amber-400 mt-2"
                              />
                            </div>
                          </div>
                          <div className="flex justify-end">
                            <Button type="submit" disabled={actionBusy} className="text-xs px-5 py-2">
                              Lock In Show Design
                            </Button>
                          </div>
                        </form>
                      )}

                      {/* Step 4: Game Day Head-to-Head Matchup Card */}
                      <div className="bg-slate-900 border border-slate-700 rounded-xl p-5">
                        {myCurrentMatchup && myOpponentTeam ? (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                              <div>
                                <div className="text-xs text-amber-400 font-bold">
                                  {myCurrentMatchup.isChampionship
                                    ? 'Championship Bowl Finale'
                                    : `Week ${leagueData.league.currentWeek} Game Day Matchup`}
                                  {(myCurrentMatchup.rivalryBoost ||
                                    myTeam.rivalTeamId === myOpponentTeam.teamId ||
                                    myOpponentTeam.rivalTeamId === myTeam.teamId) &&
                                    ' · Rivalry Battle (+2.5 Bonus)'}
                                </div>
                                <h3 className="text-xl font-black text-white mt-0.5">
                                  {myTeam.bandName} vs {myOpponentTeam.bandName}
                                </h3>
                              </div>
                              <div className="text-xs text-slate-300 tabular-nums">
                                Status:{' '}
                                <strong className={myCurrentMatchup.status === 'FINAL' ? 'text-emerald-300' : 'text-amber-300'}>
                                  {myCurrentMatchup.status === 'FINAL'
                                    ? `FINAL (${myCurrentMatchup.homeScore.toFixed(1)} - ${myCurrentMatchup.awayScore.toFixed(1)})`
                                    : (myCurrentMatchup.homeTeamId === myTeam.teamId
                                        ? myCurrentMatchup.homeSubmitted
                                        : myCurrentMatchup.awaySubmitted)
                                      ? 'Your Score Posted · Waiting on Opponent'
                                      : 'Ready for Kickoff'}
                                </strong>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* My Band Card */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <SizzlBrickAvatar photoURL={myTeam.photoURL} displayName={myTeam.displayName} size="lg" />
                                  <div className="min-w-0">
                                    <div className="font-bold text-white truncate">{myTeam.bandName}</div>
                                    <div className="text-xs text-slate-400 truncate">
                                      {myTeam.schoolName} · @{myTeam.username}
                                    </div>
                                    <div className="text-xs text-emerald-300 mt-1 tabular-nums">
                                      {myTeam.ovrSkill} OVR · Prep {Math.round((myTeam.prepPracticeScore + myTeam.prepRecruitScore + myTeam.prepShowScore) / 3)}/100
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-[11px] text-slate-400">Show Song</div>
                                  <div className="text-xs font-bold text-amber-300">{myTeam.showSongTitle}</div>
                                </div>
                              </div>

                              {/* Opponent Band Card */}
                              <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <SizzlBrickAvatar photoURL={myOpponentTeam.photoURL} displayName={myOpponentTeam.displayName} size="lg" />
                                  <div className="min-w-0">
                                    <div className="font-bold text-white truncate">{myOpponentTeam.bandName}</div>
                                    <div className="text-xs text-slate-400 truncate">
                                      {myOpponentTeam.schoolName} · {myOpponentTeam.isCpu ? 'CPU Band' : `@${myOpponentTeam.username}`}
                                    </div>
                                    <div className="text-xs text-rose-300 mt-1 tabular-nums">
                                      {myOpponentTeam.ovrSkill} OVR · Prep {Math.round((myOpponentTeam.prepPracticeScore + myOpponentTeam.prepRecruitScore + myOpponentTeam.prepShowScore) / 3)}/100
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-[11px] text-slate-400">Featured Chart</div>
                                  <div className="text-xs font-bold text-slate-200">{myOpponentTeam.showSongTitle}</div>
                                </div>
                              </div>
                            </div>

                            {myCurrentMatchup.status === 'PENDING' &&
                              !(myCurrentMatchup.homeTeamId === myTeam.teamId
                                ? myCurrentMatchup.homeSubmitted
                                : myCurrentMatchup.awaySubmitted) && (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                                  <p className="text-xs text-slate-300">
                                    Final Game Day score combines Band Skill (28%) + Weekly Prep (22%) + Show Design (14%) + Live Rhythm Battle (36%).
                                  </p>
                                  <Button
                                    onClick={handleLaunchGameDayBattle}
                                    disabled={actionBusy}
                                    className="px-6 py-3 text-sm font-black bg-amber-500 hover:bg-amber-400 text-black whitespace-nowrap shrink-0"
                                  >
                                    Play Game Day Battle
                                  </Button>
                                </div>
                              )}
                          </div>
                        ) : (
                          <div className="text-sm text-slate-300">
                            {leagueData.league.status === 'CHAMPIONSHIP'
                              ? 'Championship Bowl week! Watch the top 2 seeds battle on the Standings & Schedule tabs.'
                              : 'No active matchup scheduled for your band this week.'}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* SUB-TAB 2: STANDINGS & RIVALRIES */}
              {leagueSubTab === 'STANDINGS' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                      <h3 className="font-bold text-white text-sm">League Standings</h3>
                      <span className="text-xs text-slate-400">Top 2 advance to Championship Bowl</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-950 text-slate-400">
                          <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Band & Director</th>
                            <th className="py-2.5 px-3 text-right">W-L</th>
                            <th className="py-2.5 px-3 text-right">PF</th>
                            <th className="py-2.5 px-3 text-right">PA</th>
                            <th className="py-2.5 px-3 text-right">OVR</th>
                            <th className="py-2.5 px-3 text-right">Streak</th>
                            <th className="py-2.5 px-3 text-right">Rival</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {standings.map((row) => {
                            const isMine = row.team.teamId === myTeam?.teamId;
                            const isMyRival = myTeam?.rivalTeamId === row.team.teamId;
                            return (
                              <tr key={row.team.teamId} className={isMine ? 'bg-amber-950/30' : ''}>
                                <td className="py-2.5 px-3 font-bold tabular-nums text-slate-200">{row.rank}</td>
                                <td className="py-2.5 px-3">
                                    <button
                                      type="button"
                                      onClick={() => setProfileTeam(row.team)}
                                      className="flex items-center gap-2 text-left cursor-pointer hover:opacity-90"
                                    >
                                      <SizzlBrickAvatar photoURL={row.team.photoURL} displayName={row.team.displayName} size="sm" />
                                      <div>
                                        <div className="font-bold text-white hover:text-amber-300 transition-colors">
                                          {row.team.bandName}
                                          {row.rank <= 2 ? ' ★' : ''}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                          {row.team.schoolName} · {row.team.isCpu ? 'CPU' : `@${row.team.username}`}
                                        </div>
                                      </div>
                                    </button>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-white">
                                  {row.wins}-{row.losses}
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">{row.pointsFor.toFixed(1)}</td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-400">{row.pointsAgainst.toFixed(1)}</td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sky-300">{row.team.ovrSkill}</td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-300">{row.streakText}</td>
                                <td className="py-2.5 px-3 text-right">
                                  {myTeam && !isMine && (
                                    <button
                                      type="button"
                                      onClick={() => void handleTagRival(row.team)}
                                      className={`text-[11px] px-2 py-1 rounded cursor-pointer ${
                                        isMyRival
                                          ? 'bg-rose-600 text-white font-bold'
                                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                                      }`}
                                    >
                                      {isMyRival ? 'Active Rival' : 'Set Rival'}
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Rivalries Panel */}
                  <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 h-fit">
                    <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">League Rivalries</h3>
                    {rivalries.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Tag a rival in the standings or battle in close Game Day thrillers to ignite league rivalries!
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {rivalries.slice(0, 6).map((r) => (
                          <div key={`${r.teamAId}_${r.teamBId}`} className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5">
                            <div className="text-xs font-bold text-white">
                              {r.teamABand} vs {r.teamBBand}
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span>{r.reason}</span>
                              <span className="font-mono text-rose-300 tabular-nums">Heat {r.heat}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                              <div className="h-full bg-rose-500" style={{ width: `${r.heat}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PHASE 3: LIVE SPECTATING & VOTING */}
              {leagueSubTab === 'SPECTATE' && (
                <SpectateVotePanel
                  league={leagueData.league}
                  matchups={leagueData.matchups}
                  reactions={reactions}
                  votes={votes}
                  blockedUids={blockedUidSet}
                  currentUid={account.uid}
                  isCommissioner={isCommissioner}
                  onNotice={(msg) => setStatusNotice(msg)}
                  onError={(msg) => setErrorMsg(msg)}
                />
              )}

              {/* PHASE 3: STAR RECRUITING BATTLES */}
              {leagueSubTab === 'RECRUITING' && (
                <RecruitingBattlesPanel
                  league={leagueData.league}
                  recruits={starRecruits}
                  bids={recruitBids}
                  myTeam={myTeam || null}
                  allTeams={leagueData.teams}
                  isCommissioner={isCommissioner}
                  onNotice={(msg) => setStatusNotice(msg)}
                  onError={(msg) => setErrorMsg(msg)}
                />
              )}

              {/* PHASE 3: LOCKER ROOM PRESET CHAT & SAFETY */}
              {leagueSubTab === 'CHAT' && (
                <LockerChatPanel
                  league={leagueData.league}
                  messages={chatMessages}
                  blockedEdges={blockedEdges}
                  currentUid={account.uid}
                  onRefreshBlocks={refreshBlocks}
                  onNotice={(msg) => setStatusNotice(msg)}
                  onError={(msg) => setErrorMsg(msg)}
                />
              )}

              {/* PHASE 3: SEASON REWARDS */}
              {leagueSubTab === 'REWARDS' && (
                <SeasonRewardsPanel
                  gameState={gameState}
                  setGameState={setGameState}
                  league={leagueData.league}
                  matchups={leagueData.matchups}
                  votes={votes}
                  currentUid={account.uid}
                  onNotice={(msg) => setStatusNotice(msg)}
                />
              )}

              {/* SUB-TAB 3: SCHEDULE & RESULTS */}
              {leagueSubTab === 'SCHEDULE' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold text-white text-sm">Season Schedule & Results</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(
                        { length: leagueData.league.totalWeeks + (leagueData.matchups.some((m) => m.isChampionship) ? 1 : 0) },
                        (_, idx) => idx + 1
                      ).map((wk) => (
                        <button
                          key={wk}
                          type="button"
                          onClick={() => setScheduleWeekFilter(wk)}
                          className={`px-2.5 py-1 text-xs rounded font-bold cursor-pointer ${
                            scheduleWeekFilter === wk
                              ? 'bg-amber-500 text-black'
                              : 'bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {wk > leagueData.league.totalWeeks ? 'Championship' : `Wk ${wk}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {leagueData.matchups
                      .filter((m) => m.week === scheduleWeekFilter)
                      .map((m) => (
                        <div key={m.matchupId} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>
                              {m.isChampionship ? 'Championship Bowl' : `Week ${m.week}`}
                              {m.rivalryBoost ? ' · Rivalry' : ''}
                            </span>
                            <span className={m.status === 'FINAL' ? 'text-emerald-300 font-bold' : 'text-amber-300'}>
                              {m.status}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-sm">
                            <span className={`font-bold ${m.winnerTeamId === m.homeTeamId ? 'text-amber-300' : 'text-white'}`}>
                              {m.homeBandName}
                              {m.homeAutoCpu && !m.homeIsCpu ? ' (CPU Run)' : ''}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-white">
                              {m.homeSubmitted ? m.homeScore.toFixed(1) : '--'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-sm">
                            <span className={`font-bold ${m.winnerTeamId === m.awayTeamId ? 'text-amber-300' : 'text-white'}`}>
                              {m.awayBandName}
                              {m.awayAutoCpu && !m.awayIsCpu ? ' (CPU Run)' : ''}
                            </span>
                            <span className="font-mono font-bold tabular-nums text-white">
                              {m.awaySubmitted ? m.awayScore.toFixed(1) : '--'}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : topView === 'FRIENDS' ? (
            /* ==================== VIEW B: STUDIO FRIENDS & RIVALS BY @USERNAME ==================== */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form onSubmit={handleAddFriendOrRival} className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 h-fit">
                <div>
                  <h2 className="text-lg font-black text-white">Find SizzlBrick Players by @username</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Search any SizzlBrick Studios player handle to add Friends or track Studio Rivals.
                  </p>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Player Handle</label>
                  <input
                    type="text"
                    placeholder="@BrassKing_26"
                    value={friendHandleInput}
                    onChange={(e) => setFriendHandleInput(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>

                <div className="flex gap-2">
                  {(['FRIEND', 'RIVAL'] as const).map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setFriendRelation(rel)}
                      className={`flex-1 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
                        friendRelation === rel
                          ? 'bg-amber-500 text-black border-amber-300'
                          : 'bg-slate-950 text-slate-300 border-slate-700'
                      }`}
                    >
                      {rel === 'FRIEND' ? 'Add Friend' : 'Tag Rival'}
                    </button>
                  ))}
                </div>

                <Button type="submit" disabled={friendBusy || !friendHandleInput.trim()} className="w-full text-xs py-2.5">
                  {friendBusy ? 'Searching...' : 'Add to Studio List'}
                </Button>
              </form>

              <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="font-bold text-white text-sm border-b border-slate-800 pb-2">
                  Your SizzlBrick Friends & Rivals ({friends.length})
                </h3>
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No players added yet. Enter a teammate&apos;s @username to track their seasons and trophies!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {friends.map((f) => (
                      <div key={f.targetUid} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <SizzlBrickAvatar photoURL={f.targetPhotoURL} displayName={f.targetDisplayName} size="md" />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-white truncate">{f.targetDisplayName}</div>
                            <div className="text-xs text-slate-400">
                              @{f.targetUsername} ·{' '}
                              <span className={f.relation === 'RIVAL' ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                                {f.relation}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveFriend(f.targetUid)}
                          className="text-xs px-2.5 py-1 bg-slate-800 hover:bg-red-900/70 text-slate-300 hover:text-white rounded cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ==================== VIEW C: LEAGUE DIRECTORY + BAND ENTRY SETUP ==================== */
            <div className="space-y-5">
              {/* Sub-bar tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
                  {[
                    { id: 'MY_LEAGUES', label: `My Leagues (${myLeagues.length})` },
                    { id: 'PUBLIC', label: `Public Leagues (${publicLeagues.length})` },
                    { id: 'JOIN_CODE', label: 'Invite Code' },
                    { id: 'CREATE', label: 'Create League' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDirTab(tab.id as any)}
                      className={`px-3.5 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        dirTab === tab.id ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Button onClick={() => void refreshDirectory()} variant="secondary" disabled={loadingList} className="text-xs px-3 py-2">
                  {loadingList ? 'Loading...' : 'Refresh'}
                </Button>
              </div>

              {/* Band Selector Card shown when Creating or Joining */}
              {(dirTab === 'CREATE' || dirTab === 'JOIN_CODE' || dirTab === 'PUBLIC') && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">Your League Band & School Entry</h3>
                      <p className="text-xs text-slate-400">
                        Use your saved band or customize a fresh school specifically for Online League play.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                      {hasActiveDirectorBand && (
                        <button
                          type="button"
                          onClick={() => setBandSource('ACTIVE')}
                          className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${
                            bandSource === 'ACTIVE' ? 'bg-amber-500 text-black' : 'text-slate-300'
                          }`}
                        >
                          Use Active Band ({gameState.bandName})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBandSource('CUSTOM')}
                        className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${
                          bandSource === 'CUSTOM' ? 'bg-amber-500 text-black' : 'text-slate-300'
                        }`}
                      >
                        Customize League Band
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowSchoolLocker(true)}
                        className="px-3 py-1 text-xs font-bold rounded cursor-pointer bg-cyan-950/80 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-900 whitespace-nowrap"
                      >
                        Import School (Yard 26)
                      </button>
                    </div>
                  </div>

                  {bandSource === 'CUSTOM' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pt-2 border-t border-slate-800">
                      <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">Band Name</label>
                          <input
                            type="text"
                            value={customBandName}
                            onChange={(e) => setCustomBandName(e.target.value)}
                            maxLength={80}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">School Name</label>
                          <input
                            type="text"
                            value={customSchoolName}
                            onChange={(e) => setCustomSchoolName(e.target.value)}
                            maxLength={80}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-300 mb-1">Style</label>
                          <select
                            value={customStyle}
                            onChange={(e) => setCustomStyle(e.target.value as any)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                          >
                            <option value="Show-Style">Show-Style</option>
                            <option value="Traditional/Military">Traditional / Military</option>
                          </select>
                        </div>
                        <div className="flex items-end gap-2">
                          <div className="flex-1">
                            <label className="block text-xs text-slate-300 mb-1">Primary / Accent</label>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={customPrimaryColor}
                                onChange={(e) => setCustomPrimaryColor(e.target.value)}
                                className="h-8 w-10 bg-transparent border-0 cursor-pointer"
                              />
                              <input
                                type="color"
                                value={customSecondaryColor}
                                onChange={(e) => setCustomSecondaryColor(e.target.value)}
                                className="h-8 w-10 bg-transparent border-0 cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={handleRandomizeFreshBand}
                                className="px-2.5 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 rounded text-slate-200 cursor-pointer"
                              >
                                Randomize
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-center gap-2 h-28 overflow-hidden">
                        {previewMembers.slice(0, 3).map((m: any, idx: number) => (
                          <div key={idx} className="transform scale-[0.55] origin-bottom">
                            <BandMemberVisual
                              instrument={m.instrument}
                              uniform={staticPreviewUniform}
                              appearance={m.appearance}
                              isPlaying={true}
                              scale={1}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Directory Content Tabs */}
              {dirTab === 'MY_LEAGUES' && (
                <div className="space-y-3">
                  {myLeagues.length === 0 ? (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center space-y-3">
                      <h3 className="font-bold text-white">No Joined Leagues Yet</h3>
                      <p className="text-xs text-slate-400">
                        Join an open Public League, enter a friend&apos;s Invite Code, or launch your own Conference!
                      </p>
                      <div className="flex justify-center gap-2">
                        <Button onClick={() => setDirTab('PUBLIC')} className="text-xs px-4 py-2">
                          Browse Public Leagues
                        </Button>
                        <Button onClick={() => setDirTab('CREATE')} variant="secondary" className="text-xs px-4 py-2">
                          Create League
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {myLeagues.map((entry) => (
                        <div key={entry.leagueId} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{entry.leagueName}</div>
                            <div className="text-xs text-slate-400 truncate">
                              {entry.bandName} · {entry.role} · {entry.visibility} · Code {entry.inviteCode}
                            </div>
                          </div>
                          <Button onClick={() => void openLeague(entry.leagueId)} className="text-xs px-4 py-2 shrink-0">
                            Enter League
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {dirTab === 'PUBLIC' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {publicLeagues.length === 0 ? (
                    <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 text-center space-y-3">
                      <p className="text-sm text-slate-300">No public leagues open yet. Start the first conference right now!</p>
                      <Button onClick={() => setDirTab('CREATE')} className="text-xs px-4 py-2">
                        Create Public League
                      </Button>
                    </div>
                  ) : (
                    publicLeagues.map((lg) => {
                      const alreadyMember = myLeagues.some((m) => m.leagueId === lg.leagueId);
                      return (
                        <div key={lg.leagueId} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="font-bold text-white truncate">{lg.name}</div>
                            <div className="text-xs text-slate-400 truncate">
                              Commish @{lg.commissionerUsername} · {lg.memberCount}/{lg.maxTeams} Bands ·{' '}
                              {lg.status === 'RECRUITING' ? 'Open' : `Week ${lg.currentWeek}/${lg.totalWeeks}`}
                            </div>
                          </div>
                          {alreadyMember ? (
                            <Button onClick={() => void openLeague(lg.leagueId)} className="text-xs px-4 py-2 shrink-0">
                              Open
                            </Button>
                          ) : lg.status === 'RECRUITING' && lg.memberCount < lg.maxTeams ? (
                            <Button
                              onClick={() => void handleJoinPublicLeague(lg)}
                              disabled={actionBusy}
                              className="text-xs px-4 py-2 shrink-0"
                            >
                              Join League
                            </Button>
                          ) : (
                            <Button
                              onClick={() => void openLeague(lg.leagueId)}
                              variant="secondary"
                              className="text-xs px-4 py-2 shrink-0"
                            >
                              View Standings
                            </Button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {dirTab === 'JOIN_CODE' && (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-lg space-y-4">
                  <h3 className="font-bold text-white">Join Private League by Invite Code</h3>
                  <form onSubmit={handleLookupInvite} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="6-CHAR CODE (e.g. A7K9P2)"
                      value={inviteCodeInput}
                      onChange={(e) => setInviteCodeInput(normalizeInviteCode(e.target.value))}
                      maxLength={6}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm font-mono uppercase text-white tracking-widest"
                    />
                    <Button type="submit" disabled={actionBusy || inviteCodeInput.length < 6} className="text-xs px-4 py-2">
                      Find League
                    </Button>
                  </form>
                  {inviteLookup && (
                    <div className="bg-slate-950 border border-emerald-500/50 rounded-lg p-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-white text-sm">{inviteLookup.leagueName}</div>
                        <div className="text-xs text-emerald-300">{inviteLookup.visibility} League Found</div>
                      </div>
                      <Button onClick={() => void handleJoinViaInvite()} disabled={actionBusy} className="text-xs px-4 py-2">
                        Join Now
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {dirTab === 'CREATE' && (
                <form onSubmit={handleCreateLeague} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 max-w-2xl">
                  <h3 className="font-bold text-white text-base">Host a New Online League</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs text-slate-300 mb-1">League Name</label>
                      <input
                        type="text"
                        value={createName}
                        onChange={(e) => setCreateName(e.target.value)}
                        maxLength={60}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Visibility</label>
                      <select
                        value={createVisibility}
                        onChange={(e) => setCreateVisibility(e.target.value as LeagueVisibility)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                      >
                        <option value="PUBLIC">Public (Listed in Directory)</option>
                        <option value="PRIVATE">Private (Invite Code Only)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Regular Weeks</label>
                        <select
                          value={createWeeks}
                          onChange={(e) => setCreateWeeks(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                        >
                          <option value={4}>4 Weeks</option>
                          <option value={6}>6 Weeks</option>
                          <option value={8}>8 Weeks</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Max Bands</label>
                        <select
                          value={createMaxTeams}
                          onChange={(e) => setCreateMaxTeams(Number(e.target.value))}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                        >
                          <option value={4}>4 Bands</option>
                          <option value={6}>6 Bands</option>
                          <option value={8}>8 Bands</option>
                          <option value={12}>12 Bands</option>
                          <option value={16}>16 Bands</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={actionBusy || createName.trim().length < 3} className="text-xs px-5 py-2.5">
                      {actionBusy ? 'Creating...' : 'Create League'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </main>

      {profileTeam && leagueData && (
        <BandProfileModal
          team={profileTeam}
          matchups={leagueData.matchups}
          allTeams={leagueData.teams}
          isMe={profileTeam.teamId === myTeam?.teamId}
          onClose={() => setProfileTeam(null)}
          onDeclareRival={
            myTeam && profileTeam.teamId !== myTeam.teamId
              ? (teamId) => {
                  const target = leagueData.teams.find((t) => t.teamId === teamId);
                  if (target) void handleTagRival(target);
                  setProfileTeam(null);
                }
              : undefined
          }
          onBlock={
            !profileTeam.isCpu
              ? async (uid, username) => {
                  try {
                    await onlineLeagueSocialService.blockUser(uid, username);
                    await refreshBlocks();
                    setStatusNotice(`Blocked @${username}.`);
                  } catch (e: any) {
                    setErrorMsg(e?.message || 'Could not block user.');
                  }
                  setProfileTeam(null);
                }
              : undefined
          }
          onReport={
            !profileTeam.isCpu
              ? async (uid, username) => {
                  try {
                    await onlineLeagueSocialService.reportPlayer({
                      targetUid: uid,
                      targetUsername: username,
                      leagueId: leagueData.league.leagueId,
                      reason: 'SPORTSMANSHIP',
                      context: `Reported from band profile ${profileTeam.bandName}`,
                    });
                    setStatusNotice(`Report submitted for @${username}.`);
                  } catch (e: any) {
                    setErrorMsg(e?.message || 'Could not submit report.');
                  }
                  setProfileTeam(null);
                }
              : undefined
          }
        />
      )}

      {showSchoolLocker && (
        <SchoolImportModal
          onClose={() => setShowSchoolLocker(false)}
          onImport={handleApplyImportedSchool}
          currentIdentity={{
            ...gameState.identity,
            schoolName: bandSource === 'ACTIVE' ? gameState.identity?.schoolName : customSchoolName,
            mascot: bandSource === 'ACTIVE' ? gameState.identity?.mascot : customMascot,
            primaryColor: bandSource === 'ACTIVE' ? gameState.identity?.primaryColor : customPrimaryColor,
            secondaryColor: bandSource === 'ACTIVE' ? gameState.identity?.secondaryColor : customSecondaryColor,
          }}
          currentBandName={bandSource === 'ACTIVE' ? gameState.bandName : customBandName}
        />
      )}
    </div>
  );
};
