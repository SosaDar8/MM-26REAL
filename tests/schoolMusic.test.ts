import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_TRACKS, SCHOOLS_DATA } from '../constants';
import {
  applySchoolSignatureTracks,
  generateSchoolCadenceSequence,
  generateSchoolFightSongSequence,
  getAllCuratedSchoolKeys,
  getSchoolMusicProfile,
} from '../services/schoolMusicEngine';
import { getCustomTrackSequence } from '../services/musicSequencer';
import { buildSessionMusicLibrary, hydrateLoadedGameState } from '../services/saveStorage';
import type { SequencerTrack } from '../types';

const CADENCE_IDS = [
  't_cad_1',
  't_cad_2',
  't_cad_3',
  't_cad_crank',
  't_cad_series_1',
  't_cad_series_2',
  't_cad_series_3',
  't_cad_series_full',
] as const;

const hasNote = (val: any): boolean => {
  if (!val) return false;
  if (typeof val === 'number') return val > 0;
  return typeof val === 'object' && Number(val.pitch) > 0;
};

const countNotesInRange = (seq: SequencerTrack[], instrument: string, start: number, end: number): number => {
  const tr = seq.find((t) => t.instrument === instrument);
  if (!tr) return 0;
  let count = 0;
  for (let i = start; i < Math.min(end, tr.notes.length); i++) {
    if (hasNote(tr.notes[i])) count++;
  }
  return count;
};

