export interface FreeMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  dateId: string; // YYYY-MM-DD
  time: string; // HH:mm (24h)
  prediction: string;
  market: '1X2' | 'Goals' | 'BTTS' | 'Double Chance' | 'Corners';
  odds: number;
  confidence: number; // 1 - 100
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  analysis: string;
  type: 'free'; // Strictly free — VIP access is disabled by design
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

export type TabId = 'free' | 'results' | 'vip' | 'profile';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning';
}
