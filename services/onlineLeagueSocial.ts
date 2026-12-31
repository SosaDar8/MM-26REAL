import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { InstrumentType, Uniform } from '../types';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { OnlineLeagueMatchup, deterministicHash } from './onlineLeagueEngine';
import { sizzlbrickAccount } from './sizzlbrickAccount';

export type CrowdReactionEmote = 'FIRE' | 'CLAP' | 'BRASS' | 'DRUM' | 'CROWN' | 'WAVE';
export type ReportReason = 'SPAM' | 'SPORTSMANSHIP' | 'NAME_ABUSE' | 'OTHER';

export interface LeagueReaction {
  reactionId: string;
  leagueId: string;
  matchupId: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  authorPhotoURL: string;
  emote: CrowdReactionEmote;
  label: string;
  createdAt: number;
}

export interface LeagueVote {
  voteId: string;
  leagueId: string;
  matchupId: string;
  voterUid: string;
  voterUsername: string;
  voteRole: 'FAN' | 'JUDGE';
  choice: 'HOME' | 'AWAY';
  weight: number;
  createdAt: number;
  updatedAt: number;
}

export interface LeagueVoteTally {
  homeWeight: number;
  awayWeight: number;
  homeVotes: number;
  awayVotes: number;
  judgeHome: number;
  judgeAway: number;
  homePct: number;
  awayPct: number;
  totalVotes: number;
}

export interface LeagueRecruit {
  recruitId: string;
  leagueId: string;
  week: number;
  name: string;
  instrument: string;
  hometown: string;
  stars: number;
  ovrBonus: number;
  status: 'OPEN' | 'SIGNED';
  winnerTeamId: string;
  winnerBandName: string;
  createdAt: number;
  updatedAt: number;
}

export interface LeagueRecruitBid {
  bidId: string;
  leagueId: string;
  recruitId: string;
  bidderUid: string;
  bidderUsername: string;
  bandName: string;
  points: number;
  pitchLabel: string;
  updatedAt: number;
}

export interface LeagueChatMessage {
  messageId: string;
  leagueId: string;
  senderUid: string;
  senderUsername: string;
  senderDisplayName: string;
  senderPhotoURL: string;
  kind: 'PRESET' | 'EMOTE';
  presetCode: string;
  text: string;
  matchupId?: string;
  createdAt: number;
}

export interface SizzlBrickBlockEdge {
  uid: string;
  targetUid: string;
  targetUsername: string;
  createdAt: number;
}

export interface SeasonRewardItem {
  id: string;
  name: string;
  kind: 'UNIFORM' | 'INSTRUMENT' | 'DRUM_DESIGN';
  requirementLabel: string;
  minWins?: number;
  minVotes?: number;
  minBattles?: number;
  requireChampion?: boolean;
  previewPrimary: string;
  previewSecondary: string;
  description: string;
  uniformTemplate?: Partial<Uniform>;
}

export const CROWD_REACTIONS: Array<{
  emote: CrowdReactionEmote;
  icon: string;
  label: string;
}> = [
  { emote: 'FIRE', icon: '🔥', label: 'Pure Heat!' },
  { emote: 'CLAP', icon: '👏', label: 'Standing O' },
  { emote: 'BRASS', icon: '🎺', label: 'Crank That Brass' },
  { emote: 'DRUM', icon: '🥁', label: 'Clean Battery' },
  { emote: 'CROWN', icon: '👑', label: 'Crown Them' },
  { emote: 'WAVE', icon: '🌊', label: 'Crowd Wave' },
];

export const PRESET_CHAT_LINES: Array<{
  code: string;
  text: string;
  kind: 'PRESET' | 'EMOTE';
}> = [
  { code: 'GG_GREAT_SHOW', text: 'GG — great show out there!', kind: 'PRESET' },
  { code: 'FIFTH_QUARTER', text: 'See you in the Fifth Quarter!', kind: 'PRESET' },
  { code: 'HORNS_UP', text: 'Horns up! Brass sounded huge.', kind: 'PRESET' },
  { code: 'DRUMLINE_CLEAN', text: 'That drumline was razor sharp.', kind: 'PRESET' },
  { code: 'READY_GAME_DAY', text: 'Locked in for Game Day.', kind: 'PRESET' },
  { code: 'RECRUIT_RACE', text: 'May the best pitch win that 5-star!', kind: 'PRESET' },
  { code: 'RESPECT_RIVAL', text: 'Respect to the rival staff.', kind: 'PRESET' },
  { code: 'EMOTE_FIRE', text: '🔥🔥🔥', kind: 'EMOTE' },
  { code: 'EMOTE_DRUM', text: '🥁🥁🥁', kind: 'EMOTE' },
  { code: 'EMOTE_HORN', text: '🎺⚡👑', kind: 'EMOTE' },
];

