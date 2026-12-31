import { INITIAL_TRACKS } from '../constants';
import { GameState, MusicTrack, VideoContent } from '../types';
import { getCustomTrackSequence } from './musicSequencer';
import { applySchoolSignatureTracks, SchoolMusicContext } from './schoolMusicEngine';

export const AUTO_SAVE_KEY = 'MF_GAME_STATE';
export const SAVE_SLOT_PREFIX = 'MF_SAVE_';
export const MAX_MANUAL_SLOTS = 5;

const IDB_DB_NAME = 'MarchFuryStorage';
const IDB_VERSION = 1;
const IDB_SAVES_STORE = 'saves';
const IDB_BLOBS_STORE = 'blobs';
const IDB_BLOB_PREFIX = '__idb_blob:';
const LARGE_BLOB_THRESHOLD_CHARS = 24 * 1024;

export interface SaveSlotSummary {
    id: number;
    key: string;
    empty: boolean;
    date?: string;
    name?: string;
    bandName?: string;
    school?: string;
    mode?: string;
    funds?: number;
    reputation?: number;
    membersCount?: number;
}

const hasStorage = () => {
    try {
        if (typeof localStorage === 'undefined') return false;
        const testKey = '__mf_storage_test__';
        localStorage.getItem(testKey);
        return true;
    } catch {
        return false;
    }
};

let recompactDone = false;

/**
 * Rebuild full procedural/authored sequences for all system tracks while preserving
 * user-created/imported custom tracks intact.
 */
export const buildSessionMusicLibrary = (
    savedMusicLibrary?: MusicTrack[],
    schoolContext?: SchoolMusicContext | string
): MusicTrack[] => {
    const baseSystemTracks: MusicTrack[] = INITIAL_TRACKS.map((track) => {
        if (track.category === 'CHANT' && !track.id.startsWith('t_pod_')) {
            return { ...track };
        }
        return {
            ...track,
            sequence: getCustomTrackSequence(track.category, track.bpm, track.id),
        };
    });

    const sessionMusic = schoolContext
        ? applySchoolSignatureTracks(baseSystemTracks, schoolContext)
        : baseSystemTracks;

    const seenIds = new Set(sessionMusic.map((t) => t.id));
    const customTracks: MusicTrack[] = [];
    if (Array.isArray(savedMusicLibrary)) {
        for (const t of savedMusicLibrary) {
            if (!t || !t.isCustom) continue;
            if (seenIds.has(t.id)) continue;
            seenIds.add(t.id);
            customTracks.push(t);
        }
    }

    return [...sessionMusic, ...customTracks];
};

/**
 * Strip heavy regenerable sequence arrays from non-custom tracks and trim unbounded
 * historical logs without affecting player progression, roster, or custom creations.
 */
export const compactGameStateForSave = (state: GameState): GameState => {
    if (!state || typeof state !== 'object') return state;

    const compactedMusic: MusicTrack[] = Array.isArray(state.musicLibrary)
        ? state.musicLibrary.map((track) => {
              if (!track || track.isCustom) return track;
              if (!track.sequence) return track;
              const { sequence: _dropped, ...rest } = track;
              return rest;
          })
        : [];

    const compactedVideos: VideoContent[] = Array.isArray(state.uploadedVideos)
        ? state.uploadedVideos.map((vid) => {
              if (!vid?.track || vid.track.isCustom || !vid.track.sequence) return vid;
              const { sequence: _dropped, ...restTrack } = vid.track;
              return { ...vid, track: restTrack };
          })
        : [];

    return {
        ...state,
        musicLibrary: compactedMusic,
        uploadedVideos: compactedVideos,
        radioHistory: Array.isArray(state.radioHistory) ? state.radioHistory.slice(0, 25) : state.radioHistory,
        crewActivity: Array.isArray(state.crewActivity) ? state.crewActivity.slice(0, 25) : state.crewActivity,
        mediaFeed: Array.isArray(state.mediaFeed) ? state.mediaFeed.slice(0, 60) : state.mediaFeed,
        transactions: Array.isArray(state.transactions) ? state.transactions.slice(-250) : state.transactions,
        shownNotifications: Array.isArray(state.shownNotifications)
            ? Array.from(new Set(state.shownNotifications))
            : state.shownNotifications,
    };
};

