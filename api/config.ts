function readPublicEnv() {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();

  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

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

  return {
    supabaseUrl,
    supabaseAnonKey,
    configured: Boolean(supabaseUrl && supabaseAnonKey),
    hasSupabaseUrl: Boolean(supabaseUrl),
    hasSupabaseAnonKey: Boolean(supabaseAnonKey),
    hasServiceRoleKey,
    hasFootballApiKey,
    footballApiProvider: provider,
  };
}

export function GET() {
  const cfg = readPublicEnv();
  return Response.json(
    {
      ok: true,
      supabaseUrl: cfg.supabaseUrl || null,
      supabaseAnonKey: cfg.supabaseAnonKey || null,
      configured: cfg.configured,
      envStatus: {
        SUPABASE_URL: cfg.hasSupabaseUrl,
        SUPABASE_ANON_KEY: cfg.hasSupabaseAnonKey,
        SUPABASE_SERVICE_ROLE_KEY: cfg.hasServiceRoleKey,
        FOOTBALL_API_KEY: cfg.hasFootballApiKey,
        FOOTBALL_API_PROVIDER: cfg.footballApiProvider,
      },
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
      },
    }
  );
}