export const RECRUIT_PITCH_PRESETS: Array<{ label: string; points: number }> = [
  { label: 'Section Feature Spot', points: 25 },
  { label: 'Half-Scholarship Package', points: 45 },
  { label: 'Full Ride + Media Spotlight', points: 70 },
  { label: 'All-In Captain Promise', points: 90 },
];

export const SEASON_REWARDS_CATALOG: SeasonRewardItem[] = [
  {
    id: 'sb_reward_league_uniform',
    name: 'Championship Gold Line',
    kind: 'UNIFORM',
    requirementLabel: 'Play 1 League Battle',
    minBattles: 1,
    previewPrimary: '#0f172a',
    previewSecondary: '#f59e0b',
    description: 'Obsidian & metallic gold online league showcase uniform with crisp cape trim.',
    uniformTemplate: {
      name: 'Championship Gold Line',
      jacketColor: '#0f172a',
      pantsColor: '#111827',
      hatColor: '#0f172a',
      plumeColor: '#f59e0b',
      accentColor: '#f59e0b',
      shoeColor: '#09090b',
      gloveColor: '#fef3c7',
      hatStyle: 'shako',
      jacketStyle: 'hbcu_heritage',
      pantsStyle: 'double_stripe',
      hasEpaulettes: true,
      hasWaistSash: true,
      hasSpats: true,
    },
  },
  {
    id: 'sb_reward_chrome_brass',
    name: 'Fifth Quarter Chrome Brass',
    kind: 'INSTRUMENT',
    requirementLabel: 'Cast 2 Fair Fan/Judge Votes',
    minVotes: 2,
    previewPrimary: '#38bdf8',
    previewSecondary: '#e2e8f0',
    description: 'Mirror-polish stadium brass lacquer finish unlocked for community judges & voters.',
  },
  {
    id: 'sb_reward_crimson_snare',
    name: 'Dynasty Crimson Battery Shell',
    kind: 'DRUM_DESIGN',
    requirementLabel: 'Win 2 League Matchups',
    minWins: 2,
    previewPrimary: '#991b1b',
    previewSecondary: '#fde047',
    description: 'Custom lacquered snare & quad shell wrap with gold tension hardware.',
  },
  {
    id: 'sb_reward_crown_uniform',
    name: 'SizzlBrick Founder Regalia',
    kind: 'UNIFORM',
    requirementLabel: 'Win an Online League Championship',
    requireChampion: true,
    previewPrimary: '#581c87',
    previewSecondary: '#fbbf24',
    description: 'Imperial violet & crowned gold uniform reserved exclusively for league champions.',
    uniformTemplate: {
      name: 'SizzlBrick Founder Regalia',
      jacketColor: '#581c87',
      pantsColor: '#1e1b4b',
      hatColor: '#581c87',
      plumeColor: '#fbbf24',
      accentColor: '#fbbf24',
      shoeColor: '#09090b',
      gloveColor: '#ffffff',
      hatStyle: 'tall_shako',
      jacketStyle: 'military',
      pantsStyle: 'double_stripe',
      hasEpaulettes: true,
      hasBaldric: true,
      hasCape: true,
      hasSpats: true,
    },
  },
];

const STAR_RECRUIT_NAMES = [
  'Treyvon Hayes',
  'Camille Brooks',
  'Jalen Dorsey',
  'Maya Robinson',
  'Kieran Foster',
  'Talia Green',
  'Damon Price',
  'Sasha Holloway',
  'Marcus Ellington',
  'Aaliyah Carter',
  'Devin Simmons',
  'Brielle Monroe',
];

const STAR_RECRUIT_TOWNS = [
  'Atlanta, GA',
  'Baton Rouge, LA',
  'Jackson, MS',
  'Tallahassee, FL',
  'Houston, TX',
  'Durham, NC',
  'New Orleans, LA',
  'Memphis, TN',
];

const STAR_RECRUIT_INSTRUMENTS: InstrumentType[] = [
  InstrumentType.TRUMPET,
  InstrumentType.SNARE,
  InstrumentType.TUBA,
  InstrumentType.TENOR_QUADS,
  InstrumentType.MAJORETTE,
  InstrumentType.TROMBONE,
];