/**
 * Rehydrate missing system track sequences on a parsed save object before applying to state.
 */
export const hydrateLoadedGameState = <T extends Partial<GameState>>(parsed: T): T => {
    if (!parsed || typeof parsed !== 'object') return parsed;

    const schoolContext: SchoolMusicContext | undefined =
        parsed.career?.schoolId || parsed.identity?.schoolName
            ? {
                  schoolId: parsed.career?.schoolId,
                  schoolName: parsed.identity?.schoolName,
                  bandName: parsed.bandName,
                  mascot: parsed.identity?.mascot,
                  style: parsed.identity?.schoolStyle,
                  drumlineName: parsed.sectionNames?.DRUMLINE,
              }
            : undefined;
    const musicLibrary = buildSessionMusicLibrary(parsed.musicLibrary as MusicTrack[] | undefined, schoolContext);
    const trackMap = new Map(musicLibrary.map((t) => [t.id, t]));

    const uploadedVideos = Array.isArray(parsed.uploadedVideos)
        ? parsed.uploadedVideos.map((vid) => {
              if (!vid?.track) return vid;
              if (vid.track.sequence && vid.track.sequence.length > 0) return vid;
              if (vid.track.isCustom) return vid;
              const matched = trackMap.get(vid.track.id);
              if (matched?.sequence) {
                  return { ...vid, track: { ...vid.track, sequence: matched.sequence } };
              }
              if (vid.track.category === 'CHANT' && !vid.track.id?.startsWith('t_pod_')) {
                  return vid;
              }
              return {
                  ...vid,
                  track: {
                      ...vid.track,
                      sequence: getCustomTrackSequence(
                          vid.track.category || 'SHOW',
                          vid.track.bpm || 120,
                          vid.track.id,
                          vid.track.schoolMusicKey || parsed.career?.schoolId || parsed.identity?.schoolName
                      ),
                  },
              };
          })
        : parsed.uploadedVideos;

    return {
        ...parsed,
        musicLibrary,
        uploadedVideos,
    };
};

const openStorageDB = (): Promise<IDBDatabase | null> => {
    if (!hasStorage() || typeof indexedDB === 'undefined') {
        return Promise.resolve(null);
    }
    return new Promise((resolve) => {
        try {
            const req = indexedDB.open(IDB_DB_NAME, IDB_VERSION);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(IDB_SAVES_STORE)) {
                    db.createObjectStore(IDB_SAVES_STORE, { keyPath: 'key' });
                }
                if (!db.objectStoreNames.contains(IDB_BLOBS_STORE)) {
                    db.createObjectStore(IDB_BLOBS_STORE, { keyPath: 'id' });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
};

const idbPut = async (storeName: string, value: any): Promise<boolean> => {
    const db = await openStorageDB();
    if (!db) return false;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(value);
            tx.oncomplete = () => {
                db.close();
                resolve(true);
            };
            tx.onerror = () => {
                db.close();
                resolve(false);
            };
            tx.onabort = () => {
                db.close();
                resolve(false);
            };
        } catch {
            db.close();
            resolve(false);
        }
    });
};

const idbGet = async <T = any>(storeName: string, key: string): Promise<T | null> => {
    const db = await openStorageDB();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(key);
            req.onsuccess = () => {
                db.close();
                resolve((req.result as T) ?? null);
            };
            req.onerror = () => {
                db.close();
                resolve(null);
            };
        } catch {
            db.close();
            resolve(null);
        }
    });
};

const idbDelete = async (storeName: string, key: string): Promise<void> => {
    const db = await openStorageDB();
    if (!db) return;
    await new Promise<void>((resolve) => {
        try {
            const tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).delete(key);
            tx.oncomplete = () => {
                db.close();
                resolve();
            };
            tx.onerror = () => {
                db.close();
                resolve();
            };
        } catch {
            db.close();
            resolve();
        }
    });
};

const hashDataString = (str: string): string => {
    let h = 2166136261;
    const step = Math.max(1, Math.floor(str.length / 512));
    for (let i = 0; i < str.length; i += step) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return `b_${str.length}_${(h >>> 0).toString(36)}`;
};

