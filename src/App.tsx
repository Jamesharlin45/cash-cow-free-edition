import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Clock, Database, Radio, RefreshCw, Search, ShieldCheck, Sparkles, Target } from 'lucide-react';
import type {
  MatchTip,
  NotificationPrefs,
  RealtimeState,
  TabId,
  ToastMessage,
  UserProfile,
  VercelEnvStatus,
  VipCategory,
} from './types';
import { buildDateStrip, getEatDateId } from './utils/dates';
import {
  clearLocalTipEdits,
  loadCustomMatches,
  loadFollowedIds,
  loadHiddenIds,
  loadNotificationPrefs,
  loadProfile,
  loadStatusOverrides,
  mergeServerAndLocalMatches,
  saveCustomMatches,
  saveFollowedIds,
  saveHiddenIds,
  saveNotificationPrefs,
  saveProfile,
  saveStatusOverrides,
} from './utils/storage';
import {
  fetchMatchesFromSupabase,
  resolveSupabaseRuntime,
  subscribeMatchesRealtime,
} from './lib/supabase';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { DateStrip } from './components/DateStrip';
import { MatchCard } from './components/MatchCard';
import { EmptyAnalyzer } from './components/EmptyAnalyzer';
import { ResultsView } from './components/ResultsView';
import { ProfileView } from './components/ProfileView';
import { TipManagerModal } from './components/TipManagerModal';
import { Toast } from './components/Toast';

const MARKET_FILTERS: Array<'All' | MatchTip['market']> = [
  'All',
  '1X2',
  'Goals',
  'BTTS',
  'Double Chance',
  'Corners',
];

