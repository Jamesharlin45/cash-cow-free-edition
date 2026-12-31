interface ApiFreeMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  dateId: string;
  time: string;
  prediction: string;
  market: '1X2' | 'Goals' | 'BTTS' | 'Double Chance' | 'Corners';
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string;
  analysis: string;
  type: 'free';
}

function getEatDateId(offsetDays = 0): string {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const eat = new Date(utcMs + 3 * 3_600_000 + offsetDays * 86_400_000);
  const y = eat.getFullYear();
  const m = String(eat.getMonth() + 1).padStart(2, '0');
  const d = String(eat.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getFreeTipsFeed(): ApiFreeMatch[] {
  const yesterday = getEatDateId(-1);
  const today = getEatDateId(0);
  const tomorrow = getEatDateId(1);

  return [
    {
      id: 'free-today-1',
      homeTeam: 'Arsenal',
      awayTeam: 'Aston Villa',
      league: 'Premier League',
      dateId: today,
      time: '16:30',
      prediction: 'Home Win or Draw & Over 1.5',
      market: 'Double Chance',
      odds: 1.58,
      confidence: 86,
      status: 'live',
      score: '2 - 1',
      analysis: 'Arsenal have scored 2+ goals in 7 of their last 8 home league fixtures.',
      type: 'free',
    },
    {
      id: 'free-today-2',
      homeTeam: 'Barcelona',
      awayTeam: 'Real Sociedad',
      league: 'La Liga',
      dateId: today,
      time: '19:00',
      prediction: 'Over 2.5 Goals',
      market: 'Goals',
      odds: 1.72,
      confidence: 82,
      status: 'pending',
      analysis: 'High pressing tempo from both sides; 5 of the last 6 meetings produced 3+ goals.',
      type: 'free',
    },
    {
      id: 'free-today-3',
      homeTeam: 'Inter Milan',
      awayTeam: 'Atalanta',
      league: 'Serie A',
      dateId: today,
      time: '20:45',
      prediction: 'Both Teams To Score (GG)',
      market: 'BTTS',
      odds: 1.68,
      confidence: 79,
      status: 'pending',
      analysis: 'Two of Serie A’s highest xG attacks meet in Milan.',
      type: 'free',
    },
    {
      id: 'free-today-4',
      homeTeam: 'Young Africans',
      awayTeam: 'Azam FC',
      league: 'Tanzania Premier League',
      dateId: today,
      time: '18:15',
      prediction: 'Home Win (1)',
      market: '1X2',
      odds: 1.64,
      confidence: 84,
      status: 'pending',
      analysis: 'Yanga are unbeaten in 14 home league matches with superior midfield control.',
      type: 'free',
    },
    {
      id: 'free-yest-1',
      homeTeam: 'Liverpool',
      awayTeam: 'Newcastle Utd',
      league: 'Premier League',
      dateId: yesterday,
      time: '18:00',
      prediction: 'Home Win (1)',
      market: '1X2',
      odds: 1.52,
      confidence: 88,
      status: 'win',
      score: '3 - 1',
      analysis: 'Dominant Anfield press created 2.9 xG with clinical transition finishing.',
      type: 'free',
    },
    {
      id: 'free-tom-1',
      homeTeam: 'Chelsea',
      awayTeam: 'Tottenham',
      league: 'Premier League',
      dateId: tomorrow,
      time: '19:30',
      prediction: 'Over 2.5 Goals',
      market: 'Goals',
      odds: 1.6,
      confidence: 85,
      status: 'pending',
      analysis: 'London derby historically rich in chances; both sides average over 3.1 goals per game.',
      type: 'free',
    },
  ];
}

export function GET(request: Request) {
  const url = new URL(request.url);
  const tier = (url.searchParams.get('tier') || 'free').toLowerCase();

  if (tier !== 'free') {
    return Response.json(
      {
        ok: false,
        vipAccess: false,
        error: 'VIP access is disabled in Cash Cow Free Edition. Only free tips are served.',
      },
      {
        status: 403,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  const dateFilter = url.searchParams.get('date');
  const matches = getFreeTipsFeed();
  const filtered = dateFilter ? matches.filter((m) => m.dateId === dateFilter) : matches;

  return Response.json(
    {
      ok: true,
      vipAccess: false,
      count: filtered.length,
      matches: filtered,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
      },
    }
  );
}
