export type TipType = 'free' | 'vip';
export type VipCategory = 'safe' | 'ht_ft' | 'cs';

export interface MatchTip {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  dateId: string; // YYYY-MM-DD
  time: string; // HH:mm (24h EAT)
  prediction: string;
  market: '1X2' | 'Goals' | 'BTTS' | 'Double Chance' | 'Corners' | 'HT/FT' | 'Correct Score';
  odds: number;
  confidence: number; // 1 - 100
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  analysis: string;
  type: TipType;
  vipCategory?: VipCategory;
  locked: false; // All tips load unlocked — closed tiers removed
}

export interface DateOption {
  id: string; // YYYY-MM-DD
  dayName: string; // MON, TUE...
  dayNumber: number;
  month: string; // DEC, JAN...
  relativeLabel: 'YESTERDAY' | 'TODAY' | 'TOMORROW' | null;
}

export interface NotificationPrefs {
  dailyFreeTips: boolean;
  vipTipsAlerts: boolean;
  matchOutcomes: boolean;
  weeklyReport: boolean;
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  mascot: string;
  country: string;
  city: string;
  isSignedIn: boolean;
  joinedAt: string;
}

export type TabId = 'free' | 'vip' | 'results' | 'profile';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}

export interface ServerTipsResponse {
  ok: boolean;
  source: string;
  vipUnlocked: boolean;
  updatedAt: string;
  count: number;
  matches: MatchTip[];
}
