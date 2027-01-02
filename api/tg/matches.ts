import {
  buildDefaultReachedMatches,
  mapDbRowToRecord,
  prepareMatchesForViewer,
  type DbMatchRow,
  type ServerMatchRecord,
} from '../_lib/matchesCatalog.js';
import { isVipActive, supabaseAdminFetch, type TgUserRow } from '../_lib/supabaseAdmin.js';
import { verifyTelegramInitData } from '../_lib/telegram.js';

export async function GET(request: Request) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const initData = request.headers.get('x-telegram-init-data') || '';

  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified.valid || !verified.user) {
    return Response.json(
      { ok: false, error: verified.error || 'Telegram WebApp authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Check Telegram user's active Stars VIP pass in Supabase
  let vipActive = false;
  let vipExpiresAt: string | null = null;
  let vipPlan: string | null = null;

  const userRes = await supabaseAdminFetch<TgUserRow[]>(
    `tg_users?telegram_id=eq.${verified.user.id}&select=telegram_id,vip_plan,vip_expires_at&limit=1`
  );
  if (userRes.ok && Array.isArray(userRes.data) && userRes.data.length > 0) {
    const u = userRes.data[0];
    vipActive = isVipActive(u);
    vipExpiresAt = vipActive ? u.vip_expires_at || null : null;
    vipPlan = vipActive ? u.vip_plan || null : null;
  }

  // Query matches from Supabase public.matches via service_role (falls back to starter 2-per-section reached dates if DB is empty)
  let rawMatches: ServerMatchRecord[] = [];
  let source: 'supabase' | 'starter' = 'starter';

  const dbRes = await supabaseAdminFetch<DbMatchRow[]>(
    'matches?select=*&order=date.desc,time.asc&limit=400',
    { allowAnonFallback: true }
  );

  if (dbRes.ok && Array.isArray(dbRes.data) && dbRes.data.length > 0) {
    rawMatches = dbRes.data.map(mapDbRowToRecord);
    source = 'supabase';
  } else {
    rawMatches = buildDefaultReachedMatches();
    source = 'starter';
  }

  // Enforce future unreached dates stay empty + redact pending/live VIP tips if unpaid
  const safeMatches = prepareMatchesForViewer(rawMatches, vipActive);

  return Response.json(
    {
      ok: true,
      source,
      vipActive,
      vipPlan,
      vipExpiresAt,
      count: safeMatches.length,
      matches: safeMatches,
      updatedAt: new Date().toISOString(),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
