interface NormalizedMatchRow {
  id: string;
  provider_fixture_id: string;
  home_team: string;
  away_team: string;
  home_team_logo: string | null;
  away_team_logo: string | null;
  league: string;
  league_country: string | null;
  league_logo: string | null;
  date: string;
  time: string;
  kickoff_at: string | null;
  prediction: string;
  market: '1X2' | 'Goals' | 'BTTS' | 'Double Chance' | 'Corners' | 'HT/FT' | 'Correct Score';
  odds: number;
  confidence: number;
  status: 'pending' | 'live' | 'win' | 'lose';
  score: string | null;
  analysis: string;
  type: 'free' | 'vip';
  vip_category: 'safe' | 'ht_ft' | 'cs' | null;
  raw_odds: Record<string, number> | null;
  source: string;
  synced_at: string;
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

function toEatDateAndTime(isoString?: string): { date: string; time: string } {
  if (!isoString) return { date: getEatDateId(0), time: '18:00' };
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return { date: getEatDateId(0), time: '18:00' };
  const eat = new Date(parsed.getTime() + 3 * 3_600_000);
  const y = eat.getUTCFullYear();
  const m = String(eat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eat.getUTCDate()).padStart(2, '0');
  const hh = String(eat.getUTCHours()).padStart(2, '0');
  const mm = String(eat.getUTCMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

function derivePredictionFromOdds(
  homeTeam: string,
  awayTeam: string,
  rawOdds: Record<string, number> | null,
  index: number
): {
  prediction: string;
  market: NormalizedMatchRow['market'];
  odds: number;
  confidence: number;
  type: 'free' | 'vip';
  vipCategory: 'safe' | 'ht_ft' | 'cs' | null;
  analysis: string;
} {
  const homeOdd = rawOdds?.home ?? 0;
  const awayOdd = rawOdds?.away ?? 0;
  const over25 = rawOdds?.over25 ?? 0;
  const bttsYes = rawOdds?.bttsYes ?? 0;

  // Deterministic VIP / Free distribution without closed paywalls
  const isVip = index % 3 === 1;

  if (homeOdd > 1.05 && homeOdd <= 1.75) {
    return {
      prediction: isVip ? 'Home Win & Over 1.5' : 'Home Win (1)',
      market: isVip ? 'Goals' : '1X2',
      odds: Number((isVip ? Math.max(homeOdd + 0.35, 1.85) : homeOdd).toFixed(2)),
      confidence: Math.min(92, Math.max(76, Math.round(105 - homeOdd * 14))),
      type: isVip ? 'vip' : 'free',
      vipCategory: isVip ? 'safe' : null,
      analysis: `${homeTeam} enters as market favorite (home odds @${homeOdd.toFixed(2)}) against ${awayTeam}.`,
    };
  }

  if (awayOdd > 1.05 && awayOdd <= 1.8) {
    return {
      prediction: isVip ? 'Away Win (2)' : 'Away Win or Draw (X2)',
      market: isVip ? '1X2' : 'Double Chance',
      odds: Number((isVip ? awayOdd : Math.max(1.25, awayOdd * 0.78)).toFixed(2)),
      confidence: Math.min(90, Math.max(74, Math.round(103 - awayOdd * 14))),
      type: isVip ? 'vip' : 'free',
      vipCategory: isVip ? 'safe' : null,
      analysis: `${awayTeam} holds the market edge on the road (@${awayOdd.toFixed(2)}).`,
    };
  }

  if (over25 > 1.1 && over25 <= 2.15) {
    return {
      prediction: 'Over 2.5 Goals',
      market: 'Goals',
      odds: Number(over25.toFixed(2)),
      confidence: Math.min(88, Math.max(72, Math.round(104 - over25 * 13))),
      type: isVip ? 'vip' : 'free',
      vipCategory: isVip ? (index % 2 === 0 ? 'ht_ft' : 'safe') : null,
      analysis: `Market pricing favors an open fixture between ${homeTeam} and ${awayTeam} (Over 2.5 @${over25.toFixed(2)}).`,
    };
  }

  if (bttsYes > 1.1 && bttsYes <= 2.1) {
    return {
      prediction: 'Both Teams To Score (GG)',
      market: 'BTTS',
      odds: Number(bttsYes.toFixed(2)),
      confidence: 79,
      type: isVip ? 'vip' : 'free',
      vipCategory: isVip ? 'cs' : null,
      analysis: `Balanced matchup priced for both ${homeTeam} and ${awayTeam} to find the net.`,
    };
  }

  // Fallback when provider plan does not return pre-match odds
  const fallbackOdds = isVip ? 2.05 : 1.55;
  return {
    prediction: isVip ? 'Home Win or Draw & Over 1.5' : 'Home or Draw (1X)',
    market: 'Double Chance',
    odds: fallbackOdds,
    confidence: isVip ? 84 : 80,
    type: isVip ? 'vip' : 'free',
    vipCategory: isVip ? 'safe' : null,
    analysis: `Fixture synced directly from your licensed football data provider (${homeTeam} vs ${awayTeam}).`,
  };
}

function settleOutcome(
  prediction: string,
  homeGoals: number | null,
  awayGoals: number | null,
  isFinished: boolean,
  isLive: boolean
): 'pending' | 'live' | 'win' | 'lose' {
  if (isLive) return 'live';
  if (!isFinished || homeGoals === null || awayGoals === null) return 'pending';

  const p = prediction.toLowerCase();
  const total = homeGoals + awayGoals;

  if (p.includes('over 2.5')) return total >= 3 ? 'win' : 'lose';
  if (p.includes('under 2.5')) return total <= 2 ? 'win' : 'lose';
  if (p.includes('both teams') || p.includes('(gg)')) return homeGoals > 0 && awayGoals > 0 ? 'win' : 'lose';
  if (p.includes('home win & over 1.5')) return homeGoals > awayGoals && total >= 2 ? 'win' : 'lose';
  if (p.includes('home win or draw & over 1.5')) return homeGoals >= awayGoals && total >= 2 ? 'win' : 'lose';
  if (p.includes('(1x)') || p.includes('home or draw')) return homeGoals >= awayGoals ? 'win' : 'lose';
  if (p.includes('(x2)') || p.includes('away win or draw')) return awayGoals >= homeGoals ? 'win' : 'lose';
  if (p.includes('home win')) return homeGoals > awayGoals ? 'win' : 'lose';
  if (p.includes('away win')) return awayGoals > homeGoals ? 'win' : 'lose';

  return homeGoals >= awayGoals ? 'win' : 'lose';
}

// --- Provider 1: API-Football v3 (api-sports.io) ---
async function fetchFromApiFootball(apiKey: string, dates: string[]): Promise<NormalizedMatchRow[]> {
  const host = (process.env.FOOTBALL_API_HOST || 'v3.football.api-sports.io').trim();
  const headers: Record<string, string> = host.includes('rapidapi.com')
    ? { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': host }
    : { 'x-apisports-key': apiKey };

  const allRows: NormalizedMatchRow[] = [];
  const nowIso = new Date().toISOString();

  for (const date of dates) {
    const fixRes = await fetch(`https://${host}/fixtures?date=${encodeURIComponent(date)}`, { headers });
    if (!fixRes.ok) {
      throw new Error(`API-Football fixtures error (${fixRes.status}) for ${date}`);
    }
    const fixJson = (await fixRes.json()) as {
      response?: Array<{
        fixture: { id: number; date: string; status: { short: string } };
        league: { name: string; country?: string; logo?: string };
        teams: {
          home: { name: string; logo?: string };
          away: { name: string; logo?: string };
        };
        goals: { home: number | null; away: number | null };
      }>;
      errors?: Record<string, string> | string[];
    };

    const fixtures = (fixJson.response || []).slice(0, 30);

    // Optional odds fetch (silently skipped if user plan doesn't include odds)
    const oddsByFixture = new Map<number, Record<string, number>>();
    try {
      const oddsRes = await fetch(`https://${host}/odds?date=${encodeURIComponent(date)}&page=1`, { headers });
      if (oddsRes.ok) {
        const oddsJson = (await oddsRes.json()) as {
          response?: Array<{
            fixture?: { id?: number };
            bookmakers?: Array<{
              bets?: Array<{ name?: string; values?: Array<{ value?: string; odd?: string }> }>;
            }>;
          }>;
        };
        for (const entry of oddsJson.response || []) {
          const fid = entry.fixture?.id;
          const bets = entry.bookmakers?.[0]?.bets;
          if (!fid || !bets) continue;
          const parsed: Record<string, number> = {};
          for (const bet of bets) {
            const name = (bet.name || '').toLowerCase();
            if (name === 'match winner') {
              for (const v of bet.values || []) {
                const val = Number.parseFloat(v.odd || '');
                if (Number.isNaN(val)) continue;
                if (v.value === 'Home') parsed.home = val;
                if (v.value === 'Draw') parsed.draw = val;
                if (v.value === 'Away') parsed.away = val;
              }
            } else if (name === 'goals over/under') {
              for (const v of bet.values || []) {
                const val = Number.parseFloat(v.odd || '');
                if (!Number.isNaN(val) && v.value === 'Over 2.5') parsed.over25 = val;
              }
            } else if (name === 'both teams score') {
              for (const v of bet.values || []) {
                const val = Number.parseFloat(v.odd || '');
                if (!Number.isNaN(val) && v.value === 'Yes') parsed.bttsYes = val;
              }
            }
          }
          if (Object.keys(parsed).length > 0) oddsByFixture.set(fid, parsed);
        }
      }
    } catch {
      // Proceed cleanly without odds if unavailable on user's plan
    }

    fixtures.forEach((item, idx) => {
      const fid = String(item.fixture.id);
      const short = (item.fixture.status?.short || '').toUpperCase();
      const isLive = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE'].includes(short);
      const isFinished = ['FT', 'AET', 'PEN'].includes(short);
      const { date: eatDate, time: eatTime } = toEatDateAndTime(item.fixture.date);
      const rawOdds = oddsByFixture.get(item.fixture.id) ?? null;
      const derived = derivePredictionFromOdds(item.teams.home.name, item.teams.away.name, rawOdds, idx);
      const hg = item.goals?.home ?? null;
      const ag = item.goals?.away ?? null;
      const score = hg !== null && ag !== null && (isLive || isFinished) ? `${hg} - ${ag}` : null;

      allRows.push({
        id: `apifb-${fid}`,
        provider_fixture_id: `api-football:${fid}`,
        home_team: item.teams.home.name,
        away_team: item.teams.away.name,
        home_team_logo: item.teams.home.logo || null,
        away_team_logo: item.teams.away.logo || null,
        league: item.league?.name || 'Football League',
        league_country: item.league?.country || null,
        league_logo: item.league?.logo || null,
        date: eatDate,
        time: eatTime,
        kickoff_at: item.fixture.date || null,
        prediction: derived.prediction,
        market: derived.market,
        odds: derived.odds,
        confidence: derived.confidence,
        status: settleOutcome(derived.prediction, hg, ag, isFinished, isLive),
        score,
        analysis: derived.analysis,
        type: derived.type,
        vip_category: derived.vipCategory,
        raw_odds: rawOdds,
        source: 'api-football',
        synced_at: nowIso,
      });
    });
  }

  return allRows;
}

// --- Provider 2: Football-Data.org v4 ---
async function fetchFromFootballDataOrg(apiKey: string, dateFrom: string, dateTo: string): Promise<NormalizedMatchRow[]> {
  const res = await fetch(
    `https://api.football-data.org/v4/matches?dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`,
    { headers: { 'X-Auth-Token': apiKey } }
  );
  if (!res.ok) {
    throw new Error(`Football-Data.org API error (${res.status})`);
  }

  const json = (await res.json()) as {
    matches?: Array<{
      id: number;
      utcDate: string;
      status: string;
      competition?: { name?: string; emblem?: string };
      area?: { name?: string };
      homeTeam: { name: string; shortName?: string; crest?: string };
      awayTeam: { name: string; shortName?: string; crest?: string };
      score?: { fullTime?: { home: number | null; away: number | null } };
      odds?: { homeWin?: number; draw?: number; awayWin?: number };
    }>;
  };

  const nowIso = new Date().toISOString();
  return (json.matches || []).slice(0, 60).map((m, idx) => {
    const fid = String(m.id);
    const st = (m.status || '').toUpperCase();
    const isLive = st === 'IN_PLAY' || st === 'PAUSED' || st === 'LIVE';
    const isFinished = st === 'FINISHED';
    const { date: eatDate, time: eatTime } = toEatDateAndTime(m.utcDate);
    const homeName = m.homeTeam.shortName || m.homeTeam.name;
    const awayName = m.awayTeam.shortName || m.awayTeam.name;
    const rawOdds =
      m.odds && (m.odds.homeWin || m.odds.awayWin)
        ? {
            ...(m.odds.homeWin ? { home: m.odds.homeWin } : {}),
            ...(m.odds.draw ? { draw: m.odds.draw } : {}),
            ...(m.odds.awayWin ? { away: m.odds.awayWin } : {}),
          }
        : null;
    const derived = derivePredictionFromOdds(homeName, awayName, rawOdds, idx);
    const hg = m.score?.fullTime?.home ?? null;
    const ag = m.score?.fullTime?.away ?? null;
    const score = hg !== null && ag !== null && (isLive || isFinished) ? `${hg} - ${ag}` : null;

    return {
      id: `fdorg-${fid}`,
      provider_fixture_id: `football-data:${fid}`,
      home_team: homeName,
      away_team: awayName,
      home_team_logo: m.homeTeam.crest || null,
      away_team_logo: m.awayTeam.crest || null,
      league: m.competition?.name || 'Football League',
      league_country: m.area?.name || null,
      league_logo: m.competition?.emblem || null,
      date: eatDate,
      time: eatTime,
      kickoff_at: m.utcDate || null,
      prediction: derived.prediction,
      market: derived.market,
      odds: derived.odds,
      confidence: derived.confidence,
      status: settleOutcome(derived.prediction, hg, ag, isFinished, isLive),
      score,
      analysis: derived.analysis,
      type: derived.type,
      vip_category: derived.vipCategory,
      raw_odds: rawOdds,
      source: 'football-data',
      synced_at: nowIso,
    };
  });
}

async function upsertMatchesToSupabase(
  supabaseUrl: string,
  serviceRoleKey: string,
  rows: NormalizedMatchRow[]
): Promise<{ upsertedCount: number }> {
  if (rows.length === 0) return { upsertedCount: 0 };
  const base = supabaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/rest/v1/matches?on_conflict=provider_fixture_id`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase upsert failed (${res.status}): ${errText.slice(0, 300)}`);
  }

  return { upsertedCount: rows.length };
}

async function runSync(request: Request) {
  const cronSecret = (process.env.CRON_SECRET || process.env.SYNC_SECRET || '').trim();
  if (cronSecret) {
    const auth = request.headers.get('authorization') || '';
    const url = new URL(request.url);
    const querySecret = url.searchParams.get('secret') || '';
    if (auth !== `Bearer ${cronSecret}` && querySecret !== cronSecret) {
      return Response.json({ ok: false, error: 'Unauthorized sync request.' }, { status: 401 });
    }
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();
  const footballApiKey = (
    process.env.FOOTBALL_API_KEY ||
    process.env.API_FOOTBALL_KEY ||
    process.env.FOOTBALL_DATA_API_KEY ||
    ''
  ).trim();
  const provider =
    (process.env.FOOTBALL_API_PROVIDER || '').trim().toLowerCase() ||
    (process.env.FOOTBALL_DATA_API_KEY ? 'football-data' : 'api-football');

  const envCheck = {
    SUPABASE_URL: Boolean(supabaseUrl),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(serviceRoleKey),
    FOOTBALL_API_KEY: Boolean(footballApiKey),
    FOOTBALL_API_PROVIDER: provider,
  };

  if (!supabaseUrl || !serviceRoleKey || !footballApiKey) {
    return Response.json(
      {
        ok: false,
        error:
          'Missing required Vercel environment variables. Add SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and FOOTBALL_API_KEY in Vercel Project Settings -> Environment Variables.',
        envCheck,
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const dates = [getEatDateId(-1), getEatDateId(0), getEatDateId(1)];

  try {
    const rows =
      provider === 'football-data'
        ? await fetchFromFootballDataOrg(footballApiKey, dates[0], dates[dates.length - 1])
        : await fetchFromApiFootball(footballApiKey, dates);

    const { upsertedCount } = await upsertMatchesToSupabase(supabaseUrl, serviceRoleKey, rows);

    return Response.json(
      {
        ok: true,
        provider,
        datesSynced: dates,
        fetchedCount: rows.length,
        upsertedCount,
        settledCount: rows.filter((r) => r.status === 'win' || r.status === 'lose').length,
        liveCount: rows.filter((r) => r.status === 'live').length,
        envCheck,
        syncedAt: new Date().toISOString(),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected sync failure';
    return Response.json(
      {
        ok: false,
        provider,
        error: message,
        envCheck,
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export function GET(request: Request) {
  return runSync(request);
}

export function POST(request: Request) {
  return runSync(request);
}
