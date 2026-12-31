# Cash Cow VIP — Pure Read-Only Supabase Realtime Clone

A pixel-faithful, read-only **Cash Cow** football predictions web app deployed on **Vercel** that pulls directly from your own **Supabase `public.matches`** table with **Supabase Realtime** (`INSERT` / `UPDATE` / `DELETE`) — with all VIP rooms unlocked, no login wall, no Admin Panel, no hardcoded seed data, and no desktop/APK restrictions.

- **Live Deployment**: https://cash-cow-free-edition.vercel.app
- **GitHub Repository**: https://github.com/Jamesharlin45/cash-cow-free-edition

---

## Setup (2 Steps)

1. **Create the `public.matches` table & Realtime policies**:
   Run [`supabase/schema.sql`](supabase/schema.sql) once in **Supabase Dashboard → SQL Editor → New Query → Run**.
2. **Add Vercel Environment Variables** (*already detected on your Vercel project*):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`

Manage matches directly in **Supabase Dashboard → Table Editor → `public.matches`** — every insert, update, or score change streams live into the UI via Supabase Realtime.

---

## Columns in `public.matches`

| Column | Example | Notes |
|---|---|---|
| `id` | `match-001` | Unique primary key |
| `home_team` / `away_team` | `Arsenal` / `Chelsea` | Required team names |
| `home_team_logo` / `away_team_logo` | `https://...` | Optional crest URLs |
| `league` | `Premier League` | Optional league label |
| `date` | `2026-12-31` | `YYYY-MM-DD` (EAT / UTC+3) |
| `time` | `20:00` | `HH:mm` kickoff time |
| `prediction` | `Over 2.5 Goals` | Tip text |
| `odds` | `1.75` | Decimal odds |
| `status` | `pending` / `live` / `win` / `lose` | Settlement badge |
| `score` | `2 - 1` | Optional live/final score |
| `type` | `free` / `vip` | Which main tab displays the card |
| `vip_category` | `safe` / `ht_ft` / `cs` | VIP room (`VIP SAFE`, `HT / FT`, `CS VIP`) |
