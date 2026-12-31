import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type { MatchTip, VipCategory } from '../types';

export interface SupabaseMatchRow {
  id: string;
  home_team: string;
  away_team: string;
  home_team_logo?: string | null;
  away_team_logo?: string | null;
  league?: string | null;
  league_country?: string | null;
  league_logo?: string | null;
  date: string;
  time?: string | null;
  prediction?: string | null;
  market?: string | null;
  odds?: number | null;
  confidence?: number | null;
  status?: string | null;
  score?: string | null;
  analysis?: string | null;
  type?: string | null;
  vip_category?: string | null;
}

interface RuntimeConfigResponse {
  ok: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  configured: boolean;
}

const CACHE_KEY = 'cashcow_supabase_matches_cache_v1';

function inferVipCategory(row: SupabaseMatchRow): VipCategory {
  if (row.vip_category === 'safe' || row.vip_category === 'ht_ft' || row.vip_category === 'cs') {
    return row.vip_category;
  }
  const p = (row.prediction || '').toLowerCase();
  if (
    p.includes('ht/ft') ||
    p.includes('half') ||
    p.includes('1/1') ||
    p.includes('x/1') ||
    p.includes('2/1') ||
    p.includes('2/2') ||
    p.includes('1/x') ||
    p.includes('x/2')
  ) {
    return 'ht_ft';
  }
  if (p.includes('correct') || p.includes('score') || /\b\d+\s*-\s*\d+\b/.test(p)) {
    return 'cs';
  }
  return 'safe';
}

function normalizeStatus(raw?: string | null): MatchTip['status'] {
  const s = (raw || 'pending').toLowerCase();
  if (s === 'win' || s === 'won') return 'win';
  if (s === 'lose' || s === 'lost') return 'lose';
  if (s === 'live') return 'live';
  return 'pending';
}

export function mapSupabaseRowToMatch(row: SupabaseMatchRow): MatchTip {
  const type = (row.type || 'free').toLowerCase() === 'vip' ? 'vip' : 'free';
  return {
    id: String(row.id),
    homeTeam: row.home_team || '',
    awayTeam: row.away_team || '',
    homeTeamLogo: row.home_team_logo || undefined,
    awayTeamLogo: row.away_team_logo || undefined,
    league: row.league || '',
    leagueCountry: row.league_country || undefined,
    leagueLogo: row.league_logo || undefined,
    dateId: row.date || '',
    time: row.time || '',
    prediction: row.prediction || '',
    market: row.market || '1X2',
    odds: row.odds != null ? Number(row.odds) : 0,
    confidence: row.confidence != null ? Number(row.confidence) : 80,
    status: normalizeStatus(row.status),
    score: row.score || undefined,
    analysis: row.analysis || undefined,
    type,
    vipCategory: type === 'vip' ? inferVipCategory(row) : undefined,
  };
}

export function loadCachedDbMatches(): MatchTip[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MatchTip[]) : [];
  } catch {
    return [];
  }
}

export function saveCachedDbMatches(matches: MatchTip[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(matches));
  } catch {
    // ignore storage quota errors
  }
}

let cachedClient: SupabaseClient | null = null;
let cachedUrl = '';

export async function resolveSupabaseClient(): Promise<SupabaseClient | null> {
  let supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  let supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    try {
      const res = await fetch('/api/config', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = (await res.json()) as RuntimeConfigResponse;
        if (data.supabaseUrl) supabaseUrl = data.supabaseUrl.trim();
        if (data.supabaseAnonKey) supabaseAnonKey = data.supabaseAnonKey.trim();
      }
    } catch {
      // ignore in offline static mode
    }
  }

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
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

  return cachedClient;
}

export class SchemaMissingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchemaMissingError';
  }
}

export async function fetchMatchesFromSupabase(client: SupabaseClient): Promise<MatchTip[]> {
  const { data, error } = await client
    .from('matches')
    .select('*')
    .order('date', { ascending: false })
    .order('time', { ascending: true })
    .limit(400);

  if (error) {
    const code = error.code || '';
    const msg = error.message || 'Failed to query public.matches';
    if (code === 'PGRST205' || code === '42P01' || /public\.matches|does not exist/i.test(msg)) {
      throw new SchemaMissingError(msg);
    }
    throw new Error(msg);
  }

  const mapped = ((data || []) as SupabaseMatchRow[]).map(mapSupabaseRowToMatch);
  saveCachedDbMatches(mapped);
  return mapped;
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
    .channel('public:matches:realtime')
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
        if (oldRow?.id) handlers.onDelete(String(oldRow.id));
      }
    )
    .subscribe((status) => {
      handlers.onStatus(status);
    });

  return () => {
    void client.removeChannel(channel);
  };
}
