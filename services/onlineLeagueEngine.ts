import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SCHOOL_NOUNS, SCHOOL_PREFIXES } from '../constants';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { DEFAULT_AVATAR_ID } from '../components/SizzlBrickAvatar';

export type LeagueVisibility = 'PUBLIC' | 'PRIVATE';
export type LeagueStatus = 'RECRUITING' | 'ACTIVE' | 'CHAMPIONSHIP' | 'COMPLETED';

export interface OnlineLeague {
  leagueId: string;
  name: string;
  visibility: LeagueVisibility;
  inviteCode: string;
  commissionerUid: string;
  commissionerUsername: string;
  status: LeagueStatus;
  currentWeek: number;
  totalWeeks: number;
  maxTeams: number;
  memberCount: number;
  weekDeadlineAt?: number;
  championBandName?: string;
  championUid?: string;
  spotlightSummary?: string;
  rivalryHeadline?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UserLeagueMembership {
  uid: string;
  leagueId: string;
  leagueName: string;
  bandName: string;
  visibility: LeagueVisibility;
  inviteCode: string;
  role: 'COMMISSIONER' | 'MEMBER';
  joinedAt: number;
  updatedAt: number;
}

export interface OnlineLeagueTeam {
  teamId: string;
  leagueId: string;
  ownerUid: string;
  isCpu: boolean;
  joinInviteCode?: string;
  username: string;
  displayName: string;
  photoURL: string;
  bandName: string;
  schoolName: string;
  mascot: string;
  style: string;
  primaryColor: string;
  secondaryColor: string;
  ovrSkill: number;
  rosterSize: number;
  lastWeekPrepDone: number;
  prepPracticeScore: number;
  prepRecruitScore: number;
  prepShowScore: number;
  showTheme: string;
  showSongTitle: string;
  showComplexity: number;
  rivalTeamId: string;
  updatedAt: number;
}

export interface OnlineLeagueMatchup {
  matchupId: string;
  leagueId: string;
  week: number;
  isChampionship: boolean;
  homeTeamId: string;
  awayTeamId: string;
  homeOwnerUid: string;
  awayOwnerUid: string;
  homeBandName: string;
  awayBandName: string;
  homeIsCpu: boolean;
  awayIsCpu: boolean;
  homeScore: number;
  awayScore: number;
  homePrepBonus: number;
  awayPrepBonus: number;
  homeAccuracy: number;
  awayAccuracy: number;
  homeSongTitle: string;
  awaySongTitle: string;
  homeSubmitted: boolean;
  awaySubmitted: boolean;
  homeAutoCpu: boolean;
  awayAutoCpu: boolean;
  winnerTeamId: string;
  status: 'PENDING' | 'FINAL';
  rivalryBoost: boolean;
  updatedAt: number;
}

export interface LeagueStandingRow {
  rank: number;
  team: OnlineLeagueTeam;
  wins: number;
  losses: number;
  winPct: number;
  pointsFor: number;
  pointsAgainst: number;
  diff: number;
  streakText: string;
  prepRating: number;
  rivalryHeat: number;
}

export interface LeagueRivalryPair {
  teamAId: string;
  teamBId: string;
  teamABand: string;
  teamBBand: string;
  heat: number;
  reason: string;
}

export interface GameDayScoreBreakdown {
  totalScore: number;
  skillComponent: number;
  prepComponent: number;
  showComponent: number;
  rhythmComponent: number;
  rivalryBonus: number;
}

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const CPU_MASCOTS = ['Tigers', 'Panthers', 'Eagles', 'Hornets', 'Bears', 'Knights', 'Falcons', 'Vikings', 'Jaguars', 'Lions', 'Thunder', 'Hurricanes'];
const CPU_THEMES = ['Golden Dynasty', 'Sonic Boom Tribute', 'Neon Precision', 'Heritage Celebration', 'Southern Thunder', 'Brass Majesty'];
const CPU_SONGS = ['Wipe Me Down', 'Right Above It', 'No Hands', 'Sound Of Success', 'Before I Let Go', 'ESPN Theme'];
const CPU_COLORS: Array<[string, string]> = [
  ['#dc2626', '#fbbf24'],
  ['#2563eb', '#f8fafc'],
  ['#7c3aed', '#f59e0b'],
  ['#059669', '#fde047'],
  ['#be123c', '#0f172a'],
  ['#ea580c', '#1e293b'],
  ['#0284c7', '#fb7185'],
  ['#4f46e5', '#34d399'],
];

export function generateInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  }
  return code;
}

