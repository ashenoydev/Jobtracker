/**
 * profiles.ts — Fixed user profiles for SS Jobtracker
 *
 * Maps allowlisted emails to user profile data.
 * On first sign-in, the app auto-creates users/{uid} with this info.
 *
 * Note: Ensure the emails below match real authorized addresses.
 */

export interface UserProfile {
  /** Display name */
  name: string;
  /** Path to avatar image (relative to public/) */
  avatar: string;
  /** Path to small (64px) avatar */
  avatarSmall: string;
  /** Initial letter for fallback avatar */
  initial: string;
  /** Accent color for this user */
  accentColor: string;
  /** Platform note for push notification targeting */
  platformNote: 'iPhone' | 'Android';
}

/**
 * User emails authorized for access.
 * These are the two primary user accounts.
 */
const ADITHYA_EMAIL = import.meta.env.VITE_USER1_EMAIL || 'user1@example.com';
const UZAIR_EMAIL = import.meta.env.VITE_USER2_EMAIL || 'user2@example.com';

/** All allowlisted profiles keyed by email */
export const PROFILES: Record<string, UserProfile> = {
  [ADITHYA_EMAIL]: {
    name: 'Adithya',
    avatar: '/avatars/adithya.webp',
    avatarSmall: '/avatars/adithya-64.webp',
    initial: 'A',
    accentColor: '#DED1C1', // Warm cream
    platformNote: 'iPhone',
  },
  [UZAIR_EMAIL]: {
    name: 'Uzair',
    avatar: '/avatars/uzair.webp',
    avatarSmall: '/avatars/uzair-64.webp',
    initial: 'U',
    accentColor: '#8EA2AC', // Slate
    platformNote: 'Android',
  },
};

/** Get profile by email, or undefined if not allowlisted */
export function getProfileByEmail(email: string): UserProfile | undefined {
  return PROFILES[email.toLowerCase()] ?? PROFILES[email];
}

/** Get all allowlisted emails */
export function getAllowlistedEmails(): string[] {
  return Object.keys(PROFILES);
}

/** Check if an email is in the allowlist */
export function isAllowlisted(email: string): boolean {
  return email.toLowerCase() in PROFILES || email in PROFILES;
}
