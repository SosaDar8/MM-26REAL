import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { BandIdentity, BandStyle } from '../types';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import { SIZZLEBRICK_GAME_ID, sizzlbrickAccount } from './sizzlbrickAccount';

export interface SizzlBrickSchoolCard {
  schoolId: string;
  ownerUid: string;
  ownerUsername: string;
  schoolName: string;
  schoolType: 'College' | 'High School';
  mascot: string;
  location: string;
  foundingYear: number;
  primaryColor: string;
  secondaryColor: string;
  logoText: string;
  bandName: string;
  schoolStyle: string;
  bannerQuote: string;
  sourceGame: string;
  shareCode: string;
  isPublic: boolean;
  legacyBadges: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SchoolCodeRecord {
  code: string;
  ownerUid: string;
  ownerUsername: string;
  schoolName: string;
  schoolType: 'College' | 'High School';
  mascot: string;
  location: string;
  foundingYear: number;
  primaryColor: string;
  secondaryColor: string;
  logoText: string;
  bandName: string;
  schoolStyle: string;
  bannerQuote: string;
  sourceGame: string;
  createdAt: number;
}

export const SCHOOL_GAME_LABELS: Record<string, string> = {
  'the-yard-26': 'The Yard 26',
  'march-madness-26': "March Madness '26",
};

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function formatSourceGameLabel(sourceGame: string): string {
  const key = (sourceGame || '').trim().toLowerCase();
  if (SCHOOL_GAME_LABELS[key]) return SCHOOL_GAME_LABELS[key];
  return key
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'SizzlBrick Series';
}

export function normalizeSchoolCode(raw: string): string {
  return (raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function generateSchoolCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export function slugifySchoolName(name: string): string {
  const clean = (name || 'school')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  return clean || 'school';
}

export function buildSchoolDocId(uid: string, schoolName: string): string {
  const cleanUid = (uid || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const slug = slugifySchoolName(schoolName);
  return `${cleanUid}__${slug}`.slice(0, 180);
}

export function extractLogoText(schoolName: string, explicit?: string): string {
  const cleanedExplicit = (explicit || '').trim().toUpperCase().replace(/[^A-Z0-9&]/g, '').slice(0, 8);
  if (cleanedExplicit) return cleanedExplicit;
  const words = (schoolName || '')
    .replace(/university|college|high school|institute|academy|the|of/gi, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const initials = words.slice(0, 3).map((w) => w[0].toUpperCase()).join('');
  return initials || 'SB';
}

export function normalizeSchoolColor(hex: string | undefined, fallback: string): string {
  const raw = (hex || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(raw)) return raw;
  return fallback;
}

export function buildSchoolCardPayloadFromIdentity(params: {
  identity: Partial<BandIdentity>;
  bandName?: string;
  sourceGame?: string;
  isPublic?: boolean;
  legacyBadges?: string[];
}): {
  schoolName: string;
  schoolType: 'College' | 'High School';
  mascot: string;
  location: string;
  foundingYear: number;
  primaryColor: string;
  secondaryColor: string;
  logoText: string;
  bandName: string;
  schoolStyle: string;
  bannerQuote: string;
  sourceGame: string;
  isPublic: boolean;
  legacyBadges: string[];
} {
  const schoolName = (params.identity.schoolName || 'SizzlBrick University').trim().slice(0, 80);
  const schoolType: 'College' | 'High School' =
    params.identity.schoolType === 'High School' ? 'High School' : 'College';
  const mascot = (params.identity.mascot || 'Marchers').trim().slice(0, 40);
  const location = (params.identity.schoolLocation || params.identity.location || 'Campus').trim().slice(0, 80);
  const rawYear = Number(params.identity.foundingYear || 1892);
  const foundingYear = Number.isFinite(rawYear) && rawYear >= 1700 && rawYear <= 2100 ? Math.round(rawYear) : 1892;
  const primaryColor = normalizeSchoolColor(params.identity.primaryColor, '#b91c1c');
  const secondaryColor = normalizeSchoolColor(params.identity.secondaryColor, '#fbbf24');
  const logoText = extractLogoText(schoolName, params.identity.schoolLogoText || params.identity.bandLogoText);
  const bandName = (params.bandName || params.identity.bandName || `${schoolName} Marching ${mascot}`)
    .trim()
    .slice(0, 80);
  const schoolStyle = String(params.identity.schoolStyle || BandStyle.SHOW).trim().slice(0, 40);
  const bannerQuote = (params.identity.bannerQuote || '').trim().slice(0, 140);
  const sourceGameRaw = (params.sourceGame || SIZZLEBRICK_GAME_ID).trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  const sourceGame = sourceGameRaw.length >= 2 ? sourceGameRaw.slice(0, 40) : SIZZLEBRICK_GAME_ID;
  const legacyBadges = (params.legacyBadges || [])
    .map((b) => String(b || '').trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 8);

  return {
    schoolName,
    schoolType,
    mascot,
    location,
    foundingYear,
    primaryColor,
    secondaryColor,
    logoText,
    bandName,
    schoolStyle,
    bannerQuote,
    sourceGame,
    isPublic: params.isPublic !== false,
    legacyBadges,
  };
}

export function validateSchoolCardInput(input: { schoolName: string; primaryColor: string; secondaryColor: string }): {
  valid: boolean;
  reason?: string;
} {
  const name = (input.schoolName || '').trim();
  if (name.length < 2) return { valid: false, reason: 'School name must be at least 2 characters.' };
  if (name.length > 80) return { valid: false, reason: 'School name must be 80 characters or fewer.' };
  if (!/^#[0-9a-fA-F]{3,8}$/.test((input.primaryColor || '').trim())) {
    return { valid: false, reason: 'Primary color must be a valid hex color (e.g. #b91c1c).' };
  }
  if (!/^#[0-9a-fA-F]{3,8}$/.test((input.secondaryColor || '').trim())) {
    return { valid: false, reason: 'Secondary color must be a valid hex color (e.g. #fbbf24).' };
  }
  return { valid: true };
}

export const schoolLockerService = {
  async listMySchools(): Promise<SizzlBrickSchoolCard[]> {
    const uid = auth?.currentUser?.uid;
    if (!uid || !db) return [];
    const path = 'sizzlbrick_schools';
    try {
      const q = query(collection(db, path), where('ownerUid', '==', uid), limit(25));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as SizzlBrickSchoolCard);
      return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async listPublicSchools(): Promise<SizzlBrickSchoolCard[]> {
    if (!db) return [];
    const path = 'sizzlbrick_schools';
    try {
      const q = query(collection(db, path), where('isPublic', '==', true), limit(30));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => d.data() as SizzlBrickSchoolCard);
      return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
      return [];
    }
  },

  async saveSchoolToLocker(params: {
    identity: Partial<BandIdentity>;
    bandName?: string;
    sourceGame?: string;
    isPublic?: boolean;
    generateCode?: boolean;
    legacyBadges?: string[];
  }): Promise<SizzlBrickSchoolCard> {
    const user = auth?.currentUser;
    if (!user || !db) {
      throw new Error('Sign in with your SizzlBrick Account first to save schools across games.');
    }
    const profile = sizzlbrickAccount.getSnapshot();
    const clean = buildSchoolCardPayloadFromIdentity(params);
    const check = validateSchoolCardInput(clean);
    if (!check.valid) throw new Error(check.reason);

    const schoolId = buildSchoolDocId(user.uid, clean.schoolName);
    const docRef = doc(db, 'sizzlbrick_schools', schoolId);
    const now = Date.now();
    let existingShareCode = '';
    let createdAt = now;

    let prevExists = false;
    try {
      const prevSnap = await getDoc(docRef);
      if (prevSnap.exists()) {
        prevExists = true;
        const prev = prevSnap.data() as SizzlBrickSchoolCard;
        existingShareCode = prev.shareCode || '';
        createdAt = prev.createdAt || now;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `sizzlbrick_schools/${schoolId}`);
    }

    let shareCode = existingShareCode;
    if (params.generateCode && !shareCode) {
      shareCode = await this.publishCodeSnapshot({
        ownerUid: user.uid,
        ownerUsername: (profile.username || 'director').slice(0, 24),
        schoolName: clean.schoolName,
        schoolType: clean.schoolType,
        mascot: clean.mascot,
        location: clean.location,
        foundingYear: clean.foundingYear,
        primaryColor: clean.primaryColor,
        secondaryColor: clean.secondaryColor,
        logoText: clean.logoText,
        bandName: clean.bandName,
        schoolStyle: clean.schoolStyle,
        bannerQuote: clean.bannerQuote,
        sourceGame: clean.sourceGame,
        createdAt: now,
      });
    }

    const card: SizzlBrickSchoolCard = {
      schoolId,
      ownerUid: user.uid,
      ownerUsername: (profile.username || 'director').slice(0, 24),
      ...clean,
      shareCode,
      createdAt,
      updatedAt: now,
    };

    try {
      await setDoc(docRef, card);
      return card;
    } catch (error) {
      handleFirestoreError(error, prevExists ? OperationType.UPDATE : OperationType.CREATE, `sizzlbrick_schools/${schoolId}`);
    }
  },

  async publishCodeSnapshot(params: Omit<SchoolCodeRecord, 'code'>): Promise<string> {
    if (!db) {
      throw new Error('Firebase is not initialized.');
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateSchoolCode();
      const ref = doc(db, 'school_codes', code);
      try {
        const existing = await getDoc(ref);
        if (existing.exists()) continue;
        // Explicitly pick only blueprint-allowed fields so extra properties (e.g. isPublic, legacyBadges) never trigger rule denials.
        const record: SchoolCodeRecord = {
          code,
          ownerUid: params.ownerUid,
          ownerUsername: params.ownerUsername,
          schoolName: params.schoolName,
          schoolType: params.schoolType,
          mascot: params.mascot,
          location: params.location,
          foundingYear: params.foundingYear,
          primaryColor: params.primaryColor,
          secondaryColor: params.secondaryColor,
          logoText: params.logoText,
          bandName: params.bandName,
          schoolStyle: params.schoolStyle,
          bannerQuote: params.bannerQuote,
          sourceGame: params.sourceGame,
          createdAt: params.createdAt,
        };
        await setDoc(ref, record);
        return code;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `school_codes/${code}`);
      }
    }
    throw new Error('Could not generate a unique 6-character school code. Please try again.');
  },

  async ensureShareCodeForSchool(school: SizzlBrickSchoolCard): Promise<string> {
    const user = auth?.currentUser;
    if (!user || !db || user.uid !== school.ownerUid) {
      throw new Error('Only the owner of this school card can generate a share code.');
    }
    if (school.shareCode && /^[A-Z0-9]{6}$/.test(school.shareCode)) {
      return school.shareCode;
    }
    const code = await this.publishCodeSnapshot({
      ownerUid: school.ownerUid,
      ownerUsername: school.ownerUsername,
      schoolName: school.schoolName,
      schoolType: school.schoolType,
      mascot: school.mascot,
      location: school.location,
      foundingYear: school.foundingYear,
      primaryColor: school.primaryColor,
      secondaryColor: school.secondaryColor,
      logoText: school.logoText,
      bandName: school.bandName,
      schoolStyle: school.schoolStyle,
      bannerQuote: school.bannerQuote,
      sourceGame: school.sourceGame,
      createdAt: Date.now(),
    });
    try {
      await updateDoc(doc(db, 'sizzlbrick_schools', school.schoolId), {
        shareCode: code,
        updatedAt: Date.now(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `sizzlbrick_schools/${school.schoolId}`);
    }
    return code;
  },

  async lookupSchoolByCode(rawCode: string): Promise<SchoolCodeRecord | null> {
    const code = normalizeSchoolCode(rawCode);
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      throw new Error('Enter a valid 6-character school code (letters & numbers).');
    }
    const path = `school_codes/${code}`;
    try {
      const snap = await getDoc(doc(db, 'school_codes', code));
      if (!snap.exists()) return null;
      return snap.data() as SchoolCodeRecord;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
      return null;
    }
  },

  async deleteSchool(schoolId: string): Promise<void> {
    const path = `sizzlbrick_schools/${schoolId}`;
    try {
      await deleteDoc(doc(db, 'sizzlbrick_schools', schoolId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
      throw error;
    }
  },
};
