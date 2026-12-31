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

  return Response.json(
    {
      ok: true,
      service: 'cash-cow-supabase-reader',
      mode: 'read-only-realtime',
      vipUnlocked: true,
      subscriptionRequired: false,
      vercelEnvVars: {
        SUPABASE_URL: hasSupabaseUrl,
        SUPABASE_ANON_KEY: hasSupabaseAnonKey,
      },
      ready: hasSupabaseUrl && hasSupabaseAnonKey,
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