/**
 * Offload huge inline data: URLs (custom audio uploads, uploaded backgrounds, large screenshots)
 * into IndexedDB so localStorage copies remain tiny.
 */
const offloadLargeBlobsToIdb = async (state: GameState): Promise<GameState> => {
    const cloned: GameState = { ...state };

    const storeBlob = async (dataUrl?: string): Promise<string | undefined> => {
        if (!dataUrl || typeof dataUrl !== 'string') return dataUrl;
        if (dataUrl.startsWith(IDB_BLOB_PREFIX)) return dataUrl;
        if (dataUrl.length < LARGE_BLOB_THRESHOLD_CHARS || !dataUrl.startsWith('data:')) {
            return dataUrl;
        }
        const id = hashDataString(dataUrl);
        const ok = await idbPut(IDB_BLOBS_STORE, { id, dataUrl });
        return ok ? `${IDB_BLOB_PREFIX}${id}` : dataUrl;
    };

    if (Array.isArray(cloned.musicLibrary)) {
        cloned.musicLibrary = await Promise.all(
            cloned.musicLibrary.map(async (track) => {
                if (!track?.audioUrl) return track;
                const ref = await storeBlob(track.audioUrl);
                return ref === track.audioUrl ? track : { ...track, audioUrl: ref };
            })
        );
    }

    if (Array.isArray(cloned.uploadedVideos)) {
        cloned.uploadedVideos = await Promise.all(
            cloned.uploadedVideos.map(async (vid) => {
                if (!vid?.track?.audioUrl) return vid;
                const ref = await storeBlob(vid.track.audioUrl);
                return ref === vid.track.audioUrl ? vid : { ...vid, track: { ...vid.track, audioUrl: ref } };
            })
        );
    }

    if (cloned.pcWallpaper?.customImageDataUrl) {
        const ref = await storeBlob(cloned.pcWallpaper.customImageDataUrl);
        if (ref !== cloned.pcWallpaper.customImageDataUrl) {
            cloned.pcWallpaper = { ...cloned.pcWallpaper, customImageDataUrl: ref };
        }
    }

    if (Array.isArray(cloned.moments)) {
        cloned.moments = await Promise.all(
            cloned.moments.map(async (m) => {
                if (!m?.screenshot) return m;
                const ref = await storeBlob(m.screenshot);
                return ref === m.screenshot ? m : { ...m, screenshot: ref };
            })
        );
    }

    return cloned;
};

/**
 * Restore any __idb_blob: references back into real data: URLs from IndexedDB.
 */
export const restoreIdbBlobsInState = async <T extends Partial<GameState>>(state: T): Promise<T> => {
    if (!state || typeof state !== 'object') return state;
    const cloned = { ...state } as any;

    const loadBlob = async (val?: string): Promise<string | undefined> => {
        if (!val || typeof val !== 'string' || !val.startsWith(IDB_BLOB_PREFIX)) return val;
        const id = val.slice(IDB_BLOB_PREFIX.length);
        const rec = await idbGet<{ id: string; dataUrl: string }>(IDB_BLOBS_STORE, id);
        return rec?.dataUrl || val;
    };

    if (Array.isArray(cloned.musicLibrary)) {
        cloned.musicLibrary = await Promise.all(
            cloned.musicLibrary.map(async (track: MusicTrack) => {
                if (!track?.audioUrl?.startsWith(IDB_BLOB_PREFIX)) return track;
                return { ...track, audioUrl: await loadBlob(track.audioUrl) };
            })
        );
    }

    if (Array.isArray(cloned.uploadedVideos)) {
        cloned.uploadedVideos = await Promise.all(
            cloned.uploadedVideos.map(async (vid: VideoContent) => {
                if (!vid?.track?.audioUrl?.startsWith(IDB_BLOB_PREFIX)) return vid;
                return { ...vid, track: { ...vid.track, audioUrl: await loadBlob(vid.track.audioUrl) } };
            })
        );
    }

    if (cloned.pcWallpaper?.customImageDataUrl?.startsWith(IDB_BLOB_PREFIX)) {
        cloned.pcWallpaper = {
            ...cloned.pcWallpaper,
            customImageDataUrl: await loadBlob(cloned.pcWallpaper.customImageDataUrl),
        };
    }

    if (Array.isArray(cloned.moments)) {
        cloned.moments = await Promise.all(
            cloned.moments.map(async (m: any) => {
                if (!m?.screenshot?.startsWith(IDB_BLOB_PREFIX)) return m;
                return { ...m, screenshot: await loadBlob(m.screenshot) };
            })
        );
    }

    return cloned;
};

