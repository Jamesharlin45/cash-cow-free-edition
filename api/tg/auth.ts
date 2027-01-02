import { VIP_STAR_PLANS } from '../_lib/plans.js';
import { isVipActive, supabaseAdminFetch, type TgUserRow } from '../_lib/supabaseAdmin.js';
import { verifyTelegramInitData } from '../_lib/telegram.js';

export async function POST(request: Request) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  let initData = request.headers.get('x-telegram-init-data') || '';

  if (!initData) {
    try {
      const body = (await request.json()) as { initData?: string };
      initData = body?.initData || '';
    } catch {
      // ignore invalid JSON
    }
  }

  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified.valid || !verified.user) {
    return Response.json(
      { ok: false, error: verified.error || 'Telegram WebApp authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const tgUser = verified.user;
  let dbUser: TgUserRow | null = null;

  // Upsert user in public.tg_users when Supabase service_role is configured
  const upsertRes = await supabaseAdminFetch<TgUserRow[]>('tg_users?on_conflict=telegram_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=representation',
    body: {
      telegram_id: tgUser.id,
      username: tgUser.username || null,
      first_name: tgUser.first_name || null,
      last_name: tgUser.last_name || null,
      language_code: tgUser.language_code || null,
      last_seen_at: new Date().toISOString(),
    },
  });

  if (upsertRes.ok && Array.isArray(upsertRes.data) && upsertRes.data.length > 0) {
    dbUser = upsertRes.data[0];
  } else {
    const readRes = await supabaseAdminFetch<TgUserRow[]>(
      `tg_users?telegram_id=eq.${tgUser.id}&select=*&limit=1`
    );
    if (readRes.ok && Array.isArray(readRes.data) && readRes.data.length > 0) {
      dbUser = readRes.data[0];
    }
  }

  const vipActive = isVipActive(dbUser);

  return Response.json(
    {
      ok: true,
      user: {
        id: tgUser.id,
        username: tgUser.username || '',
        firstName: tgUser.first_name || 'Telegram Member',
        lastName: tgUser.last_name || '',
      },
      vipActive,
      vipPlan: vipActive ? dbUser?.vip_plan || null : null,
      vipExpiresAt: vipActive ? dbUser?.vip_expires_at || null : null,
      plans: VIP_STAR_PLANS,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