export function normalizeInviteCode(raw: string): string {
  return (raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function deterministicHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function buildCpuLeagueTeam(params: {
  leagueId: string;
  cpuIndex: number;
  commissionerUid: string;
  usedNames?: Set<string>;
}): OnlineLeagueTeam {
  const { leagueId, cpuIndex, commissionerUid, usedNames } = params;
  const seed = deterministicHash(`${leagueId}_cpu_${cpuIndex}`);
  let schoolName = '';
  let attempts = 0;
  do {
    const pIdx = (seed + attempts * 7) % SCHOOL_PREFIXES.length;
    const nIdx = (Math.floor(seed / 13) + attempts * 5) % SCHOOL_NOUNS.length;
    schoolName = `${SCHOOL_PREFIXES[pIdx]} ${SCHOOL_NOUNS[nIdx]}`.slice(0, 75);
    attempts++;
  } while (usedNames && usedNames.has(schoolName) && attempts < 20);

  if (usedNames) usedNames.add(schoolName);

  const mascot = CPU_MASCOTS[seed % CPU_MASCOTS.length];
  const palette = CPU_COLORS[seed % CPU_COLORS.length];
  const baseOvr = 66 + (seed % 21); // 66..86 competitive baseline
  const rosterSize = 26 + (seed % 34);
  const now = Date.now();

  return {
    teamId: `cpu_${cpuIndex}`,
    leagueId,
    ownerUid: commissionerUid,
    isCpu: true,
    username: `cpu_director_${cpuIndex}`,
    displayName: `Coach CPU #${cpuIndex}`,
    photoURL: DEFAULT_AVATAR_ID,
    bandName: `${schoolName} Marching ${mascot}`.slice(0, 80),
    schoolName,
    mascot,
    style: seed % 4 === 0 ? 'Traditional/Military' : 'Show-Style',
    primaryColor: palette[0],
    secondaryColor: palette[1],
    ovrSkill: baseOvr,
    rosterSize,
    lastWeekPrepDone: 1,
    prepPracticeScore: 55 + (seed % 20),
    prepRecruitScore: 50 + (seed % 20),
    prepShowScore: 55 + (seed % 20),
    showTheme: CPU_THEMES[seed % CPU_THEMES.length],
    showSongTitle: CPU_SONGS[seed % CPU_SONGS.length],
    showComplexity: 60 + (seed % 25),
    rivalTeamId: '',
    updatedAt: now,
  };
}

/**
 * Round-robin schedule generator (circle method) guaranteeing every team plays
 * at most once per week across weeks 1..totalWeeks.
 */
export function generateSeasonSchedule(params: {
  leagueId: string;
  teams: OnlineLeagueTeam[];
  totalWeeks: number;
}): OnlineLeagueMatchup[] {
  const { leagueId, teams, totalWeeks } = params;
  if (teams.length < 2) {
    throw new Error('At least 2 bands are required to start a league season.');
  }

  const list = [...teams];
  const isOdd = list.length % 2 === 1;
  if (isOdd) {
    // Callers ensure CPU fills odd slots before scheduling, but guard gracefully just in case
    list.pop();
  }

  const n = list.length;
  const matchups: OnlineLeagueMatchup[] = [];
  const fixed = list[0];
  let rotating = list.slice(1);
  const now = Date.now();

  for (let week = 1; week <= totalWeeks; week++) {
    const order = [fixed, ...rotating];
    const pairsPerWeek = n / 2;
    for (let i = 0; i < pairsPerWeek; i++) {
      const t1 = order[i];
      const t2 = order[n - 1 - i];
      const flipHome = (week + i) % 2 === 1;
      const home = flipHome ? t2 : t1;
      const away = flipHome ? t1 : t2;
      const isRivalry = home.rivalTeamId === away.teamId || away.rivalTeamId === home.teamId;

      matchups.push({
        matchupId: `w${week}_${i}`,
        leagueId,
        week,
        isChampionship: false,
        homeTeamId: home.teamId,
        awayTeamId: away.teamId,
        homeOwnerUid: home.ownerUid,
        awayOwnerUid: away.ownerUid,
        homeBandName: home.bandName.slice(0, 80),
        awayBandName: away.bandName.slice(0, 80),
        homeIsCpu: home.isCpu,
        awayIsCpu: away.isCpu,
        homeScore: 0,
        awayScore: 0,
        homePrepBonus: 0,
        awayPrepBonus: 0,
        homeAccuracy: 0,
        awayAccuracy: 0,
        homeSongTitle: home.showSongTitle || 'Halftime Show',
        awaySongTitle: away.showSongTitle || 'Stand Groove',
        homeSubmitted: false,
        awaySubmitted: false,
        homeAutoCpu: false,
        awayAutoCpu: false,
        winnerTeamId: '',
        status: 'PENDING',
        rivalryBoost: isRivalry,
        updatedAt: now,
      });
    }
    // Rotate clockwise
    rotating = [rotating[rotating.length - 1], ...rotating.slice(0, rotating.length - 1)];
  }

  return matchups;
}

export function calculateGameDayBattleScore(params: {
  ovrSkill: number;
  prepPracticeScore: number;
  prepRecruitScore: number;
  prepShowScore: number;
  rhythmRawScore: number;
  accuracyPct: number;
  crowdEnergy: number;
  isRivalry?: boolean;
}): GameDayScoreBreakdown {
  const skillComponent = Math.round(Math.max(10, Math.min(100, params.ovrSkill)) * 0.28 * 10) / 10; // up to 28
  const avgPrep =
    (Math.max(0, Math.min(100, params.prepPracticeScore)) +
      Math.max(0, Math.min(100, params.prepRecruitScore)) +
      Math.max(0, Math.min(100, params.prepShowScore))) /
    3;
  const prepComponent = Math.round(avgPrep * 0.22 * 10) / 10; // up to 22
  const showComponent = Math.round(Math.max(0, Math.min(100, params.prepShowScore)) * 0.14 * 10) / 10; // up to 14

  const accNorm = params.accuracyPct > 1 ? Math.min(1, params.accuracyPct / 100) : Math.max(0, params.accuracyPct);
  const crowdNorm = Math.max(0, Math.min(100, params.crowdEnergy)) / 100;
  const scoreNorm = Math.min(1, Math.max(0, params.rhythmRawScore) / 15000);
  const rhythmComponent = Math.round((accNorm * 22 + crowdNorm * 10 + scoreNorm * 4) * 10) / 10; // up to 36
  const rivalryBonus = params.isRivalry ? 2.5 : 0;

  const totalScore = Math.round((skillComponent + prepComponent + showComponent + rhythmComponent + rivalryBonus) * 10) / 10;
  return {
    totalScore,
    skillComponent,
    prepComponent,
    showComponent,
    rhythmComponent,
    rivalryBonus,
  };
}

export function simulateCpuTeamPrep(team: OnlineLeagueTeam, week: number): Partial<OnlineLeagueTeam> {
  const h = deterministicHash(`${team.leagueId}_${team.teamId}_prep_w${week}`);
  const practiceGain = 6 + (h % 9);
  const recruitGain = 5 + ((h >> 3) % 8);
  const showGain = 6 + ((h >> 6) % 9);
  const ovrGain = 1 + ((h >> 9) % 2);
  return {
    lastWeekPrepDone: week,
    prepPracticeScore: Math.min(100, Math.round(team.prepPracticeScore * 0.65 + 25 + practiceGain)),
    prepRecruitScore: Math.min(100, Math.round(team.prepRecruitScore * 0.65 + 24 + recruitGain)),
    prepShowScore: Math.min(100, Math.round(team.prepShowScore * 0.65 + 25 + showGain)),
    ovrSkill: Math.min(99, team.ovrSkill + ovrGain),
    rosterSize: Math.min(160, team.rosterSize + ((h >> 12) % 3)),
    updatedAt: Date.now(),
  };
}

export function simulateCpuBattlePerformance(
  team: OnlineLeagueTeam,
  seedKey: string,
  isRivalry = false
): {
  breakdown: GameDayScoreBreakdown;
  accuracyPct: number;
  songTitle: string;
} {
  const h = deterministicHash(seedKey);
  const variance = ((h % 19) - 9) / 100; // -9% .. +9%
  const accBase = 0.72 + (team.ovrSkill / 100) * 0.22 + variance;
  const accuracyPct = Math.round(Math.max(58, Math.min(97, accBase * 100)));
  const crowdEnergy = Math.round(Math.max(55, Math.min(96, 62 + team.prepShowScore * 0.3 + (h % 11))));
  const rhythmRawScore = Math.round(4500 + team.ovrSkill * 75 + (h % 2800));
  const breakdown = calculateGameDayBattleScore({
    ovrSkill: team.ovrSkill,
    prepPracticeScore: team.prepPracticeScore,
    prepRecruitScore: team.prepRecruitScore,
    prepShowScore: team.prepShowScore,
    rhythmRawScore,
    accuracyPct,
    crowdEnergy,
    isRivalry,
  });

  return {
    breakdown,
    accuracyPct,
    songTitle: team.showSongTitle || CPU_SONGS[h % CPU_SONGS.length],
  };
}

export function computeLeagueStandings(
  teams: OnlineLeagueTeam[],
  matchups: OnlineLeagueMatchup[]
): LeagueStandingRow[] {
  const stats = new Map<
    string,
    { wins: number; losses: number; pf: number; pa: number; results: ('W' | 'L')[] }
  >();
  for (const t of teams) {
    stats.set(t.teamId, { wins: 0, losses: 0, pf: 0, pa: 0, results: [] });
  }

  const ordered = [...matchups].sort((a, b) => a.week - b.week);
  for (const m of ordered) {
    if (m.status !== 'FINAL' || m.isChampionship) continue;
    const hs = stats.get(m.homeTeamId);
    const as = stats.get(m.awayTeamId);
    if (hs) {
      hs.pf += m.homeScore;
      hs.pa += m.awayScore;
      if (m.winnerTeamId === m.homeTeamId) {
        hs.wins++;
        hs.results.push('W');
      } else {
        hs.losses++;
        hs.results.push('L');
      }
    }
    if (as) {
      as.pf += m.awayScore;
      as.pa += m.homeScore;
      if (m.winnerTeamId === m.awayTeamId) {
        as.wins++;
        as.results.push('W');
      } else {
        as.losses++;
        as.results.push('L');
      }
    }
  }

  const rivalries = computeLeagueRivalries(teams, matchups);
  const heatByTeam = new Map<string, number>();
  for (const r of rivalries) {
    heatByTeam.set(r.teamAId, Math.max(heatByTeam.get(r.teamAId) || 0, r.heat));
    heatByTeam.set(r.teamBId, Math.max(heatByTeam.get(r.teamBId) || 0, r.heat));
  }

  const rows: LeagueStandingRow[] = teams.map((team) => {
    const st = stats.get(team.teamId) || { wins: 0, losses: 0, pf: 0, pa: 0, results: [] };
    const totalGames = st.wins + st.losses;
    const winPct = totalGames > 0 ? st.wins / totalGames : 0;

    let streakText = 'EVEN';
    if (st.results.length > 0) {
      const last = st.results[st.results.length - 1];
      let count = 0;
      for (let i = st.results.length - 1; i >= 0 && st.results[i] === last; i--) {
        count++;
      }
      streakText = `${last}${count}`;
    }

    const prepRating = Math.round((team.prepPracticeScore + team.prepRecruitScore + team.prepShowScore) / 3);
    return {
      rank: 0,
      team,
      wins: st.wins,
      losses: st.losses,
      winPct,
      pointsFor: Math.round(st.pf * 10) / 10,
      pointsAgainst: Math.round(st.pa * 10) / 10,
      diff: Math.round((st.pf - st.pa) * 10) / 10,
      streakText,
      prepRating,
      rivalryHeat: heatByTeam.get(team.teamId) || 0,
    };
  });

  rows.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (b.diff !== a.diff) return b.diff - a.diff;
    if (b.pointsFor !== a.pointsFor) return b.pointsFor - a.pointsFor;
    return b.team.ovrSkill - a.team.ovrSkill;
  });

  rows.forEach((row, idx) => {
    row.rank = idx + 1;
  });
  return rows;
}

