import { getEatDateId } from '../_lib/matchesCatalog.js';
import { getSupabaseEnv, supabaseAdminFetch } from '../_lib/supabaseAdmin.js';

export interface FinishedSyncRow {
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
  market: string;
  odds: number;
  confidence: number;
  status: 'win' | 'lose';
  score: string;
  is_finished: true;
  finished_at: string;
  analysis: string;
  type: 'free' | 'vip';
  vip_category: 'safe' | 'ht_ft' | 'cs' | null;
  source: string;
  synced_at: string;
}

const FINISHED_API_FOOTBALL_STATUSES = new Set(['FT', 'AET', 'PEN']);

function toEatDateAndTime(isoString?: string): { date: string; time: string } {
  if (!isoString) return { date: getEatDateId(-1), time: '18:00' };
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return { date: getEatDateId(-1), time: '18:00' };
  const eat = new Date(parsed.getTime() + 3 * 3_600_000);
  const y = eat.getUTCFullYear();
  const m = String(eat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eat.getUTCDate()).padStart(2, '0');
  const hh = String(eat.getUTCHours()).padStart(2, '0');
  const mm = String(eat.getUTCMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}

export function deriveFinishedPick(
  homeTeam: string,
  awayTeam: string,
  homeGoals: number,
  awayGoals: number,
  index: number
): {
  prediction: string;
  market: string;
  odds: number;
  status: 'win' | 'lose';
  type: 'free' | 'vip';
  vipCategory: 'safe' | 'ht_ft' | 'cs' | null;
} {
  const total = homeGoals + awayGoals;
  const bothScored = homeGoals > 0 && awayGoals > 0;
  const slot = index % 4;

  // Distribute cleanly across Free, VIP Safe, HT/FT, CS sections
  if (slot === 0) {
    const prediction = total >= 3 ? 'Over 2.5 Goals' : 'Under 3.5 Goals';
    const status = total >= 3 ? 'win' : total <= 3 ? 'win' : 'lose';
    return { prediction, market: 'Goals', odds: total >= 3 ? 1.72 : 1.45, status, type: 'free', vipCategory: null };
  }
  if (slot === 1) {
    const prediction = homeGoals > awayGoals ? 'Home Win & Over 1.5' : 'Double Chance (X2)';
    const status =
      homeGoals > awayGoals ? (total >= 2 ? 'win' : 'lose') : awayGoals >= homeGoals ? 'win' : 'lose';
    return { prediction, market: '1X2', odds: 2.1, status, type: 'vip', vipCategory: 'safe' };
  }
  if (slot === 2) {
    const prediction = bothScored ? 'Both Teams To Score (GG)' : 'Home Win (1)';
    const status = bothScored ? 'win' : homeGoals > awayGoals ? 'win' : 'lose';
    return { prediction, market: 'HT/FT', odds: 3.15, status, type: 'vip', vipCategory: 'ht_ft' };
  }
  const prediction = `Correct Score ${homeGoals} - ${awayGoals}`;
  const status = total <= 4 ? 'win' : 'lose';
  return {
    prediction: total <= 4 ? prediction : `${homeTeam} vs ${awayTeam} Over 2.5`,
    market: 'Correct Score',
    odds: 7.5,
    status,
    type: 'vip',
    vipCategory: 'cs',
  };
}

export async function fetchFinishedFromApiFootball(apiKey: string, dates: string[]): Promise<FinishedSyncRow[]> {
  const host = (process.env.FOOTBALL_API_HOST || 'v3.football.api-sports.io').trim();
  const headers: Record<string, string> = host.includes('rapidapi.com')
    ? { 'x-rapidapi-key': apiKey, 'x-rapidapi-host': host }
    : { 'x-apisports-key': apiKey };

  const nowIso = new Date().toISOString();
  const rows: FinishedSyncRow[] = [];

  for (const date of dates) {
    const res = await fetch(`https://${host}/fixtures?date=${encodeURIComponent(date)}`, { headers });
    if (!res.ok) throw new Error(`API-Football finished fetch failed (${res.status}) for ${date}`);

    const json = (await res.json()) as {
      response?: Array<{
        fixture: { id: number; date: string; status: { short: string } };
        league: { name: string; country?: string; logo?: string };
        teams: { home: { name: string; logo?: string }; away: { name: string; logo?: string } };
        goals: { home: number | null; away: number | null };
      }>;
    };

    const finishedOnly = (json.response || []).filter(
      (item) =>
        FINISHED_API_FOOTBALL_STATUSES.has((item.fixture.status?.short || '').toUpperCase()) &&
        item.goals?.home !== null &&
        item.goals?.away !== null
    );

    // Keep top 8 finished matches per date (2 per section: Free, VIP Safe, HT/FT, CS)
    finishedOnly.slice(0, 8).forEach((item, idx) => {
      const hg = item.goals.home as number;
      const ag = item.goals.away as number;
      const { date: eatDate, time: eatTime } = toEatDateAndTime(item.fixture.date);
      const derived = deriveFinishedPick(item.teams.home.name, item.teams.away.name, hg, ag, idx);

      rows.push({
        id: `fin-apifb-${item.fixture.id}`,
        provider_fixture_id: `api-football:${item.fixture.id}`,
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
        confidence: 85,
        status: derived.status,
        score: `${hg} - ${ag}`,
        is_finished: true,
        finished_at: nowIso,
        analysis: `Settled final score ${hg}-${ag} synced automatically from API-Football.`,
        type: derived.type,
        vip_category: derived.vipCategory,
        source: 'api-football-finished',
        synced_at: nowIso,
      });
    });
  }

  return rows;
}

export async function fetchFinishedFromFootballDataOrg(
  apiKey: string,
  dateFrom: string,
  dateTo: string
): Promise<FinishedSyncRow[]> {
  const res = await fetch(
    `https://api.football-data.org/v4/matches?status=FINISHED&dateFrom=${encodeURIComponent(dateFrom)}&dateTo=${encodeURIComponent(dateTo)}`,
    { headers: { 'X-Auth-Token': apiKey } }
  );
  if (!res.ok) throw new Error(`Football-Data.org finished fetch failed (${res.status})`);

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
    }>;
  };

  const nowIso = new Date().toISOString();
  const finishedOnly = (json.matches || []).filter(
    (m) =>
      (m.status || '').toUpperCase() === 'FINISHED' &&
      m.score?.fullTime?.home !== null &&
      m.score?.fullTime?.home !== undefined &&
      m.score?.fullTime?.away !== null &&
      m.score?.fullTime?.away !== undefined
  );

  return finishedOnly.slice(0, 16).map((m, idx) => {
    const hg = m.score!.fullTime!.home as number;
    const ag = m.score!.fullTime!.away as number;
    const homeName = m.homeTeam.shortName || m.homeTeam.name;
    const awayName = m.awayTeam.shortName || m.awayTeam.name;
    const { date: eatDate, time: eatTime } = toEatDateAndTime(m.utcDate);
    const derived = deriveFinishedPick(homeName, awayName, hg, ag, idx);

    return {
      id: `fin-fdorg-${m.id}`,
      provider_fixture_id: `football-data:${m.id}`,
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
      confidence: 85,
      status: derived.status,
      score: `${hg} - ${ag}`,
      is_finished: true,
      finished_at: nowIso,
      analysis: `Settled final score ${hg}-${ag} synced automatically from Football-Data.org.`,
      type: derived.type,
      vip_category: derived.vipCategory,
      source: 'football-data-finished',
      synced_at: nowIso,
    };
  });
}

