import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_TRACKS } from '../constants';
import {
  buildSessionMusicLibrary,
  compactGameStateForSave,
  hydrateLoadedGameState,
} from '../services/saveStorage';
import { sanitizeSvg } from '../services/svgSanitizer';
import { evaluatePerformance } from '../services/gradeEvaluator';
import { getCustomTrackSequence } from '../services/musicSequencer';
import type { GameState, MusicTrack } from '../types';

const makeCustomTrack = (id = 'custom_test_1'): MusicTrack => ({
  id,
  title: 'Custom Test Chart',
  artist: 'Player Band',
  bpm: 128,
  duration: '1:30',
  category: 'SHOW',
  isCustom: true,
  sequence: [
    {
      instrument: 'TRUMPET',
      notes: [60, 64, 67, 72],
    },
  ],
});

const makeSampleGameState = (): GameState => {
  const custom = makeCustomTrack();
  const library = buildSessionMusicLibrary([custom]);
  return {
    bandName: 'Test Marching Band',
    funds: 10000,
    fans: 500,
    reputation: 60,
    musicLibrary: library,
    uploadedVideos: [
      {
        id: 'vid_1',
        title: 'Halftime Show',
        views: 1200,
        likes: 150,
        comments: [],
        track: library[0],
        createdAt: Date.now(),
      } as any,
    ],
    radioHistory: Array.from({ length: 40 }, (_, i) => ({ id: `r_${i}` })) as any,
    crewActivity: Array.from({ length: 40 }, (_, i) => ({ id: `c_${i}` })) as any,
    mediaFeed: Array.from({ length: 90 }, (_, i) => ({ id: `m_${i}` })) as any,
    transactions: Array.from({ length: 300 }, (_, i) => ({ id: `t_${i}` })) as any,
    shownNotifications: ['a', 'b', 'a', 'c'],
  } as unknown as GameState;
};

describe('saveStorage compaction & hydration', () => {
  it('builds session music library with system sequences and preserves custom tracks', () => {
    const custom = makeCustomTrack('custom_keep_me');
    const lib = buildSessionMusicLibrary([custom]);

    assert.ok(lib.length > INITIAL_TRACKS.length);
    assert.ok(lib.some((t) => t.id === 'custom_keep_me' && t.isCustom));

    const firstPlayable = lib.find((t) => t.category !== 'CHANT' && !t.isCustom);
    assert.ok(firstPlayable);
    assert.ok(Array.isArray(firstPlayable.sequence) && firstPlayable.sequence.length > 0);
  });

  it('compacts game state by >90%, does not mutate input, and stays well under 900 KB Firestore cap', () => {
    const original = makeSampleGameState();
    const rawSize = JSON.stringify(original).length;
    const originalFirstSeqLen = original.musicLibrary.find((t) => !t.isCustom && t.sequence)?.sequence?.length ?? 0;

    const compacted = compactGameStateForSave(original);
    const compactedJson = JSON.stringify(compacted);

    // Non-mutating check
    const stillFirstSeqLen = original.musicLibrary.find((t) => !t.isCustom && t.sequence)?.sequence?.length ?? 0;
    assert.equal(stillFirstSeqLen, originalFirstSeqLen);

    // Compaction ratio check
    const reduction = 1 - compactedJson.length / rawSize;
    assert.ok(reduction > 0.9, `Expected >90% reduction, got ${(reduction * 100).toFixed(1)}%`);

    // Firestore 900 KB safeguard check
    assert.ok(compactedJson.length < 900_000, `Expected <900 KB, got ${compactedJson.length} bytes`);

    // Custom track sequence preserved
    const keptCustom = compacted.musicLibrary.find((t) => t.id === 'custom_test_1');
    assert.ok(keptCustom?.sequence && keptCustom.sequence.length === 1);

    // Log caps & dedupe applied
    assert.equal(compacted.radioHistory?.length, 25);
    assert.equal(compacted.crewActivity?.length, 25);
    assert.equal(compacted.mediaFeed?.length, 60);
    assert.equal(compacted.transactions?.length, 250);
    assert.deepEqual(compacted.shownNotifications, ['a', 'b', 'c']);
  });

  it('rehydrates missing system track sequences and video track sequences', () => {
    const compacted = compactGameStateForSave(makeSampleGameState());
    const hydrated = hydrateLoadedGameState(compacted);

    const playableSystem = hydrated.musicLibrary?.find((t) => t.category !== 'CHANT' && !t.isCustom);
    assert.ok(playableSystem?.sequence && playableSystem.sequence.length > 0);

    const vidTrack = hydrated.uploadedVideos?.[0]?.track;
    if (vidTrack && vidTrack.category !== 'CHANT') {
      assert.ok(vidTrack.sequence && vidTrack.sequence.length > 0);
    }
  });
});

