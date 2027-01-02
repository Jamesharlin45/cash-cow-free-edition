import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, ShieldCheck, Target } from 'lucide-react';
import type { MatchTip, TabId, VipCategory, VipStarPlan } from './types';
import { buildDateStrip, getEatDateId } from './utils/dates';
import {
  buildDevPreviewMatches,
  FALLBACK_STAR_PLANS,
  getTelegramInitData,
  initTelegramChrome,
  isDevPreviewAllowed,
  openTelegramStarsInvoice,
  triggerHaptic,
} from './lib/telegram';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { DateStrip } from './components/DateStrip';
import { MatchCard } from './components/MatchCard';
import { EmptyAnalyzer } from './components/EmptyAnalyzer';
import { ResultsView } from './components/ResultsView';
import { VipPlansView } from './components/VipPlansView';

const VIP_ROOM_SUBTITLES: Record<VipCategory, { icon: string; text: string; tone: string }> = {
  safe: {
    icon: '🛡️',
    text: 'High-Confidence Picks • 2.00+ Odds',
    tone: 'subtitle-safe',
  },
  ht_ft: {
    icon: '⏱️',
    text: 'Half-Time / Full-Time Picks • 15.00+ Odds',
    tone: 'subtitle-htft',
  },
  cs: {
    icon: '🎯',
    text: 'Exact Score Predictions • 30.00+ Odds',
    tone: 'subtitle-cs',
  },
};

