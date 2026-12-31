export function GET() {
  const hasSupabaseUrl = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
  );
  const hasSupabaseAnonKey = Boolean(
    (
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      ''
    ).trim()
  );
  const hasServiceRoleKey = Boolean(
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '').trim()
  );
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
      service: 'cash-cow-supabase-sync',
      vipUnlocked: true,
      subscriptionRequired: false,
      vercelEnvVars: {
        SUPABASE_URL: hasSupabaseUrl,
        SUPABASE_ANON_KEY: hasSupabaseAnonKey,
        SUPABASE_SERVICE_ROLE_KEY: hasServiceRoleKey,
        FOOTBALL_API_KEY: hasFootballApiKey,
        FOOTBALL_API_PROVIDER: provider,
      },
      readyForRealtimeFrontend: hasSupabaseUrl && hasSupabaseAnonKey,
      readyForSyncWorker: hasSupabaseUrl && hasServiceRoleKey && hasFootballApiKey,
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
