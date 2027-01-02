import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import {
  buildDefaultReachedMatches,
  getEatDateId,
  prepareMatchesForViewer,
} from '../api/_lib/matchesCatalog.js';
import { getStarPlanById, VIP_STAR_PLANS } from '../api/_lib/plans.js';
import { verifyTelegramInitData } from '../api/_lib/telegram.js';
import { GET as healthHandler } from '../api/health.js';
import { GET as matchesHandler } from '../api/tg/matches.js';
import { POST as webhookHandler } from '../api/tg/webhook.js';

function buildSignedInitData(botToken: string, userId: number, authDate: number): string {
  const userJson = JSON.stringify({ id: userId, first_name: 'James', username: 'james_test' });
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: 'AAHdF6IQAAAAAN0XohDhrOrc',
    user: userJson,
  });
  const sorted = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');
  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secretKey).update(sorted).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

test('VIP Star Plans have Weekly = 150 XTR and Monthly = 500 XTR', () => {
  assert.equal(VIP_STAR_PLANS.length, 2);
  const weekly = getStarPlanById('weekly_150');
  const monthly = getStarPlanById('monthly_500');
  assert.ok(weekly && monthly);
  assert.equal(weekly.stars, 150);
  assert.equal(weekly.durationDays, 7);
  assert.equal(weekly.currency, 'XTR');
  assert.equal(monthly.stars, 500);
  assert.equal(monthly.durationDays, 30);
  assert.equal(monthly.currency, 'XTR');
});

test('Telegram initData HMAC-SHA256 verification accepts valid and rejects tampered/expired', () => {
  const token = '999999:TEST_BOT_TOKEN_FOR_UNIT_TESTS';
  const nowSec = Math.floor(Date.now() / 1000);
  const validInit = buildSignedInitData(token, 123456789, nowSec);

  const okRes = verifyTelegramInitData(validInit, token);
  assert.equal(okRes.valid, true);
  assert.equal(okRes.user?.id, 123456789);

  const tampered = validInit.replace('123456789', '987654321');
  assert.equal(verifyTelegramInitData(tampered, token).valid, false);

  const expiredInit = buildSignedInitData(token, 123456789, nowSec - 90_000);
  assert.equal(verifyTelegramInitData(expiredInit, token).valid, false);

  assert.equal(verifyTelegramInitData('', token).valid, false);
});

test('Starter matches have 2 per section on every reached date (-4d..Today) and 0 on unreached future dates', () => {
  const today = getEatDateId(0);
  const tomorrow = getEatDateId(1);
  const matches = buildDefaultReachedMatches();

  // Every reached date (-4d..Today) has exactly 2 matches in each of the 4 sections
  for (const offset of [0, -1, -2, -3, -4]) {
    const d = getEatDateId(offset);
    assert.equal(matches.filter((m) => m.dateId === d && m.type === 'free').length, 2, `free on ${d}`);
    assert.equal(
      matches.filter((m) => m.dateId === d && m.type === 'vip' && m.vipCategory === 'safe').length,
      2,
      `vip safe on ${d}`
    );
    assert.equal(
      matches.filter((m) => m.dateId === d && m.type === 'vip' && m.vipCategory === 'ht_ft').length,
      2,
      `vip ht_ft on ${d}`
    );
    assert.equal(
      matches.filter((m) => m.dateId === d && m.type === 'vip' && m.vipCategory === 'cs').length,
      2,
      `vip cs on ${d}`
    );
  }

  // Tomorrow & any future unreached date: strictly 0
  assert.equal(matches.filter((m) => m.dateId >= tomorrow).length, 0);

  // Even if a future match exists in DB, prepareMatchesForViewer strips unreached dates
  const withFuture = [...matches, { ...matches[0], id: 'future-leak', dateId: tomorrow }];
  const filtered = prepareMatchesForViewer(withFuture, true);
  assert.equal(filtered.some((m) => m.dateId > today), false);
});

test('Server-side VIP redaction locks pending/live VIP for unpaid users and reveals for VIP pass holders', () => {
  const base = buildDefaultReachedMatches();
  const unpaidView = prepareMatchesForViewer(base, false);
  const paidView = prepareMatchesForViewer(base, true);

  const unpaidTodayVip = unpaidView.filter((m) => m.type === 'vip' && !m.isFinished);
  assert.equal(unpaidTodayVip.length, 6);
  for (const m of unpaidTodayVip) {
    assert.equal(m.isLocked, true);
    assert.equal(m.homeTeam, 'Protected Fixture');
    assert.equal(m.odds, 0);
  }

  // All past finished VIP matches (4 past days x 6 VIP = 24) remain visible as verified results
  const unpaidFinishedVip = unpaidView.filter((m) => m.type === 'vip' && m.isFinished);
  assert.equal(unpaidFinishedVip.length, 24);
  for (const m of unpaidFinishedVip) {
    assert.equal(m.isLocked, false);
    assert.notEqual(m.homeTeam, 'Protected Fixture');
  }

  // Paid VIP user sees all VIP cards unlocked
  const paidTodayVip = paidView.filter((m) => m.type === 'vip' && !m.isFinished);
  for (const m of paidTodayVip) {
    assert.equal(m.isLocked, false);
    assert.notEqual(m.homeTeam, 'Protected Fixture');
    assert.ok(m.odds > 1);
  }
});

test('Protected Telegram routes reject unauthenticated normal-browser requests with 401', async () => {
  const res = await matchesHandler(new Request('https://cash-cow-free-edition.vercel.app/api/tg/matches'));
  assert.equal(res.status, 401);

  process.env.TELEGRAM_BOT_TOKEN = '123:test';
  process.env.TELEGRAM_WEBHOOK_SECRET = 'super_secret_token';
  const whRes = await webhookHandler(
    new Request('https://cash-cow-free-edition.vercel.app/api/tg/webhook', {
      method: 'POST',
      headers: { 'x-telegram-bot-api-secret-token': 'wrong_secret' },
      body: JSON.stringify({ update_id: 1 }),
    })
  );
  assert.equal(whRes.status, 401);

  const hRes = healthHandler();
  assert.equal(hRes.status, 200);
  const hJson = (await hRes.json()) as { normalBrowserView: string; plans: Array<{ stars: number }> };
  assert.equal(hJson.normalBrowserView, 'blank');
  assert.deepEqual(
    hJson.plans.map((p) => p.stars),
    [150, 500]
  );
});