export function computeLeagueRivalries(
  teams: OnlineLeagueTeam[],
  matchups: OnlineLeagueMatchup[]
): LeagueRivalryPair[] {
  const teamMap = new Map(teams.map((t) => [t.teamId, t]));
  const pairMap = new Map<string, LeagueRivalryPair>();

  const keyFor = (a: string, b: string) => (a < b ? `${a}__${b}` : `${b}__${a}`);

  for (const t of teams) {
    if (t.rivalTeamId && teamMap.has(t.rivalTeamId)) {
      const other = teamMap.get(t.rivalTeamId)!;
      const k = keyFor(t.teamId, other.teamId);
      pairMap.set(k, {
        teamAId: t.teamId < other.teamId ? t.teamId : other.teamId,
        teamBId: t.teamId < other.teamId ? other.teamId : t.teamId,
        teamABand: t.teamId < other.teamId ? t.bandName : other.bandName,
        teamBBand: t.teamId < other.teamId ? other.bandName : t.bandName,
        heat: 55,
        reason: 'Declared League Rivalry',
      });
    }
  }

  for (const m of matchups) {
    if (m.status !== 'FINAL') continue;
    const k = keyFor(m.homeTeamId, m.awayTeamId);
    const margin = Math.abs(m.homeScore - m.awayScore);
    const prev = pairMap.get(k);
    let addHeat = 15;
    let reason = 'Conference Clash';
    if (margin <= 4) {
      addHeat = 45;
      reason = `Instant Classic (${margin.toFixed(1)} pt thriller)`;
    } else if (margin <= 9) {
      addHeat = 28;
      reason = `Tight Battle (${margin.toFixed(1)} pt gap)`;
    }
    if (m.isChampionship) {
      addHeat += 35;
      reason = 'Championship Bowl Rematch';
    }

    if (prev) {
      prev.heat = Math.min(100, prev.heat + addHeat);
      prev.reason = reason;
    } else {
      const aFirst = m.homeTeamId < m.awayTeamId;
      pairMap.set(k, {
        teamAId: aFirst ? m.homeTeamId : m.awayTeamId,
        teamBId: aFirst ? m.awayTeamId : m.homeTeamId,
        teamABand: aFirst ? m.homeBandName : m.awayBandName,
        teamBBand: aFirst ? m.awayBandName : m.homeBandName,
        heat: Math.min(100, 30 + addHeat),
        reason,
      });
    }
  }

  return Array.from(pairMap.values()).sort((a, b) => b.heat - a.heat);
}

