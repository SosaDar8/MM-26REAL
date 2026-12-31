import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  EmailAuthProvider,
  OperationType,
  auth,
  createUserWithEmailAndPassword,
  db,
  googleProvider,
  handleFirestoreError,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from '../firebase';
import { DEFAULT_AVATAR_ID } from '../components/SizzlBrickAvatar';
import {
  AUTO_SAVE_KEY,
  MAX_MANUAL_SLOTS,
  SAVE_SLOT_PREFIX,
  compactGameStateForSave,
  deleteSaveKey,
  readRawLocalStorageCompacted,
  writeSaveKey,
} from './saveStorage';

export const SIZZLEBRICK_GAME_ID = 'march-madness-26';
export const SIZZLEBRICK_GAME_TITLE = "March Madness '26";
export const SIZZLEBRICK_STUDIO_NAME = 'SizzlBrick Studios';
export const CREATOR_EMAIL = 'andrewdann79@gmail.com';
export const CREATOR_USERNAME = 'SosaDaGr8';
export const CREATOR_AVATAR_ID = 'sb:gold_crown';

const GUEST_STORAGE_KEY = 'SB_GUEST_ACCOUNT_V1';
const ACCOUNT_SNAPSHOT_KEY = 'SB_CACHED_PROFILE_V1';
const MAX_CLOUD_SAVE_BYTES = 900_000;

export type SizzlBrickAccountStatus = 'GUEST' | 'ANON_GUEST' | 'ACCOUNT';

export interface StudioGameRecord {
  gameId: string;
  gameTitle: string;
  summary: string;
  updatedAt: number;
}

export interface GuestAccountRecord {
  guestId: string;
  username: string;
  usernameLower: string;
  displayName: string;
  photoURL: string;
  bio: string;
  createdAt: number;
  updatedAt: number;
}

export interface AccountConflictInfo {
  cloudUpdatedAt: number;
  cloudSummary: string;
}

export interface StudioFriendEdge {
  uid: string;
  targetUid: string;
  relation: 'FRIEND' | 'RIVAL';
  targetUsername: string;
  targetDisplayName: string;
  targetPhotoURL: string;
  createdAt: number;
  updatedAt: number;
}

export interface SizzlBrickAccountState {
  authReady: boolean;
  loading: boolean;
  status: SizzlBrickAccountStatus;
  uid: string | null;
  guestId: string;
  email: string | null;
  emailVerified: boolean;
  username: string;
  usernameLower: string;
  displayName: string;
  photoURL: string;
  bio: string;
  gamesPlayed: string[];
  studioGames: StudioGameRecord[];
  trophyCount: number;
  championships: number;
  leagueHonors: string[];
  upgradedFromGuest: boolean;
  cloudSaveExists: boolean | null;
  lastSyncedAt: number | null;
  pendingConflict: AccountConflictInfo | null;
  infoMessage: string | null;
  error: string | null;
}

const isBrowser = typeof window !== 'undefined';

export function normalizeUsername(raw: string): string {
  return (raw || '').trim().replace(/^@+/, '');
}

export function validateUsername(
  raw: string,
  userEmail?: string | null
): { valid: boolean; reason?: string; clean: string; lower: string } {
  const clean = normalizeUsername(raw);
  const lower = clean.toLowerCase();
  if (clean.length < 3 || clean.length > 24) {
    return { valid: false, reason: 'Username must be 3 to 24 characters.', clean, lower };
  }
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(clean)) {
    return {
      valid: false,
      reason: 'Username may only use letters, numbers, and underscores.',
      clean,
      lower,
    };
  }
  if (
    lower === CREATOR_USERNAME.toLowerCase() &&
    (userEmail || '').trim().toLowerCase() !== CREATOR_EMAIL.toLowerCase()
  ) {
    return { valid: false, reason: 'This username is reserved for the studio creator.', clean, lower };
  }
  return { valid: true, clean, lower };
}

export function validateDisplayName(raw: string): { valid: boolean; reason?: string; clean: string } {
  const clean = (raw || '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  if (!clean) {
    return { valid: false, reason: 'Display name cannot be empty.', clean };
  }
  return { valid: true, clean };
}

