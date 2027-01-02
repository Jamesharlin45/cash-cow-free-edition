import { VIP_STAR_PLANS } from './_lib/plans.js';
import { getSupabaseEnv } from './_lib/supabaseAdmin.js';

export function GET() {
  const { url, anonKey, serviceRoleKey } = getSupabaseEnv();
  const hasBotToken = Boolean((process.env.TELEGRAM_BOT_TOKEN || '').trim());
  const hasWebhookSecret = Boolean((process.env.TELEGRAM_WEBHOOK_SECRET || '').trim());
  const hasFootballApiKey = Boolean(
    (
      process.env.FOOTBALL_API_KEY ||
      process.env.API_FOOTBALL_KEY ||
      process.env.FOOTBALL_DATA_API_KEY ||
      ''
    ).trim()
  );
  const provider =
    (process.env.FOOTBALL_API_PROVIDER || '').trim().toLowerCase() ||
    (process.env.FOOTBALL_DATA_API_KEY ? 'football-data' : 'api-football');

  return Response.json(
    {
      ok: true,
      service: 'cash-cow-telegram-miniapp-backend',
      normalBrowserView: 'blank',
      plans: VIP_STAR_PLANS.map((p) => ({
        id: p.id,
        title: p.title,
        stars: p.stars,
        currency: p.currency,
        durationDays: p.durationDays,
      })),
      vercelEnvVars: {
        SUPABASE_URL: Boolean(url),
        SUPABASE_ANON_KEY: Boolean(anonKey),
        SUPABASE_SERVICE_ROLE_KEY: Boolean(serviceRoleKey),
        TELEGRAM_BOT_TOKEN: hasBotToken,
        TELEGRAM_WEBHOOK_SECRET: hasWebhookSecret,
        FOOTBALL_API_KEY: hasFootballApiKey,
        FOOTBALL_API_PROVIDER: provider,
      },
      readyForTelegramMiniApp: Boolean(url && serviceRoleKey && hasBotToken),
      readyForDailyFinishedCron: Boolean(url && serviceRoleKey && hasFootballApiKey),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers: { 'Cache-Control': 'no-store' } }
  );
}
