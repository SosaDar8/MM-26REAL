import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildSchoolCardPayloadFromIdentity,
  buildSchoolDocId,
  extractLogoText,
  formatSourceGameLabel,
  generateSchoolCode,
  normalizeSchoolCode,
  slugifySchoolName,
  validateSchoolCardInput,
} from '../services/sizzlbrickSchoolLocker';
import {
  LeagueVote,
  canUserVoteForChoice,
  computeVoteTally,
  filterBlockedItems,
  generateStarRecruitsForWeek,
  getEligibleSeasonRewards,
  rankRecruitBids,
} from '../services/onlineLeagueSocial';

describe('SizzlBrick School Locker (The Yard 26 integration)', () => {
  it('generates and normalizes valid 6-char school import codes', () => {
    for (let i = 0; i < 8; i++) {
      assert.match(generateSchoolCode(), /^[A-Z0-9]{6}$/);
    }
    assert.equal(normalizeSchoolCode(' yard-26! '), 'YARD26');
  });

  it('builds valid composite school IDs, slugs, logo initials, and source game labels', () => {
    assert.equal(slugifySchoolName('Bayou Crest University!'), 'bayou_crest_university');
    assert.equal(buildSchoolDocId('uid_abc123', 'Bayou Crest'), 'uid_abc123__bayou_crest');
    assert.equal(extractLogoText('Bayou Crest University'), 'BC');
    assert.equal(extractLogoText('Yard State', 'YSU'), 'YSU');
    assert.equal(formatSourceGameLabel('the-yard-26'), 'The Yard 26');
    assert.equal(formatSourceGameLabel('march-madness-26'), "March Madness '26");
  });

  it('builds sanitized school card payloads and validates colors & names', () => {
    const payload = buildSchoolCardPayloadFromIdentity({
      identity: {
        schoolName: '  Bayou Crest Univ  ',
        schoolType: 'College',
        mascot: 'Hurricanes',
        primaryColor: '#b91c1c',
        secondaryColor: 'invalid-color',
        foundingYear: 1898,
      },
      sourceGame: 'the-yard-26',
    });

    assert.equal(payload.schoolName, 'Bayou Crest Univ');
    assert.equal(payload.primaryColor, '#b91c1c');
    assert.equal(payload.secondaryColor, '#fbbf24'); // safe fallback
    assert.equal(payload.sourceGame, 'the-yard-26');
    assert.equal(validateSchoolCardInput(payload).valid, true);
    assert.equal(
      validateSchoolCardInput({ schoolName: 'A', primaryColor: '#fff', secondaryColor: '#000' }).valid,
      false
    );
  });
});

describe('Phase 3 Online League Social, Voting, Recruiting & Rewards', () => {
  it('strictly blocks self-voting on human bands while allowing CPU or rival votes', () => {
    const matchup = {
      homeOwnerUid: 'user_a',
      awayOwnerUid: 'user_b',
      homeIsCpu: false,
      awayIsCpu: false,
    };
    assert.equal(canUserVoteForChoice(matchup, 'user_a', 'HOME'), false);
    assert.equal(canUserVoteForChoice(matchup, 'user_a', 'AWAY'), true);
    assert.equal(canUserVoteForChoice(matchup, 'user_c', 'HOME'), true);
    assert.equal(
      canUserVoteForChoice(
        { homeOwnerUid: 'user_a', awayOwnerUid: 'user_a', homeIsCpu: false, awayIsCpu: true },
        'user_a',
        'AWAY'
      ),
      true
    );
  });

  it('computes weighted fan (1x) and judge (2x) vote tallies accurately', () => {
    const votes: LeagueVote[] = [
      {
        voteId: 'm1__u1',
        leagueId: 'lg1',
        matchupId: 'm1',
        voterUid: 'u1',
        voterUsername: 'judge1',
        voteRole: 'JUDGE',
        choice: 'HOME',
        weight: 2,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        voteId: 'm1__u2',
        leagueId: 'lg1',
        matchupId: 'm1',
        voterUid: 'u2',
        voterUsername: 'fan1',
        voteRole: 'FAN',
        choice: 'AWAY',
        weight: 1,
        createdAt: 2,
        updatedAt: 2,
      },
      {
        voteId: 'm1__u3',
        leagueId: 'lg1',
        matchupId: 'm1',
        voterUid: 'u3',
        voterUsername: 'fan2',
        voteRole: 'FAN',
        choice: 'AWAY',
        weight: 1,
        createdAt: 3,
        updatedAt: 3,
      },
    ];
    const tally = computeVoteTally(votes, 'm1');
    assert.equal(tally.totalVotes, 3);
    assert.equal(tally.homeWeight, 2);
    assert.equal(tally.awayWeight, 2);
    assert.equal(tally.judgeHome, 1);
    assert.equal(tally.homePct, 50);
    assert.equal(tally.awayPct, 50);
  });

  it('generates star recruits, ranks competing bids, filters blocked senders, and unlocks season rewards', () => {
    const recruits = generateStarRecruitsForWeek('lg1', 2);
    assert.equal(recruits.length, 3);
    assert.equal(recruits[0].stars, 5);
    assert.ok(recruits[0].ovrBonus >= 4);

    const ranked = rankRecruitBids(
      [
        { bidId: 'b1', leagueId: 'lg1', recruitId: 'r1', bidderUid: 'u1', bidderUsername: 'a', bandName: 'Band A', points: 45, pitchLabel: 'Half', updatedAt: 10 },
        { bidId: 'b2', leagueId: 'lg1', recruitId: 'r1', bidderUid: 'u2', bidderUsername: 'b', bandName: 'Band B', points: 90, pitchLabel: 'All-In', updatedAt: 20 },
      ],
      'r1'
    );
    assert.equal(ranked[0].bandName, 'Band B');

    const filtered = filterBlockedItems(
      [
        { id: 1, uid: 'ok' },
        { id: 2, uid: 'bad' },
      ],
      new Set(['bad']),
      (x) => x.uid
    );
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, 1);

    const unlocked = getEligibleSeasonRewards({ battlesPlayed: 2, wins: 2, votesCast: 2, isChampion: false });
    assert.equal(unlocked.has('sb_reward_league_uniform'), true);
    assert.equal(unlocked.has('sb_reward_chrome_brass'), true);
    assert.equal(unlocked.has('sb_reward_crimson_snare'), true);
    assert.equal(unlocked.has('sb_reward_crown_uniform'), false);
  });
});
