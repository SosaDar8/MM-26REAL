import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  OnlineLeagueMatchup,
  OnlineLeagueTeam,
  buildCpuLeagueTeam,
  calculateGameDayBattleScore,
  computeHalftimeSpotlight,
  computeLeagueRivalries,
  computeLeagueStandings,
  generateInviteCode,
  generateSeasonSchedule,
  normalizeInviteCode,
  simulateCpuBattlePerformance,
  simulateCpuTeamPrep,
} from '../services/onlineLeagueEngine';

function makeHumanTeam(id: string, name: string, ovr = 78, rivalTeamId = ''): OnlineLeagueTeam {
  return {
    teamId: id,
    leagueId: 'lg_test',
    ownerUid: `user_${id}`,
    isCpu: false,
    username: `dir_${id}`,
    displayName: `Director ${id}`,
    photoURL: 'sb:drum_major',
    bandName: name,
    schoolName: `${name} Univ`,
    mascot: 'Titans',
    style: 'Show-Style',
    primaryColor: '#b91c1c',
    secondaryColor: '#fbbf24',
    ovrSkill: ovr,
    rosterSize: 44,
    lastWeekPrepDone: 1,
    prepPracticeScore: 70,
    prepRecruitScore: 68,
    prepShowScore: 74,
    showTheme: 'Golden Dynasty',
    showSongTitle: 'Sound Of Success',
    showComplexity: 75,
    rivalTeamId,
    updatedAt: 1000,
  };
}

