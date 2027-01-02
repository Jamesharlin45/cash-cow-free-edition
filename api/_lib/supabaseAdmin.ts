export interface SupabaseEnvConfig {
  url: string;
  serviceRoleKey: string;
  anonKey: string;
}

export function getSupabaseEnv(): SupabaseEnvConfig {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ''
  ).trim();

  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  return { url, serviceRoleKey, anonKey };
}

export async function supabaseAdminFetch<T = unknown>(
  pathWithQuery: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    prefer?: string;
    allowAnonFallback?: boolean;
  } = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const { url, serviceRoleKey, anonKey } = getSupabaseEnv();
  const key = serviceRoleKey || (options.allowAnonFallback ? anonKey : '');

  if (!url || !key) {
    return {
      ok: false,
      status: 500,
      error: !url
        ? 'SUPABASE_URL is not configured.'
        : 'SUPABASE_SERVICE_ROLE_KEY is not configured.',
    };
  }

  const headers: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.prefer) {
    headers['Prefer'] = options.prefer;
  }

  const res = await fetch(`${url}/rest/v1/${pathWithQuery.replace(/^\/+/, '')}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const errText = await res.text();
    return { ok: false, status: res.status, error: errText.slice(0, 350) };
  }

  const text = await res.text();
  if (!text) return { ok: true, status: res.status };

  try {
    return { ok: true, status: res.status, data: JSON.parse(text) as T };
  } catch {
    return { ok: true, status: res.status };
  }
}

export interface TgUserRow {
  telegram_id: number;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  language_code?: string | null;
  vip_plan?: 'weekly_150' | 'monthly_500' | null;
  vip_expires_at?: string | null;
}

export function isVipActive(user: TgUserRow | null | undefined): boolean {
  if (!user?.vip_expires_at) return false;
  const expiresMs = Date.parse(user.vip_expires_at);
  return !Number.isNaN(expiresMs) && expiresMs > Date.now();
}
