# Cash Cow — Open VIP & Free Tips Edition

A clean, standalone rebuild of the **Cash Cow** football predictions web app built with **React 19, TypeScript, Vite, and Vanilla CSS**, deployed on **Vercel** with **all closed VIP tiers, coin wallets, and paywalls removed** so both Free and VIP tips load straight from the server completely unlocked.

- **Live Deployment**: https://cash-cow-free-edition.vercel.app
- **GitHub Repository**: https://github.com/Jamesharlin45/cash-cow-free-edition

---

## Features

- **Server-Loaded Unlocked Tips (`GET /api/tips`)**: Both **Free Tips** and **VIP Tips** (`VIP Safe`, `HT / FT`, `Correct Score`) load directly from the Vercel `/api/tips` serverless endpoint with `locked: false` and zero coin locks or closed tiers.
- **Open VIP Rooms**: Filter unlocked VIP tips across `All`, `Safe`, `HT/FT`, and `CS` rooms with per-room match counts and zero paywall overlays.
- **Scrollable DateStrip**: Signature Cash Cow date pills (`YESTERDAY`, `TODAY`, `TOMORROW`) with dynamic per-tab match counts.
- **Results Archive**: Transparent settled Win/Lose tracker with Hit Rate %, Record, Average Odds, and Free/VIP filters.
- **Tip Studio & Profile**: Publish/settle custom Free or VIP tips locally, manage bookmarks, mascot icon, location, and notification preferences.

## API Endpoints

- `GET /api/health` — Returns `{ ok: true, service: "cash-cow-unlocked-edition", vipUnlocked: true, lockedTiersRemoved: true }`
- `GET /api/tips` — Returns all unlocked Free & VIP tips (`?type=free|vip|all`, `?category=safe|ht_ft|cs`, `?date=YYYY-MM-DD`)

## Local Development

```bash
npm install
npm run dev
npm run lint
npm run build
```