export function App() {
  const initData = getTelegramInitData();
  const devPreview = isDevPreviewAllowed();
  const isInsideTelegram = Boolean(initData) || devPreview;

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('free');
  const [vipRoom, setVipRoom] = useState<VipCategory>('safe');
  const [selectedDateId, setSelectedDateId] = useState<string>(() => getEatDateId(0));
  const [matches, setMatches] = useState<MatchTip[]>(() =>
    devPreview ? buildDevPreviewMatches(false) : []
  );
  const [plans, setPlans] = useState<VipStarPlan[]>(FALLBACK_STAR_PLANS);
  const [vipActive, setVipActive] = useState(false);
  const [vipPlan, setVipPlan] = useState<string | null>(null);
  const [vipExpiresAt, setVipExpiresAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => !devPreview && Boolean(initData));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [planStatusMessage, setPlanStatusMessage] = useState<string | null>(null);
  const [authRejected, setAuthRejected] = useState(false);

  const todayId = useMemo(() => getEatDateId(0), []);
  const dates = useMemo(() => buildDateStrip(4, 3), []);

  const loadTelegramData = useCallback(
    async (silent = false) => {
      if (devPreview) {
        setMatches(buildDevPreviewMatches(vipActive));
        setIsLoading(false);
        return;
      }
      if (!initData) return;

      if (!silent) setIsRefreshing(true);
      try {
        const headers = { 'X-Telegram-Init-Data': initData };
        const [authRes, matchesRes] = await Promise.all([
          fetch('/api/tg/auth', { method: 'POST', headers, cache: 'no-store' }),
          fetch('/api/tg/matches', { method: 'GET', headers, cache: 'no-store' }),
        ]);

        if (authRes.status === 401 || matchesRes.status === 401) {
          setAuthRejected(true);
          setMatches([]);
          return;
        }

        if (authRes.ok) {
          const authJson = (await authRes.json()) as {
            ok: boolean;
            vipActive?: boolean;
            vipPlan?: string | null;
            vipExpiresAt?: string | null;
            plans?: VipStarPlan[];
          };
          if (authJson.ok) {
            setVipActive(Boolean(authJson.vipActive));
            setVipPlan(authJson.vipPlan || null);
            setVipExpiresAt(authJson.vipExpiresAt || null);
            if (Array.isArray(authJson.plans) && authJson.plans.length > 0) {
              setPlans(authJson.plans);
            }
          }
        }

        if (matchesRes.ok) {
          const mJson = (await matchesRes.json()) as {
            ok: boolean;
            vipActive?: boolean;
            matches?: MatchTip[];
          };
          if (mJson.ok && Array.isArray(mJson.matches)) {
            setMatches(mJson.matches);
            if (typeof mJson.vipActive === 'boolean') {
              setVipActive(mJson.vipActive);
            }
          }
        }
      } finally {
        setIsLoading(false);
        if (!silent) setIsRefreshing(false);
      }
    },
    [devPreview, initData, vipActive]
  );

  useEffect(() => {
    if (!isInsideTelegram) return;
    initTelegramChrome();
    if (devPreview || !initData) return;

    let cancelled = false;
    (async () => {
      try {
        const headers = { 'X-Telegram-Init-Data': initData };
        const [authRes, matchesRes] = await Promise.all([
          fetch('/api/tg/auth', { method: 'POST', headers, cache: 'no-store' }),
          fetch('/api/tg/matches', { method: 'GET', headers, cache: 'no-store' }),
        ]);
        if (cancelled) return;

        if (authRes.status === 401 || matchesRes.status === 401) {
          setAuthRejected(true);
          setMatches([]);
          return;
        }

        if (authRes.ok) {
          const authJson = (await authRes.json()) as {
            ok: boolean;
            vipActive?: boolean;
            vipPlan?: string | null;
            vipExpiresAt?: string | null;
            plans?: VipStarPlan[];
          };
          if (!cancelled && authJson.ok) {
            setVipActive(Boolean(authJson.vipActive));
            setVipPlan(authJson.vipPlan || null);
            setVipExpiresAt(authJson.vipExpiresAt || null);
            if (Array.isArray(authJson.plans) && authJson.plans.length > 0) {
              setPlans(authJson.plans);
            }
          }
        }

        if (matchesRes.ok) {
          const mJson = (await matchesRes.json()) as {
            ok: boolean;
            vipActive?: boolean;
            matches?: MatchTip[];
          };
          if (!cancelled && mJson.ok && Array.isArray(mJson.matches)) {
            setMatches(mJson.matches);
            if (typeof mJson.vipActive === 'boolean') {
              setVipActive(mJson.vipActive);
            }
          }
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isInsideTelegram, devPreview, initData]);

  const handlePurchasePlan = useCallback(
    async (plan: VipStarPlan) => {
      triggerHaptic('medium');
      setPlanStatusMessage(null);

      if (devPreview) {
        setPayingPlanId(plan.id);
        window.setTimeout(() => {
          setPayingPlanId(null);
          setVipActive(true);
          setVipPlan(plan.id);
          setVipExpiresAt(new Date(Date.now() + plan.durationDays * 86_400_000).toISOString());
          setMatches(buildDevPreviewMatches(true));
          setPlanStatusMessage(
            `Preview: ${plan.title} (${plan.stars} ⭐) activated — all VIP rooms unlocked!`
          );
          setActiveTab('vip');
        }, 350);
        return;
      }

      if (!initData) return;

      setPayingPlanId(plan.id);
      try {
        const res = await fetch('/api/tg/create-invoice', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Telegram-Init-Data': initData,
          },
          body: JSON.stringify({ planId: plan.id }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          invoiceUrl?: string;
          error?: string;
        };

        if (!res.ok || !data.ok || !data.invoiceUrl) {
          triggerHaptic('error');
          setPlanStatusMessage(data.error || 'Could not create Telegram Stars invoice.');
          return;
        }

        const status = await openTelegramStarsInvoice(data.invoiceUrl);
        if (status === 'paid') {
          triggerHaptic('success');
          setPlanStatusMessage(`Payment confirmed (${plan.stars} ⭐)! Unlocking your VIP rooms...`);
          // Brief pause for webhook fulfillment then reload server-verified matches
          window.setTimeout(() => {
            void loadTelegramData(false);
            setActiveTab('vip');
          }, 900);
        } else if (status === 'cancelled') {
          setPlanStatusMessage('Stars payment was cancelled.');
        } else {
          triggerHaptic('error');
          setPlanStatusMessage('Telegram Stars checkout could not complete. Please try again.');
        }
      } catch {
        triggerHaptic('error');
        setPlanStatusMessage('Network error while creating Stars invoice.');
      } finally {
        setPayingPlanId(null);
      }
    },
    [devPreview, initData, loadTelegramData]
  );

  // Match counts per date (future unreached dates > today strictly 0!)
  const matchCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    for (const m of matches) {
      if (m.dateId > todayId) continue;
      if (m.type !== targetType) continue;
      counts[m.dateId] = (counts[m.dateId] || 0) + 1;
    }
    return counts;
  }, [matches, activeTab, todayId]);

  // Per-room VIP counts for selected date (0 if date not reached)
  const vipRoomCounts = useMemo(() => {
    if (selectedDateId > todayId) return { safe: 0, ht_ft: 0, cs: 0 };
    const dayVip = matches.filter((m) => m.type === 'vip' && m.dateId === selectedDateId);
    return {
      safe: dayVip.filter((m) => (m.vipCategory ?? 'safe') === 'safe').length,
      ht_ft: dayVip.filter((m) => m.vipCategory === 'ht_ft').length,
      cs: dayVip.filter((m) => m.vipCategory === 'cs').length,
    };
  }, [matches, selectedDateId, todayId]);

  // Visible matches for selected date/room (strictly empty on future unreached dates!)
  const visibleMatches = useMemo(() => {
    if (selectedDateId > todayId) return [];
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    return matches
      .filter((m) => m.type === targetType && m.dateId === selectedDateId)
      .filter((m) => (targetType === 'vip' ? (m.vipCategory ?? 'safe') === vipRoom : true))
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [matches, activeTab, selectedDateId, vipRoom, todayId]);

  // STRICT NORMAL-BROWSER GATE: Nothing rendered outside Telegram WebApp!
  if (!isInsideTelegram || authRejected) {
    return <div className="blank-backend-gate" aria-hidden="true" />;
  }

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  const roomMeta = VIP_ROOM_SUBTITLES[vipRoom];

  return (
    <div className="app-backdrop">
      <div className="app-shell">
        <Header
          activeTab={activeTab}
          onSelectTab={(tab) => {
            triggerHaptic('light');
            setActiveTab(tab);
          }}
          vipActive={vipActive}
          isRefreshing={isRefreshing}
          onRefresh={() => void loadTelegramData(false)}
        />

        {(activeTab === 'free' || activeTab === 'vip') && (
          <DateStrip
            dates={dates}
            selectedDateId={selectedDateId}
            onSelectDate={(d) => {
              triggerHaptic('light');
              setSelectedDateId(d);
            }}
            matchCounts={matchCountsByDate}
          />
        )}

        <main className="app-main">
          {(activeTab === 'free' || activeTab === 'vip') && (
            <>
              {activeTab === 'vip' && (
                <div className="vip-rooms-underlined" id="vip_rooms_container">
                  <div className="vip-rooms-row" role="tablist" aria-label="VIP Prediction Rooms">
                    <button
                      id="vip_room_safe_btn"
                      type="button"
                      role="tab"
                      aria-selected={vipRoom === 'safe'}
                      className={`vip-tab-item ${vipRoom === 'safe' ? 'is-active-safe' : ''}`}
                      onClick={() => setVipRoom('safe')}
                    >
                      <ShieldCheck size={14} className="vip-tab-icon-safe" />
                      <span>VIP SAFE</span>
                      <span className="vip-tab-count">{vipRoomCounts.safe}</span>
                      {vipRoom === 'safe' && <span className="vip-tab-glow glow-safe" aria-hidden="true" />}
                    </button>

                    <button
                      id="vip_room_htft_btn"
                      type="button"
                      role="tab"
                      aria-selected={vipRoom === 'ht_ft'}
                      className={`vip-tab-item ${vipRoom === 'ht_ft' ? 'is-active-htft' : ''}`}
                      onClick={() => setVipRoom('ht_ft')}
                    >
                      <Clock size={14} className="vip-tab-icon-htft" />
                      <span>HT / FT</span>
                      <span className="vip-tab-count">{vipRoomCounts.ht_ft}</span>
                      {vipRoom === 'ht_ft' && <span className="vip-tab-glow glow-htft" aria-hidden="true" />}
                    </button>

                    <button
                      id="vip_room_cs_btn"
                      type="button"
                      role="tab"
                      aria-selected={vipRoom === 'cs'}
                      className={`vip-tab-item ${vipRoom === 'cs' ? 'is-active-cs' : ''}`}
                      onClick={() => setVipRoom('cs')}
                    >
                      <Target size={14} className="vip-tab-icon-cs" />
                      <span>CS VIP</span>
                      <span className="vip-tab-count">{vipRoomCounts.cs}</span>
                      {vipRoom === 'cs' && <span className="vip-tab-glow glow-cs" aria-hidden="true" />}
                    </button>
                  </div>

                  <div className="vip-room-subtitle">
                    <span>{roomMeta.icon}</span>
                    <span className={roomMeta.tone}>{roomMeta.text}</span>
                  </div>
                </div>
              )}

              <div className="section-head">
                <h2 className="section-title">
                  {activeTab === 'vip'
                    ? vipRoom === 'safe'
                      ? 'VIP Safe Predictions'
                      : vipRoom === 'ht_ft'
                        ? 'HT / FT Premium Picks'
                        : 'CS Correct Score Tips'
                    : 'Standard Free Tips'}
                </h2>
                <span className="section-count">{visibleMatches.length} Matches</span>
              </div>

              {isLoading ? (
                <div className="matches-list" aria-label="Loading matches">
                  {[1, 2].map((n) => (
                    <div key={n} className="skeleton-card">
                      <div className="skeleton-row-top">
                        <div className="skeleton-pill w-16" />
                        <div className="skeleton-pill w-12" />
                      </div>
                      <div className="match-teams-grid">
                        <div className="team-box skeleton-box" />
                        <span className="vs-label" style={{ opacity: 0.35 }}>vs</span>
                        <div className="team-box skeleton-box" />
                      </div>
                      <div className="skeleton-row-bot">
                        <div className="skeleton-pill w-32" />
                        <div className="skeleton-pill w-14" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : visibleMatches.length > 0 ? (
                <div className="matches-list">
                  {visibleMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      onUnlockClick={() => {
                        triggerHaptic('light');
                        setActiveTab('plans');
                      }}
                    />
                  ))}
                </div>
              ) : (
                <EmptyAnalyzer />
              )}
            </>
          )}

          {activeTab === 'results' && <ResultsView matches={matches} />}

          {activeTab === 'plans' && (
            <VipPlansView
              plans={plans}
              vipActive={vipActive}
              vipPlan={vipPlan}
              vipExpiresAt={vipExpiresAt}
              payingPlanId={payingPlanId}
              statusMessage={planStatusMessage}
              onSelectPlan={(plan) => void handlePurchasePlan(plan)}
            />
          )}
        </main>

        <footer className="app-footer">
          <p className="footer-title">Cash Cow VIP • Telegram Mini App</p>
          <p className="footer-note">
            Weekly 150 ⭐ • Monthly 500 ⭐ • Daily finished matches synced automatically.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
