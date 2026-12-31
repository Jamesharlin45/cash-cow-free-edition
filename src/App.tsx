import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Search, Server, ShieldCheck, Sparkles, Target } from 'lucide-react';
import type {
  MatchTip,
  NotificationPrefs,
  ServerTipsResponse,
  TabId,
  ToastMessage,
  UserProfile,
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
  const [serverMatches, setServerMatches] = useState<MatchTip[]>([]);
  const [matches, setMatches] = useState<MatchTip[]>(() => mergeServerAndLocalMatches([]));
  const [isSyncing, setIsSyncing] = useState(false);
  const [serverStatus, setServerStatus] = useState<'syncing' | 'live' | 'fallback'>('syncing');
  const [followedIds, setFollowedIds] = useState<string[]>(() => loadFollowedIds());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [searchQuery, setSearchQuery] = useState('');
  const [marketFilter, setMarketFilter] = useState<'All' | MatchTip['market']>('All');
  const [managerOpen, setManagerOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const dates = useMemo(() => buildDateStrip(4, 3), []);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    setToast({ id: String(Date.now()), message, type });
  }, []);

  const fetchFromServer = useCallback(
    async (announce = false) => {
      setIsSyncing(true);
      try {
        const res = await fetch('/api/tips', {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          throw new Error('Non-JSON response');
        }
        const payload = (await res.json()) as ServerTipsResponse;
        if (payload && payload.ok && Array.isArray(payload.matches)) {
          const unlocked = payload.matches.map((m) => ({ ...m, locked: false as const }));
          setServerMatches(unlocked);
          setMatches(mergeServerAndLocalMatches(unlocked));
          setServerStatus('live');
          if (announce) {
            notify(`Synced ${unlocked.length} unlocked tips from server.`, 'success');
          }
          return;
        }
        throw new Error('Unexpected payload');
      } catch {
        setServerStatus('fallback');
        setMatches(mergeServerAndLocalMatches([]));
        if (announce) {
          notify('Loaded local tips feed (API offline in static preview).', 'info');
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/tips', {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) throw new Error('Non-JSON response');
        const payload = (await res.json()) as ServerTipsResponse;
        if (!cancelled && payload && payload.ok && Array.isArray(payload.matches)) {
          const unlocked = payload.matches.map((m) => ({ ...m, locked: false as const }));
          setServerMatches(unlocked);
          setMatches(mergeServerAndLocalMatches(unlocked));
          setServerStatus('live');
          return;
        }
        throw new Error('Unexpected payload');
      } catch {
        if (!cancelled) {
          setServerStatus('fallback');
          setMatches(mergeServerAndLocalMatches([]));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Date badge counts match the active feed (Free vs VIP)
  const matchCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    const targetType = activeTab === 'vip' ? 'vip' : 'free';
    for (const m of matches) {
      if (m.type !== targetType) continue;
      counts[m.dateId] = (counts[m.dateId] || 0) + 1;
    }
    return counts;
  }, [matches, activeTab]);

  // VIP room counts for selected date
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
      setMatches(mergeServerAndLocalMatches(serverMatches));
      setSelectedDateId(match.dateId);
      setActiveTab(match.type);
      notify(`Published unlocked ${match.type.toUpperCase()} tip: ${match.homeTeam} vs ${match.awayTeam}`, 'success');
    },
    [serverMatches, notify]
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
      setMatches(mergeServerAndLocalMatches(serverMatches));
      notify(`Status updated to ${nextStatus.toUpperCase()}.`, 'info');
    },
    [matches, serverMatches, notify]
  );

  const handleDeleteMatch = useCallback(
    (id: string) => {
      const custom = loadCustomMatches().filter((m) => m.id !== id);
      saveCustomMatches(custom);
      const hidden = Array.from(new Set([...loadHiddenIds(), id]));
      saveHiddenIds(hidden);
      setMatches(mergeServerAndLocalMatches(serverMatches));
      notify('Tip removed.', 'info');
    },
    [serverMatches, notify]
  );

  const handleResetDefaults = useCallback(() => {
    clearLocalTipEdits();
    void fetchFromServer(true);
  }, [fetchFromServer]);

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
          onRefreshServer={() => void fetchFromServer(true)}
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
              <div className="server-sync-bar">
                <span className="server-sync-left">
                  <Server size={12} color={serverStatus === 'live' ? '#34d399' : '#f5c400'} />
                  <span>
                    {serverStatus === 'live'
                      ? 'Loaded directly from /api/tips'
                      : serverStatus === 'syncing'
                        ? 'Syncing tips from server...'
                        : 'Local tips loaded (API ready on Vercel)'}
                  </span>
                </span>
                <span className="unlocked-pill">No Locked Tiers</span>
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
                  description="Pick another date above, clear your filter, or publish a new tip in Tip Studio."
                  onAction={() => {
                    if (searchQuery || marketFilter !== 'All' || vipRoom !== 'all') {
                      setSearchQuery('');
                      setMarketFilter('All');
                      setVipRoom('all');
                    } else {
                      setManagerOpen(true);
                    }
                  }}
                  actionLabel={
                    searchQuery || marketFilter !== 'All' || vipRoom !== 'all'
                      ? 'Clear Filters'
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
          <p className="footer-title">Cash Cow • Open VIP &amp; Free Tips Edition</p>
          <p className="footer-note">
            Tips load straight from your Vercel /api/tips server with all closed tiers, coin walls, and locks removed.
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
