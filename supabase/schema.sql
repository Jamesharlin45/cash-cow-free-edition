-- ============================================================================
-- Cash Cow Telegram Mini App — Supabase Schema (Matches + Telegram Stars VIP)
-- Run this script once in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. MATCHES TABLE (Free Tips, VIP Rooms, and Daily Finished Matches)
CREATE TABLE IF NOT EXISTS public.matches (
  id TEXT PRIMARY KEY,
  provider_fixture_id TEXT UNIQUE,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  home_team_logo TEXT,
  away_team_logo TEXT,
  league TEXT NOT NULL DEFAULT '',
  league_country TEXT,
  league_logo TEXT,
  date TEXT NOT NULL, -- YYYY-MM-DD (EAT / UTC+3)
  time TEXT NOT NULL DEFAULT '18:00', -- HH:mm (24h EAT)
  kickoff_at TIMESTAMPTZ,
  prediction TEXT NOT NULL,
  market TEXT NOT NULL DEFAULT '1X2',
  odds NUMERIC(6, 2) NOT NULL DEFAULT 1.50,
  confidence INTEGER NOT NULL DEFAULT 80 CHECK (confidence BETWEEN 1 AND 100),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'live', 'win', 'lose')),
  score TEXT,
  is_finished BOOLEAN NOT NULL DEFAULT false,
  finished_at TIMESTAMPTZ,
  analysis TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT 'free' CHECK (type IN ('free', 'vip')),
  vip_category TEXT CHECK (vip_category IN ('safe', 'ht_ft', 'cs') OR vip_category IS NULL),
  raw_odds JSONB,
  source TEXT NOT NULL DEFAULT 'manual',
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe column upgrades if public.matches already existed
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS is_finished BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_matches_date_time ON public.matches (date DESC, time ASC);
CREATE INDEX IF NOT EXISTS idx_matches_type_date ON public.matches (type, date DESC);
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches (status);
CREATE INDEX IF NOT EXISTS idx_matches_finished ON public.matches (is_finished, date DESC);

-- 2. TELEGRAM USERS & VIP ENTITLEMENT TABLE
CREATE TABLE IF NOT EXISTS public.tg_users (
  telegram_id BIGINT PRIMARY KEY,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  language_code TEXT,
  vip_plan TEXT CHECK (vip_plan IN ('weekly_150', 'monthly_500') OR vip_plan IS NULL),
  vip_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tg_users_vip_expires ON public.tg_users (vip_expires_at DESC);

-- 3. TELEGRAM STARS (XTR) ORDERS & RECEIPT AUDIT TABLE
CREATE TABLE IF NOT EXISTS public.star_orders (
  id TEXT PRIMARY KEY,
  telegram_id BIGINT NOT NULL REFERENCES public.tg_users(telegram_id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL CHECK (plan_id IN ('weekly_150', 'monthly_500')),
  stars_amount INTEGER NOT NULL CHECK (stars_amount > 0),
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  currency TEXT NOT NULL DEFAULT 'XTR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'refunded', 'failed')),
  telegram_payment_charge_id TEXT UNIQUE,
  provider_payment_charge_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_star_orders_tg_user ON public.star_orders (telegram_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_star_orders_status ON public.star_orders (status);

-- 4. AUTO-UPDATE updated_at TRIGGER ON MATCHES
CREATE OR REPLACE FUNCTION public.set_matches_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  IF NEW.status IN ('win', 'lose') AND NEW.is_finished = false THEN
    NEW.is_finished := true;
    NEW.finished_at := COALESCE(NEW.finished_at, NOW());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_matches_updated_at ON public.matches;
CREATE TRIGGER trg_matches_updated_at
  BEFORE UPDATE ON public.matches
  FOR EACH ROW
  EXECUTE FUNCTION public.set_matches_updated_at();

-- 5. STRICT ROW LEVEL SECURITY (RLS)
-- Pending/Live VIP tips are NEVER readable by anon directly — Vercel /api/tg/matches
-- verifies Telegram initData + Stars VIP entitlement via service_role before revealing VIP tips.
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tg_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.star_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read all matches" ON public.matches;
DROP POLICY IF EXISTS "Public read free and finished matches" ON public.matches;
CREATE POLICY "Public read free and finished matches"
  ON public.matches
  FOR SELECT
  TO anon, authenticated
  USING (type = 'free' OR status IN ('win', 'lose') OR is_finished = true);

DROP POLICY IF EXISTS "Service role full access to matches" ON public.matches;
CREATE POLICY "Service role full access to matches"
  ON public.matches
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to tg_users" ON public.tg_users;
CREATE POLICY "Service role full access to tg_users"
  ON public.tg_users
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access to star_orders" ON public.star_orders;
CREATE POLICY "Service role full access to star_orders"
  ON public.star_orders
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

REVOKE ALL ON public.tg_users FROM anon, authenticated;
REVOKE ALL ON public.star_orders FROM anon, authenticated;
GRANT SELECT ON public.matches TO anon, authenticated;
GRANT ALL ON public.matches, public.tg_users, public.star_orders TO service_role;
