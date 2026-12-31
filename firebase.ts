import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInAnonymously,
  linkWithPopup,
  linkWithCredential,
  signOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  sendEmailVerification,
  Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  enableNetwork,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

let app: any = null;
let db: Firestore | any = null;
let auth: Auth | any = null;
let googleProvider: GoogleAuthProvider | any = null;

try {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  const databaseId = firebaseConfig.firestoreDatabaseId || undefined;
  try {
    // Auto-detect HTTP long-polling so Firestore stays online inside iframes, proxies, and restricted networks.
    db = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      databaseId
    );
  } catch {
    db = getFirestore(app, databaseId);
  }
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
} catch (e) {
  console.warn('Firebase initialization skipped or restricted in this environment:', e);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider: any) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const isOfflineMessage = (error: unknown): boolean => {
  const msg = error instanceof Error ? error.message : String(error || '');
  return msg.toLowerCase().includes('the client is offline') || msg.toLowerCase().includes('unavailable');
};

let connectionTested = false;
export async function testFirestoreConnection(): Promise<boolean> {
  if (!db) return false;
  if (connectionTested) return true;
  connectionTested = true;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    console.warn('Browser reports offline; skipping initial Firestore connection probe.');
    return false;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error) {
      if (!isOfflineMessage(error)) {
        // Any server response (including permission-denied on non-existent probe doc) confirms Firestore is reachable.
        return true;
      }
      if (attempt === 0) {
        try {
          await enableNetwork(db);
        } catch {
          // Ignore and retry probe once after a short settle delay.
        }
        await new Promise((resolve) => setTimeout(resolve, 1200));
        continue;
      }
      console.warn('Firestore connection check could not reach the server (client appears offline). Local features will continue to work.');
      return false;
    }
  }
  return false;
}

if (typeof window !== 'undefined' && db) {
  window.addEventListener(
    'online',
    () => {
      connectionTested = false;
      void testFirestoreConnection();
    },
    { once: true }
  );
  setTimeout(() => {
    void testFirestoreConnection();
  }, 400);
}

const onAuthStateChanged = (authInstance: any, nextOrObserver: any, error?: any, completed?: any) => {
  if (!authInstance) {
    return () => {};
  }
  try {
    return firebaseOnAuthStateChanged(authInstance, nextOrObserver, error, completed);
  } catch (e) {
    console.warn('onAuthStateChanged error caught safely:', e);
    return () => {};
  }
};

export {
  app,
  db,
  auth,
  googleProvider,
  EmailAuthProvider,
  signInWithPopup,
  signInAnonymously,
  linkWithPopup,
  linkWithCredential,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  sendEmailVerification,
};
