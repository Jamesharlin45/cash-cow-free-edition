import { useCallback, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { FreeMatch, NotificationPrefs, TabId, ToastMessage, UserProfile } from './types';
import { buildDateStrip, getEatDateId } from './utils/dates';
import {
  loadFollowedIds,
  loadMatches,
  loadNotificationPrefs,
  loadProfile,
  resetMatches,
  saveFollowedIds,
  saveMatches,
  saveNotificationPrefs,
  saveProfile,
} from './utils/storage';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { DateStrip } from './components/DateStrip';
import { MatchCard } from './components/MatchCard';
import { EmptyAnalyzer } from './components/EmptyAnalyzer';
import { ResultsView } from './components/ResultsView';
import { VipDisabledView } from './components/VipDisabledView';
import { ProfileView } from './components/ProfileView';
import { TipManagerModal } from './components/TipManagerModal';
import { Toast } from './components/Toast';

const MARKET_FILTERS: Array<'All' | FreeMatch['market']> = [
  'All',
  '1X2',
  'Goals',
  'BTTS',
  'Double Chance',
  'Corners',
];

const STATUS_CYCLE: FreeMatch['status'][] = ['pending', 'live', 'win', 'lose'];

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('free');
  const [selectedDateId, setSelectedDateId] = useState<string>(() => getEatDateId(0));
  const [matches, setMatches] = useState<FreeMatch[]>(() => loadMatches());
  const [followedIds, setFollowedIds] = useState<string[]>(() => loadFollowedIds());
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadNotificationPrefs());
  const [searchQuery, setSearchQuery] = useState('');
  const [marketFilter, setMarketFilter] = useState<'All' | FreeMatch['market']>('All');
  const [managerOpen, setManagerOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const dates = useMemo(() => buildDateStrip(4, 3), []);

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
    setToast({ id: String(Date.now()), message, type });
  }, []);

  const matchCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of matches) {
      counts[m.dateId] = (counts[m.dateId] || 0) + 1;
    }
    return counts;
  }, [matches]);

  const filteredDayMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches
      .filter((m) => m.dateId === selectedDateId)
      .filter((m) => (marketFilter === 'All' ? true : m.market === marketFilter))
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
  }, [matches, selectedDateId, marketFilter, searchQuery]);

  const stats = useMemo(() => {
    const settled = matches.filter((m) => m.status === 'win' || m.status === 'lose');
    const wins = settled.filter((m) => m.status === 'win').length;
    const liveCount = matches.filter((m) => m.status === 'live').length;
    const hitRate = settled.length > 0 ? Math.round((wins / settled.length) * 100) : 0;
    return { total: matches.length, liveCount, hitRate };
  }, [matches]);

  const handleToggleFollow = useCallback(
    (id: string) => {
      setFollowedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        saveFollowedIds(next);
        notify(exists ? 'Removed from Saved Picks.' : 'Saved to your Free Picks.', 'success');
        return next;
      });
    },
    [notify]
  );

  const handleAddMatch = useCallback(
    (match: FreeMatch) => {
      setMatches((prev) => {
        const next = [{ ...match, type: 'free' as const }, ...prev];
        saveMatches(next);
        return next;
      });
      setSelectedDateId(match.dateId);
      notify(`Published free tip: ${match.homeTeam} vs ${match.awayTeam}`, 'success');
    },
    [notify]
  );

  const handleCycleStatus = useCallback(
    (id: string) => {
      setMatches((prev) => {
        const next = prev.map((m) => {
          if (m.id !== id) return m;
          const idx = STATUS_CYCLE.indexOf(m.status);
          const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
          return { ...m, status: nextStatus };
        });
        saveMatches(next);
        return next;
      });
      notify('Match status updated.', 'info');
    },
    [notify]
  );

  const handleDeleteMatch = useCallback(
    (id: string) => {
      setMatches((prev) => {
        const next = prev.filter((m) => m.id !== id);
        saveMatches(next);
        return next;
      });
      notify('Free tip removed.', 'info');
    },
    [notify]
  );

  const handleResetDefaults = useCallback(() => {
    const fresh = resetMatches();
    setMatches(fresh);
    notify('Restored default curated Free Tips.', 'success');
  }, [notify]);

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
          onOpenManager={() => setManagerOpen(true)}
        />

        {activeTab === 'free' && (
          <DateStrip
            dates={dates}
            selectedDateId={selectedDateId}
            onSelectDate={setSelectedDateId}
            matchCounts={matchCountsByDate}
          />
        )}

        <main className="app-main">
          {activeTab === 'free' && (
            <>
              <div className="kpi-strip" aria-label="Free tips overview">
                <div className="kpi-box">
                  <span className="kpi-label">Free Hit Rate</span>
                  <span className="kpi-value green">{stats.hitRate}%</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">Live Now</span>
                  <span className="kpi-value gold">{stats.liveCount}</span>
                </div>
                <div className="kpi-box">
                  <span className="kpi-label">VIP Access</span>
                  <span className="kpi-value" style={{ color: '#fb7185' }}>
                    OFF
                  </span>
                </div>
              </div>

              <div className="filter-bar">
                <div className="search-input-wrap">
                  <Search size={15} className="search-icon" />
                  <input
                    id="free-search-input"
                    type="search"
                    className="search-input"
                    placeholder="Search team, league, or market..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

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
              </div>

              <div className="section-head">
                <h2 className="section-title">Standard Free Tips</h2>
                <span className="section-count">{filteredDayMatches.length} Matches</span>
              </div>

              {filteredDayMatches.length > 0 ? (
                <div className="matches-list">
                  {filteredDayMatches.map((match) => (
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
                  title="No Free Tips Match Your Filter"
                  description="Try picking another date in the strip above, clearing your search filter, or publishing a local free pick."
                  onAction={() => {
                    if (searchQuery || marketFilter !== 'All') {
                      setSearchQuery('');
                      setMarketFilter('All');
                    } else {
                      setManagerOpen(true);
                    }
                  }}
                  actionLabel={searchQuery || marketFilter !== 'All' ? 'Clear Filters' : 'Add Free Tip'}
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

          {activeTab === 'vip' && (
            <VipDisabledView onGoToFreeTips={() => setActiveTab('free')} />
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
          <p className="footer-title">Cash Cow • Clean Free Edition (VIP Disabled)</p>
          <p className="footer-note">
            Informational football match analysis only. No VIP paywalls, no coin purchases, no off-platform
            payments, and no device restrictions.
          </p>
        </footer>

        {managerOpen && (
          <TipManagerModal
            selectedDateId={selectedDateId}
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
