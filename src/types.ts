export type TipType = 'free' | 'vip';
export type VipCategory = 'safe' | 'ht_ft' | 'cs';

export interface MatchTip {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  league: string;
  dateId: string; // YYYY-MM-DD
  time: string; // HH:mm (24h EAT)
  prediction: string;
  market: string;
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  isFinished: boolean;
  type: TipType;
  vipCategory?: VipCategory;
  isLocked: boolean;
}

export interface VipStarPlan {
  id: 'weekly_150' | 'monthly_500';
  title: string;
  label: string;
  durationLabel: string;
  durationDays: number;
  stars: number;
  currency: 'XTR';
  badge: string;
  isPopular: boolean;
  description: string;
  perks: string[];
}

export interface TelegramUserInfo {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
}

export interface DateOption {
  id: string; // YYYY-MM-DD
  dayName: string; // MON, TUE...
  dayNumber: number;
  month: string; // JAN, FEB...
  relativeLabel: 'YESTERDAY' | 'TODAY' | 'TOMORROW' | null;
}

export type TabId = 'free' | 'vip' | 'results' | 'plans';
