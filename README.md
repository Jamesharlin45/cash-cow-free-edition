# Cash Cow — Own-Stack Supabase Realtime Edition

A standalone football predictions web application built with **React 19, TypeScript, Vite, Vanilla CSS, and `@supabase/supabase-js`**, deployed on **Vercel** using **your own Supabase database** and **your own licensed football data API** — with **zero subscription checks or locked VIP tiers**.

- **Live Deployment**: https://cash-cow-free-edition.vercel.app
- **GitHub Repository**: https://github.com/Jamesharlin45/cash-cow-free-edition

---

## Architecture

1. **Supabase Schema & RLS (`supabase/schema.sql`)**
   - `public.matches` table storing team metadata (`home_team`, `away_team`, team logos, league, country), kickoff date/time, predictions, odds (`odds`, `raw_odds`), and settlement status (`pending`, `live`, `win`, `lose`).
   - **Row Level Security**: Open `SELECT` policy for `anon` / `authenticated` (no subscription or coin check), write access restricted to `service_role`.
   - **Supabase Realtime**: `public.matches` added to `supabase_realtime` publication with `REPLICA IDENTITY FULL`.
2. **Backend Sync Worker (`/api/sync-matches`)**
   - Fetches yesterday/today/tomorrow fixtures & odds from your licensed football data provider (`api-football` v3 or `football-data` v4) using your own `FOOTBALL_API_KEY`.
   - Automatically settles finished matches (`win` / `lose`) and upserts normalized rows into `public.matches` using `SUPABASE_SERVICE_ROLE_KEY`.
   - Scheduled daily via Vercel Cron (`0 6 * * *`) in `vercel.json` and callable on demand via `GET`/`POST /api/sync-matches`.
3. **Frontend Direct Supabase + Realtime (`src/lib/supabase.ts`)**
   - Reads `SUPABASE_URL` and `SUPABASE_ANON_KEY` at runtime from `/api/config` (or `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
   - Queries `public.matches` directly and subscribes to `postgres_changes` (`INSERT`, `UPDATE`, `DELETE`) for instant live updates.

---

## Setup Checklist

1. **Run SQL Schema**: Copy [supabase/schema.sql](supabase/schema.sql) into **Supabase Dashboard → SQL Editor → New Query → Run**.
2. **Add Vercel Environment Variables** (*Vercel Project → Settings → Environment Variables*):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `FOOTBALL_API_KEY`
   - `FOOTBALL_API_PROVIDER` (`api-football` or `football-data`)
   - *(Optional)* `CRON_SECRET`
3. **Verify Env Vars**: Visit `https://cash-cow-free-edition.vercel.app/api/health` to confirm all boolean flags are `true`.
4. **Run First Sync**: Trigger `POST https://cash-cow-free-edition.vercel.app/api/sync-matches` (or click **Sync API** in the app header bar).