export function buildDefaultGuestProfile(existingRaw?: string | null): GuestAccountRecord {
  if (existingRaw) {
    try {
      const parsed = JSON.parse(existingRaw);
      if (parsed && typeof parsed.guestId === 'string' && parsed.username && parsed.displayName) {
        return {
          guestId: parsed.guestId,
          username: parsed.username,
          usernameLower: (parsed.usernameLower || parsed.username).toLowerCase(),
          displayName: parsed.displayName,
          photoURL: parsed.photoURL || DEFAULT_AVATAR_ID,
          bio: typeof parsed.bio === 'string' ? parsed.bio : '',
          createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
          updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
        };
      }
    } catch {
      // regenerate clean guest identity
    }
  }
  const tag = Math.floor(1000 + Math.random() * 9000);
  const now = Date.now();
  return {
    guestId: `guest_${now}_${tag}`,
    username: `guest_${tag}`,
    usernameLower: `guest_${tag}`,
    displayName: `Guest #${tag}`,
    photoURL: DEFAULT_AVATAR_ID,
    bio: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function sanitizeHandleCandidate(base: string, fallbackSuffix: number | string = 100): string {
  const stripped = (base || '')
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const prefix = stripped.length >= 3 ? stripped.slice(0, 18) : `marcher_${suffixCode(fallbackSuffix)}`;
  return prefix;
}

function suffixCode(val: number | string): string {
  const s = String(val).replace(/[^a-zA-Z0-9]/g, '');
  return (s || '101').slice(0, 5);
}

export function extractSaveSummaryFromRecord(allSaves: Record<string, string | null>): {
  hasMeaningfulProgress: boolean;
  summary: string;
} {
  let bandName = '';
  let mode = '';
  let membersCount = 0;

  for (const raw of Object.values(allSaves)) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.__idbSave) {
        if (parsed?.bandName) {
          bandName = parsed.bandName;
          mode = parsed.mode || 'DIRECTOR';
          membersCount = parsed.membersCount || 0;
          return {
            hasMeaningfulProgress: true,
            summary: `${bandName} · ${mode} Mode`,
          };
        }
        continue;
      }
      const candidateBand =
        parsed.bandName ||
        parsed.identity?.bandName ||
        parsed.identity?.schoolName ||
        parsed.career?.playerName ||
        '';
      if (candidateBand) {
        bandName = candidateBand;
        mode = parsed.mode || 'DIRECTOR';
        membersCount = Array.isArray(parsed.members) ? parsed.members.length : 0;
        return {
          hasMeaningfulProgress: true,
          summary: `${bandName} · ${mode}${membersCount ? ` · ${membersCount} members` : ''}`.slice(0, 200),
        };
      }
    } catch {
      // ignore non-json
    }
  }

  return {
    hasMeaningfulProgress: false,
    summary: 'Fresh SizzlBrick Save',
  };
}

export function collectLocalSavesBundle(): {
  hasAnyData: boolean;
  hasMeaningfulProgress: boolean;
  serializedSaves: string;
  byteLength: number;
  summary: string;
} {
  const allSaves: Record<string, string | null> = {
    [AUTO_SAVE_KEY]: readRawLocalStorageCompacted(AUTO_SAVE_KEY),
  };
  for (let i = 1; i <= MAX_MANUAL_SLOTS; i++) {
    allSaves[`${SAVE_SLOT_PREFIX}${i}`] = readRawLocalStorageCompacted(`${SAVE_SLOT_PREFIX}${i}`);
  }
  const hasAnyData = Object.values(allSaves).some((v) => v !== null);
  const { hasMeaningfulProgress, summary } = extractSaveSummaryFromRecord(allSaves);
  const serializedSaves = JSON.stringify(allSaves);
  return {
    hasAnyData,
    hasMeaningfulProgress,
    serializedSaves,
    byteLength: serializedSaves.length,
    summary,
  };
}

export async function applyCloudSaveBundleToLocal(serializedSaves: string): Promise<void> {
  const parsedBundle = JSON.parse(serializedSaves);
  if (
    typeof parsedBundle === 'object' &&
    parsedBundle !== null &&
    !Array.isArray(parsedBundle) &&
    (parsedBundle[AUTO_SAVE_KEY] !== undefined || parsedBundle[`${SAVE_SLOT_PREFIX}1`] !== undefined)
  ) {
    if (parsedBundle[AUTO_SAVE_KEY]) {
      await writeSaveKey(AUTO_SAVE_KEY, compactGameStateForSave(JSON.parse(parsedBundle[AUTO_SAVE_KEY])));
    }
    for (let i = 1; i <= MAX_MANUAL_SLOTS; i++) {
      const slotKey = `${SAVE_SLOT_PREFIX}${i}`;
      if (parsedBundle[slotKey]) {
        await writeSaveKey(slotKey, compactGameStateForSave(JSON.parse(parsedBundle[slotKey])));
      } else {
        await deleteSaveKey(slotKey);
      }
    }
  } else {
    await writeSaveKey(AUTO_SAVE_KEY, compactGameStateForSave(parsedBundle));
  }
}

export function buildStudioSaveId(uid: string, gameId = SIZZLEBRICK_GAME_ID): string {
  return `${uid}__${gameId}`;
}

export function isCreatorAccount(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === CREATOR_EMAIL.toLowerCase());
}

class SizzlBrickAccountManager {
  private state: SizzlBrickAccountState;
  private listeners = new Set<(snap: SizzlBrickAccountState) => void>();
  private initialized = false;

  constructor() {
    const guest = this.readGuestRecord();
    this.state = {
      authReady: false,
      loading: true,
      status: 'GUEST',
      uid: null,
      guestId: guest.guestId,
      email: null,
      emailVerified: false,
      username: guest.username,
      usernameLower: guest.usernameLower,
      displayName: guest.displayName,
      photoURL: guest.photoURL,
      bio: guest.bio,
      gamesPlayed: [SIZZLEBRICK_GAME_ID],
      studioGames: [],
      trophyCount: 0,
      championships: 0,
      leagueHonors: [],
      upgradedFromGuest: false,
      cloudSaveExists: null,
      lastSyncedAt: null,
      pendingConflict: null,
      infoMessage: null,
      error: null,
    };

    if (isBrowser) {
      this.hydrateCachedSnapshot();
    }
  }