export function computeHalftimeSpotlight(
  teams: OnlineLeagueTeam[],
  matchups: OnlineLeagueMatchup[]
): string {
  const finals = matchups.filter((m) => m.status === 'FINAL');
  if (finals.length === 0) {
    const topOvr = [...teams].sort((a, b) => b.ovrSkill - a.ovrSkill)[0];
    return topOvr
      ? `Preseason Watch: ${topOvr.bandName} (${topOvr.ovrSkill} OVR) leads power rankings.`
      : 'Week 1 kickoffs incoming across the league!';
  }
  let bestBand = '';
  let bestScore = -1;
  let bestWeek = 1;
  for (const m of finals) {
    if (m.homeScore > bestScore) {
      bestScore = m.homeScore;
      bestBand = m.homeBandName;
      bestWeek = m.week;
    }
    if (m.awayScore > bestScore) {
      bestScore = m.awayScore;
      bestBand = m.awayBandName;
      bestWeek = m.week;
    }
  }
  return `Halftime Spotlight (Wk ${bestWeek}): ${bestBand} dropped a league-best ${bestScore.toFixed(1)} pts!`;
}

export interface MyBandCreatePayload {
  bandName: string;
  schoolName: string;
  mascot: string;
  style: string;
  primaryColor: string;
  secondaryColor: string;
  ovrSkill: number;
  rosterSize: number;
  username: string;
  displayName: string;
  photoURL: string;
  showSongTitle?: string;
}

