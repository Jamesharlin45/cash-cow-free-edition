import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { MatchTip, VercelEnvStatus } from '../types';

export interface SupabaseMatchRow {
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

interface RuntimeConfigResponse {
  ok: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  configured: boolean;
  envStatus: VercelEnvStatus;
}

const VALID_MARKETS: MatchTip['market'][] = [
  '1X2',
  'Goals',
  'BTTS',
  'Double Chance',
  'Corners',
  'HT/FT',
  'Correct Score',
];

export function mapSupabaseRowToMatch(row: SupabaseMatchRow): MatchTip {
  const market = VALID_MARKETS.includes(row.market as MatchTip['market'])
    ? (row.market as MatchTip['market'])
    : '1X2';
  const type = row.type === 'vip' ? 'vip' : 'free';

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
    market,
    odds: Number(row.odds || 1.5),
    confidence: Number(row.confidence || 80),
    status: row.status || 'pending',
    score: row.score || undefined,
    analysis: row.analysis || '',
    type,
    vipCategory: type === 'vip' ? row.vip_category || 'safe' : undefined,
    source: row.source || 'supabase',
    locked: false,
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedUrl = '';

export async function resolveSupabaseRuntime(): Promise<{
  client: SupabaseClient | null;
  envStatus: VercelEnvStatus;
}> {
  let supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  let supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  let envStatus: VercelEnvStatus = {
    SUPABASE_URL: Boolean(supabaseUrl),
    SUPABASE_ANON_KEY: Boolean(supabaseAnonKey),
    SUPABASE_SERVICE_ROLE_KEY: false,
    FOOTBALL_API_KEY: false,
    FOOTBALL_API_PROVIDER: 'api-football',
  };

  try {
    const res = await fetch('/api/config', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as RuntimeConfigResponse;
      if (data.envStatus) envStatus = data.envStatus;
      if (!supabaseUrl && data.supabaseUrl) supabaseUrl = data.supabaseUrl.trim();
      if (!supabaseAnonKey && data.supabaseAnonKey) supabaseAnonKey = data.supabaseAnonKey.trim();
    }
  } catch {
    // Running in static local preview without /api/config
  }

  if (!supabaseUrl || !supabaseAnonKey) {
    return { client: null, envStatus };
  }

  if (!cachedClient || cachedUrl !== supabaseUrl) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    cachedUrl = supabaseUrl;
  }

  return { client: cachedClient, envStatus };
}

export async function fetchMatchesFromSupabase(client: SupabaseClient): Promise<MatchTip[]> {
  const { data, error } = await client
    .from('matches')
    .select('*')
    .order('date', { ascending: false })
    .order('time', { ascending: true })
    .limit(250);

  if (error) {
    throw new Error(error.message || 'Failed to query matches table');
  }

  return ((data || []) as SupabaseMatchRow[]).map(mapSupabaseRowToMatch);
}

export function subscribeMatchesRealtime(
  client: SupabaseClient,
  handlers: {
    onUpsert: (match: MatchTip) => void;
    onDelete: (id: string) => void;
    onStatus: (status: string) => void;
  }
): () => void {
  const channel: RealtimeChannel = client
    .channel('public:matches:live')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'matches' },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          handlers.onUpsert(mapSupabaseRowToMatch(payload.new as SupabaseMatchRow));
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'matches' },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          handlers.onUpsert(mapSupabaseRowToMatch(payload.new as SupabaseMatchRow));
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'matches' },
      (payload) => {
        const oldRow = payload.old as { id?: string } | null;
        if (oldRow?.id) handlers.onDelete(oldRow.id);
      }
    )
    .subscribe((status) => {
      handlers.onStatus(status);
    });

  return () => {
    void client.removeChannel(channel);
  };
}