/**
 * Synchronous stripping of inline large blobs when quota is tight (pointing to any
 * previously written IDB key or keeping metadata intact).
 */
const stripHeavyMediaSync = (state: GameState): GameState => {
    const cloned: GameState = { ...state };
    if (Array.isArray(cloned.musicLibrary)) {
        cloned.musicLibrary = cloned.musicLibrary.map((t) => {
            if (t?.audioUrl && t.audioUrl.length >= LARGE_BLOB_THRESHOLD_CHARS && t.audioUrl.startsWith('data:')) {
                const id = hashDataString(t.audioUrl);
                void idbPut(IDB_BLOBS_STORE, { id, dataUrl: t.audioUrl });
                return { ...t, audioUrl: `${IDB_BLOB_PREFIX}${id}` };
            }
            return t;
        });
    }
    if (cloned.pcWallpaper?.customImageDataUrl && cloned.pcWallpaper.customImageDataUrl.length >= LARGE_BLOB_THRESHOLD_CHARS && cloned.pcWallpaper.customImageDataUrl.startsWith('data:')) {
        const id = hashDataString(cloned.pcWallpaper.customImageDataUrl);
        void idbPut(IDB_BLOBS_STORE, { id, dataUrl: cloned.pcWallpaper.customImageDataUrl });
        cloned.pcWallpaper = { ...cloned.pcWallpaper, customImageDataUrl: `${IDB_BLOB_PREFIX}${id}` };
    }
    if (Array.isArray(cloned.moments)) {
        cloned.moments = cloned.moments.map((m) => {
            if (m?.screenshot && m.screenshot.length >= LARGE_BLOB_THRESHOLD_CHARS && m.screenshot.startsWith('data:')) {
                const id = hashDataString(m.screenshot);
                void idbPut(IDB_BLOBS_STORE, { id, dataUrl: m.screenshot });
                return { ...m, screenshot: `${IDB_BLOB_PREFIX}${id}` };
            }
            return m;
        });
    }
    return cloned;
};

/**
 * Re-compact any legacy bloated MF_GAME_STATE and MF_SAVE_1..5 entries already in
 * localStorage so multi-MB duplicate sequence arrays are freed immediately.
 */
export const recompactExistingLocalStorageSlots = (force = false): void => {
    if (!hasStorage() || (recompactDone && !force)) return;
    recompactDone = true;

    const keys = [AUTO_SAVE_KEY];
    for (let i = 1; i <= MAX_MANUAL_SLOTS; i++) {
        keys.push(`${SAVE_SLOT_PREFIX}${i}`);
    }

    for (const key of keys) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw || raw.length < 60_000) continue;
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.__idbSave) continue;
            const compacted = compactGameStateForSave(parsed as GameState);
            const compactedJson = JSON.stringify(compacted);
            if (compactedJson.length < raw.length * 0.85) {
                try {
                    localStorage.setItem(key, compactedJson);
                } catch {
                    const stripped = stripHeavyMediaSync(compacted);
                    const strippedJson = JSON.stringify(stripped);
                    if (strippedJson.length < raw.length) {
                        localStorage.setItem(key, strippedJson);
                    }
                }
            }
        } catch {
            // ignore malformed legacy slots
        }
    }
};

/**
 * Fast synchronous auto-save used by useEffect / beforeunload and small inline mutations.
 * Compacts state first (~99% smaller) and spills large blobs/full snapshot to IndexedDB if needed.
 */