class OnlineLeagueService {
  private requireUid(): string {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) {
      throw new Error('Sign in with a SizzlBrick Account or Cloud Guest from the top badge to join or host Online Leagues.');
    }
    return uid;
  }

  async listPublicLeagues(): Promise<OnlineLeague[]> {
    if (!db) return [];
    try {
      const q = query(collection(db, 'online_leagues'), where('visibility', '==', 'PUBLIC'), limit(30));
      const snap = await getDocs(q);
      const list: OnlineLeague[] = [];
      snap.forEach((d) => list.push(d.data() as OnlineLeague));
      return list.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'online_leagues');
    }
  }

  async listMyLeagues(uid: string): Promise<UserLeagueMembership[]> {
    if (!db || !uid) return [];
    try {
      const q = query(collection(db, 'user_leagues'), where('uid', '==', uid), limit(30));
      const snap = await getDocs(q);
      const list: UserLeagueMembership[] = [];
      snap.forEach((d) => list.push(d.data() as UserLeagueMembership));
      return list.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'user_leagues');
    }
  }

  async lookupInviteCode(rawCode: string): Promise<{ leagueId: string; leagueName: string; visibility: LeagueVisibility } | null> {
    if (!db) return null;
    const code = normalizeInviteCode(rawCode);
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      throw new Error('Enter a 6-character invite code (letters & numbers).');
    }
    const snap = await getDoc(doc(db, 'league_invites', code));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      leagueId: d.leagueId,
      leagueName: d.leagueName,
      visibility: d.visibility,
    };
  }

  async createLeague(params: {
    name: string;
    visibility: LeagueVisibility;
    totalWeeks: number;
    maxTeams: number;
    myBand: MyBandCreatePayload;
  }): Promise<{ league: OnlineLeague; inviteCode: string }> {
    const uid = this.requireUid();
    const now = Date.now();
    const cleanName = params.name.trim().slice(0, 60);
    if (cleanName.length < 3) {
      throw new Error('League name must be at least 3 characters.');
    }

    const totalWeeks = Math.max(4, Math.min(10, Math.round(params.totalWeeks || 6)));
    const maxTeams = Math.max(4, Math.min(16, Math.round(params.maxTeams || 8)));
    const inviteCode = generateInviteCode();
    const leagueId = `lg_${now}_${Math.floor(1000 + Math.random() * 8999)}`;

    const league: OnlineLeague = {
      leagueId,
      name: cleanName,
      visibility: params.visibility,
      inviteCode,
      commissionerUid: uid,
      commissionerUsername: params.myBand.username.slice(0, 24),
      status: 'RECRUITING',
      currentWeek: 1,
      totalWeeks,
      maxTeams,
      memberCount: 1,
      weekDeadlineAt: now + 7 * 24 * 60 * 60 * 1000,
      championBandName: '',
      championUid: '',
      spotlightSummary: `${params.myBand.bandName} founded ${cleanName}! Recruiting bands for Week 1.`,
      rivalryHeadline: 'Opening matchups form once the Commissioner starts Week 1.',
      createdAt: now,
      updatedAt: now,
    };

    const team: OnlineLeagueTeam = {
      teamId: uid,
      leagueId,
      ownerUid: uid,
      isCpu: false,
      joinInviteCode: inviteCode,
      username: params.myBand.username.slice(0, 24),
      displayName: params.myBand.displayName.slice(0, 40),
      photoURL: (params.myBand.photoURL || DEFAULT_AVATAR_ID).slice(0, 1000),
      bandName: params.myBand.bandName.trim().slice(0, 80),
      schoolName: params.myBand.schoolName.trim().slice(0, 80),
      mascot: (params.myBand.mascot || 'Sound').trim().slice(0, 40),
      style: (params.myBand.style || 'Show-Style').slice(0, 40),
      primaryColor: params.myBand.primaryColor || '#eab308',
      secondaryColor: params.myBand.secondaryColor || '#1e293b',
      ovrSkill: Math.max(40, Math.min(99, Math.round(params.myBand.ovrSkill || 74))),
      rosterSize: Math.max(12, Math.min(200, Math.round(params.myBand.rosterSize || 32))),
      lastWeekPrepDone: 0,
      prepPracticeScore: 55,
      prepRecruitScore: 55,
      prepShowScore: 55,
      showTheme: 'Season Opener Spectacular',
      showSongTitle: (params.myBand.showSongTitle || 'Wipe Me Down').slice(0, 80),
      showComplexity: 65,
      rivalTeamId: '',
      updatedAt: now,
    };

    const membership: UserLeagueMembership = {
      uid,
      leagueId,
      leagueName: cleanName,
      bandName: team.bandName,
      visibility: params.visibility,
      inviteCode,
      role: 'COMMISSIONER',
      joinedAt: now,
      updatedAt: now,
    };

    try {
      // Create parent league first so subcollection rule exists() passes cleanly
      await setDoc(doc(db, 'online_leagues', leagueId), league);
      await Promise.all([
        setDoc(doc(db, 'online_leagues', leagueId, 'teams', uid), team),
        setDoc(doc(db, 'league_invites', inviteCode), {
          code: inviteCode,
          leagueId,
          leagueName: cleanName,
          visibility: params.visibility,
          commissionerUid: uid,
          createdAt: now,
        }),
        setDoc(doc(db, 'user_leagues', `${uid}__${leagueId}`), membership),
      ]);
      return { league, inviteCode };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `online_leagues/${leagueId}`);
    }
  }

  async joinLeague(params: {
    leagueId: string;
    inviteCode?: string;
    myBand: MyBandCreatePayload;
  }): Promise<void> {
    const uid = this.requireUid();
    const leagueRef = doc(db, 'online_leagues', params.leagueId);
    const leagueSnap = await getDoc(leagueRef);
    if (!leagueSnap.exists()) {
      throw new Error('That league no longer exists.');
    }
    const league = leagueSnap.data() as OnlineLeague;
    if (league.status !== 'RECRUITING') {
      throw new Error('This league has already started its season.');
    }
    if (league.memberCount >= league.maxTeams) {
      throw new Error('This league is full!');
    }

    const cleanCode = normalizeInviteCode(params.inviteCode || '');
    if (league.visibility === 'PRIVATE' && cleanCode !== league.inviteCode) {
      throw new Error('Invalid invite code for this private league.');
    }

    const existingTeamSnap = await getDoc(doc(db, 'online_leagues', params.leagueId, 'teams', uid));
    if (existingTeamSnap.exists()) {
      // Ensure user_leagues index exists and return cleanly
      await setDoc(doc(db, 'user_leagues', `${uid}__${params.leagueId}`), {
        uid,
        leagueId: league.leagueId,
        leagueName: league.name,
        bandName: existingTeamSnap.data().bandName || params.myBand.bandName,
        visibility: league.visibility,
        inviteCode: league.inviteCode,
        role: league.commissionerUid === uid ? 'COMMISSIONER' : 'MEMBER',
        joinedAt: existingTeamSnap.data().updatedAt || Date.now(),
        updatedAt: Date.now(),
      });
      return;
    }

    const now = Date.now();
    const team: OnlineLeagueTeam = {
      teamId: uid,
      leagueId: league.leagueId,
      ownerUid: uid,
      isCpu: false,
      joinInviteCode: league.visibility === 'PRIVATE' ? cleanCode : league.inviteCode,
      username: params.myBand.username.slice(0, 24),
      displayName: params.myBand.displayName.slice(0, 40),
      photoURL: (params.myBand.photoURL || DEFAULT_AVATAR_ID).slice(0, 1000),
      bandName: params.myBand.bandName.trim().slice(0, 80),
      schoolName: params.myBand.schoolName.trim().slice(0, 80),
      mascot: (params.myBand.mascot || 'Sound').trim().slice(0, 40),
      style: (params.myBand.style || 'Show-Style').slice(0, 40),
      primaryColor: params.myBand.primaryColor || '#3b82f6',
      secondaryColor: params.myBand.secondaryColor || '#facc15',
      ovrSkill: Math.max(40, Math.min(99, Math.round(params.myBand.ovrSkill || 74))),
      rosterSize: Math.max(12, Math.min(200, Math.round(params.myBand.rosterSize || 32))),
      lastWeekPrepDone: 0,
      prepPracticeScore: 55,
      prepRecruitScore: 55,
      prepShowScore: 55,
      showTheme: 'Season Opener Spectacular',
      showSongTitle: (params.myBand.showSongTitle || 'Right Above It').slice(0, 80),
      showComplexity: 65,
      rivalTeamId: '',
      updatedAt: now,
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'online_leagues', league.leagueId, 'teams', uid), team);
      batch.update(leagueRef, {
        memberCount: league.memberCount + 1,
        updatedAt: now,
      });
      batch.set(doc(db, 'user_leagues', `${uid}__${league.leagueId}`), {
        uid,
        leagueId: league.leagueId,
        leagueName: league.name,
        bandName: team.bandName,
        visibility: league.visibility,
        inviteCode: league.inviteCode,
        role: 'MEMBER',
        joinedAt: now,
        updatedAt: now,
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `online_leagues/${league.leagueId}/teams/${uid}`);
    }
  }

  async loadLeagueWorkspace(leagueId: string): Promise<{
    league: OnlineLeague;
    teams: OnlineLeagueTeam[];
    matchups: OnlineLeagueMatchup[];
  }> {
    if (!db) throw new Error('Firestore not initialized.');
    try {
      const [leagueSnap, teamsSnap, matchupsSnap] = await Promise.all([
        getDoc(doc(db, 'online_leagues', leagueId)),
        getDocs(query(collection(db, 'online_leagues', leagueId, 'teams'), limit(20))),
        getDocs(query(collection(db, 'online_leagues', leagueId, 'matchups'), limit(120))),
      ]);
      if (!leagueSnap.exists()) {
        throw new Error('League not found or access restricted.');
      }
      const teams: OnlineLeagueTeam[] = [];
      teamsSnap.forEach((d) => teams.push(d.data() as OnlineLeagueTeam));
      const matchups: OnlineLeagueMatchup[] = [];
      matchupsSnap.forEach((d) => matchups.push(d.data() as OnlineLeagueMatchup));
      return {
        league: leagueSnap.data() as OnlineLeague,
        teams,
        matchups: matchups.sort((a, b) => a.week - b.week),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `online_leagues/${leagueId}`);
    }
  }

  async startSeason(params: {
    league: OnlineLeague;
    teams: OnlineLeagueTeam[];
    fillWithCpu: boolean;
  }): Promise<void> {
    const uid = this.requireUid();
    if (params.league.commissionerUid !== uid) {
      throw new Error('Only the League Commissioner can start the season.');
    }
    if (params.league.status !== 'RECRUITING') {
      throw new Error('Season is already underway.');
    }

    const now = Date.now();
    const allTeams = [...params.teams];
    const usedNames = new Set(allTeams.map((t) => t.schoolName));
    const cpuToCreate: OnlineLeagueTeam[] = [];

    const targetCount = params.fillWithCpu
      ? params.league.maxTeams
      : allTeams.length < 4
        ? 4
        : allTeams.length % 2 === 1
          ? Math.min(params.league.maxTeams, allTeams.length + 1)
          : allTeams.length;

    let cpuIdx = 1;
    while (allTeams.length < targetCount) {
      const candidate = buildCpuLeagueTeam({
        leagueId: params.league.leagueId,
        cpuIndex: cpuIdx++,
        commissionerUid: uid,
        usedNames,
      });
      allTeams.push(candidate);
      cpuToCreate.push(candidate);
    }

    const schedule = generateSeasonSchedule({
      leagueId: params.league.leagueId,
      teams: allTeams,
      totalWeeks: params.league.totalWeeks,
    });

    try {
      const batch = writeBatch(db);
      for (const c of cpuToCreate) {
        batch.set(doc(db, 'online_leagues', params.league.leagueId, 'teams', c.teamId), c);
      }
      for (const m of schedule) {
        batch.set(doc(db, 'online_leagues', params.league.leagueId, 'matchups', m.matchupId), m);
      }
      batch.update(doc(db, 'online_leagues', params.league.leagueId), {
        status: 'ACTIVE',
        currentWeek: 1,
        memberCount: allTeams.length,
        weekDeadlineAt: now + 7 * 24 * 60 * 60 * 1000,
        spotlightSummary: computeHalftimeSpotlight(allTeams, []),
        rivalryHeadline: `Week 1 Underway! ${allTeams.length} bands competing for the title.`,
        updatedAt: now,
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `online_leagues/${params.league.leagueId}`);
    }
  }

  async updateWeeklyPrep(params: {
    leagueId: string;
    teamId: string;
    patch: Partial<OnlineLeagueTeam>;
  }): Promise<void> {
    this.requireUid();
    if (!db) return;
    try {
      await updateDoc(doc(db, 'online_leagues', params.leagueId, 'teams', params.teamId), {
        ...params.patch,
        updatedAt: Date.now(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `online_leagues/${params.leagueId}/teams/${params.teamId}`);
    }
  }

  async submitMatchupPerformance(params: {
    league: OnlineLeague;
    matchup: OnlineLeagueMatchup;
    myTeam: OnlineLeagueTeam;
    oppTeam: OnlineLeagueTeam;
    breakdown: GameDayScoreBreakdown;
    accuracyPct: number;
    songTitle: string;
  }): Promise<{ finalScore: number; oppFinalScore: number | null; resolved: boolean }> {
    const uid = this.requireUid();
    const { league, matchup, myTeam, oppTeam, breakdown, accuracyPct, songTitle } = params;
    if (matchup.status === 'FINAL') {
      throw new Error('This matchup has already finalized.');
    }

    const isHome = matchup.homeTeamId === myTeam.teamId && matchup.homeOwnerUid === uid;
    const isAway = matchup.awayTeamId === myTeam.teamId && matchup.awayOwnerUid === uid;
    if (!isHome && !isAway) {
      throw new Error('You can only play matchups for your own band.');
    }

    const now = Date.now();
    const patch: Record<string, any> = { updatedAt: now };

    if (isHome) {
      patch.homeScore = breakdown.totalScore;
      patch.homePrepBonus = breakdown.prepComponent + breakdown.showComponent;
      patch.homeAccuracy = Math.round(accuracyPct);
      patch.homeSongTitle = songTitle.slice(0, 80);
      patch.homeSubmitted = true;

      if (matchup.awayIsCpu && !matchup.awaySubmitted) {
        const cpuRes = simulateCpuBattlePerformance(oppTeam, `${matchup.leagueId}_${matchup.matchupId}_cpu`, matchup.rivalryBoost);
        patch.awayScore = cpuRes.breakdown.totalScore;
        patch.awayPrepBonus = cpuRes.breakdown.prepComponent + cpuRes.breakdown.showComponent;
        patch.awayAccuracy = cpuRes.accuracyPct;
        patch.awaySongTitle = cpuRes.songTitle.slice(0, 80);
        patch.awaySubmitted = true;
        patch.awayAutoCpu = true;
      }
    } else {
      patch.awayScore = breakdown.totalScore;
      patch.awayPrepBonus = breakdown.prepComponent + breakdown.showComponent;
      patch.awayAccuracy = Math.round(accuracyPct);
      patch.awaySongTitle = songTitle.slice(0, 80);
      patch.awaySubmitted = true;

      if (matchup.homeIsCpu && !matchup.homeSubmitted) {
        const cpuRes = simulateCpuBattlePerformance(oppTeam, `${matchup.leagueId}_${matchup.matchupId}_cpu`, matchup.rivalryBoost);
        patch.homeScore = cpuRes.breakdown.totalScore;
        patch.homePrepBonus = cpuRes.breakdown.prepComponent + cpuRes.breakdown.showComponent;
        patch.homeAccuracy = cpuRes.accuracyPct;
        patch.homeSongTitle = cpuRes.songTitle.slice(0, 80);
        patch.homeSubmitted = true;
        patch.homeAutoCpu = true;
      }
    }

    const finalHomeScore = patch.homeScore ?? matchup.homeScore;
    const finalAwayScore = patch.awayScore ?? matchup.awayScore;
    const homeReady = patch.homeSubmitted ?? matchup.homeSubmitted;
    const awayReady = patch.awaySubmitted ?? matchup.awaySubmitted;
    const resolved = Boolean(homeReady && awayReady);

    if (resolved) {
      patch.status = 'FINAL';
      patch.winnerTeamId = finalHomeScore >= finalAwayScore ? matchup.homeTeamId : matchup.awayTeamId;
    }

    try {
      await updateDoc(doc(db, 'online_leagues', league.leagueId, 'matchups', matchup.matchupId), patch);

      if (resolved) {
        const updatedMatchup: OnlineLeagueMatchup = { ...matchup, ...patch } as OnlineLeagueMatchup;
        const winnerName =
          updatedMatchup.winnerTeamId === matchup.homeTeamId ? matchup.homeBandName : matchup.awayBandName;
        const margin = Math.abs(finalHomeScore - finalAwayScore).toFixed(1);
        const headline = `${winnerName} edged ${
          updatedMatchup.winnerTeamId === matchup.homeTeamId ? matchup.awayBandName : matchup.homeBandName
        } by ${margin} pts in Wk ${matchup.week}!`;

        const leaguePatch: Record<string, any> = {
          spotlightSummary: `Wk ${matchup.week} Standout: ${myTeam.bandName} scored ${breakdown.totalScore.toFixed(1)} pts (${Math.round(accuracyPct)}% acc).`,
          rivalryHeadline: headline.slice(0, 240),
          updatedAt: now,
        };

        if (matchup.isChampionship) {
          leaguePatch.status = 'COMPLETED';
          leaguePatch.championBandName = winnerName.slice(0, 80);
          leaguePatch.championUid =
            updatedMatchup.winnerTeamId === matchup.homeTeamId ? matchup.homeOwnerUid : matchup.awayOwnerUid;
        }

        await updateDoc(doc(db, 'online_leagues', league.leagueId), leaguePatch);
      }

      return {
        finalScore: breakdown.totalScore,
        oppFinalScore: resolved ? (isHome ? finalAwayScore : finalHomeScore) : null,
        resolved,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `online_leagues/${league.leagueId}/matchups/${matchup.matchupId}`);
    }
  }

  async advanceWeekWithCpuFallback(params: {
    league: OnlineLeague;
    teams: OnlineLeagueTeam[];
    matchups: OnlineLeagueMatchup[];
  }): Promise<{ cpuSimulatedCount: number; nextStatus: LeagueStatus }> {
    const uid = this.requireUid();
    const { league, teams, matchups } = params;
    if (league.commissionerUid !== uid) {
      throw new Error('Only the League Commissioner can advance the week.');
    }
    if (league.status === 'COMPLETED') {
      throw new Error('This season is already completed.');
    }

    const now = Date.now();
    const teamMap = new Map(teams.map((t) => [t.teamId, t]));
    const weekMatchups = matchups.filter((m) => m.week === league.currentWeek);
    let cpuSimulatedCount = 0;

    const batch = writeBatch(db);
    const simulatedUpdates: OnlineLeagueMatchup[] = [...matchups];

    for (const m of weekMatchups) {
      if (m.status === 'FINAL') continue;
      const homeTeam = teamMap.get(m.homeTeamId);
      const awayTeam = teamMap.get(m.awayTeamId);
      if (!homeTeam || !awayTeam) continue;

      const patch: Record<string, any> = { updatedAt: now };

      if (!m.homeSubmitted) {
        const cpuPrep = simulateCpuTeamPrep(homeTeam, league.currentWeek);
        Object.assign(homeTeam, cpuPrep);
        batch.update(doc(db, 'online_leagues', league.leagueId, 'teams', homeTeam.teamId), cpuPrep);
        const res = simulateCpuBattlePerformance(homeTeam, `${league.leagueId}_${m.matchupId}_auto_h`, m.rivalryBoost);
        patch.homeScore = res.breakdown.totalScore;
        patch.homePrepBonus = res.breakdown.prepComponent + res.breakdown.showComponent;
        patch.homeAccuracy = res.accuracyPct;
        patch.homeSongTitle = res.songTitle.slice(0, 80);
        patch.homeSubmitted = true;
        patch.homeAutoCpu = true;
        cpuSimulatedCount++;
      }

      if (!m.awaySubmitted) {
        const cpuPrep = simulateCpuTeamPrep(awayTeam, league.currentWeek);
        Object.assign(awayTeam, cpuPrep);
        batch.update(doc(db, 'online_leagues', league.leagueId, 'teams', awayTeam.teamId), cpuPrep);
        const res = simulateCpuBattlePerformance(awayTeam, `${league.leagueId}_${m.matchupId}_auto_a`, m.rivalryBoost);
        patch.awayScore = res.breakdown.totalScore;
        patch.awayPrepBonus = res.breakdown.prepComponent + res.breakdown.showComponent;
        patch.awayAccuracy = res.accuracyPct;
        patch.awaySongTitle = res.songTitle.slice(0, 80);
        patch.awaySubmitted = true;
        patch.awayAutoCpu = true;
        cpuSimulatedCount++;
      }

      const finalHome = patch.homeScore ?? m.homeScore;
      const finalAway = patch.awayScore ?? m.awayScore;
      patch.status = 'FINAL';
      patch.winnerTeamId = finalHome >= finalAway ? m.homeTeamId : m.awayTeamId;

      batch.update(doc(db, 'online_leagues', league.leagueId, 'matchups', m.matchupId), patch);
      const idx = simulatedUpdates.findIndex((x) => x.matchupId === m.matchupId);
      if (idx >= 0) simulatedUpdates[idx] = { ...m, ...patch } as OnlineLeagueMatchup;
    }

    // Also advance remaining CPU teams' prep for the upcoming week
    if (league.currentWeek < league.totalWeeks) {
      for (const t of teams) {
        if (t.isCpu) {
          const nextPrep = simulateCpuTeamPrep(t, league.currentWeek + 1);
          batch.update(doc(db, 'online_leagues', league.leagueId, 'teams', t.teamId), nextPrep);
        }
      }
    }

    const spotlight = computeHalftimeSpotlight(teams, simulatedUpdates);
    const rivalries = computeLeagueRivalries(teams, simulatedUpdates);
    const topRivalry = rivalries[0]
      ? `Hottest Rivalry: ${rivalries[0].teamABand} vs ${rivalries[0].teamBBand} (${rivalries[0].reason})`
      : 'Championship race heating up!';

    let nextStatus: LeagueStatus = league.status;

    if (league.currentWeek < league.totalWeeks) {
      nextStatus = 'ACTIVE';
      batch.update(doc(db, 'online_leagues', league.leagueId), {
        currentWeek: league.currentWeek + 1,
        status: 'ACTIVE',
        weekDeadlineAt: now + 7 * 24 * 60 * 60 * 1000,
        spotlightSummary: spotlight.slice(0, 240),
        rivalryHeadline: topRivalry.slice(0, 240),
        updatedAt: now,
      });
    } else if (league.currentWeek === league.totalWeeks) {
      // Seed the Championship Bowl (#1 vs #2)!
      const standings = computeLeagueStandings(teams, simulatedUpdates);
      const seed1 = standings[0]?.team;
      const seed2 = standings[1]?.team;
      if (seed1 && seed2) {
        const champWeek = league.totalWeeks + 1;
        const champMatchup: OnlineLeagueMatchup = {
          matchupId: `champ_${champWeek}`,
          leagueId: league.leagueId,
          week: champWeek,
          isChampionship: true,
          homeTeamId: seed1.teamId,
          awayTeamId: seed2.teamId,
          homeOwnerUid: seed1.ownerUid,
          awayOwnerUid: seed2.ownerUid,
          homeBandName: seed1.bandName.slice(0, 80),
          awayBandName: seed2.bandName.slice(0, 80),
          homeIsCpu: seed1.isCpu,
          awayIsCpu: seed2.isCpu,
          homeScore: 0,
          awayScore: 0,
          homePrepBonus: 0,
          awayPrepBonus: 0,
          homeAccuracy: 0,
          awayAccuracy: 0,
          homeSongTitle: seed1.showSongTitle || 'Championship Finale',
          awaySongTitle: seed2.showSongTitle || 'Championship Finale',
          homeSubmitted: false,
          awaySubmitted: false,
          homeAutoCpu: false,
          awayAutoCpu: false,
          winnerTeamId: '',
          status: 'PENDING',
          rivalryBoost: true,
          updatedAt: now,
        };
        batch.set(doc(db, 'online_leagues', league.leagueId, 'matchups', champMatchup.matchupId), champMatchup);
        nextStatus = 'CHAMPIONSHIP';
        batch.update(doc(db, 'online_leagues', league.leagueId), {
          currentWeek: champWeek,
          status: 'CHAMPIONSHIP',
          weekDeadlineAt: now + 7 * 24 * 60 * 60 * 1000,
          spotlightSummary: `CHAMPIONSHIP BOWL SET: #1 ${seed1.bandName} vs #2 ${seed2.bandName}!`.slice(0, 240),
          rivalryHeadline: topRivalry.slice(0, 240),
          updatedAt: now,
        });
      }
    } else {
      // Championship Week completed (including CPU fallback if someone missed the final!)
      const champMatch = simulatedUpdates.find((m) => m.isChampionship);
      const winnerTeamId = champMatch?.winnerTeamId || teams[0]?.teamId;
      const winnerTeam = teamMap.get(winnerTeamId || '') || teams[0];
      nextStatus = 'COMPLETED';
      batch.update(doc(db, 'online_leagues', league.leagueId), {
        status: 'COMPLETED',
        championBandName: (winnerTeam?.bandName || 'Champion').slice(0, 80),
        championUid: winnerTeam?.ownerUid || uid,
        spotlightSummary: `SEASON CHAMPION: ${winnerTeam?.bandName || 'Champion'} takes the trophy!`.slice(0, 240),
        rivalryHeadline: topRivalry.slice(0, 240),
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
      return { cpuSimulatedCount, nextStatus };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `online_leagues/${league.leagueId}`);
    }
  }
}

export const onlineLeagueService = new OnlineLeagueService();
