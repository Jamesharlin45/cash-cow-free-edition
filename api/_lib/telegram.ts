import { createHmac, timingSafeEqual } from 'node:crypto';

export interface VerifiedTelegramUser {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface InitDataVerificationResult {
  valid: boolean;
  user?: VerifiedTelegramUser;
  authDate?: number;
  queryId?: string;
  error?: string;
}

/**
 * Official Telegram Mini App initData HMAC-SHA256 verification.
 * Spec: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86_400
): InitDataVerificationResult {
  const raw = (initData || '').trim();
  const token = (botToken || '').trim();

  if (!raw) return { valid: false, error: 'Missing Telegram initData.' };
  if (!token) return { valid: false, error: 'TELEGRAM_BOT_TOKEN is not configured on server.' };

  const params = new URLSearchParams(raw);
  const receivedHash = params.get('hash');
  if (!receivedHash || !/^[0-9a-f]{64}$/i.test(receivedHash)) {
    return { valid: false, error: 'Invalid or missing initData hash.' };
  }

  const entries: Array<[string, string]> = [];
  params.forEach((value, key) => {
    if (key !== 'hash') entries.push([key, value]);
  });
  entries.sort(([a], [b]) => a.localeCompare(b));
  const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = createHmac('sha256', 'WebAppData').update(token).digest();
  const calculatedHex = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const expectedBuf = Buffer.from(calculatedHex, 'hex');
  const receivedBuf = Buffer.from(receivedHash.toLowerCase(), 'hex');
  if (expectedBuf.length !== receivedBuf.length || !timingSafeEqual(expectedBuf, receivedBuf)) {
    return { valid: false, error: 'Telegram initData signature mismatch.' };
  }

  const authDateRaw = params.get('auth_date');
  const authDate = authDateRaw ? Number.parseInt(authDateRaw, 10) : NaN;
  if (Number.isNaN(authDate)) {
    return { valid: false, error: 'Missing auth_date in initData.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (maxAgeSeconds > 0 && nowSec - authDate > maxAgeSeconds) {
    return { valid: false, error: 'Telegram initData expired. Reopen Mini App.' };
  }

  const userJson = params.get('user');
  if (!userJson) {
    return { valid: false, error: 'Missing user payload in initData.' };
  }

  try {
    const user = JSON.parse(userJson) as VerifiedTelegramUser;
    if (!user || typeof user.id !== 'number') {
      return { valid: false, error: 'Malformed Telegram user payload.' };
    }
    return {
      valid: true,
      user,
      authDate,
      queryId: params.get('query_id') || undefined,
    };
  } catch {
    return { valid: false, error: 'Failed to parse Telegram user JSON.' };
  }
}

export async function callTelegramBotApi<T = unknown>(
  botToken: string,
  method: string,
  body: Record<string, unknown>
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const res = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
  return data;
}
