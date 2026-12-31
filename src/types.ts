export type TipType = 'free' | 'vip';
export type VipCategory = 'safe' | 'ht_ft' | 'cs';

export interface MatchTip {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  league: string;
  leagueCountry?: string;
  leagueLogo?: string;
  dateId: string; // YYYY-MM-DD
  time: string; // HH:mm (24h EAT)
  prediction: string;
  market: string;
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  analysis?: string;
  type: TipType;
  vipCategory?: VipCategory;
}

export interface DateOption {
  id: string; // YYYY-MM-DD
  dayName: string; // MON, TUE...
  dayNumber: number;
  month: string; // DEC, JAN...
  relativeLabel: 'YESTERDAY' | 'TODAY' | 'TOMORROW' | null;
}

export type TabId = 'free' | 'vip' | 'results';

export type RealtimeState = 'connecting' | 'realtime' | 'connected' | 'unconfigured' | 'schema_missing' | 'error';
