import type { FreeMatch, NotificationPrefs, UserProfile } from '../types';
import { buildDefaultFreeMatches } from '../data/seedMatches';

const KEYS = {
  MATCHES: 'cashcow_free_matches_v1',
  FOLLOWED: 'cashcow_followed_tips_v1',
  PROFILE: 'cashcow_user_profile_v1',
  PREFS: 'cashcow_notification_prefs_v1',
} as const;

export function loadMatches(): FreeMatch[] {
  try {
    const raw = localStorage.getItem(KEYS.MATCHES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Enforce strictly free-only records even if localStorage is edited
        return parsed
          .filter((item): item is FreeMatch => Boolean(item && typeof item.id === 'string' && item.homeTeam && item.awayTeam))
          .map((item) => ({ ...item, type: 'free' as const }));
      }
    }
  } catch {
    // fallback to defaults
  }
  return buildDefaultFreeMatches();
}

export function saveMatches(matches: FreeMatch[]): void {
  try {
    const sanitized = matches.map((m) => ({ ...m, type: 'free' as const }));
    localStorage.setItem(KEYS.MATCHES, JSON.stringify(sanitized));
  } catch {
    // ignore quota errors
  }
}

export function resetMatches(): FreeMatch[] {
  const fresh = buildDefaultFreeMatches();
  saveMatches(fresh);
  return fresh;
}

export function loadFollowedIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.FOLLOWED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return ['free-today-1'];
}

export function saveFollowedIds(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.FOLLOWED, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.username === 'string') {
        return parsed as UserProfile;
      }
    }
  } catch {
    // ignore
  }
  return {
    uid: 'guest-free-member',
    username: 'Guest Punter',
    email: 'guest@cashcow.free',
    mascot: '🐂',
    country: 'Uganda',
    city: 'Kampala',
    isSignedIn: false,
    joinedAt: new Date().toISOString().slice(0, 10),
  };
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(KEYS.PREFS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.dailyFreeTips === 'boolean') {
        return parsed as NotificationPrefs;
      }
    }
  } catch {
    // ignore
  }
  return {
    dailyFreeTips: true,
    matchOutcomes: true,
    weeklyReport: false,
  };
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    localStorage.setItem(KEYS.PREFS, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}