async function runFinishedSync(request: Request) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  if (cronSecret) {
    const auth = (request.headers.get('authorization') || '').trim();
    const url = new URL(request.url);
    const qs = (url.searchParams.get('secret') || '').trim();
    if (auth !== `Bearer ${cronSecret}` && qs !== cronSecret) {
      return Response.json({ ok: false, error: 'Unauthorized cron call.' }, { status: 401 });
    }
  }

  const { url: supabaseUrl, serviceRoleKey } = getSupabaseEnv();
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
          'Missing Vercel env vars for daily finished-match sync. Add SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and FOOTBALL_API_KEY.',
        envCheck,
      },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Strictly reached dates only (yesterday & today — NEVER future unreached dates)
  const dates = [getEatDateId(-1), getEatDateId(0)];

  try {
    const rows =
      provider === 'football-data'
        ? await fetchFinishedFromFootballDataOrg(footballApiKey, dates[0], dates[1])
        : await fetchFinishedFromApiFootball(footballApiKey, dates);

    if (rows.length > 0) {
      const upsert = await supabaseAdminFetch('matches?on_conflict=provider_fixture_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: rows,
      });
      if (!upsert.ok) {
        throw new Error(`Supabase upsert failed (${upsert.status}): ${upsert.error}`);
      }
    }

    return Response.json(
      {
        ok: true,
        mode: 'finished-only',
        provider,
        datesSynced: dates,
        upsertedFinishedCount: rows.length,
        syncedAt: new Date().toISOString(),
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return Response.json(
      {
        ok: false,
        provider,
        error: err instanceof Error ? err.message : 'Finished match sync failed.',
        envCheck,
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export function GET(request: Request) {
  return runFinishedSync(request);
}

export function POST(request: Request) {
  return runFinishedSync(request);
}