export const writeAutoSaveSync = (state: GameState): boolean => {
    if (!hasStorage()) return false;
    recompactExistingLocalStorageSlots();
    const compacted = compactGameStateForSave(state);

    try {
        localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(compacted));
        return true;
    } catch {
        // Free space from any uncompacted legacy save slots and retry
        recompactExistingLocalStorageSlots(true);
        try {
            localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(compacted));
            return true;
        } catch {
            // Spill full compacted snapshot to IndexedDB + offload large media blobs for slim localStorage copy
            void idbPut(IDB_SAVES_STORE, { key: AUTO_SAVE_KEY, state: compacted, updatedAt: Date.now() });
            const slim = stripHeavyMediaSync(compacted);
            try {
                localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(slim));
                return true;
            } catch {
                // Save lightweight summary stub pointing to IndexedDB
                const stub = {
                    __idbSave: true,
                    key: AUTO_SAVE_KEY,
                    lastSaveDate: compacted.lastSaveDate || new Date().toLocaleString(),
                    bandName: compacted.bandName || compacted.identity?.bandName || compacted.identity?.schoolName || 'The Band',
                    mode: compacted.mode || 'DIRECTOR',
                    funds: compacted.funds,
                    reputation: compacted.reputation,
                };
                try {
                    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(stub));
                } catch {
                    // ignore
                }
                return true;
            }
        }
    }
};

const makeSlotPointer = (key: string, state: GameState) => ({
    __idbSave: true,
    key,
    lastSaveDate: state.lastSaveDate || new Date().toLocaleString(),
    bandName: state.bandName || state.identity?.bandName || state.identity?.schoolName || 'The Band',
    schoolAcronym: (state as any).schoolAcronym || '',
    identity: {
        bandName: state.identity?.bandName,
        schoolName: state.identity?.schoolName,
    },
    mode: state.mode || 'DIRECTOR',
    funds: state.funds,
    reputation: state.reputation,
    membersCount: Array.isArray(state.members) ? state.members.length : 0,
    career: state.career ? { playerName: state.career.playerName } : undefined,
});

/**
 * Reliable async write for manual slots and quick-save:
 * 1. Compacts state (~25 KB for standard saves)
 * 2. Re-compacts any legacy bloated slots in localStorage
 * 3. Always mirrors safely or spills heavy blobs / full slot to IndexedDB if localStorage is full
 */
export const writeSaveKey = async (
    key: string,
    state: GameState
): Promise<{ ok: boolean; storage: 'localStorage' | 'indexeddb' }> => {
    const compacted = compactGameStateForSave(state);
    if (!hasStorage()) return { ok: false, storage: 'localStorage' };

    recompactExistingLocalStorageSlots();

    const tryWriteLocal = (payload: any): boolean => {
        try {
            localStorage.setItem(key, JSON.stringify(payload));
            return true;
        } catch {
            return false;
        }
    };

    if (tryWriteLocal(compacted)) {
        // Also keep IndexedDB copy updated when non-blocking, or remove stale pointer
        void idbDelete(IDB_SAVES_STORE, key);
        return { ok: true, storage: 'localStorage' };
    }

    // Force-compact all other slots to reclaim legacy bloat and retry
    recompactExistingLocalStorageSlots(true);
    if (tryWriteLocal(compacted)) {
        void idbDelete(IDB_SAVES_STORE, key);
        return { ok: true, storage: 'localStorage' };
    }

    // Offload heavy media data URLs into IndexedDB blobs store and retry slimmed payload
    const slimmed = await offloadLargeBlobsToIdb(compacted);
    if (tryWriteLocal(slimmed)) {
        await idbPut(IDB_SAVES_STORE, { key, state: compacted, updatedAt: Date.now() });
        return { ok: true, storage: 'indexeddb' };
    }

    // Store complete slot in IndexedDB and leave a ~250-byte metadata stub in localStorage
    const savedIdb = await idbPut(IDB_SAVES_STORE, { key, state: compacted, updatedAt: Date.now() });
    if (savedIdb) {
        tryWriteLocal(makeSlotPointer(key, compacted));
        return { ok: true, storage: 'indexeddb' };
    }

    return { ok: false, storage: 'localStorage' };
};

export const saveGameWithSlots = async (
    state: GameState,
    slotId: number
): Promise<{ ok: boolean; timestamp: string; storage: 'localStorage' | 'indexeddb' }> => {
    const timestamp = new Date().toLocaleString();
    const stateWithDate: GameState = { ...state, lastSaveDate: timestamp };
    const slotKey = `${SAVE_SLOT_PREFIX}${slotId}`;

    const slotRes = await writeSaveKey(slotKey, stateWithDate);
    const autoRes = await writeSaveKey(AUTO_SAVE_KEY, stateWithDate);

    return {
        ok: slotRes.ok || autoRes.ok,
        timestamp,
        storage: slotRes.storage === 'indexeddb' || autoRes.storage === 'indexeddb' ? 'indexeddb' : 'localStorage',
    };
};

