interface SupabaseMatchRow {
  id: string;
  provider_fixture_id?: string | null;
  home_team: string;
  away_team: string;
  home_team_logo?: string | null;
  away_team_logo?: string | null;
  league: string;
  league_country?: string | null;
  league_logo?: string | null;
  date: string;
  time: string;
  prediction: string;
  market: string;
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score?: string | null;
  analysis?: string | null;
  type: 'free' | 'vip';
  vip_category?: 'safe' | 'ht_ft' | 'cs' | null;
  source?: string | null;
}

function mapSupabaseRow(row: SupabaseMatchRow) {
  return {
    id: row.id,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    homeTeamLogo: row.home_team_logo || undefined,
    awayTeamLogo: row.away_team_logo || undefined,
    league: row.league,
    leagueCountry: row.league_country || undefined,
    leagueLogo: row.league_logo || undefined,
    dateId: row.date,
    time: row.time,
    prediction: row.prediction,
    market: row.market || '1X2',
    odds: Number(row.odds || 1.5),
    confidence: Number(row.confidence || 80),
    status: row.status || 'pending',
    score: row.score || undefined,
    analysis: row.analysis || '',
    type: row.type === 'vip' ? 'vip' : 'free',
    vipCategory: row.type === 'vip' ? row.vip_category || 'safe' : undefined,
    source: row.source || 'supabase',
    locked: false as const,
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const typeParam = (url.searchParams.get('type') || 'all').toLowerCase();
  const categoryParam = (url.searchParams.get('category') || '').toLowerCase();
  const dateFilter = url.searchParams.get('date');

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return Response.json(
      {
        ok: true,
        source: 'unconfigured',
        supabaseConfigured: false,
        vipUnlocked: true,
        updatedAt: new Date().toISOString(),
        count: 0,
        matches: [],
        hint: 'Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel Environment Variables to stream live matches from your Supabase database.',
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const base = supabaseUrl.replace(/\/+$/, '');
    const query = new URLSearchParams({
      select: '*',
      order: 'date.desc,time.asc',
      limit: '250',
    });
    if (typeParam === 'free' || typeParam === 'vip') {
      query.set('type', `eq.${typeParam}`);
    }
    if (categoryParam === 'safe' || categoryParam === 'ht_ft' || categoryParam === 'cs') {
      query.set('vip_category', `eq.${categoryParam}`);
    }
    if (dateFilter) {
      query.set('date', `eq.${dateFilter}`);
    }

    const res = await fetch(`${base}/rest/v1/matches?${query.toString()}`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      return Response.json(
        {
          ok: false,
          source: 'supabase',
          supabaseConfigured: true,
          error: `Supabase query failed (${res.status}): ${errText.slice(0, 200)}`,
          matches: [],
        },
        { status: 502, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rows = (await res.json()) as SupabaseMatchRow[];
    const matches = rows.map(mapSupabaseRow);

    return Response.json(
      {
        ok: true,
        source: 'supabase',
        supabaseConfigured: true,
        vipUnlocked: true,
        updatedAt: new Date().toISOString(),
        count: matches.length,
        matches,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60',
        },
      }
    );
  } catch (err) {
    return Response.json(
      {
        ok: false,
        source: 'supabase',
        supabaseConfigured: true,
        error: err instanceof Error ? err.message : 'Failed to query Supabase',
        matches: [],
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
