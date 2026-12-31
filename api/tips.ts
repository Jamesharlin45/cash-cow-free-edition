import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildDefaultFreeMatches } from '../src/data/seedMatches';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/', 'http://localhost');
  const tier = (url.searchParams.get('tier') || 'free').toLowerCase();

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

  // Strictly block any attempt to request VIP predictions
  if (tier !== 'free') {
    res.statusCode = 403;
    res.end(
      JSON.stringify({
        ok: false,
        vipAccess: false,
        error: 'VIP access is disabled in Cash Cow Free Edition. Only free tips are served.',
      })
    );
    return;
  }

  const dateFilter = url.searchParams.get('date');
  const matches = buildDefaultFreeMatches();
  const filtered = dateFilter ? matches.filter((m) => m.dateId === dateFilter) : matches;

  res.statusCode = 200;
  res.end(
    JSON.stringify({
      ok: true,
      vipAccess: false,
      count: filtered.length,
      matches: filtered,
    })
  );
}
