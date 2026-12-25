import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged as firebaseOnAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendEmailVerification, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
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
  db = getFirestore(app, firebaseConfig.firestoreDatabaseId || undefined);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
} catch (e) {
  console.warn("Firebase initialization skipped or restricted in this environment:", e);
}

const onAuthStateChanged = (authInstance: any, nextOrObserver: any, error?: any, completed?: any) => {
  if (!authInstance) {
    return () => {};
  }
  try {
    return firebaseOnAuthStateChanged(authInstance, nextOrObserver, error, completed);
  } catch (e) {
    console.warn("onAuthStateChanged error caught safely:", e);
    return () => {};
  }
};

export { app, db, auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendEmailVerification };
