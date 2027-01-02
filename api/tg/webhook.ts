import { getStarPlanById } from '../_lib/plans.js';
import { supabaseAdminFetch, type TgUserRow } from '../_lib/supabaseAdmin.js';
import { callTelegramBotApi } from '../_lib/telegram.js';

interface StarOrderRow {
  id: string;
  telegram_id: number;
  plan_id: 'weekly_150' | 'monthly_500';
  stars_amount: number;
  duration_days: number;
  currency: string;
  status: string;
  telegram_payment_charge_id?: string | null;
}

interface TelegramUpdate {
  update_id: number;
  pre_checkout_query?: {
    id: string;
    from: { id: number; username?: string; first_name?: string };
    currency: string;
    total_amount: number;
    invoice_payload: string;
  };
  message?: {
    chat: { id: number };
    from?: { id: number; username?: string; first_name?: string };
    text?: string;
    successful_payment?: {
      currency: string;
      total_amount: number;
      invoice_payload: string;
      telegram_payment_charge_id: string;
      provider_payment_charge_id?: string;
    };
  };
}

export async function POST(request: Request) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const expectedSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();

  if (!botToken) {
    return Response.json({ ok: false, error: 'TELEGRAM_BOT_TOKEN missing.' }, { status: 500 });
  }

  if (expectedSecret) {
    const receivedSecret = (request.headers.get('x-telegram-bot-api-secret-token') || '').trim();
    if (receivedSecret !== expectedSecret) {
      return Response.json({ ok: false, error: 'Invalid webhook secret token.' }, { status: 401 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return Response.json({ ok: false, error: 'Invalid update JSON.' }, { status: 400 });
  }

  // 1. Handle Telegram Stars pre_checkout_query (must answer within 10s)
  if (update.pre_checkout_query) {
    const pcq = update.pre_checkout_query;
    const orderId = (pcq.invoice_payload || '').trim();

    if (pcq.currency !== 'XTR') {
      await callTelegramBotApi(botToken, 'answerPreCheckoutQuery', {
        pre_checkout_query_id: pcq.id,
        ok: false,
        error_message: 'Only Telegram Stars (XTR) payments are supported.',
      });
      return Response.json({ ok: true });
    }

    const orderRes = await supabaseAdminFetch<StarOrderRow[]>(
      `star_orders?id=eq.${encodeURIComponent(orderId)}&select=*&limit=1`
    );
    const order = orderRes.ok && Array.isArray(orderRes.data) ? orderRes.data[0] : null;

    if (!order || order.status !== 'pending' || order.stars_amount !== pcq.total_amount) {
      await callTelegramBotApi(botToken, 'answerPreCheckoutQuery', {
        pre_checkout_query_id: pcq.id,
        ok: false,
        error_message: 'Order expired or invalid. Please reopen VIP Plans and try again.',
      });
      return Response.json({ ok: true });
    }

    await callTelegramBotApi(botToken, 'answerPreCheckoutQuery', {
      pre_checkout_query_id: pcq.id,
      ok: true,
    });
    return Response.json({ ok: true });
  }

  // 2. Handle confirmed Telegram Stars payment (idempotent fulfillment)
  if (update.message?.successful_payment) {
    const sp = update.message.successful_payment;
    const chatId = update.message.chat.id;
    const orderId = (sp.invoice_payload || '').trim();

    if (sp.currency !== 'XTR') {
      return Response.json({ ok: true });
    }

    const orderRes = await supabaseAdminFetch<StarOrderRow[]>(
      `star_orders?id=eq.${encodeURIComponent(orderId)}&select=*&limit=1`
    );
    const order = orderRes.ok && Array.isArray(orderRes.data) ? orderRes.data[0] : null;

    // Idempotency guard: if already marked paid with this charge ID, do not double-extend
    if (!order || order.status === 'paid') {
      return Response.json({ ok: true, idempotent: true });
    }

    const nowIso = new Date().toISOString();
    await supabaseAdminFetch(`star_orders?id=eq.${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      body: {
        status: 'paid',
        telegram_payment_charge_id: sp.telegram_payment_charge_id,
        provider_payment_charge_id: sp.provider_payment_charge_id || null,
        paid_at: nowIso,
      },
    });

    // Compute new VIP expiry (stack on top of active pass if already VIP)
    const userRes = await supabaseAdminFetch<TgUserRow[]>(
      `tg_users?telegram_id=eq.${order.telegram_id}&select=*&limit=1`
    );
    const existing = userRes.ok && Array.isArray(userRes.data) ? userRes.data[0] : null;
    const currentExpiryMs = existing?.vip_expires_at ? Date.parse(existing.vip_expires_at) : 0;
    const baseMs = !Number.isNaN(currentExpiryMs) && currentExpiryMs > Date.now() ? currentExpiryMs : Date.now();
    const newExpiresIso = new Date(baseMs + order.duration_days * 86_400_000).toISOString();

    await supabaseAdminFetch(`tg_users?telegram_id=eq.${order.telegram_id}`, {
      method: 'PATCH',
      body: {
        vip_plan: order.plan_id,
        vip_expires_at: newExpiresIso,
        last_seen_at: nowIso,
      },
    });

    const plan = getStarPlanById(order.plan_id);
    const expiryDateStr = newExpiresIso.slice(0, 10);
    await callTelegramBotApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: `⭐ Payment received (${sp.total_amount} Stars)!\n\nYour Cash Cow ${plan?.title || 'VIP Pass'} is now active until ${expiryDateStr}. Reopen the Mini App to view all unlocked VIP Safe, HT/FT & CS VIP picks.`,
    });

    return Response.json({ ok: true, fulfilled: orderId });
  }

  // 3. Handle /start command with Mini App launch button
  if (update.message?.text?.startsWith('/start')) {
    const chatId = update.message.chat.id;
    const origin = new URL(request.url).origin;
    const miniAppUrl = (process.env.TELEGRAM_MINI_APP_URL || origin).trim();

    await callTelegramBotApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: '🐂 Welcome to Cash Cow VIP!\n\nTap the button below to open daily Free Tips, Finished Results, and VIP Rooms (Weekly 150 ⭐ / Monthly 500 ⭐).',
      reply_markup: {
        inline_keyboard: [[{ text: '🚀 Open Cash Cow VIP', web_app: { url: miniAppUrl } }]],
      },
    });
  }

  return Response.json({ ok: true });
}