const STATUS_CYCLE: MatchTip['status'][] = ['pending', 'live', 'win', 'lose'];

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('free');
  const [vipRoom, setVipRoom] = useState<'all' | VipCategory>('all');
  const [selectedDateId, setSelectedDateId] = useState<string>(() => getEatDateId(0));
  const [dbMatches, setDbMatches] = useState<MatchTip[]>([]);
  const [matches, setMatches] = useState<MatchTip[]>(() => mergeServerAndLocalMatches([]));
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRunningProviderSync, setIsRunningProviderSync] = useState(false);
  const [realtimeState, setRealtimeState] = useState<RealtimeState>('connecting');
  const [envStatus, setEnvStatus] = useState<VercelEnvStatus | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [followedIds, setFollowedIds] = useState<string[]>(() => loadFollowedIds());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [searchQuery, setSearchQuery] = useState('');
  const [marketFilter, setMarketFilter] = useState<'All' | MatchTip['market']>('All');
  const [managerOpen, setManagerOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const supabaseRef = useRef<SupabaseClient | null>(null);
  const dbMatchesRef = useRef<MatchTip[]>([]);
  dbMatchesRef.current = dbMatches;

  const dates = useMemo(() => buildDateStrip(4, 3), []);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    setToast({ id: String(Date.now()), message, type });
  }, []);

  const applyDatabaseMatches = useCallback((rows: MatchTip[]) => {
    setDbMatches(rows);
    setMatches(mergeServerAndLocalMatches(rows));
  }, []);

  // Connect directly to user's Supabase instance (via Vercel env vars) + Realtime subscription
  useEffect(() => {
    let cancelled = false;
    let cleanupRealtime: (() => void) | null = null;

    (async () => {
      try {
        const { client, envStatus: status } = await resolveSupabaseRuntime();
        if (cancelled) return;
        setEnvStatus(status);

        if (!client) {
          setRealtimeState('unconfigured');
          setMatches(mergeServerAndLocalMatches([]));
          return;
        }

        supabaseRef.current = client;

        try {
          const rows = await fetchMatchesFromSupabase(client);
          if (cancelled) return;
          setDbError(null);
          applyDatabaseMatches(rows);
          setRealtimeState('connected');
        } catch (err) {
          if (cancelled) return;
          setDbError(err instanceof Error ? err.message : 'Supabase query error');
          setRealtimeState('error');
        }

        cleanupRealtime = subscribeMatchesRealtime(client, {
          onUpsert: (incoming) => {
            if (cancelled) return;
            const prev = dbMatchesRef.current;
            const next = [incoming, ...prev.filter((m) => m.id !== incoming.id)];
            applyDatabaseMatches(next);
          },
          onDelete: (deletedId) => {
            if (cancelled) return;
            const next = dbMatchesRef.current.filter((m) => m.id !== deletedId);
            applyDatabaseMatches(next);
          },
          onStatus: (subStatus) => {
            if (cancelled) return;
            if (subStatus === 'SUBSCRIBED') {
              setRealtimeState('realtime');
            }
          },
        });
      } catch {
        if (!cancelled) {
          setRealtimeState('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (cleanupRealtime) cleanupRealtime();
    };
  }, [applyDatabaseMatches]);

  const handleRefreshDatabase = useCallback(async () => {
    setIsSyncing(true);
    try {
      const client = supabaseRef.current;
      if (client) {
        const rows = await fetchMatchesFromSupabase(client);
        setDbError(null);
        applyDatabaseMatches(rows);
        notify(
          rows.length > 0
            ? `Refreshed ${rows.length} live matches from your Supabase database.`
            : 'Connected to Supabase (matches table is empty — click Sync API to populate).',
          'success'
        );
      } else {
        const { client: retryClient, envStatus: latestEnv } = await resolveSupabaseRuntime();
        setEnvStatus(latestEnv);
        if (retryClient) {
          supabaseRef.current = retryClient;
          const rows = await fetchMatchesFromSupabase(retryClient);
          applyDatabaseMatches(rows);
          setRealtimeState('connected');
          notify(`Connected to Supabase (${rows.length} matches).`, 'success');
        } else {
          notify('Add SUPABASE_URL & SUPABASE_ANON_KEY in Vercel to query your database.', 'info');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to refresh from Supabase';
      setDbError(msg);
      notify(msg, 'warning');
    } finally {
      setIsSyncing(false);
    }
  }, [applyDatabaseMatches, notify]);

  const handleTriggerSyncWorker = useCallback(async () => {
    setIsRunningProviderSync(true);
    try {
      const res = await fetch('/api/sync-matches', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        upsertedCount?: number;
        provider?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        notify(data.error || `Sync failed (HTTP ${res.status})`, 'warning');
        return;
      }
      notify(
        `Synced ${data.upsertedCount ?? 0} fixtures from ${data.provider || 'provider'} into Supabase.`,
        'success'
      );
      if (supabaseRef.current) {
        const rows = await fetchMatchesFromSupabase(supabaseRef.current);
        applyDatabaseMatches(rows);
      }
    } catch {
      notify('Could not reach /api/sync-matches endpoint.', 'warning');
    } finally {
      setIsRunningProviderSync(false);
    }
  }, [applyDatabaseMatches, notify]);

  const matchCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    for (const m of matches) {
      if (m.type !== targetType) continue;
      counts[m.dateId] = (counts[m.dateId] || 0) + 1;
    }
    return counts;
  }, [matches, activeTab]);

  const vipRoomCounts = useMemo(() => {
    const dayVip = matches.filter((m) => m.type === 'vip' && m.dateId === selectedDateId);
    return {
      all: dayVip.length,
      safe: dayVip.filter((m) => (m.vipCategory ?? 'safe') === 'safe').length,
      ht_ft: dayVip.filter((m) => m.vipCategory === 'ht_ft').length,
      cs: dayVip.filter((m) => m.vipCategory === 'cs').length,
    };
  }, [matches, selectedDateId]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    return matches
      .filter((m) => m.type === targetType && m.dateId === selectedDateId)
      .filter((m) => {
        if (targetType === 'vip') {
          return vipRoom === 'all' ? true : (m.vipCategory ?? 'safe') === vipRoom;
        }
        return marketFilter === 'All' ? true : m.market === marketFilter;
      })
      .filter((m) => {
        if (!q) return true;
        return (
          m.homeTeam.toLowerCase().includes(q) ||
          m.awayTeam.toLowerCase().includes(q) ||
          m.league.toLowerCase().includes(q) ||
          m.prediction.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [matches, activeTab, selectedDateId, vipRoom, marketFilter, searchQuery]);

  const stats = useMemo(() => {
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    const scoped = matches.filter((m) => m.type === targetType);
    const settled = scoped.filter((m) => m.status === 'win' || m.status === 'lose');
    const wins = settled.filter((m) => m.status === 'win').length;
    const liveCount = scoped.filter((m) => m.status === 'live').length;
    const hitRate = settled.length > 0 ? Math.round((wins / settled.length) * 100) : 0;
    return { total: scoped.length, liveCount, hitRate };
  }, [matches, activeTab]);

  const handleToggleFollow = useCallback(
    (id: string) => {
      setFollowedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        saveFollowedIds(next);
        notify(exists ? 'Removed from Saved Picks.' : 'Saved to your Picks.', 'success');
        return next;
      });
    },
    [notify]
  );

  const handleAddMatch = useCallback(
    (match: MatchTip) => {
      const nextCustom = [{ ...match, locked: false as const }, ...loadCustomMatches()];
      saveCustomMatches(nextCustom);
      setMatches(mergeServerAndLocalMatches(dbMatches));
      setSelectedDateId(match.dateId);
      setActiveTab(match.type);
      notify(`Published unlocked ${match.type.toUpperCase()} tip: ${match.homeTeam} vs ${match.awayTeam}`, 'success');
    },
    [dbMatches, notify]
  );

  const handleCycleStatus = useCallback(
    (id: string) => {
      const current = matches.find((m) => m.id === id);
      if (!current) return;
      const idx = STATUS_CYCLE.indexOf(current.status);
      const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
      const overrides = loadStatusOverrides();
      overrides[id] = nextStatus;
      saveStatusOverrides(overrides);
      setMatches(mergeServerAndLocalMatches(dbMatches));
      notify(`Status updated to ${nextStatus.toUpperCase()}.`, 'info');
    },
    [matches, dbMatches, notify]
  );

  const handleDeleteMatch = useCallback(
    (id: string) => {
      const custom = loadCustomMatches().filter((m) => m.id !== id);
      saveCustomMatches(custom);
      const hidden = Array.from(new Set([...loadHiddenIds(), id]));
      saveHiddenIds(hidden);
      setMatches(mergeServerAndLocalMatches(dbMatches));
      notify('Tip removed.', 'info');
    },
    [dbMatches, notify]
  );

  const handleResetDefaults = useCallback(() => {
    clearLocalTipEdits();
    void handleRefreshDatabase();
  }, [handleRefreshDatabase]);

  const handleUpdateProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const handleUpdatePrefs = useCallback((next: NotificationPrefs) => {
    setPrefs(next);
    saveNotificationPrefs(next);
  }, []);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  const canRunSyncWorker = Boolean(
    envStatus?.SUPABASE_URL && envStatus?.SUPABASE_SERVICE_ROLE_KEY && envStatus?.FOOTBALL_API_KEY
  );

  return (
    <div className="app-backdrop">
      <div className="app-shell">
        <Toast toast={toast} onDismiss={() => setToast(null)} />

        <Header
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          profile={profile}
          followedCount={followedIds.length}
          isSyncing={isSyncing}
          onRefreshServer={() => void handleRefreshDatabase()}
          onOpenManager={() => setManagerOpen(true)}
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
              <div className="server-sync-bar" id="supabase-status-bar">
                <span className="server-sync-left">
                  {realtimeState === 'realtime' ? (
                    <Radio size={12} color="#34d399" />
                  ) : (
                    <Database size={12} color={realtimeState === 'connected' ? '#34d399' : '#f5c400'} />
                  )}
                  <span>
                    {realtimeState === 'realtime'
                      ? `Supabase Realtime Live (${dbMatches.length})`
                      : realtimeState === 'connected'
                        ? `Supabase Connected (${dbMatches.length})`
                        : realtimeState === 'connecting'
                          ? 'Connecting to Supabase...'
                          : realtimeState === 'error'
                            ? dbError || 'Supabase query error'
                            : 'Awaiting SUPABASE_URL / ANON_KEY'}
                  </span>
                </span>

                {canRunSyncWorker ? (
                  <button
                    id="sync-provider-btn"
                    type="button"
                    className="sync-mini-btn"
                    disabled={isRunningProviderSync}
                    onClick={() => void handleTriggerSyncWorker()}
                  >
                    <RefreshCw size={10} className={isRunningProviderSync ? 'spin-icon' : ''} />
                    <span>{isRunningProviderSync ? 'Syncing...' : 'Sync API'}</span>
                  </button>
                ) : (
                  <span className="unlocked-pill">No Subscriptions</span>
                )}
              </div>

              {activeTab === 'vip' && (
                <div className="vip-rooms-wrap" id="vip-rooms-container">
                  <div className="vip-rooms-grid" role="tablist" aria-label="VIP Rooms">
                    <button
                      id="vip-room-all"
                      type="button"
                      className={`vip-room-btn ${vipRoom === 'all' ? 'active-all' : ''}`}
                      onClick={() => setVipRoom('all')}
                    >
                      <Sparkles size={13} />
                      <span>All</span>
                      <span className="room-count">{vipRoomCounts.all}</span>
                    </button>

                    <button
                      id="vip-room-safe"
                      type="button"
                      className={`vip-room-btn ${vipRoom === 'safe' ? 'active-safe' : ''}`}
                      onClick={() => setVipRoom('safe')}
                    >
                      <ShieldCheck size={13} />
                      <span>Safe</span>
                      <span className="room-count">{vipRoomCounts.safe}</span>
                    </button>

                    <button
                      id="vip-room-htft"
                      type="button"
                      className={`vip-room-btn ${vipRoom === 'ht_ft' ? 'active-htft' : ''}`}
                      onClick={() => setVipRoom('ht_ft')}
                    >
                      <Clock size={13} />
                      <span>HT/FT</span>
                      <span className="room-count">{vipRoomCounts.ht_ft}</span>
                    </button>

                    <button
                      id="vip-room-cs"
                      type="button"
                      className={`vip-room-btn ${vipRoom === 'cs' ? 'active-cs' : ''}`}
                      onClick={() => setVipRoom('cs')}
                    >
                      <Target size={13} />
                      <span>CS</span>
                      <span className="room-count">{vipRoomCounts.cs}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="kpi-strip" aria-label="Tips overview">
                <div className="kpi-box">
                  <span className="kpi-label">{activeTab === 'vip' ? 'VIP Hit Rate' : 'Free Hit Rate'}</span>
                  <span className="kpi-value green">{stats.hitRate}%</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Live Now</span>
                  <span className="kpi-value gold">{stats.liveCount}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">VIP Status</span>
                  <span className="kpi-value green">OPEN</span>
                </div>
              </div>

              <div className="filter-bar">
                <div className="search-input-wrap">
                  <Search size={15} className="search-icon" />
                  <input
                    id="tips-search-input"
                    type="search"
                    className="search-input"
                    placeholder="Search team, league, or prediction..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {activeTab === 'free' && (
                  <div className="chip-row scrollbar-none" role="group" aria-label="Market filter">
                    {MARKET_FILTERS.map((mf) => (
                      <button
                        key={mf}
                        type="button"
                        className={`filter-chip ${marketFilter === mf ? 'active' : ''}`}
                        onClick={() => setMarketFilter(mf)}
                      >
                        {mf}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="section-head">
                <h2 className="section-title">
                  {activeTab === 'vip'
                    ? vipRoom === 'all'
                      ? 'All VIP Predictions (Unlocked)'
                      : vipRoom === 'safe'
                        ? 'VIP Safe Bankers'
                        : vipRoom === 'ht_ft'
                          ? 'HT / FT Special Picks'
                          : 'Correct Score (CS) Tips'
                    : 'Standard Free Tips'}
                </h2>
                <span className="section-count">{filteredMatches.length} Matches</span>
              </div>

              {filteredMatches.length > 0 ? (
                <div className="matches-list">
                  {filteredMatches.map((match) => (
                    <MatchCard
                      key={match.id}
                      match={match}
                      isFollowed={followedIds.includes(match.id)}
                      onToggleFollow={handleToggleFollow}
                    />
                  ))}
                </div>
              ) : (
                <EmptyAnalyzer
                  title={`No ${activeTab === 'vip' ? 'VIP' : 'Free'} Tips for This Filter`}
                  description="Pick another date above, clear your filter, or sync fixtures from your football data API."
                  onAction={() => {
                    if (searchQuery || marketFilter !== 'All' || vipRoom !== 'all') {
                      setSearchQuery('');
                      setMarketFilter('All');
                      setVipRoom('all');
                    } else if (canRunSyncWorker) {
                      void handleTriggerSyncWorker();
                    } else {
                      setManagerOpen(true);
                    }
                  }}
                  actionLabel={
                    searchQuery || marketFilter !== 'All' || vipRoom !== 'all'
                      ? 'Clear Filters'
                      : canRunSyncWorker
                        ? 'Sync Matches Now'
                        : 'Add Tip'
                  }
                />
              )}
            </>
          )}

          {activeTab === 'results' && (
            <ResultsView
              matches={matches}
              followedIds={followedIds}
              onToggleFollow={handleToggleFollow}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              profile={profile}
              onUpdateProfile={handleUpdateProfile}
              prefs={prefs}
              onUpdatePrefs={handleUpdatePrefs}
              matches={matches}
              followedIds={followedIds}
              onToggleFollow={handleToggleFollow}
              onNotify={notify}
            />
          )}
        </main>

        <footer className="app-footer">
          <p className="footer-title">Cash Cow • Own-Stack Supabase Realtime Edition</p>
          <p className="footer-note">
            Direct queries to your Supabase matches table with live Realtime sync and zero subscription gates.
          </p>
        </footer>

        {managerOpen && (
          <TipManagerModal
            selectedDateId={selectedDateId}
            defaultType={activeTab === 'vip' ? 'vip' : 'free'}
            matches={matches}
            onAddMatch={handleAddMatch}
            onCycleStatus={handleCycleStatus}
            onDeleteMatch={handleDeleteMatch}
            onResetDefaults={handleResetDefaults}
            onClose={() => setManagerOpen(false)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