describe('svgSanitizer', () => {
  it('preserves valid SVG and optionally injects preserveAspectRatio="none"', () => {
    const input = '<svg viewBox="0 0 100 100"><path d="M0 0L10 10" fill="#ff0000"/></svg>';
    const clean = sanitizeSvg(input);
    assert.ok(clean.includes('<path d="M0 0L10 10" fill="#ff0000"/>'));

    const stretched = sanitizeSvg(input, true);
    assert.ok(stretched.includes('preserveAspectRatio="none"'));
  });

  it('strips script tags, foreignObject, inline handlers, and unsafe href URLs', () => {
    const hostile =
      '<svg onload="alert(1)"><script>alert(2)</script><foreignObject><div>x</div></foreignObject><a href="javascript:alert(3)"><rect onclick="evil()" width="10" height="10"/></a><use xlink:href="data:image/svg+xml;base64,abc"/></svg>';
    const clean = sanitizeSvg(hostile);

    assert.equal(/<script/i.test(clean), false);
    assert.equal(/<foreignObject/i.test(clean), false);
    assert.equal(/onload=/i.test(clean), false);
    assert.equal(/onclick=/i.test(clean), false);
    assert.equal(/javascript:/i.test(clean), false);
    assert.equal(/data:/i.test(clean), false);
  });

  it('rejects empty or non-SVG input', () => {
    assert.equal(sanitizeSvg(''), '');
    assert.equal(sanitizeSvg('<div>not an svg</div>'), '');
  });
});

describe('gradeEvaluator', () => {
  it('awards S+ on high accuracy, high energy, and low misses, and caps decibels at 125', () => {
    const result = evaluatePerformance({
      score: 12000,
      opponentScore: 9500,
      crowdEnergy: 120,
      accuracy: 0.97,
      totalNotes: 100,
      hitNotes: 99,
      missCount: 1,
      maxCombo: 60,
    });

    assert.equal(result.letterGrade, 'S+');
    assert.equal(result.isVictory, true);
    assert.equal(result.decibels, 125);
    assert.equal(result.standingOvation, true);
  });

  it('awards F on poor accuracy and reports defeat when opponentScore is higher', () => {
    const result = evaluatePerformance({
      score: 1000,
      opponentScore: 5000,
      crowdEnergy: 20,
      accuracy: 0.3,
      totalNotes: 50,
      hitNotes: 15,
      missCount: 35,
      maxCombo: 3,
    });

    assert.equal(result.letterGrade, 'F');
    assert.equal(result.isVictory, false);
    assert.equal(result.standingOvation, false);
  });

  it('awards A (not B/C/F) when accuracy is strong even if crowd energy stays moderate on short songs', () => {
    const result = evaluatePerformance({
      score: 2200,
      crowdEnergy: 58,
      accuracy: 0.92,
      totalNotes: 12,
      hitNotes: 11,
      missCount: 1,
      maxCombo: 9,
      isCareerSolo: true,
      playerName: 'Jordan',
      sectionName: 'Snare Line',
    });

    assert.equal(result.letterGrade, 'A');
    assert.equal(result.isVictory, true);
    assert.match(result.judgeCommentary, /Jordan/);
    assert.match(result.judgeCommentary, /Snare Line/);
    assert.doesNotMatch(result.judgeCommentary, /entire ensemble/i);
  });

  it('normalizes percentage accuracy values above 1', () => {
    const result = evaluatePerformance({
      score: 4000,
      crowdEnergy: 60,
      accuracy: 91,
      totalNotes: 30,
      hitNotes: 27,
      missCount: 3,
      maxCombo: 15,
    });

    assert.equal(result.accuracy, 0.91);
    assert.equal(result.letterGrade, 'A');
    assert.equal(result.isVictory, true);
  });
});

