import { callTelegramBotApi } from '../_lib/telegram.js';

export async function POST(request: Request) {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const webhookSecret = (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  const adminSecret = (process.env.CRON_SECRET || webhookSecret).trim();

  if (!botToken || !webhookSecret) {
    return Response.json(
      {
        ok: false,
        error: 'Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in Vercel Environment Variables first.',
      },
      { status: 400 }
    );
  }

  const auth = (request.headers.get('authorization') || '').trim();
  const url = new URL(request.url);
  const querySecret = (url.searchParams.get('secret') || '').trim();
  if (adminSecret && auth !== `Bearer ${adminSecret}` && querySecret !== adminSecret) {
    return Response.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
  }

  const webhookUrl = `${url.origin}/api/tg/webhook`;
  const res = await callTelegramBotApi(botToken, 'setWebhook', {
    url: webhookUrl,
    secret_token: webhookSecret,
    allowed_updates: ['message', 'pre_checkout_query'],
    drop_pending_updates: false,
  });

  return Response.json(
    {
      ok: Boolean(res.ok),
      webhookUrl,
      telegramResponse: res,
    },
    { status: res.ok ? 200 : 502, headers: { 'Cache-Control': 'no-store' } }
  );
}