describe('Online League Engine (Phase 2)', () => {
  it('generates and normalizes valid 6-char private invite codes', () => {
    for (let i = 0; i < 10; i++) {
      const code = generateInviteCode();
      assert.match(code, /^[A-Z0-9]{6}$/);
    }
    assert.equal(normalizeInviteCode('  ab-9c!d2xyz  '), 'AB9CD2');
  });

  it('builds deterministic CPU league teams with bounded ratings and unique school names', () => {
    const usedNames = new Set<string>();
    const cpu1 = buildCpuLeagueTeam({ leagueId: 'lg_abc', cpuIndex: 1, commissionerUid: 'comm_1', usedNames });
    const cpu2 = buildCpuLeagueTeam({ leagueId: 'lg_abc', cpuIndex: 2, commissionerUid: 'comm_1', usedNames });

    assert.equal(cpu1.isCpu, true);
    assert.equal(cpu1.teamId, 'cpu_1');
    assert.ok(cpu1.ovrSkill >= 66 && cpu1.ovrSkill <= 86);
    assert.notEqual(cpu1.schoolName, cpu2.schoolName);
    assert.ok(cpu1.bandName.length > 0 && cpu1.bandName.length <= 80);
  });

  it('generates balanced round-robin weekly schedules with zero duplicate pairings inside a week', () => {
    const teams: OnlineLeagueTeam[] = [
      makeHumanTeam('t1', 'Crimson Sound', 82, 't2'),
      makeHumanTeam('t2', 'Royal Thunder', 80, 't1'),
      buildCpuLeagueTeam({ leagueId: 'lg_test', cpuIndex: 1, commissionerUid: 'user_t1' }),
      buildCpuLeagueTeam({ leagueId: 'lg_test', cpuIndex: 2, commissionerUid: 'user_t1' }),
      buildCpuLeagueTeam({ leagueId: 'lg_test', cpuIndex: 3, commissionerUid: 'user_t1' }),
      buildCpuLeagueTeam({ leagueId: 'lg_test', cpuIndex: 4, commissionerUid: 'user_t1' }),
    ];

    const schedule = generateSeasonSchedule({
      leagueId: 'lg_test',
      teams,
      totalWeeks: 6,
    });

    assert.equal(schedule.length, 18); // 3 games per week * 6 weeks
    for (let week = 1; week <= 6; week++) {
      const weekGames = schedule.filter((m) => m.week === week);
      assert.equal(weekGames.length, 3);
      const playedThisWeek = new Set<string>();
      for (const g of weekGames) {
        assert.notEqual(g.homeTeamId, g.awayTeamId);
        assert.equal(playedThisWeek.has(g.homeTeamId), false);
        assert.equal(playedThisWeek.has(g.awayTeamId), false);
        playedThisWeek.add(g.homeTeamId);
        playedThisWeek.add(g.awayTeamId);
      }
    }

    const rivalryGames = schedule.filter((m) => m.rivalryBoost);
    assert.ok(rivalryGames.length >= 1);
  });

  it('weights skill, prep, show design, live rhythm performance, and rivalry bonus accurately', () => {
    const normal = calculateGameDayBattleScore({
      ovrSkill: 80,
      prepPracticeScore: 75,
      prepRecruitScore: 75,
      prepShowScore: 75,
      rhythmRawScore: 10000,
      accuracyPct: 90,
      crowdEnergy: 80,
      isRivalry: false,
    });
    const rival = calculateGameDayBattleScore({
      ovrSkill: 80,
      prepPracticeScore: 75,
      prepRecruitScore: 75,
      prepShowScore: 75,
      rhythmRawScore: 10000,
      accuracyPct: 90,
      crowdEnergy: 80,
      isRivalry: true,
    });

    assert.equal(normal.skillComponent, 22.4);
    assert.equal(normal.prepComponent, 16.5);
    assert.equal(normal.showComponent, 10.5);
    assert.ok(normal.rhythmComponent > 25 && normal.rhythmComponent <= 36);
    assert.equal(rival.rivalryBonus, 2.5);
    assert.equal(Math.round((rival.totalScore - normal.totalScore) * 10) / 10, 2.5);
  });

  it('simulates missed-week CPU prep and battle performance cleanly', () => {
    const team = makeHumanTeam('t1', 'Golden Hurricanes', 76);
    const prepUpdate = simulateCpuTeamPrep(team, 2);
    assert.equal(prepUpdate.lastWeekPrepDone, 2);
    assert.ok((prepUpdate.ovrSkill ?? 0) >= team.ovrSkill);
    assert.ok((prepUpdate.prepPracticeScore ?? 0) <= 100);

    const perf = simulateCpuBattlePerformance({ ...team, ...prepUpdate }, 'lg_test_w2_t1', true);
    assert.ok(perf.accuracyPct >= 58 && perf.accuracyPct <= 97);
    assert.ok(perf.breakdown.totalScore > 40 && perf.breakdown.totalScore <= 102.5);
    assert.equal(perf.breakdown.rivalryBonus, 2.5);
  });

  it('computes league standings, tiebreakers, rivalries, and Halftime Spotlight accurately', () => {
    const t1 = makeHumanTeam('t1', 'Brass Dynasty', 85, 't2');
    const t2 = makeHumanTeam('t2', 'Royal Thunder', 82, 't1');
    const t3 = makeHumanTeam('t3', 'Metro Force', 74);

    const matchups: OnlineLeagueMatchup[] = [
      {
        matchupId: 'w1_0',
        leagueId: 'lg_test',
        week: 1,
        isChampionship: false,
        homeTeamId: 't1',
        awayTeamId: 't2',
        homeOwnerUid: 'user_t1',
        awayOwnerUid: 'user_t2',
        homeBandName: t1.bandName,
        awayBandName: t2.bandName,
        homeIsCpu: false,
        awayIsCpu: false,
        homeScore: 88.5,
        awayScore: 86.0,
        homePrepBonus: 20,
        awayPrepBonus: 18,
        homeAccuracy: 94,
        awayAccuracy: 91,
        homeSongTitle: 'Sound Of Success',
        awaySongTitle: 'Right Above It',
        homeSubmitted: true,
        awaySubmitted: true,
        homeAutoCpu: false,
        awayAutoCpu: false,
        winnerTeamId: 't1',
        status: 'FINAL',
        rivalryBoost: true,
        updatedAt: 2000,
      },
      {
        matchupId: 'w2_0',
        leagueId: 'lg_test',
        week: 2,
        isChampionship: false,
        homeTeamId: 't2',
        awayTeamId: 't3',
        homeOwnerUid: 'user_t2',
        awayOwnerUid: 'user_t3',
        homeBandName: t2.bandName,
        awayBandName: t3.bandName,
        homeIsCpu: false,
        awayIsCpu: false,
        homeScore: 84.0,
        awayScore: 70.0,
        homePrepBonus: 19,
        awayPrepBonus: 14,
        homeAccuracy: 90,
        awayAccuracy: 74,
        homeSongTitle: 'Right Above It',
        awaySongTitle: 'No Hands',
        homeSubmitted: true,
        awaySubmitted: true,
        homeAutoCpu: false,
        awayAutoCpu: false,
        winnerTeamId: 't2',
        status: 'FINAL',
        rivalryBoost: false,
        updatedAt: 3000,
      },
    ];

    const standings = computeLeagueStandings([t3, t2, t1], matchups);
    assert.equal(standings[0].team.teamId, 't2'); // 1-1 (+11.5 diff) vs t1 1-0? Wait: t1 is 1-0 (+2.5 diff), same 1 win -> sorted by wins then diff -> t2 wins=1, t1 wins=1; diff +11.5 > +2.5
    assert.equal(standings[0].wins, 1);
    assert.equal(standings[2].team.teamId, 't3');
    assert.equal(standings[2].losses, 1);

    const rivalries = computeLeagueRivalries([t1, t2, t3], matchups);
    assert.equal(rivalries[0].teamAId, 't1');
    assert.equal(rivalries[0].teamBId, 't2');
    assert.equal(rivalries[0].heat, 100); // 55 declared + 45 thriller (2.5 pt gap)

    const spotlight = computeHalftimeSpotlight([t1, t2, t3], matchups);
    assert.match(spotlight, /Brass Dynasty/);
    assert.match(spotlight, /88\.5 pts/);
  });
});