describe('INITIAL_TRACKS & musicSequencer', () => {
  it('ensures every non-chant track has positive BPM and generates a non-empty sequence', () => {
    const playable = INITIAL_TRACKS.filter((t) => t.category !== 'CHANT');
    assert.ok(playable.length > 0);

    for (const track of playable) {
      assert.ok(track.bpm > 0, `Track ${track.id} has invalid BPM: ${track.bpm}`);
      const seq = getCustomTrackSequence(track.category, track.bpm, track.id);
      assert.ok(Array.isArray(seq) && seq.length > 0, `Track ${track.id} generated empty sequence`);
    }
  });
});

describe('Greek life jackets & line names', () => {
  it('defines fraternities and sororities with 3 unique line names and builds dedicated wardrobe top jackets', async () => {
    const {
      FRATERNITIES,
      buildGreekLineJacket,
      ensureGreekJacketInOutfits,
      getGreekTopId,
      getGreekOrgByTopId,
    } = await import('../components/GreekLifeMiniGame');

    const frats = FRATERNITIES.filter((o) => o.orgType === 'FRATERNITY');
    const sororities = FRATERNITIES.filter((o) => o.orgType === 'SORORITY');
    assert.ok(frats.length >= 3);
    assert.ok(sororities.length >= 3);

    for (const org of FRATERNITIES) {
      assert.equal(org.lineNameOptions.length, 3, `${org.id} must have exactly 3 line name options`);
      assert.equal(new Set(org.lineNameOptions).size, 3, `${org.id} line names must be unique`);
      assert.ok(org.lineNameOptions.every((n) => n.trim().length > 0));

      const jacket = buildGreekLineJacket(org);
      const expectedTopId = getGreekTopId(org.id);
      assert.equal(jacket.id, `greek_jacket_${org.id}`);
      assert.equal(jacket.topId, expectedTopId);
      assert.equal(getGreekOrgByTopId(jacket.topId)?.id, org.id);
      assert.equal(jacket.topColor, org.colors.primary);
      assert.equal(jacket.greekLetters, org.greekLetters);
      assert.equal(jacket.orgType, org.orgType);

      const first = ensureGreekJacketInOutfits([], org);
      assert.equal(first.added, true);
      assert.ok(first.outfits.some((o) => o.id === jacket.id));

      const second = ensureGreekJacketInOutfits(first.outfits, org);
      assert.equal(second.added, false);
      assert.equal(second.outfits.filter((o) => o.id === jacket.id).length, 1);

      // Legacy saved jacket using top_varsity upgrades automatically to dedicated Greek topId
      const legacy = [{ ...jacket, topId: 'top_varsity' }];
      const upgraded = ensureGreekJacketInOutfits(legacy, org);
      assert.equal(upgraded.added, false);
      assert.equal(upgraded.jacket.topId, expectedTopId);
    }
  });
});

describe('Fictional career colleges', () => {
  it('uses only fictional college names in SCHOOLS_DATA', async () => {
    const { SCHOOLS_DATA } = await import('../constants');
    const bannedRealColleges = [
      'Southern University',
      'Southern A&M',
      'Florida A&M',
      'Jackson State',
      'Bethune-Cookman',
      'North Carolina A&T',
      'Grambling State',
      'Tennessee State',
      'Alabama State',
      'Norfolk State',
      'Prairie View A&M',
      'Texas Southern',
      'Howard University',
      'Hampton University',
      'Albany State',
      'Miles College',
      'Morehouse College',
      'Alcorn State',
      'Tuskegee University',
      'South Carolina State',
      'Clark Atlanta',
      'Morgan State',
    ];
    const colleges = SCHOOLS_DATA.filter((s) => s.type === 'College');
    assert.ok(colleges.length >= 20);
    for (const college of colleges) {
      for (const realName of bannedRealColleges) {
        assert.ok(
          !college.name.toLowerCase().includes(realName.toLowerCase()),
          `College "${college.name}" should not contain real school name "${realName}"`
        );
      }
    }
  });
});

