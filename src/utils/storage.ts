import type { MatchTip, NotificationPrefs, UserProfile } from '../types';
import { buildDefaultMatches } from '../data/seedMatches';

const KEYS = {
  CUSTOM_MATCHES: 'cashcow_custom_matches_v2',
  STATUS_OVERRIDES: 'cashcow_status_overrides_v2',
  HIDDEN_IDS: 'cashcow_hidden_ids_v2',
  FOLLOWED: 'cashcow_followed_tips_v1',
  PROFILE: 'cashcow_user_profile_v1',
  PREFS: 'cashcow_notification_prefs_v2',
} as const;

export function loadCustomMatches(): MatchTip[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_MATCHES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is MatchTip => Boolean(item && typeof item.id === 'string' && item.homeTeam && item.awayTeam))
          .map((item) => ({ ...item, locked: false as const }));
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveCustomMatches(matches: MatchTip[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_MATCHES, JSON.stringify(matches.map((m) => ({ ...m, locked: false as const }))));
  } catch {
    // ignore
  }
}

export function loadStatusOverrides(): Record<string, MatchTip['status']> {
  try {
    const raw = localStorage.getItem(KEYS.STATUS_OVERRIDES);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, MatchTip['status']>;
    }
  } catch {
    // ignore
  }
  return {};
}

export function saveStatusOverrides(overrides: Record<string, MatchTip['status']>): void {
  try {
    localStorage.setItem(KEYS.STATUS_OVERRIDES, JSON.stringify(overrides));
  } catch {
    // ignore
  }
}

export function loadHiddenIds(): string[] {
  try {
    const raw = localStorage.getItem(KEYS.HIDDEN_IDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveHiddenIds(ids: string[]): void {
  try {
    localStorage.setItem(KEYS.HIDDEN_IDS, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function clearLocalTipEdits(): void {
  try {
    localStorage.removeItem(KEYS.CUSTOM_MATCHES);
    localStorage.removeItem(KEYS.STATUS_OVERRIDES);
    localStorage.removeItem(KEYS.HIDDEN_IDS);
  } catch {
    // ignore
  }
}

export function mergeServerAndLocalMatches(serverMatches: MatchTip[]): MatchTip[] {
  const base = serverMatches.length > 0 ? serverMatches : buildDefaultMatches();
  const custom = loadCustomMatches();
  const overrides = loadStatusOverrides();
  const hidden = new Set(loadHiddenIds());

  const byId = new Map<string, MatchTip>();
  for (const m of base) {
    if (hidden.has(m.id)) continue;
    byId.set(m.id, {
      ...m,
      status: overrides[m.id] ?? m.status,
      locked: false,
    });
  }
  for (const m of custom) {
    if (hidden.has(m.id)) continue;
    byId.set(m.id, {
      ...m,
      status: overrides[m.id] ?? m.status,
      locked: false,
    });
  }
  return Array.from(byId.values());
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
  return ['free-today-1', 'vip-today-safe-1'];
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
    uid: 'open-member',
    username: 'Cash Cow Member',
    email: 'member@cashcow.app',
    mascot: '🐂',
    country: 'Uganda',
    city: 'Kampala',
    isSignedIn: true,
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
    vipTipsAlerts: true,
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
