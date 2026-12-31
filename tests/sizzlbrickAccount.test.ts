import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  CREATOR_EMAIL,
  CREATOR_USERNAME,
  SIZZLEBRICK_GAME_ID,
  applyCloudSaveBundleToLocal,
  buildDefaultGuestProfile,
  buildStudioSaveId,
  collectLocalSavesBundle,
  extractSaveSummaryFromRecord,
  isCreatorAccount,
  normalizeUsername,
  sanitizeHandleCandidate,
  validateDisplayName,
  validateUsername,
} from '../services/sizzlbrickAccount';
import { AUTO_SAVE_KEY, SAVE_SLOT_PREFIX } from '../services/saveStorage';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    get length() {
      return store.size;
    },
  };
}

describe('SizzlBrick Account validation & identity rules', () => {
  it('normalizes and validates usernames cleanly', () => {
    assert.equal(normalizeUsername('  @BrassKing_26  '), 'BrassKing_26');

    const ok = validateUsername('@BrassKing_26');
    assert.equal(ok.valid, true);
    assert.equal(ok.clean, 'BrassKing_26');
    assert.equal(ok.lower, 'brassking_26');

    const tooShort = validateUsername('ab');
    assert.equal(tooShort.valid, false);

    const badChars = validateUsername('bad-name!');
    assert.equal(badChars.valid, false);
  });

  it('reserves creator username exclusively for creator email', () => {
    const blocked = validateUsername(CREATOR_USERNAME, 'player@example.com');
    assert.equal(blocked.valid, false);

    const blockedCase = validateUsername(CREATOR_USERNAME.toLowerCase(), null);
    assert.equal(blockedCase.valid, false);

    const allowed = validateUsername(CREATOR_USERNAME, CREATOR_EMAIL);
    assert.equal(allowed.valid, true);

    assert.equal(isCreatorAccount(CREATOR_EMAIL), true);
    assert.equal(isCreatorAccount('PLAYER@EXAMPLE.COM'), false);
  });

  it('validates and sanitizes display names', () => {
    const clean = validateDisplayName('  Drum\u0007 Major Ace  ');
    assert.equal(clean.valid, true);
    assert.equal(clean.clean, 'Drum Major Ace');

    const capped = validateDisplayName('A'.repeat(60));
    assert.equal(capped.valid, true);
    assert.equal(capped.clean.length, 40);

    const empty = validateDisplayName('   ');
    assert.equal(empty.valid, false);
  });

  it('builds valid default guest profiles and restores valid JSON safely', () => {
    const generated = buildDefaultGuestProfile(null);
    assert.match(generated.guestId, /^guest_\d+_\d{4}$/);
    assert.match(generated.username, /^guest_\d{4}$/);
    assert.equal(generated.usernameLower, generated.username.toLowerCase());
    assert.match(generated.displayName, /^Guest #\d{4}$/);
    assert.equal(generated.photoURL, 'sb:drum_major');

    const customRaw = JSON.stringify({
      guestId: 'guest_custom_1',
      username: 'SnareAce_9',
      displayName: 'Snare Ace',
      photoURL: 'sb:snare_ace',
      bio: 'Section leader',
      createdAt: 1000,
      updatedAt: 2000,
    });
    const restored = buildDefaultGuestProfile(customRaw);
    assert.equal(restored.guestId, 'guest_custom_1');
    assert.equal(restored.usernameLower, 'snareace_9');
    assert.equal(restored.displayName, 'Snare Ace');
    assert.equal(restored.photoURL, 'sb:snare_ace');

    const corrupted = buildDefaultGuestProfile('{not valid json');
    assert.match(corrupted.guestId, /^guest_\d+_\d{4}$/);
  });

  it('sanitizes handle candidates and builds studio save IDs matching firestore rules regex', () => {
    assert.equal(sanitizeHandleCandidate('@Band Leader!!', 42), 'Band_Leader');
    assert.equal(sanitizeHandleCandidate('x', 99), 'marcher_99');

    const saveId = buildStudioSaveId('uid123', SIZZLEBRICK_GAME_ID);
    assert.equal(saveId, 'uid123__march-madness-26');
    assert.match(saveId, /^[a-zA-Z0-9_-]{4,80}__[a-z0-9-]{2,40}$/);
  });

  it('extracts save summaries and bundles/restores local guest saves cleanly', async () => {
    const memStorage = createMemoryStorage();
    (globalThis as any).localStorage = memStorage;

    try {
      const emptySummary = extractSaveSummaryFromRecord({ [AUTO_SAVE_KEY]: null });
      assert.equal(emptySummary.hasMeaningfulProgress, false);

      const sampleAuto = {
        bandName: 'SizzlBrick Marching Sound',
        mode: 'DIRECTOR',
        funds: 15000,
        fans: 800,
        reputation: 75,
        members: [{ id: 'm1' }, { id: 'm2' }, { id: 'm3' }],
        musicLibrary: [],
      };
      const sampleSlot1 = {
        bandName: 'Blue Steel',
        mode: 'CAREER',
        funds: 500,
        fans: 120,
        reputation: 50,
        members: [],
        musicLibrary: [],
      };

      memStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(sampleAuto));
      memStorage.setItem(`${SAVE_SLOT_PREFIX}1`, JSON.stringify(sampleSlot1));

      const bundle = collectLocalSavesBundle();
      assert.equal(bundle.hasAnyData, true);
      assert.equal(bundle.hasMeaningfulProgress, true);
      assert.match(bundle.summary, /SizzlBrick Marching Sound/);
      assert.ok(bundle.byteLength < 900_000);

      memStorage.clear();
      assert.equal(memStorage.getItem(AUTO_SAVE_KEY), null);

      await applyCloudSaveBundleToLocal(bundle.serializedSaves);
      const restoredAutoRaw = memStorage.getItem(AUTO_SAVE_KEY);
      const restoredSlot1Raw = memStorage.getItem(`${SAVE_SLOT_PREFIX}1`);
      assert.ok(restoredAutoRaw);
      assert.ok(restoredSlot1Raw);

      const restoredAuto = JSON.parse(restoredAutoRaw!);
      assert.equal(restoredAuto.bandName, 'SizzlBrick Marching Sound');
      assert.equal(restoredAuto.members.length, 3);
    } finally {
      delete (globalThis as any).localStorage;
    }
  });
});
