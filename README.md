# Cash Cow VIP — Telegram Mini App (Stars XTR + Daily Finished Sync)

A Telegram-only Mini App deployed on **Vercel** with **native Telegram Stars (`XTR`) VIP payments** (**Weekly 150 ⭐** / **Monthly 500 ⭐**), a **blank backend-only normal browser view**, reverse-built Cash Cow styling with **2 matches per section on reached dates** (future unreached dates strictly empty), and a daily finished-matches Vercel Cron worker.

- **Vercel Backend / TMA URL**: https://cash-cow-free-edition.vercel.app *(blank outside Telegram)*
- **GitHub Repository**: https://github.com/Jamesharlin45/cash-cow-free-edition

---

## Architecture

1. **Blank Normal Browser View & Server-Enforced Telegram Auth**
   - Visiting `/` in a standard web browser renders a completely blank screen and calls zero match APIs.
   - All `/api/tg/*` endpoints validate `X-Telegram-Init-Data` using Telegram's official HMAC-SHA256 signature check (`WebAppData` + `TELEGRAM_BOT_TOKEN`) + `auth_date` replay guard.
2. **Telegram Stars (`XTR`) VIP Plans**
   - **Weekly VIP Pass**: **150 ⭐** (`7 Days`, `weekly_150`)
   - **Monthly VIP Pass**: **500 ⭐** (`30 Days`, `monthly_500`, Best Value)
   - Paid via `POST /api/tg/create-invoice` (`createInvoiceLink`, `currency: "XTR"`) → `Telegram.WebApp.openInvoice()` → verified & fulfilled idempotently in `POST /api/tg/webhook` (`pre_checkout_query` + `successful_payment`).
   - Pending/live VIP tips are **redacted server-side** in `GET /api/tg/matches` unless the user holds an active Stars pass in `public.tg_users`.
3. **Daily Finished Matches Sync (`GET /api/cron/sync-finished`)**
   - Scheduled daily at `05:00 UTC` via `vercel.json` Cron.
   - Pulls **only finished matches** (`FT` / `AET` / `PEN` / `FINISHED`) from your own licensed football data API (`API-Football v3` or `Football-Data.org v4` using `FOOTBALL_API_KEY`) and upserts them into Supabase `public.matches`.

---

## Setup Steps

1. **Run SQL in Supabase SQL Editor**:
   - Run [`supabase/schema.sql`](supabase/schema.sql) to create `matches`, `tg_users`, `star_orders`, and strict RLS.
   - *(Optional)* Run [`supabase/seed_matches.sql`](supabase/seed_matches.sql) to insert 2 matches per section on Today & Yesterday (future dates stay empty).
2. **Add Vercel Environment Variables**:
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
   - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`
   - `FOOTBALL_API_KEY`, `FOOTBALL_API_PROVIDER` (`api-football` or `football-data`)
3. **Verify Health**: Check `GET https://cash-cow-free-edition.vercel.app/api/health`.
4. **Register Telegram Webhook & Mini App**:
   - Call `POST https://cash-cow-free-edition.vercel.app/api/tg/setup-webhook?secret=<TELEGRAM_WEBHOOK_SECRET>`.
   - In `@BotFather`, set your bot's Menu Button / Mini App URL to `https://cash-cow-free-edition.vercel.app`.