export const readRawLocalStorageCompacted = (key: string): string | null => {
    if (!hasStorage()) return null;
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.__idbSave) return raw;
        return JSON.stringify(compactGameStateForSave(parsed as GameState));
    } catch {
        return localStorage.getItem(key);
    }
};

export const readSaveKeySync = (key: string): GameState | null => {
    if (!hasStorage()) return null;
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.__idbSave) return null;
        return hydrateLoadedGameState(parsed as GameState);
    } catch {
        return null;
    }
};

export const readSaveKeyAsync = async (key: string): Promise<GameState | null> => {
    if (!hasStorage()) return null;
    let candidate: any = null;
    try {
        const raw = localStorage.getItem(key);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && !parsed.__idbSave) {
                candidate = parsed;
            }
        }
    } catch {
        // fallback to IndexedDB
    }

    if (!candidate) {
        const idbRecord = await idbGet<{ key: string; state: GameState }>(IDB_SAVES_STORE, key);
        if (idbRecord?.state) {
            candidate = idbRecord.state;
        }
    }

    if (!candidate) return null;
    const withBlobs = await restoreIdbBlobsInState(candidate);
    return hydrateLoadedGameState(withBlobs as GameState);
};

export const deleteSaveKey = async (key: string): Promise<void> => {
    if (!hasStorage()) return;
    try {
        localStorage.removeItem(key);
    } catch {
        // ignore
    }
    await idbDelete(IDB_SAVES_STORE, key);
};

export const getSaveSlotsSummarySync = (maxSlots = 3): SaveSlotSummary[] => {
    const slots: SaveSlotSummary[] = [];
    for (let i = 1; i <= maxSlots; i++) {
        const key = `${SAVE_SLOT_PREFIX}${i}`;
        try {
            const raw = hasStorage() ? localStorage.getItem(key) : null;
            if (raw) {
                const parsed = JSON.parse(raw);
                slots.push({
                    id: i,
                    key,
                    empty: false,
                    date: parsed.lastSaveDate || 'Unknown Date',
                    name: parsed.bandName || parsed.identity?.bandName || parsed.identity?.schoolName || parsed.career?.playerName || `Slot ${i}`,
                    bandName: parsed.bandName || parsed.identity?.bandName || parsed.identity?.schoolName || 'The Band',
                    school: parsed.schoolAcronym || parsed.identity?.schoolName || '',
                    mode: parsed.mode || 'DIRECTOR',
                    funds: parsed.funds,
                    reputation: parsed.reputation,
                    membersCount: parsed.membersCount ?? (Array.isArray(parsed.members) ? parsed.members.length : 0),
                });
            } else {
                slots.push({ id: i, key, empty: true, name: `Slot ${i}` });
            }
        } catch {
            slots.push({ id: i, key, empty: true, name: `Slot ${i}` });
        }
    }
    return slots;
};

export const getSaveSlotsSummaryAsync = async (maxSlots = 3): Promise<SaveSlotSummary[]> => {
    const syncSlots = getSaveSlotsSummarySync(maxSlots);
    const enriched = await Promise.all(
        syncSlots.map(async (slot) => {
            if (!slot.empty) return slot;
            const idbRecord = await idbGet<{ key: string; state: GameState }>(IDB_SAVES_STORE, slot.key);
            if (!idbRecord?.state) return slot;
            const p = idbRecord.state as any;
            return {
                id: slot.id,
                key: slot.key,
                empty: false,
                date: p.lastSaveDate || 'Unknown Date',
                name: p.bandName || p.identity?.bandName || p.identity?.schoolName || p.career?.playerName || `Slot ${slot.id}`,
                bandName: p.bandName || p.identity?.bandName || p.identity?.schoolName || 'The Band',
                school: p.schoolAcronym || p.identity?.schoolName || '',
                mode: p.mode || 'DIRECTOR',
                funds: p.funds,
                reputation: p.reputation,
                membersCount: Array.isArray(p.members) ? p.members.length : 0,
            };
        })
    );
    return enriched;
};
