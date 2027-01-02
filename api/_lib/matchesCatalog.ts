export type TipType = 'free' | 'vip';
export type VipCategory = 'safe' | 'ht_ft' | 'cs';

export interface ServerMatchRecord {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeTeamLogo?: string;
  awayTeamLogo?: string;
  league: string;
  dateId: string;
  time: string;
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

export interface DbMatchRow {
  id: string;
  home_team: string;
  away_team: string;
  home_team_logo?: string | null;
  away_team_logo?: string | null;
  league?: string | null;
  date: string;
  time?: string | null;
  prediction?: string | null;
  market?: string | null;
  odds?: number | null;
  confidence?: number | null;
  status?: string | null;
  score?: string | null;
  is_finished?: boolean | null;
  type?: string | null;
  vip_category?: string | null;
}

export function getEatDateId(offsetDays = 0): string {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const eat = new Date(utcMs + 3 * 3_600_000 + offsetDays * 86_400_000);
  const y = eat.getFullYear();
  const m = String(eat.getMonth() + 1).padStart(2, '0');
  const d = String(eat.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeStatus(raw?: string | null): ServerMatchRecord['status'] {
  const s = (raw || 'pending').toLowerCase();
  if (s === 'win' || s === 'won') return 'win';
  if (s === 'lose' || s === 'lost') return 'lose';
  if (s === 'live') return 'live';
  return 'pending';
}

function inferVipCategory(row: DbMatchRow): VipCategory {
  if (row.vip_category === 'safe' || row.vip_category === 'ht_ft' || row.vip_category === 'cs') {
    return row.vip_category;
  }
  const p = (row.prediction || '').toLowerCase();
  if (p.includes('ht/ft') || p.includes('1/1') || p.includes('x/1') || p.includes('2/1') || p.includes('2/2')) {
    return 'ht_ft';
  }
  if (p.includes('correct') || p.includes('score') || /\b\d+\s*-\s*\d+\b/.test(p)) {
    return 'cs';
  }
  return 'safe';
}

export function mapDbRowToRecord(row: DbMatchRow): ServerMatchRecord {
  const status = normalizeStatus(row.status);
  const isFinished = Boolean(row.is_finished) || status === 'win' || status === 'lose';
  const type: TipType = (row.type || 'free').toLowerCase() === 'vip' ? 'vip' : 'free';

  return {
    id: String(row.id),
    homeTeam: row.home_team || '',
    awayTeam: row.away_team || '',
    homeTeamLogo: row.home_team_logo || undefined,
    awayTeamLogo: row.away_team_logo || undefined,
    league: row.league || '',
    dateId: row.date || getEatDateId(0),
    time: row.time || '18:00',
    prediction: row.prediction || '',
    market: row.market || '1X2',
    odds: row.odds != null ? Number(row.odds) : 0,
    confidence: row.confidence != null ? Number(row.confidence) : 80,
    status,
    score: row.score || undefined,
    isFinished,
    type,
    vipCategory: type === 'vip' ? inferVipCategory(row) : undefined,
    isLocked: false,
  };
}

interface DayFixtureSeed {
  homeTeam: string;
  awayTeam: string;
  league: string;
  time: string;
  prediction: string;
  market: string;
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  type: TipType;
  vipCategory?: VipCategory;
}

const REACHED_DAY_SLATES: Record<number, DayFixtureSeed[]> = {
  // TODAY (0) — 2 per section: Free, VIP Safe, HT/FT, CS VIP
  0: [
    { homeTeam: 'Arsenal', awayTeam: 'Aston Villa', league: 'Premier League', time: '17:30', prediction: 'Home Win or Draw & Over 1.5', market: 'Double Chance', odds: 1.58, confidence: 86, status: 'live', score: '2 - 1', type: 'free' },
    { homeTeam: 'Barcelona', awayTeam: 'Real Sociedad', league: 'La Liga', time: '20:00', prediction: 'Over 2.5 Goals', market: 'Goals', odds: 1.72, confidence: 83, status: 'pending', type: 'free' },
    { homeTeam: 'Manchester City', awayTeam: 'West Ham', league: 'Premier League', time: '18:00', prediction: 'Home Win & Over 2.5', market: 'Goals', odds: 2.15, confidence: 91, status: 'pending', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Sporting CP', awayTeam: 'Vitoria Guimaraes', league: 'Primeira Liga', time: '20:30', prediction: 'Home Win & Under 4.5', market: '1X2', odds: 2.04, confidence: 89, status: 'pending', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Real Madrid', awayTeam: 'Athletic Bilbao', league: 'La Liga', time: '21:00', prediction: 'Draw / Home (X/1)', market: 'HT/FT', odds: 4.6, confidence: 84, status: 'pending', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Bayer Leverkusen', awayTeam: 'Stuttgart', league: 'Bundesliga', time: '19:30', prediction: 'Home / Home (1/1)', market: 'HT/FT', odds: 2.95, confidence: 86, status: 'live', score: '1 - 0', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Juventus', awayTeam: 'Bologna', league: 'Serie A', time: '20:45', prediction: 'Correct Score 2 - 0', market: 'Correct Score', odds: 7.5, confidence: 79, status: 'pending', type: 'vip', vipCategory: 'cs' },
    { homeTeam: 'Simba SC', awayTeam: 'Coastal Union', league: 'Tanzania Premier League', time: '16:00', prediction: 'Correct Score 2 - 1', market: 'Correct Score', odds: 8.2, confidence: 77, status: 'pending', type: 'vip', vipCategory: 'cs' },
  ],
  // YESTERDAY (-1) — 2 finished matches per section
  [-1]: [
    { homeTeam: 'Liverpool', awayTeam: 'Newcastle Utd', league: 'Premier League', time: '18:00', prediction: 'Home Win (1)', market: '1X2', odds: 1.52, confidence: 88, status: 'win', score: '3 - 1', type: 'free' },
    { homeTeam: 'Young Africans', awayTeam: 'Azam FC', league: 'Tanzania Premier League', time: '16:00', prediction: 'Under 3.5 & 1X', market: 'Double Chance', odds: 1.48, confidence: 85, status: 'win', score: '2 - 0', type: 'free' },
    { homeTeam: 'PSG', awayTeam: 'Lens', league: 'Ligue 1', time: '21:00', prediction: 'Home Win & BTTS No', market: '1X2', odds: 2.25, confidence: 90, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Al Ahly', awayTeam: 'Pyramids FC', league: 'Egyptian Premier League', time: '20:00', prediction: 'Home Win & Over 1.5', market: 'Goals', odds: 2.18, confidence: 88, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Ajax', awayTeam: 'Feyenoord', league: 'Eredivisie', time: '19:45', prediction: 'Home / Home (1/1)', market: 'HT/FT', odds: 3.4, confidence: 84, status: 'win', score: '2 - 1', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Inter Milan', awayTeam: 'Atalanta', league: 'Serie A', time: '20:45', prediction: 'Draw / Home (X/1)', market: 'HT/FT', odds: 4.4, confidence: 82, status: 'win', score: '2 - 1', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'FC Porto', awayTeam: 'Boavista', league: 'Primeira Liga', time: '21:30', prediction: 'Correct Score 3 - 0', market: 'Correct Score', odds: 8.5, confidence: 78, status: 'win', score: '3 - 0', type: 'vip', vipCategory: 'cs' },
    { homeTeam: 'AC Milan', awayTeam: 'Fiorentina', league: 'Serie A', time: '20:45', prediction: 'Correct Score 2 - 1', market: 'Correct Score', odds: 7.9, confidence: 75, status: 'lose', score: '1 - 0', type: 'vip', vipCategory: 'cs' },
  ],
  // 2 DAYS AGO (-2) — 2 finished matches per section
  [-2]: [
    { homeTeam: 'Chelsea', awayTeam: 'Fulham', league: 'Premier League', time: '17:00', prediction: 'Home Win (1)', market: '1X2', odds: 1.62, confidence: 86, status: 'win', score: '2 - 0', type: 'free' },
    { homeTeam: 'Gor Mahia', awayTeam: 'Tusker FC', league: 'Kenya Premier League', time: '15:00', prediction: 'Home or Draw (1X)', market: 'Double Chance', odds: 1.38, confidence: 89, status: 'win', score: '1 - 1', type: 'free' },
    { homeTeam: 'Bayern Munich', awayTeam: 'Freiburg', league: 'Bundesliga', time: '19:30', prediction: 'Home Win & Over 2.5', market: 'Goals', odds: 2.08, confidence: 90, status: 'win', score: '3 - 1', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Mamelodi Sundowns', awayTeam: 'Kaizer Chiefs', league: 'South Africa PSL', time: '18:30', prediction: 'Home Win & Under 4.5', market: '1X2', odds: 2.12, confidence: 87, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Atletico Madrid', awayTeam: 'Valencia', league: 'La Liga', time: '21:00', prediction: 'Draw / Home (X/1)', market: 'HT/FT', odds: 4.3, confidence: 83, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'PSV Eindhoven', awayTeam: 'Twente', league: 'Eredivisie', time: '20:00', prediction: 'Home / Home (1/1)', market: 'HT/FT', odds: 2.75, confidence: 85, status: 'win', score: '3 - 1', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Napoli', awayTeam: 'Torino', league: 'Serie A', time: '20:45', prediction: 'Correct Score 2 - 0', market: 'Correct Score', odds: 7.2, confidence: 79, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'cs' },
    { homeTeam: 'Benfica', awayTeam: 'SC Braga', league: 'Primeira Liga', time: '21:15', prediction: 'Correct Score 2 - 1', market: 'Correct Score', odds: 8.1, confidence: 76, status: 'win', score: '2 - 1', type: 'vip', vipCategory: 'cs' },
  ],
  // 3 DAYS AGO (-3) — 2 finished matches per section
  [-3]: [
    { homeTeam: 'Vipers SC', awayTeam: 'KCCA FC', league: 'Uganda Premier League', time: '16:00', prediction: 'Under 2.5 Goals', market: 'Goals', odds: 1.66, confidence: 82, status: 'win', score: '1 - 0', type: 'free' },
    { homeTeam: 'Borussia Dortmund', awayTeam: 'Wolfsburg', league: 'Bundesliga', time: '18:30', prediction: 'Home Win (1)', market: '1X2', odds: 1.6, confidence: 80, status: 'lose', score: '1 - 1', type: 'free' },
    { homeTeam: 'Tottenham', awayTeam: 'Brentford', league: 'Premier League', time: '17:30', prediction: 'Over 2.5 & BTTS Yes', market: 'BTTS', odds: 2.1, confidence: 87, status: 'win', score: '3 - 1', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'AS Roma', awayTeam: 'Udinese', league: 'Serie A', time: '20:45', prediction: 'Home Win & Over 1.5', market: 'Goals', odds: 2.05, confidence: 86, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Marseille', awayTeam: 'Nice', league: 'Ligue 1', time: '21:00', prediction: 'Home / Home (1/1)', market: 'HT/FT', odds: 3.1, confidence: 83, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Sevilla', awayTeam: 'Real Betis', league: 'La Liga', time: '20:30', prediction: 'Draw / Draw (X/X)', market: 'HT/FT', odds: 4.8, confidence: 79, status: 'win', score: '1 - 1', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Celtic', awayTeam: 'Hearts', league: 'Scottish Premiership', time: '18:00', prediction: 'Correct Score 3 - 0', market: 'Correct Score', odds: 8.4, confidence: 78, status: 'win', score: '3 - 0', type: 'vip', vipCategory: 'cs' },
    { homeTeam: 'Galatasaray', awayTeam: 'Trabzonspor', league: 'Super Lig', time: '19:00', prediction: 'Correct Score 2 - 1', market: 'Correct Score', odds: 7.8, confidence: 77, status: 'win', score: '2 - 1', type: 'vip', vipCategory: 'cs' },
  ],
  // 4 DAYS AGO (-4) — 2 finished matches per section
  [-4]: [
    { homeTeam: 'RB Leipzig', awayTeam: 'Mainz 05', league: 'Bundesliga', time: '17:30', prediction: 'Home Win (1)', market: '1X2', odds: 1.55, confidence: 85, status: 'win', score: '2 - 0', type: 'free' },
    { homeTeam: 'Lazio', awayTeam: 'Genoa', league: 'Serie A', time: '20:45', prediction: 'Home or Draw & Over 1.5', market: 'Double Chance', odds: 1.5, confidence: 84, status: 'win', score: '2 - 1', type: 'free' },
    { homeTeam: 'Monaco', awayTeam: 'Rennes', league: 'Ligue 1', time: '21:00', prediction: 'Home Win & Over 1.5', market: 'Goals', odds: 2.14, confidence: 88, status: 'win', score: '3 - 1', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Fenerbahce', awayTeam: 'Besiktas', league: 'Super Lig', time: '19:00', prediction: 'Both Teams To Score & Over 2.5', market: 'BTTS', odds: 2.08, confidence: 86, status: 'win', score: '2 - 1', type: 'vip', vipCategory: 'safe' },
    { homeTeam: 'Villarreal', awayTeam: 'Getafe', league: 'La Liga', time: '20:00', prediction: 'Home / Home (1/1)', market: 'HT/FT', odds: 2.9, confidence: 83, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'AZ Alkmaar', awayTeam: 'Utrecht', league: 'Eredivisie', time: '19:45', prediction: 'Draw / Home (X/1)', market: 'HT/FT', odds: 4.5, confidence: 80, status: 'lose', score: '1 - 1', type: 'vip', vipCategory: 'ht_ft' },
    { homeTeam: 'Rangers', awayTeam: 'Aberdeen', league: 'Scottish Premiership', time: '17:00', prediction: 'Correct Score 2 - 0', market: 'Correct Score', odds: 7.4, confidence: 78, status: 'win', score: '2 - 0', type: 'vip', vipCategory: 'cs' },
    { homeTeam: 'Zamalek', awayTeam: 'Al Masry', league: 'Egyptian Premier League', time: '19:30', prediction: 'Correct Score 1 - 0', market: 'Correct Score', odds: 6.9, confidence: 77, status: 'win', score: '1 - 0', type: 'vip', vipCategory: 'cs' },
  ],
};

/**
 * Default starter matches: strictly 2 matches per section (Free, VIP Safe, HT/FT, CS VIP)
 * across EVERY reached date in the DateStrip (-4d, -3d, -2d, Yesterday, Today).
 * Future / unreached dates (dateId > today) are ALWAYS kept strictly empty!
 */
export function buildDefaultReachedMatches(): ServerMatchRecord[] {
  const result: ServerMatchRecord[] = [];
  for (const offset of [0, -1, -2, -3, -4]) {
    const dateId = getEatDateId(offset);
    const slate = REACHED_DAY_SLATES[offset] || [];
    slate.forEach((item, idx) => {
      const isFinished = item.status === 'win' || item.status === 'lose';
      result.push({
        id: `d${offset}-${item.type}-${item.vipCategory || 'free'}-${idx + 1}`,
        homeTeam: item.homeTeam,
        awayTeam: item.awayTeam,
        league: item.league,
        dateId,
        time: item.time,
        prediction: item.prediction,
        market: item.market,
        odds: item.odds,
        confidence: item.confidence,
        status: item.status,
        score: item.score,
        isFinished,
        type: item.type,
        vipCategory: item.vipCategory,
        isLocked: false,
      });
    });
  }
  return result;
}

/**
 * Enforces server-side VIP redaction + filters out future/unreached dates (> today EAT).
 * Finished VIP matches (win/lose) remain openly visible as verified results.
 * Pending/Live VIP matches are redacted unless the Telegram user has an active Stars VIP pass.
 */
export function prepareMatchesForViewer(
  rows: ServerMatchRecord[],
  hasVipAccess: boolean
): ServerMatchRecord[] {
  const today = getEatDateId(0);

  return rows
    // Keep not-yet-reached future dates strictly empty
    .filter((m) => m.dateId <= today)
    .map((m) => {
      if (m.type !== 'vip' || m.isFinished || hasVipAccess) {
        return { ...m, isLocked: false };
      }
      return {
        ...m,
        homeTeam: 'Protected Fixture',
        awayTeam: 'VIP Locked',
        homeTeamLogo: undefined,
        awayTeamLogo: undefined,
        prediction: 'Unlock with Telegram Stars',
        odds: 0,
        score: undefined,
        isLocked: true,
      };
    });
}
