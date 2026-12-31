# Cash Cow — Free Edition

A clean, standalone rebuild of the **Cash Cow** football predictions web application built with **React 19, TypeScript, Vite, and Vanilla CSS**, engineered for **Vercel** with **VIP access permanently disabled**.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FJamesharlin45%2Fcash-cow-free-edition&project-name=cash-cow-free-edition&repository-name=cash-cow-free-edition)

---

## What Changed vs. the Analyzed Original (`cc.workers.rocks`)

| Area | Original (`cc.workers.rocks`) | Clean Rebuild (`cash-cow-free-edition`) |
|---|---|---|
| **Architecture** | OpenWorkers MITM reverse proxy rewriting Supabase & injecting DOM scripts over a Vercel app | Direct, standalone Vite + React SPA + Vercel Serverless API |
| **Desktop Access** | Blocked desktop visitors with a decoy `ERR_PROJECT_MIGRATED_410` Android-APK gate | Works cleanly on every desktop & mobile browser |
| **VIP / Coins / Payments** | Paid VIP rooms (\$15–\$998) via off-platform crypto/M-Pesa/Western Union receipts | **Permanently disabled** — zero VIP rooms, zero coin wallet, zero payments, `/api/tips?tier=vip` returns HTTP `403` |
| **Security** | Publicly leaked 83 KB Supabase SQL schema, plaintext admin email, weak 200-round SHA-256 hashing | Zero exposed credentials, zero third-party proxies, hardened HTTP security headers in `vercel.json` |
| **Styling & Bundle** | 700 KB JS + 168 KB Admin + 161 KB CSS | Lean `270 KB` JS (`83 KB` gzip) + `25 KB` bespoke Vanilla CSS (`5.5 KB` gzip) |

---

## Features

- **Daily Free Tips Feed**: Scrollable Cash Cow `DateStrip` (`YESTERDAY`, `TODAY`, `TOMORROW` + match count badges), real-time search, market filters (`1X2`, `Goals`, `BTTS`, `Double Chance`, `Corners`), expandable match insights, and confidence meters.
- **Results & Performance Archive**: Settled Win/Lose archive with transparent Hit Rate %, Record, and Average Odds.
- **Strictly Disabled VIP Tab**: Clearly displays the three legacy VIP tiers (`VIP Safe`, `HT/FT`, `Correct Score`) as disabled with zero bypass or checkout paths.
- **Profile & Saved Picks**: Custom mascot selector, editable display name, Country & City selector, notification preference toggles, and bookmarked Free Tips (persisted in `localStorage`).
- **Free Tip Studio**: Local manager modal to publish, settle (`Pending → Live → Win → Lose`), delete, or reset Free Tips (strictly scoped to Free Tips).
- **Vercel Serverless Endpoints**:
  - `GET /api/health` — Returns `{ ok: true, service: "cash-cow-free-edition", vipAccess: false }`
  - `GET /api/tips` — Returns Free Tips JSON (`?date=YYYY-MM-DD` optional); rejects any non-free tier (`?tier=vip`) with HTTP `403`.

---

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Lint

```bash
npm run lint
npm run build
```

## Deploy to Vercel

1. Click the **Deploy with Vercel** button above, **or**
2. Import `Jamesharlin45/cash-cow-free-edition` in your [Vercel Dashboard](https://vercel.com/new) — `vercel.json` automatically configures the Vite build, SPA rewrites, security headers, and `/api/*` serverless functions.