describe('School Signature Music Engine (Cadences, Series & Fight Songs)', () => {
  it('covers every school in SCHOOLS_DATA with a curated unique profile', () => {
    const curatedKeys = new Set(getAllCuratedSchoolKeys());
    assert.equal(SCHOOLS_DATA.length, curatedKeys.size, 'Curated profile count should match SCHOOLS_DATA length');
    for (const school of SCHOOLS_DATA) {
      assert.ok(curatedKeys.has(school.id), `Missing curated music profile for school id: ${school.id}`);
    }
  });

  it('gives every preset school a unique cadence series name, unique cadence names, and unique fight song title', () => {
    const seriesNames = new Set<string>();
    const allCadenceTitles = new Set<string>();
    const fightTitles = new Set<string>();

    for (const school of SCHOOLS_DATA) {
      const lib = applySchoolSignatureTracks(INITIAL_TRACKS, {
        schoolId: school.id,
        schoolName: school.name,
        bandName: school.bandName,
        mascot: school.mascot,
        style: school.style,
        drumlineName: school.sectionNames?.DRUMLINE,
      });

      const profile = getSchoolMusicProfile(school.id);
      const normSeries = profile.seriesName.trim().toLowerCase();
      assert.ok(!seriesNames.has(normSeries), `Duplicate series name "${profile.seriesName}" on ${school.name}`);
      seriesNames.add(normSeries);

      for (const cid of CADENCE_IDS) {
        const track = lib.find((t) => t.id === cid);
        assert.ok(track, `Missing ${cid} for ${school.name}`);
        const normTitle = track.title.trim().toLowerCase();
        assert.ok(!allCadenceTitles.has(normTitle), `Duplicate cadence title "${track.title}" on ${school.name}`);
        allCadenceTitles.add(normTitle);
      }

      const fightTrack = lib.find((t) => t.id === 't_fight_song');
      assert.ok(fightTrack, `Missing t_fight_song for ${school.name}`);
      const normFight = fightTrack.title.trim().toLowerCase();
      assert.ok(!fightTitles.has(normFight), `Duplicate fight song title "${fightTrack.title}" on ${school.name}`);
      fightTitles.add(normFight);
    }

    assert.equal(seriesNames.size, SCHOOLS_DATA.length);
    assert.equal(allCadenceTitles.size, SCHOOLS_DATA.length * CADENCE_IDS.length);
    assert.equal(fightTitles.size, SCHOOLS_DATA.length);
  });

  it('generates distinct musical sequences for every cadence, series track, and fight song across all preset schools', () => {
    const cadenceSeqHashes = new Set<string>();
    const fightSeqHashes = new Set<string>();

    for (const school of SCHOOLS_DATA) {
      for (const cid of CADENCE_IDS) {
        const seq = generateSchoolCadenceSequence(school.id, cid);
        assert.equal(seq.length, 14, `${school.id} ${cid} should have 14 instrument tracks`);
        const sig = JSON.stringify(seq);
        assert.ok(!cadenceSeqHashes.has(sig), `Duplicate cadence sequence for ${school.id} / ${cid}`);
        cadenceSeqHashes.add(sig);
      }

      const fightSeq = generateSchoolFightSongSequence(school.id);
      assert.equal(fightSeq.length, 14, `${school.id} fight song should have 14 instrument tracks`);
      const fightSig = JSON.stringify(fightSeq);
      assert.ok(!fightSeqHashes.has(fightSig), `Duplicate fight song sequence for ${school.id}`);
      fightSeqHashes.add(fightSig);
    }

    assert.equal(cadenceSeqHashes.size, SCHOOLS_DATA.length * CADENCE_IDS.length);
    assert.equal(fightSeqHashes.size, SCHOOLS_DATA.length);
  });

  it('builds real collegiate fight song structure (fanfare intro, oom-pah tuba, chorus, trio, and fff stinger finale)', () => {
    for (const school of SCHOOLS_DATA) {
      const profile = getSchoolMusicProfile(school.id);
      assert.ok(
        profile.fightSongBpm >= 124 && profile.fightSongBpm <= 152,
        `Fight song BPM ${profile.fightSongBpm} out of collegiate march range for ${school.id}`
      );

      const seq = generateSchoolFightSongSequence(school.id);
      assert.equal(seq[0].notes.length, 128);

      // Section 1: Brass fanfare intro
      assert.ok(countNotesInRange(seq, 'trumpet', 0, 32) >= 6, `${school.id} needs brass fanfare intro`);
      assert.ok(countNotesInRange(seq, 'tuba', 0, 32) >= 4, `${school.id} needs tuba fanfare support`);
      assert.ok(countNotesInRange(seq, 'snare', 0, 32) >= 4, `${school.id} needs snare intro`);

      // Section 2: Fight song chorus with oom-pah tuba + offbeat trombones
      assert.ok(countNotesInRange(seq, 'trumpet', 32, 64) >= 8, `${school.id} needs singable chorus melody`);
      assert.ok(countNotesInRange(seq, 'tuba', 32, 64) >= 6, `${school.id} needs oom-pah tuba drive`);
      assert.ok(countNotesInRange(seq, 'trombone', 32, 64) >= 6, `${school.id} needs offbeat trombone punches`);

      // Section 3: Low brass trio strain
      assert.ok(countNotesInRange(seq, 'trombone', 64, 96) >= 6, `${school.id} needs low-brass trio strain`);
      assert.ok(countNotesInRange(seq, 'baritone', 64, 96) >= 6, `${school.id} needs baritone trio harmony`);

      // Section 4: fff shout finale + stinger hit at end
      const tptTrack = seq.find((t) => t.instrument === 'trumpet')!;
      const hasLoudFinale = tptTrack.notes.slice(96, 128).some((n: any) => n && typeof n === 'object' && n.dynamics === 'fff');
      assert.ok(hasLoudFinale, `${school.id} fight song needs an fff shout finale`);
      assert.ok(hasNote(tptTrack.notes[124]), `${school.id} fight song should land on a final stinger tonic hit`);
    }
  });

  it('gives custom/imported schools unique cadences, series, and fight songs and preserves them on save hydration', () => {
    const libA = buildSessionMusicLibrary(undefined, { schoolName: 'Langston State Univ', mascot: 'Lions' });
    const libB = buildSessionMusicLibrary(undefined, { schoolName: 'Oakridge Tech', mascot: 'Hawks' });

    const fightA = libA.find((t) => t.id === 't_fight_song')!;
    const fightB = libB.find((t) => t.id === 't_fight_song')!;
    assert.notEqual(fightA.title, fightB.title);
    assert.notEqual(JSON.stringify(fightA.sequence), JSON.stringify(fightB.sequence));

    const serA = libA.find((t) => t.id === 't_cad_series_full')!;
    const serB = libB.find((t) => t.id === 't_cad_series_full')!;
    assert.notEqual(serA.cadenceSeriesName, serB.cadenceSeriesName);
    assert.notEqual(serA.title, serB.title);
    assert.notEqual(JSON.stringify(serA.sequence), JSON.stringify(serB.sequence));

    // Rehydration through getCustomTrackSequence with schoolMusicKey matches saved signature music
    const strippedLib = libA.map(({ sequence: _drop, ...rest }) => rest) as import('../types').MusicTrack[];
    const hydrated = hydrateLoadedGameState({
      identity: { schoolName: 'Langston State Univ', mascot: 'Lions' } as any,
      musicLibrary: strippedLib,
    });
    const reFight = hydrated.musicLibrary!.find((t) => t.id === 't_fight_song')!;
    assert.equal(reFight.title, fightA.title);
    assert.equal(JSON.stringify(reFight.sequence), JSON.stringify(fightA.sequence));

    const directSeq = getCustomTrackSequence('CADENCE', 120, 't_cad_1', 'col_southern');
    const otherSeq = getCustomTrackSequence('CADENCE', 120, 't_cad_1', 'col_famu');
    assert.notEqual(JSON.stringify(directSeq), JSON.stringify(otherSeq));
  });
});