export function canUserVoteForChoice(
  matchup: Pick<OnlineLeagueMatchup, 'homeOwnerUid' | 'awayOwnerUid' | 'homeIsCpu' | 'awayIsCpu'>,
  voterUid: string,
  choice: 'HOME' | 'AWAY'
): boolean {
  if (!voterUid) return false;
  if (choice === 'HOME') {
    return matchup.homeIsCpu || matchup.homeOwnerUid !== voterUid;
  }
  return matchup.awayIsCpu || matchup.awayOwnerUid !== voterUid;
}

export function computeVoteTally(votes: LeagueVote[], matchupId: string): LeagueVoteTally {
  let homeWeight = 0;
  let awayWeight = 0;
  let homeVotes = 0;
  let awayVotes = 0;
  let judgeHome = 0;
  let judgeAway = 0;

  for (const v of votes) {
    if (v.matchupId !== matchupId) continue;
    const w = v.weight === 2 ? 2 : 1;
    if (v.choice === 'HOME') {
      homeVotes++;
      homeWeight += w;
      if (v.voteRole === 'JUDGE') judgeHome++;
    } else {
      awayVotes++;
      awayWeight += w;
      if (v.voteRole === 'JUDGE') judgeAway++;
    }
  }
  const totalWeight = homeWeight + awayWeight;
  const homePct = totalWeight > 0 ? Math.round((homeWeight / totalWeight) * 100) : 50;
  const awayPct = totalWeight > 0 ? 100 - homePct : 50;

  return {
    homeWeight,
    awayWeight,
    homeVotes,
    awayVotes,
    judgeHome,
    judgeAway,
    homePct,
    awayPct,
    totalVotes: homeVotes + awayVotes,
  };
}

export function generateStarRecruitsForWeek(leagueId: string, week: number): LeagueRecruit[] {
  const now = Date.now();
  const recruits: LeagueRecruit[] = [];
  for (let i = 0; i < 3; i++) {
    const seed = deterministicHash(`${leagueId}_star_w${week}_${i}`);
    const name = STAR_RECRUIT_NAMES[(seed + i * 3) % STAR_RECRUIT_NAMES.length];
    const instrument = STAR_RECRUIT_INSTRUMENTS[(seed >> 3) % STAR_RECRUIT_INSTRUMENTS.length];
    const hometown = STAR_RECRUIT_TOWNS[(seed >> 6) % STAR_RECRUIT_TOWNS.length];
    const stars = i === 0 ? 5 : 4;
    const ovrBonus = stars === 5 ? 4 + (seed % 3) : 2 + (seed % 2);
    recruits.push({
      recruitId: `rec_w${week}_${i}`,
      leagueId,
      week,
      name,
      instrument,
      hometown,
      stars,
      ovrBonus,
      status: 'OPEN',
      winnerTeamId: '',
      winnerBandName: '',
      createdAt: now,
      updatedAt: now,
    });
  }
  return recruits;
}

export function rankRecruitBids(bids: LeagueRecruitBid[], recruitId: string): LeagueRecruitBid[] {
  return bids
    .filter((b) => b.recruitId === recruitId)
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      return a.updatedAt - b.updatedAt;
    });
}

export function filterBlockedItems<T>(
  items: T[],
  blockedUids: Set<string>,
  getSenderUid: (item: T) => string
): T[] {
  if (blockedUids.size === 0) return items;
  return items.filter((item) => !blockedUids.has(getSenderUid(item)));
}

export function getEligibleSeasonRewards(stats: {
  battlesPlayed: number;
  wins: number;
  votesCast: number;
  isChampion: boolean;
}): Set<string> {
  const eligible = new Set<string>();
  for (const r of SEASON_REWARDS_CATALOG) {
    if (r.requireChampion && !stats.isChampion) continue;
    if (typeof r.minBattles === 'number' && stats.battlesPlayed < r.minBattles) continue;
    if (typeof r.minWins === 'number' && stats.wins < r.minWins) continue;
    if (typeof r.minVotes === 'number' && stats.votesCast < r.minVotes) continue;
    eligible.add(r.id);
  }
  return eligible;
}

