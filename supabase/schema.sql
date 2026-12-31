-- ============================================================================
-- Cash Cow — Own-Stack Supabase Schema (Matches + RLS + Realtime)
-- Run this script once in your Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. MATCHES TABLE (Team metadata, fixtures, odds, settlement status)
CREATE TABLE IF NOT EXISTS public.matches (
  id TEXT PRIMARY KEY,
  provider_fixture_id TEXT UNIQUE,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  home_team_logo TEXT,
  away_team_logo TEXT,
  league TEXT NOT NULL,
  league_country TEXT,
  league_logo TEXT,
  date TEXT NOT NULL, -- YYYY-MM-DD (EAT / UTC+3)
  time TEXT NOT NULL, -- HH:mm (24h EAT)
  kickoff_at TIMESTAMPTZ,
  prediction TEXT NOT NULL,
  market TEXT NOT NULL DEFAULT '1X2',
  odds NUMERIC(6, 2) NOT NULL DEFAULT 1.50,
  confidence INTEGER NOT NULL DEFAULT 80 CHECK (confidence BETWEEN 1 AND 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'live', 'win', 'lose')),
  score TEXT,
  analysis TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'free' CHECK (type IN ('free', 'vip')),
  vip_category TEXT CHECK (vip_category IN ('safe', 'ht_ft', 'cs') OR vip_category IS NULL),
  raw_odds JSONB,
  source TEXT NOT NULL DEFAULT 'api-sync',
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast date-strip & room queries
CREATE INDEX IF NOT EXISTS idx_matches_date_time ON public.matches (date DESC, time ASC);
CREATE INDEX IF NOT EXISTS idx_matches_type_date ON public.matches (type, date DESC);
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches (status);
CREATE INDEX IF NOT EXISTS idx_matches_provider_fixture_id ON public.matches (provider_fixture_id);

-- 2. AUTO-UPDATE updated_at TRIGGER
CREATE OR REPLACE FUNCTION public.set_matches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_matches_updated_at ON public.matches;
CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_matches_updated_at();

-- 3. ROW LEVEL SECURITY (RLS)
-- Open public read for all fixtures (no subscription/coin check).
-- Writes are restricted to service_role (used securely by /api/sync-matches).
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read all matches" ON public.matches;
CREATE POLICY "Public read all matches"
  ON public.matches
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Service role full access to matches" ON public.matches;
CREATE POLICY "Service role full access to matches"
  ON public.matches
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Explicit table grants
GRANT SELECT ON public.matches TO anon, authenticated;
GRANT ALL ON public.matches TO service_role;

-- 4. ENABLE SUPABASE REALTIME FOR LIVE UI UPDATES
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'matches'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;
    END IF;
  END IF;
END
$$;

-- Ensure full row data is emitted on realtime updates/deletes
ALTER TABLE public.matches REPLICA IDENTITY FULL;

-- 5. OPTIONAL READ-ONLY RPC (Mirrors date-window feed pull without subscription checks)
CREATE OR REPLACE FUNCTION public.get_matches_feed(
  p_days_back INTEGER DEFAULT 14,
  p_days_forward INTEGER DEFAULT 7
)
RETURNS SETOF public.matches
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  SELECT *
  FROM public.matches
  WHERE date >= to_char((NOW() AT TIME ZONE 'Africa/Dar_es_Salaam')::date - LEAST(120, GREATEST(1, COALESCE(p_days_back, 14))), 'YYYY-MM-DD')
    AND date <= to_char((NOW() AT TIME ZONE 'Africa/Dar_es_Salaam')::date + LEAST(30, GREATEST(1, COALESCE(p_days_forward, 7))), 'YYYY-MM-DD')
  ORDER BY date DESC, time ASC
  LIMIT 400;
$$;

GRANT EXECUTE ON FUNCTION public.get_matches_feed(INTEGER, INTEGER) TO anon, authenticated, service_role;