  private readGuestRecord(): GuestAccountRecord {
    if (!isBrowser) return buildDefaultGuestProfile(null);
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(GUEST_STORAGE_KEY);
    } catch {
      return buildDefaultGuestProfile(null);
    }
    const guest = buildDefaultGuestProfile(raw);
    if (!raw) {
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guest));
      } catch {
        // ignore quota or access errors
      }
    }
    return guest;
  }

  private writeGuestRecord(guest: GuestAccountRecord): void {
    if (!isBrowser) return;
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guest));
    } catch {
      // ignore quota errors
    }
  }

  private hydrateCachedSnapshot(): void {
    try {
      const raw = localStorage.getItem(ACCOUNT_SNAPSHOT_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.username && parsed.displayName) {
        this.state = {
          ...this.state,
          username: parsed.username,
          usernameLower: (parsed.usernameLower || parsed.username).toLowerCase(),
          displayName: parsed.displayName,
          photoURL: parsed.photoURL || this.state.photoURL,
          bio: parsed.bio || '',
        };
      }
    } catch {
      // ignore
    }
  }

  private persistCachedSnapshot(): void {
    if (!isBrowser) return;
    try {
      localStorage.setItem(
        ACCOUNT_SNAPSHOT_KEY,
        JSON.stringify({
          username: this.state.username,
          usernameLower: this.state.usernameLower,
          displayName: this.state.displayName,
          photoURL: this.state.photoURL,
          bio: this.state.bio,
        })
      );
    } catch {
      // ignore
    }
  }

  private emit(): void {
    this.persistCachedSnapshot();
    const copy = { ...this.state };
    this.listeners.forEach((cb) => cb(copy));
  }

  private setState(patch: Partial<SizzlBrickAccountState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    if (!auth) {
      this.setState({ authReady: true, loading: false });
      return;
    }

    onAuthStateChanged(auth, async (currentUser: any) => {
      if (!currentUser) {
        const guest = this.readGuestRecord();
        this.setState({
          authReady: true,
          loading: false,
          status: 'GUEST',
          uid: null,
          email: null,
          emailVerified: false,
          username: guest.username,
          usernameLower: guest.usernameLower,
          displayName: guest.displayName,
          photoURL: guest.photoURL,
          bio: guest.bio,
          gamesPlayed: [SIZZLEBRICK_GAME_ID],
          studioGames: [],
          trophyCount: 0,
          championships: 0,
          leagueHonors: [],
          upgradedFromGuest: false,
          cloudSaveExists: null,
          pendingConflict: null,
        });
        return;
      }

      await this.syncFromFirebaseUser(currentUser, { migrateLocalIfNewCloud: false });
    });
  }

  subscribe(listener: (snap: SizzlBrickAccountState) => void): () => void {
    this.init();
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): SizzlBrickAccountState {
    this.init();
    return { ...this.state };
  }

  clearMessages(): void {
    this.setState({ error: null, infoMessage: null });
  }

  private async ensureUniqueHandle(preferred: string, uid: string): Promise<{ clean: string; lower: string }> {
    const base = sanitizeHandleCandidate(preferred, uid.slice(0, 5));
    let candidate = base;
    for (let attempt = 0; attempt < 5; attempt++) {
      const lower = candidate.toLowerCase();
      try {
        const snap = await getDoc(doc(db, 'usernames', lower));
        if (!snap.exists() || snap.data()?.uid === uid) {
          return { clean: candidate, lower };
        }
      } catch {
        // try suffix
      }
      candidate = `${base.slice(0, 17)}_${Math.floor(100 + Math.random() * 899)}`;
    }
    const fallback = `player_${uid.slice(0, 8)}`;
    return { clean: fallback, lower: fallback.toLowerCase() };
  }

  private async loadStudioGames(uid: string): Promise<StudioGameRecord[]> {
    if (!db) return [];
    const path = 'studio_saves';
    try {
      const q = query(collection(db, path), where('uid', '==', uid), limit(25));
      const snap = await getDocs(q);
      const list: StudioGameRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (data?.gameId) {
          list.push({
            gameId: data.gameId,
            gameTitle: data.gameTitle || data.gameId,
            summary: data.summary || '',
            updatedAt: data.updatedAt || 0,
          });
        }
      });
      return list.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (err) {
      // Do not crash app on secondary metadata fetch
      console.warn('Studio games list skipped:', err);
      return [];
    }
  }

  private async checkCloudSaveStatus(uid: string): Promise<{ exists: boolean; updatedAt: number; summary: string }> {
    if (!db) return { exists: false, updatedAt: 0, summary: '' };
    const studioDocId = buildStudioSaveId(uid, SIZZLEBRICK_GAME_ID);
    try {
      const studioSnap = await getDoc(doc(db, 'studio_saves', studioDocId));
      if (studioSnap.exists()) {
        const d = studioSnap.data();
        return { exists: true, updatedAt: d.updatedAt || 0, summary: d.summary || 'Cloud Save' };
      }
      const legacySnap = await getDoc(doc(db, 'user_saves', uid));
      if (legacySnap.exists()) {
        const d = legacySnap.data();
        return { exists: true, updatedAt: d.updatedAt || 0, summary: 'Legacy Cloud Save' };
      }
    } catch {
      // ignore check error
    }
    return { exists: false, updatedAt: 0, summary: '' };
  }

  private async writeProfileDocuments(params: {
    uid: string;
    username: string;
    usernameLower: string;
    displayName: string;
    email: string;
    photoURL: string;
    bio: string;
    isGuest: boolean;
    upgradedFromGuest: boolean;
    gamesPlayed?: string[];
    existingCreatedAt?: number;
  }): Promise<void> {
    if (!db) return;
    const now = Date.now();
    const createdAt = params.existingCreatedAt || now;
    const gamesPlayed = Array.from(new Set([...(params.gamesPlayed || []), SIZZLEBRICK_GAME_ID])).slice(0, 25);

    const usernameRef = doc(db, 'usernames', params.usernameLower);
    try {
      const existingUsername = await getDoc(usernameRef);
      if (!existingUsername.exists()) {
        await setDoc(usernameRef, { uid: params.uid, updatedAt: now });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `usernames/${params.usernameLower}`);
    }

    const userPayload = {
      uid: params.uid,
      username: params.username,
      usernameLower: params.usernameLower,
      displayName: params.displayName.slice(0, 40),
      email: params.email || '',
      photoURL: (params.photoURL || DEFAULT_AVATAR_ID).slice(0, 1000),
      bio: (params.bio || '').slice(0, 280),
      isGuest: params.isGuest,
      createdAt,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'users', params.uid), userPayload, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${params.uid}`);
    }

    const publicPayload = {
      uid: params.uid,
      username: params.username,
      usernameLower: params.usernameLower,
      displayName: params.displayName.slice(0, 40),
      photoURL: (params.photoURL || DEFAULT_AVATAR_ID).slice(0, 1000),
      bio: (params.bio || '').slice(0, 280),
      activeGameId: SIZZLEBRICK_GAME_ID,
      gamesPlayed,
      upgradedFromGuest: params.upgradedFromGuest,
      createdAt,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'sizzlbrick_profiles', params.uid), publicPayload, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `sizzlbrick_profiles/${params.uid}`);
    }
  }

  private async syncFromFirebaseUser(
    firebaseUser: any,
    options: { migrateLocalIfNewCloud?: boolean; overrideHandle?: { clean: string; lower: string }; upgradedFromGuest?: boolean } = {}
  ): Promise<void> {
    if (!db || !firebaseUser) return;
    this.setState({ loading: true, error: null });

    const uid: string = firebaseUser.uid;
    const isAnon = Boolean(firebaseUser.isAnonymous);
    const guest = this.readGuestRecord();

    try {
      const [publicSnap, privateSnap] = await Promise.all([
        getDoc(doc(db, 'sizzlbrick_profiles', uid)),
        getDoc(doc(db, 'users', uid)),
      ]);

      let username = '';
      let usernameLower = '';
      let displayName = '';
      let photoURL = '';
      let bio = '';
      let gamesPlayed: string[] = [SIZZLEBRICK_GAME_ID];
      let trophyCount = 0;
      let championships = 0;
      let leagueHonors: string[] = [];
      let upgradedFromGuest = Boolean(options.upgradedFromGuest);
      let createdAt = Date.now();

      if (publicSnap.exists()) {
        const d = publicSnap.data();
        username = d.username;
        usernameLower = d.usernameLower || d.username.toLowerCase();
        displayName = d.displayName;
        photoURL = d.photoURL || DEFAULT_AVATAR_ID;
        bio = d.bio || '';
        gamesPlayed = Array.isArray(d.gamesPlayed) ? d.gamesPlayed : [SIZZLEBRICK_GAME_ID];
        trophyCount = typeof d.trophyCount === 'number' ? d.trophyCount : 0;
        championships = typeof d.championships === 'number' ? d.championships : 0;
        leagueHonors = Array.isArray(d.leagueHonors) ? d.leagueHonors.slice(0, 12) : [];
        upgradedFromGuest = Boolean(d.upgradedFromGuest || options.upgradedFromGuest);
        createdAt = d.createdAt || createdAt;
      } else if (privateSnap.exists()) {
        const d = privateSnap.data();
        const resolved = options.overrideHandle || (await this.ensureUniqueHandle(d.username || d.displayName || guest.username, uid));
        username = resolved.clean;
        usernameLower = resolved.lower;
        displayName = (d.displayName || firebaseUser.displayName || guest.displayName).slice(0, 40);
        photoURL = d.photoURL || firebaseUser.photoURL || guest.photoURL || DEFAULT_AVATAR_ID;
        bio = d.bio || '';
        createdAt = d.createdAt || createdAt;
        await this.writeProfileDocuments({
          uid,
          username,
          usernameLower,
          displayName,
          email: firebaseUser.email || d.email || '',
          photoURL,
          bio,
          isGuest: isAnon,
          upgradedFromGuest,
          existingCreatedAt: createdAt,
        });
      } else {
        const preferred = options.overrideHandle?.clean || firebaseUser.displayName || (!guest.username.startsWith('guest_') ? guest.username : `player_${uid.slice(0, 6)}`);
        const resolved = options.overrideHandle || (await this.ensureUniqueHandle(preferred, uid));
        username = resolved.clean;
        usernameLower = resolved.lower;
        displayName = (firebaseUser.displayName || guest.displayName || username).slice(0, 40);
        photoURL = firebaseUser.photoURL || guest.photoURL || DEFAULT_AVATAR_ID;
        bio = guest.bio || '';

        await this.writeProfileDocuments({
          uid,
          username,
          usernameLower,
          displayName,
          email: firebaseUser.email || '',
          photoURL,
          bio,
          isGuest: isAnon,
          upgradedFromGuest,
          existingCreatedAt: createdAt,
        });
      }

      if (!gamesPlayed.includes(SIZZLEBRICK_GAME_ID)) {
        const updatedGames = [...gamesPlayed, SIZZLEBRICK_GAME_ID].slice(0, 25);
        gamesPlayed = updatedGames;
        try {
          await setDoc(
            doc(db, 'sizzlbrick_profiles', uid),
            { activeGameId: SIZZLEBRICK_GAME_ID, gamesPlayed: updatedGames, updatedAt: Date.now() },
            { merge: true }
          );
        } catch {
          // ignore secondary stamp update failure
        }
      }

      const [cloudInfo, studioGames] = await Promise.all([
        this.checkCloudSaveStatus(uid),
        this.loadStudioGames(uid),
      ]);

      let pendingConflict: AccountConflictInfo | null = null;
      let infoMessage: string | null = null;

      if (options.migrateLocalIfNewCloud && !isAnon) {
        const localBundle = collectLocalSavesBundle();
        if (localBundle.hasMeaningfulProgress) {
          if (!cloudInfo.exists) {
            await this.uploadGameSaveToCloud(uid, localBundle);
            cloudInfo.exists = true;
            cloudInfo.updatedAt = Date.now();
            infoMessage = 'Guest progress seamlessly transferred to your SizzlBrick Account!';
          } else {
            pendingConflict = {
              cloudUpdatedAt: cloudInfo.updatedAt,
              cloudSummary: cloudInfo.summary,
            };
          }
        }
      }

      this.setState({
        authReady: true,
        loading: false,
        status: isAnon ? 'ANON_GUEST' : 'ACCOUNT',
        uid,
        email: firebaseUser.email || null,
        emailVerified: Boolean(firebaseUser.emailVerified),
        username,
        usernameLower,
        displayName,
        photoURL,
        bio,
        gamesPlayed,
        studioGames,
        trophyCount,
        championships,
        leagueHonors,
        upgradedFromGuest,
        cloudSaveExists: cloudInfo.exists,
        lastSyncedAt: cloudInfo.updatedAt || null,
        pendingConflict,
        infoMessage: infoMessage || this.state.infoMessage,
        error: null,
      });
    } catch (err: any) {
      this.setState({
        authReady: true,
        loading: false,
        error: err?.message || 'Failed to sync SizzlBrick profile.',
      });
    }
  }

  updateGuestIdentity(updates: { displayName?: string; username?: string; photoURL?: string; bio?: string }): void {
    const guest = this.readGuestRecord();
    let nextUsername = guest.username;
    let nextLower = guest.usernameLower;

    if (updates.username !== undefined) {
      const check = validateUsername(updates.username);
      if (!check.valid) {
        this.setState({ error: check.reason || 'Invalid username.' });
        return;
      }
      nextUsername = check.clean;
      nextLower = check.lower;
    }

    let nextDisplay = guest.displayName;
    if (updates.displayName !== undefined) {
      const check = validateDisplayName(updates.displayName);
      if (!check.valid) {
        this.setState({ error: check.reason || 'Invalid display name.' });
        return;
      }
      nextDisplay = check.clean;
    }

    const updated: GuestAccountRecord = {
      ...guest,
      username: nextUsername,
      usernameLower: nextLower,
      displayName: nextDisplay,
      photoURL: updates.photoURL !== undefined ? updates.photoURL || DEFAULT_AVATAR_ID : guest.photoURL,
      bio: updates.bio !== undefined ? updates.bio.slice(0, 280) : guest.bio,
      updatedAt: Date.now(),
    };

    this.writeGuestRecord(updated);
    this.setState({
      username: updated.username,
      usernameLower: updated.usernameLower,
      displayName: updated.displayName,
      photoURL: updated.photoURL,
      bio: updated.bio,
      error: null,
      infoMessage: 'Guest identity updated! Your name & avatar will carry across this game and upgrade seamlessly later.',
    });
  }

  async startAnonymousCloudGuest(): Promise<void> {
    if (!auth) return;
    this.setState({ loading: true, error: null, infoMessage: null });
    try {
      const cred = await signInAnonymously(auth);
      await this.syncFromFirebaseUser(cred.user, {
        overrideHandle: {
          clean: sanitizeHandleCandidate(this.state.username, cred.user.uid.slice(0, 4)),
          lower: sanitizeHandleCandidate(this.state.username, cred.user.uid.slice(0, 4)).toLowerCase(),
        },
      });
      this.setState({ infoMessage: 'Cloud Guest session active! You can upgrade to a full SizzlBrick Account anytime without losing saves.' });
    } catch (err: any) {
      const code = err?.code || '';
      const msg =
        code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation'
          ? 'Firebase Anonymous Auth is not enabled yet in Firebase Console. Local Guest Mode still works cleanly — or enable Anonymous in Firebase Console -> Authentication -> Sign-in method.'
          : err?.message || 'Unable to start Cloud Guest session.';
      this.setState({ loading: false, error: msg });
    }
  }

  async signUpOrUpgradeWithEmail(params: {
    email: string;
    password: string;
    username: string;
    displayName?: string;
  }): Promise<void> {
    if (!auth || !db) return;
    this.setState({ loading: true, error: null, infoMessage: null });

    try {
      const cleanEmail = (params.email || '').trim();
      if (!cleanEmail) throw new Error('Email is required.');
      if (!params.password || params.password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }

      const handleCheck = validateUsername(params.username, cleanEmail);
      if (!handleCheck.valid) {
        throw new Error(handleCheck.reason);
      }

      const displayCheck = validateDisplayName(params.displayName || handleCheck.clean);
      if (!displayCheck.valid) {
        throw new Error(displayCheck.reason);
      }

      const usernameSnap = await getDoc(doc(db, 'usernames', handleCheck.lower));
      if (usernameSnap.exists() && usernameSnap.data()?.uid !== auth.currentUser?.uid) {
        throw new Error('That @username is already claimed on SizzlBrick Studios.');
      }

      const localBundle = collectLocalSavesBundle();
      const wasAnonymous = Boolean(auth.currentUser?.isAnonymous);
      const hadGuestProgress = localBundle.hasMeaningfulProgress;

      let userObj: any;
      if (wasAnonymous && auth.currentUser) {
        const credential = EmailAuthProvider.credential(cleanEmail, params.password);
        const linked = await linkWithCredential(auth.currentUser, credential);
        userObj = linked.user;
      } else {
        const created = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
        userObj = created.user;
      }

      try {
        await sendEmailVerification(userObj);
      } catch {
        // non-fatal if rate limited
      }
      await updateProfile(userObj, {
        displayName: displayCheck.clean,
        photoURL: this.state.photoURL || DEFAULT_AVATAR_ID,
      });

      await this.writeProfileDocuments({
        uid: userObj.uid,
        username: handleCheck.clean,
        usernameLower: handleCheck.lower,
        displayName: displayCheck.clean,
        email: userObj.email || cleanEmail,
        photoURL: this.state.photoURL || DEFAULT_AVATAR_ID,
        bio: this.state.bio || '',
        isGuest: false,
        upgradedFromGuest: wasAnonymous || hadGuestProgress,
      });

      if (hadGuestProgress) {
        await this.uploadGameSaveToCloud(userObj.uid, localBundle);
      }

      await this.syncFromFirebaseUser(userObj, {
        overrideHandle: { clean: handleCheck.clean, lower: handleCheck.lower },
        upgradedFromGuest: wasAnonymous || hadGuestProgress,
      });

      this.setState({
        infoMessage: hadGuestProgress
          ? 'SizzlBrick Account created and your guest progress is now synced to the cloud! Check your inbox to verify your email.'
          : 'SizzlBrick Account created! Check your inbox to verify your email.',
      });
    } catch (err: any) {
      const code = err?.code || '';
      let msg = err?.message || 'Account creation failed.';
      if (code === 'auth/email-already-in-use' || code === 'auth/credential-already-in-use') {
        msg = 'That email is already registered with a SizzlBrick Account. Try Sign In instead.';
      } else if (code === 'auth/operation-not-allowed') {
        msg = 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method).';
      }
      this.setState({ loading: false, error: msg });
    }
  }

  async signInWithEmail(email: string, password: string): Promise<void> {
    if (!auth) return;
    this.setState({ loading: true, error: null, infoMessage: null });
    try {
      const cleanEmail = (email || '').trim();
      if (!cleanEmail || !password) throw new Error('Enter both email and password.');
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await this.syncFromFirebaseUser(cred.user, { migrateLocalIfNewCloud: true });
    } catch (err: any) {
      const code = err?.code || '';
      let msg = err?.message || 'Sign in failed.';
      if (code === 'auth/operation-not-allowed') {
        msg = 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method).';
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        msg = 'Invalid email or password.';
      }
      this.setState({ loading: false, error: msg });
    }
  }

  async signInOrUpgradeWithGoogle(): Promise<void> {
    if (!auth || !googleProvider) return;
    this.setState({ loading: true, error: null, infoMessage: null });
    try {
      const wasAnonymous = Boolean(auth.currentUser?.isAnonymous);
      const localBundle = collectLocalSavesBundle();
      let userObj: any;

      if (wasAnonymous && auth.currentUser) {
        try {
          const linked = await linkWithPopup(auth.currentUser, googleProvider);
          userObj = linked.user;
        } catch (linkErr: any) {
          if (linkErr?.code === 'auth/credential-already-in-use') {
            const signed = await signInWithPopup(auth, googleProvider);
            userObj = signed.user;
          } else {
            throw linkErr;
          }
        }
      } else {
        const signed = await signInWithPopup(auth, googleProvider);
        userObj = signed.user;
      }

      await this.syncFromFirebaseUser(userObj, {
        migrateLocalIfNewCloud: true,
        upgradedFromGuest: wasAnonymous || localBundle.hasMeaningfulProgress,
      });
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        this.setState({ loading: false, error: null });
        return;
      }
      this.setState({
        loading: false,
        error: err?.message || 'Google sign-in failed.',
      });
    }
  }

  async requestPasswordReset(email: string): Promise<void> {
    if (!auth) return;
    const cleanEmail = (email || '').trim();
    if (!cleanEmail) {
      this.setState({ error: 'Enter your account email first to receive a reset link.' });
      return;
    }
    this.setState({ loading: true, error: null, infoMessage: null });
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      this.setState({
        loading: false,
        infoMessage: `Password reset email sent to ${cleanEmail}.`,
      });
    } catch (err: any) {
      this.setState({ loading: false, error: err?.message || 'Could not send reset email.' });
    }
  }

  async updateAccountProfile(updates: {
    username: string;
    displayName: string;
    photoURL: string;
    bio: string;
  }): Promise<boolean> {
    if (this.state.status === 'GUEST') {
      this.updateGuestIdentity(updates);
      return !this.state.error;
    }

    if (!auth?.currentUser || !db) return false;
    this.setState({ loading: true, error: null, infoMessage: null });

    try {
      const uid = auth.currentUser.uid;
      const handleCheck = validateUsername(updates.username, auth.currentUser.email);
      if (!handleCheck.valid) throw new Error(handleCheck.reason);

      const displayCheck = validateDisplayName(updates.displayName);
      if (!displayCheck.valid) throw new Error(displayCheck.reason);

      const currentLower = this.state.usernameLower;
      if (handleCheck.lower !== currentLower) {
        const targetRef = doc(db, 'usernames', handleCheck.lower);
        const existingSnap = await getDoc(targetRef);
        if (existingSnap.exists() && existingSnap.data()?.uid !== uid) {
          throw new Error('That @username is already claimed by another player.');
        }
        await setDoc(targetRef, { uid, updatedAt: Date.now() });
        if (currentLower && currentLower !== handleCheck.lower) {
          try {
            const oldRef = doc(db, 'usernames', currentLower);
            const oldSnap = await getDoc(oldRef);
            if (oldSnap.exists() && oldSnap.data()?.uid === uid) {
              await deleteDoc(oldRef);
            }
          } catch {
            // non-fatal cleanup error
          }
        }
      }

      const cleanPhoto = (updates.photoURL || DEFAULT_AVATAR_ID).trim().slice(0, 1000);
      const cleanBio = (updates.bio || '').trim().slice(0, 280);

      await updateProfile(auth.currentUser, {
        displayName: displayCheck.clean,
        photoURL: cleanPhoto,
      });

      const now = Date.now();
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          username: handleCheck.clean,
          usernameLower: handleCheck.lower,
          displayName: displayCheck.clean,
          photoURL: cleanPhoto,
          bio: cleanBio,
          updatedAt: now,
        },
        { merge: true }
      );

      await setDoc(
        doc(db, 'sizzlbrick_profiles', uid),
        {
          uid,
          username: handleCheck.clean,
          usernameLower: handleCheck.lower,
          displayName: displayCheck.clean,
          photoURL: cleanPhoto,
          bio: cleanBio,
          activeGameId: SIZZLEBRICK_GAME_ID,
          gamesPlayed: Array.from(new Set([...this.state.gamesPlayed, SIZZLEBRICK_GAME_ID])).slice(0, 25),
          updatedAt: now,
        },
        { merge: true }
      );

      this.setState({
        loading: false,
        username: handleCheck.clean,
        usernameLower: handleCheck.lower,
        displayName: displayCheck.clean,
        photoURL: cleanPhoto,
        bio: cleanBio,
        infoMessage: 'SizzlBrick Profile updated!',
      });
      return true;
    } catch (err: any) {
      this.setState({ loading: false, error: err?.message || 'Failed to update profile.' });
      return false;
    }
  }

  async uploadGameSaveToCloud(
    explicitUid?: string,
    explicitBundle?: ReturnType<typeof collectLocalSavesBundle>
  ): Promise<boolean> {
    const uid = explicitUid || auth?.currentUser?.uid;
    if (!uid || !db) {
      this.setState({ error: 'Sign in with a SizzlBrick Account or Cloud Guest first to sync to the cloud.' });
      return false;
    }

    const bundle = explicitBundle || collectLocalSavesBundle();
    if (!bundle.hasAnyData) {
      this.setState({ error: 'No active band or save slots found locally. Start a game first!' });
      return false;
    }
    if (bundle.byteLength > MAX_CLOUD_SAVE_BYTES) {
      this.setState({
        error: 'Cloud save is over 900 KB. Clear unused save slots or oversized custom audio first.',
      });
      return false;
    }

    const now = Date.now();
    const saveId = buildStudioSaveId(uid, SIZZLEBRICK_GAME_ID);
    try {
      await setDoc(doc(db, 'studio_saves', saveId), {
        uid,
        gameId: SIZZLEBRICK_GAME_ID,
        gameTitle: SIZZLEBRICK_GAME_TITLE,
        saveData: bundle.serializedSaves,
        summary: bundle.summary,
        updatedAt: now,
      });

      await setDoc(doc(db, 'user_saves', uid), {
        uid,
        saveData: bundle.serializedSaves,
        updatedAt: now,
      });

      const studioGames = await this.loadStudioGames(uid);
      this.setState({
        cloudSaveExists: true,
        lastSyncedAt: now,
        studioGames,
        pendingConflict: null,
        error: null,
      });
      return true;
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `studio_saves/${saveId}`);
    }
  }

  async downloadGameSaveFromCloud(): Promise<boolean> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) {
      this.setState({ error: 'Sign in first to load a cloud save.' });
      return false;
    }

    const studioId = buildStudioSaveId(uid, SIZZLEBRICK_GAME_ID);
    let rawData: string | null = null;
    try {
      const studioSnap = await getDoc(doc(db, 'studio_saves', studioId));
      if (studioSnap.exists() && studioSnap.data()?.saveData) {
        rawData = studioSnap.data().saveData;
      } else {
        const legacySnap = await getDoc(doc(db, 'user_saves', uid));
        if (legacySnap.exists() && legacySnap.data()?.saveData) {
          rawData = legacySnap.data().saveData;
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `studio_saves/${studioId}`);
    }

    if (!rawData) {
      this.setState({ error: 'No cloud save found for this account yet.' });
      return false;
    }

    await applyCloudSaveBundleToLocal(rawData);
    this.setState({ pendingConflict: null, error: null });
    return true;
  }

  async resolveConflict(choice: 'KEEP_GUEST_AND_UPLOAD' | 'LOAD_CLOUD' | 'KEEP_SEPARATE'): Promise<'RELOAD' | 'OK'> {
    if (choice === 'KEEP_SEPARATE') {
      this.setState({
        pendingConflict: null,
        infoMessage: 'Signed in! Keeping your local guest saves untouched for now.',
      });
      return 'OK';
    }
    if (choice === 'KEEP_GUEST_AND_UPLOAD') {
      this.setState({ loading: true, error: null });
      const ok = await this.uploadGameSaveToCloud();
      this.setState({
        loading: false,
        pendingConflict: null,
        infoMessage: ok ? 'Your guest progress has been uploaded to your SizzlBrick Account!' : null,
      });
      return 'OK';
    }
    this.setState({ loading: true, error: null });
    await this.downloadGameSaveFromCloud();
    this.setState({ loading: false, pendingConflict: null });
    return 'RELOAD';
  }

  async awardLeagueHonor(params: { honorTitle: string; isChampionship: boolean }): Promise<void> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) return;
    const cleanHonor = (params.honorTitle || '').trim().slice(0, 100);
    if (!cleanHonor) return;
    const nextHonors = Array.from(new Set([cleanHonor, ...(this.state.leagueHonors || [])])).slice(0, 12);
    const nextTrophies = Math.min(1000, (this.state.trophyCount || 0) + 1);
    const nextChamps = Math.min(200, (this.state.championships || 0) + (params.isChampionship ? 1 : 0));

    try {
      await setDoc(
        doc(db, 'sizzlbrick_profiles', uid),
        {
          trophyCount: nextTrophies,
          championships: nextChamps,
          leagueHonors: nextHonors,
          updatedAt: Date.now(),
        },
        { merge: true }
      );
      this.setState({
        trophyCount: nextTrophies,
        championships: nextChamps,
        leagueHonors: nextHonors,
      });
    } catch (err) {
      console.warn('Could not sync studio league honor:', err);
    }
  }

  async lookupPlayerByUsername(rawUsername: string): Promise<{
    uid: string;
    username: string;
    displayName: string;
    photoURL: string;
    bio?: string;
    trophyCount?: number;
    championships?: number;
  } | null> {
    if (!db) return null;
    const lower = normalizeUsername(rawUsername).toLowerCase();
    if (lower.length < 3 || lower.length > 24 || !/^[a-z0-9_]{3,24}$/.test(lower)) {
      throw new Error('Enter a valid @username (3–24 letters, numbers, or underscores).');
    }
    const unameSnap = await getDoc(doc(db, 'usernames', lower));
    if (!unameSnap.exists()) return null;
    const targetUid = unameSnap.data()?.uid;
    if (!targetUid) return null;
    const profileSnap = await getDoc(doc(db, 'sizzlbrick_profiles', targetUid));
    if (!profileSnap.exists()) return null;
    const d = profileSnap.data();
    return {
      uid: targetUid,
      username: d.username || lower,
      displayName: d.displayName || lower,
      photoURL: d.photoURL || DEFAULT_AVATAR_ID,
      bio: d.bio || '',
      trophyCount: typeof d.trophyCount === 'number' ? d.trophyCount : 0,
      championships: typeof d.championships === 'number' ? d.championships : 0,
    };
  }

  async listFriendsAndRivals(): Promise<StudioFriendEdge[]> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) return [];
    const q = query(collection(db, 'sizzlbrick_friends'), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const rows: StudioFriendEdge[] = [];
    snap.forEach((d) => {
      rows.push(d.data() as StudioFriendEdge);
    });
    return rows.sort((a, b) => b.updatedAt - a.updatedAt);
  }

  async addFriendOrRival(rawUsername: string, relation: 'FRIEND' | 'RIVAL'): Promise<StudioFriendEdge> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) {
      throw new Error('Sign in with a SizzlBrick Account or Cloud Guest to add Friends & Rivals.');
    }
    const found = await this.lookupPlayerByUsername(rawUsername);
    if (!found) {
      throw new Error(`No SizzlBrick player found for @${normalizeUsername(rawUsername)}.`);
    }
    if (found.uid === uid) {
      throw new Error('You cannot add yourself as a friend or rival.');
    }
    const now = Date.now();
    const edgeId = `${uid}__${found.uid}`;
    const payload: StudioFriendEdge = {
      uid,
      targetUid: found.uid,
      relation,
      targetUsername: found.username,
      targetDisplayName: found.displayName,
      targetPhotoURL: found.photoURL || DEFAULT_AVATAR_ID,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(doc(db, 'sizzlbrick_friends', edgeId), payload);
    return payload;
  }

  async removeFriendOrRival(targetUid: string): Promise<void> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) return;
    await deleteDoc(doc(db, 'sizzlbrick_friends', `${uid}__${targetUid}`));
  }

  async signOutAccount(): Promise<void> {
    if (!auth) return;
    this.setState({ loading: true, error: null, infoMessage: null });
    try {
      await signOut(auth);
    } catch (err: any) {
      this.setState({ loading: false, error: err?.message || 'Sign out failed.' });
    }
  }
}

export const sizzlbrickAccount = new SizzlBrickAccountManager();