export const onlineLeagueSocialService = {
  subscribeReactions(leagueId: string, onData: (items: LeagueReaction[]) => void): () => void {
    const path = `online_leagues/${leagueId}/reactions`;
    const q = query(collection(db, path), limit(45));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LeagueReaction);
        list.sort((a, b) => b.createdAt - a.createdAt);
        onData(list.slice(0, 35));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  },

  async sendReaction(params: {
    leagueId: string;
    matchupId: string;
    emote: CrowdReactionEmote;
  }): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in with your SizzlBrick Account to send crowd reactions.');
    const profile = sizzlbrickAccount.getSnapshot();
    const def = CROWD_REACTIONS.find((r) => r.emote === params.emote) || CROWD_REACTIONS[0];
    const reactionId = `rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `online_leagues/${params.leagueId}/reactions/${reactionId}`;
    const docData: LeagueReaction = {
      reactionId,
      leagueId: params.leagueId,
      matchupId: params.matchupId,
      authorUid: user.uid,
      authorUsername: (profile.username || 'fan').slice(0, 24),
      authorDisplayName: (profile.displayName || 'Band Fan').slice(0, 40),
      authorPhotoURL: (profile.photoURL || 'sb:drum_major').slice(0, 1000),
      emote: def.emote,
      label: def.label,
      createdAt: Date.now(),
    };
    try {
      await setDoc(doc(db, path), docData);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  },

  subscribeVotes(leagueId: string, onData: (items: LeagueVote[]) => void): () => void {
    const path = `online_leagues/${leagueId}/votes`;
    const q = query(collection(db, path), limit(200));
    return onSnapshot(
      q,
      (snap) => {
        onData(snap.docs.map((d) => d.data() as LeagueVote));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  },

  async castVote(params: {
    leagueId: string;
    matchup: OnlineLeagueMatchup;
    choice: 'HOME' | 'AWAY';
    isCommissioner: boolean;
  }): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in with your SizzlBrick Account to vote on battles.');
    if (!canUserVoteForChoice(params.matchup, user.uid, params.choice)) {
      throw new Error("Fair play rule: you can't vote for your own band!");
    }
    const profile = sizzlbrickAccount.getSnapshot();
    const voteId = `${params.matchup.matchupId}__${user.uid}`;
    const path = `online_leagues/${params.leagueId}/votes/${voteId}`;
    const now = Date.now();
    const voteRole: 'FAN' | 'JUDGE' = params.isCommissioner ? 'JUDGE' : 'FAN';
    const voteData: LeagueVote = {
      voteId,
      leagueId: params.leagueId,
      matchupId: params.matchup.matchupId,
      voterUid: user.uid,
      voterUsername: (profile.username || 'fan').slice(0, 24),
      voteRole,
      choice: params.choice,
      weight: voteRole === 'JUDGE' ? 2 : 1,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(db, path), voteData);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      throw error;
    }
  },

  subscribeRecruits(leagueId: string, onData: (items: LeagueRecruit[]) => void): () => void {
    const path = `online_leagues/${leagueId}/recruits`;
    const q = query(collection(db, path), limit(40));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LeagueRecruit);
        list.sort((a, b) => b.week - a.week || b.stars - a.stars);
        onData(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  },

  subscribeRecruitBids(leagueId: string, onData: (items: LeagueRecruitBid[]) => void): () => void {
    const path = `online_leagues/${leagueId}/recruit_bids`;
    const q = query(collection(db, path), limit(150));
    return onSnapshot(
      q,
      (snap) => {
        onData(snap.docs.map((d) => d.data() as LeagueRecruitBid));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  },

  async seedWeeklyRecruits(leagueId: string, week: number): Promise<LeagueRecruit[]> {
    const recruits = generateStarRecruitsForWeek(leagueId, week);
    try {
      const batch = writeBatch(db);
      for (const r of recruits) {
        batch.set(doc(db, `online_leagues/${leagueId}/recruits/${r.recruitId}`), r);
      }
      await batch.commit();
      return recruits;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `online_leagues/${leagueId}/recruits`);
      throw error;
    }
  },

  async placeRecruitBid(params: {
    leagueId: string;
    recruitId: string;
    bandName: string;
    points: number;
    pitchLabel: string;
  }): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in with your SizzlBrick Account to pitch star recruits.');
    const profile = sizzlbrickAccount.getSnapshot();
    const bidId = `${params.recruitId}__${user.uid}`;
    const path = `online_leagues/${params.leagueId}/recruit_bids/${bidId}`;
    const safePoints = Math.max(5, Math.min(100, Math.round(params.points)));
    const bid: LeagueRecruitBid = {
      bidId,
      leagueId: params.leagueId,
      recruitId: params.recruitId,
      bidderUid: user.uid,
      bidderUsername: (profile.username || 'director').slice(0, 24),
      bandName: params.bandName.slice(0, 80),
      points: safePoints,
      pitchLabel: params.pitchLabel.slice(0, 60),
      updatedAt: Date.now(),
    };
    try {
      await setDoc(doc(db, path), bid);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
      throw error;
    }
  },

  async awardRecruitToWinner(params: {
    leagueId: string;
    recruit: LeagueRecruit;
    winnerBid: LeagueRecruitBid;
    currentWinnerOvr: number;
  }): Promise<void> {
    const path = `online_leagues/${params.leagueId}/recruits/${params.recruit.recruitId}`;
    try {
      await updateDoc(doc(db, path), {
        status: 'SIGNED',
        winnerTeamId: params.winnerBid.bidderUid,
        winnerBandName: params.winnerBid.bandName,
        updatedAt: Date.now(),
      });
      await updateDoc(doc(db, `online_leagues/${params.leagueId}/teams/${params.winnerBid.bidderUid}`), {
        ovrSkill: Math.min(100, params.currentWinnerOvr + params.recruit.ovrBonus),
        updatedAt: Date.now(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
      throw error;
    }
  },

  subscribeChat(leagueId: string, onData: (items: LeagueChatMessage[]) => void): () => void {
    const path = `online_leagues/${leagueId}/chat`;
    const q = query(collection(db, path), limit(60));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LeagueChatMessage);
        list.sort((a, b) => b.createdAt - a.createdAt);
        onData(list.slice(0, 50));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, path)
    );
  },

  async sendPresetChat(params: {
    leagueId: string;
    presetCode: string;
    matchupId?: string;
  }): Promise<void> {
    const user = auth.currentUser;
    if (!user) throw new Error('Sign in with your SizzlBrick Account to send locker room presets.');
    const preset = PRESET_CHAT_LINES.find((p) => p.code === params.presetCode);
    if (!preset) throw new Error('Invalid preset message.');
    const profile = sizzlbrickAccount.getSnapshot();
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `online_leagues/${params.leagueId}/chat/${messageId}`;
    const payload: LeagueChatMessage = {
      messageId,
      leagueId: params.leagueId,
      senderUid: user.uid,
      senderUsername: (profile.username || 'director').slice(0, 24),
      senderDisplayName: (profile.displayName || 'Director').slice(0, 40),
      senderPhotoURL: (profile.photoURL || 'sb:drum_major').slice(0, 1000),
      kind: preset.kind,
      presetCode: preset.code,
      text: preset.text,
      ...(params.matchupId ? { matchupId: params.matchupId } : {}),
      createdAt: Date.now(),
    };
    try {
      await setDoc(doc(db, path), payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  },

  async listBlockedUsers(): Promise<SizzlBrickBlockEdge[]> {
    const uid = auth.currentUser?.uid;
    if (!uid) return [];
    const path = 'sizzlbrick_blocks';
    try {
      const q = query(collection(db, path), where('uid', '==', uid), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as SizzlBrickBlockEdge);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async blockUser(targetUid: string, targetUsername: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid || targetUid === uid) return;
    const blockId = `${uid}__${targetUid}`;
    const path = `sizzlbrick_blocks/${blockId}`;
    try {
      await setDoc(doc(db, path), {
        uid,
        targetUid,
        targetUsername: (targetUsername || 'player').slice(0, 24),
        createdAt: Date.now(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  },

  async unblockUser(targetUid: string): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const blockId = `${uid}__${targetUid}`;
    const path = `sizzlbrick_blocks/${blockId}`;
    try {
      await deleteDoc(doc(db, path));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
      throw error;
    }
  },

  async reportPlayer(params: {
    targetUid: string;
    targetUsername?: string;
    leagueId?: string;
    reason: ReportReason;
    context?: string;
  }): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Sign in to submit a report.');
    const reportId = `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const path = `sizzlbrick_reports/${reportId}`;
    try {
      await setDoc(doc(db, path), {
        reportId,
        reporterUid: uid,
        targetUid: params.targetUid,
        ...(params.targetUsername ? { targetUsername: params.targetUsername.slice(0, 24) } : {}),
        ...(params.leagueId ? { leagueId: params.leagueId.slice(0, 80) } : {}),
        reason: params.reason,
        ...(params.context ? { context: params.context.slice(0, 200) } : {}),
        createdAt: Date.now(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
      throw error;
    }
  },
};
