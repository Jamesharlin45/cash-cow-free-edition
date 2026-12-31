import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Clock, ShieldCheck, Target } from 'lucide-react';
import type { MatchTip, RealtimeState, TabId, VipCategory } from './types';
import { buildDateStrip, getEatDateId } from './utils/dates';
import {
  fetchMatchesFromSupabase,
  loadCachedDbMatches,
  resolveSupabaseClient,
  saveCachedDbMatches,
  SchemaMissingError,
  subscribeMatchesRealtime,
} from './lib/supabase';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { DateStrip } from './components/DateStrip';
import { MatchCard } from './components/MatchCard';
import { EmptyAnalyzer } from './components/EmptyAnalyzer';
import { ResultsView } from './components/ResultsView';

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
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('free');
  const [vipRoom, setVipRoom] = useState<VipCategory>('safe');
  const [selectedDateId, setSelectedDateId] = useState<string>(() => getEatDateId(0));
  const [matches, setMatches] = useState<MatchTip[]>(() => loadCachedDbMatches());
  const [isLoading, setIsLoading] = useState<boolean>(() => loadCachedDbMatches().length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [realtimeState, setRealtimeState] = useState<RealtimeState>('connecting');

  const supabaseRef = useRef<SupabaseClient | null>(null);
  const matchesRef = useRef<MatchTip[]>(matches);

  const dates = useMemo(() => buildDateStrip(4, 3), []);

  const commitMatches = useCallback((rows: MatchTip[]) => {
    matchesRef.current = rows;
    setMatches(rows);
    saveCachedDbMatches(rows);
  }, []);

  const pullLatest = useCallback(
    async (client: SupabaseClient, silent = false) => {
      if (!silent) setIsRefreshing(true);
      try {
        const rows = await fetchMatchesFromSupabase(client);
        commitMatches(rows);
        setRealtimeState((prev) => (prev === 'realtime' ? 'realtime' : 'connected'));
      } catch (err) {
        if (err instanceof SchemaMissingError) {
          commitMatches([]);
          setRealtimeState('schema_missing');
        } else {
          setRealtimeState('error');
        }
      } finally {
        setIsLoading(false);
        if (!silent) setIsRefreshing(false);
      }
    },
    [commitMatches]
  );

  useEffect(() => {
    let cancelled = false;
    let cleanupRealtime: (() => void) | null = null;
    let pollTimer: number | null = null;

    (async () => {
      const client = await resolveSupabaseClient();
      if (cancelled) return;

      if (!client) {
        setRealtimeState('unconfigured');
        setIsLoading(false);
        return;
      }

      supabaseRef.current = client;
      await pullLatest(client, true);
      if (cancelled) return;

      cleanupRealtime = subscribeMatchesRealtime(client, {
        onUpsert: (incoming) => {
          if (cancelled) return;
          const next = [incoming, ...matchesRef.current.filter((m) => m.id !== incoming.id)];
          commitMatches(next);
        },
        onDelete: (deletedId) => {
          if (cancelled) return;
          const next = matchesRef.current.filter((m) => m.id !== deletedId);
          commitMatches(next);
        },
        onStatus: (status) => {
          if (cancelled) return;
          if (status === 'SUBSCRIBED') {
            setRealtimeState((prev) => (prev === 'schema_missing' ? prev : 'realtime'));
          }
        },
      });

      // Background consistency pull every 60s
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible' && supabaseRef.current) {
          void pullLatest(supabaseRef.current, true);
        }
      }, 60_000);
    })();

    const onFocus = () => {
      if (supabaseRef.current) {
        void pullLatest(supabaseRef.current, true);
      }
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (cleanupRealtime) cleanupRealtime();
    };
  }, [commitMatches, pullLatest]);

  const handleManualRefresh = useCallback(async () => {
    const client = supabaseRef.current ?? (await resolveSupabaseClient());
    if (!client) {
      setRealtimeState('unconfigured');
      return;
    }
    supabaseRef.current = client;
    await pullLatest(client, false);
  }, [pullLatest]);

  // Match counts per date for active feed (Free vs VIP)
  const matchCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    for (const m of matches) {
      if (m.type !== targetType) continue;
      counts[m.dateId] = (counts[m.dateId] || 0) + 1;
    }
    return counts;
  }, [matches, activeTab]);

  // Per-room VIP counts for selected date
  const vipRoomCounts = useMemo(() => {
    const dayVip = matches.filter((m) => m.type === 'vip' && m.dateId === selectedDateId);
    return {
      safe: dayVip.filter((m) => (m.vipCategory ?? 'safe') === 'safe').length,
      ht_ft: dayVip.filter((m) => m.vipCategory === 'ht_ft').length,
      cs: dayVip.filter((m) => m.vipCategory === 'cs').length,
    };
  }, [matches, selectedDateId]);

  const visibleMatches = useMemo(() => {
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    return matches
      .filter((m) => m.type === targetType && m.dateId === selectedDateId)
      .filter((m) => (targetType === 'vip' ? (m.vipCategory ?? 'safe') === vipRoom : true))
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [matches, activeTab, selectedDateId, vipRoom]);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  const roomMeta = VIP_ROOM_SUBTITLES[vipRoom];

  return (
    <div className="app-backdrop">
      <div className="app-shell">
        <Header
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          realtimeState={realtimeState}
          isRefreshing={isRefreshing}
          onRefresh={() => void handleManualRefresh()}
        />

        {(activeTab === 'free' || activeTab === 'vip') && (
          <DateStrip
            dates={dates}
            selectedDateId={selectedDateId}
            onSelectDate={setSelectedDateId}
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
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              ) : realtimeState === 'schema_missing' ? (
                <EmptyAnalyzer
                  title="Database Table Not Initialized"
                  description="Connected to your Supabase project, but public.matches does not exist yet. Run supabase/schema.sql in your Supabase SQL Editor, then add matches via Table Editor."
                  codeHint="supabase/schema.sql → public.matches"
                />
              ) : realtimeState === 'unconfigured' ? (
                <EmptyAnalyzer
                  title="Supabase Not Configured"
                  description="Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel Environment Variables to stream live matches."
                  codeHint="SUPABASE_URL + SUPABASE_ANON_KEY"
                />
              ) : (
                <EmptyAnalyzer />
              )}
            </>
          )}

          {activeTab === 'results' && <ResultsView matches={matches} />}
        </main>

        <footer className="app-footer">
          <p className="footer-title">Cash Cow VIP</p>
          <p className="footer-note">
            Live sports predictions synced directly from Supabase Realtime.
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
