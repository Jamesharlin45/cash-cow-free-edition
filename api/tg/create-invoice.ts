import { randomUUID } from 'node:crypto';
import { getStarPlanById } from '../_lib/plans.js';
import { supabaseAdminFetch } from '../_lib/supabaseAdmin.js';
import { callTelegramBotApi, verifyTelegramInitData } from '../_lib/telegram.js';

export async function POST(request: Request) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const initData = request.headers.get('x-telegram-init-data') || '';

  const verified = verifyTelegramInitData(initData, botToken);
  if (!verified.valid || !verified.user) {
    return Response.json(
      { ok: false, error: verified.error || 'Telegram WebApp authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  let planId = '';
  try {
    const body = (await request.json()) as { planId?: string };
    planId = (body?.planId || '').trim();
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const plan = getStarPlanById(planId);
  if (!plan) {
    return Response.json(
      { ok: false, error: 'Invalid planId. Expected "weekly_150" (150 Stars) or "monthly_500" (500 Stars).' },
      { status: 400 }
    );
  }

  const orderId = `xtr_${plan.id}_${randomUUID().replace(/-/g, '').slice(0, 16)}`;

  // Ensure tg_users row exists and insert pending order in public.star_orders
  await supabaseAdminFetch('tg_users?on_conflict=telegram_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      telegram_id: verified.user.id,
      username: verified.user.username || null,
      first_name: verified.user.first_name || null,
      last_seen_at: new Date().toISOString(),
    },
  });

  const orderInsert = await supabaseAdminFetch('star_orders', {
    method: 'POST',
    prefer: 'return=minimal',
    body: {
      id: orderId,
      telegram_id: verified.user.id,
      plan_id: plan.id,
      stars_amount: plan.stars,
      duration_days: plan.durationDays,
      currency: 'XTR',
      status: 'pending',
    },
  });

  if (!orderInsert.ok) {
    return Response.json(
      {
        ok: false,
        error: `Failed to record pending order in Supabase: ${orderInsert.error || 'Check SUPABASE_SERVICE_ROLE_KEY & schema.sql'}`,
      },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Create native Telegram Stars (XTR) invoice link (provider_token omitted per Telegram Stars spec)
  const invoiceRes = await callTelegramBotApi<string>(botToken, 'createInvoiceLink', {
    title: `Cash Cow ${plan.title}`,
    description: plan.description,
    payload: orderId,
    currency: 'XTR',
    prices: [{ label: plan.label, amount: plan.stars }],
  });

  if (!invoiceRes.ok || !invoiceRes.result) {
    await supabaseAdminFetch(`star_orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      body: { status: 'failed' },
    });
    return Response.json(
      {
        ok: false,
        error: invoiceRes.description || 'Telegram createInvoiceLink failed.',
      },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return Response.json(
    {
      ok: true,
      orderId,
      invoiceUrl: invoiceRes.result,
      plan,
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
