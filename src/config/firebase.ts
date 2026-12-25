import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  browserLocalPersistence,
  setPersistence,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { getProfileByEmail, type UserProfile } from './profiles';

// Firebase configuration loaded from environment variables (.env.local)
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Initialize or reuse Firebase App instance
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firebase Auth with browserLocalPersistence to guarantee "login only once"
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error("Failed to set auth persistence:", err);
});

// Initialize Firestore
export const db = getFirestore(app);

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

/**
 * Ensures user doc exists in `users/{uid}` with mapped profile details (displayName, avatar, etc.)
 */
export async function syncUserProfile(user: User): Promise<UserProfile | null> {
  const email = user.email;
  if (!email) return null;

  const profile = getProfileByEmail(email);
  if (!profile) {
    // Not allowlisted
    return null;
  }

  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    // Auto-create users/{uid} on first sign-in without manual setup step
    await setDoc(userRef, {
      uid: user.uid,
      email: email.toLowerCase(),
      displayName: profile.name,
      avatar: profile.avatar,
      avatarSmall: profile.avatarSmall,
      initial: profile.initial,
      accentColor: profile.accentColor,
      platformNote: profile.platformNote,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
  } else {
    // Update lastLoginAt
    await setDoc(
      userRef,
      {
        lastLoginAt: serverTimestamp(),
        // Ensure display name and avatar align with profile spec
        displayName: profile.name,
        avatar: profile.avatar,
        avatarSmall: profile.avatarSmall,
      },
      { merge: true }
    );
  }

  return profile;
}

/**
 * Sign in using Google Popup
 */
export async function signInWithGoogle(): Promise<{ user: User; profile: UserProfile }> {
  const result = await signInWithPopup(auth, googleProvider);
  const email = result.user.email;
  if (!email) {
    await fbSignOut(auth);
    throw new Error('No email found on Google account.');
  }

  const profile = getProfileByEmail(email);
  if (!profile) {
    await fbSignOut(auth);
    throw new Error(`Unauthorized account (${email}). Access restricted to Adithya & Uzair.`);
  }

  await syncUserProfile(result.user);
  return { user: result.user, profile };
}

/**
 * Sign out helper
 */
export async function signOutUser(): Promise<void> {
  await fbSignOut(auth);
}

export { onAuthStateChanged, type User };
