import { BarChart3, Crown, Flame, RefreshCw } from 'lucide-react';
import type { RealtimeState, TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  realtimeState: RealtimeState;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  realtimeState,
  isRefreshing,
  onRefresh,
}: HeaderProps) {
  const isLive = realtimeState === 'realtime' || realtimeState === 'connected';

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand-group">
          <button
            id="brand-home-btn"
            type="button"
            className="brand-crest-btn"
            onClick={() => onSelectTab('free')}
            title="Cash Cow"
          >
            <img src="/logo.jpg" alt="Cash Cow Crest" />
          </button>

          <div className="brand-title-wrap">
            <h1 className="brand-title">
              <span>
                Cash Cow <span className="brand-accent">VIP</span>
              </span>
              {isLive && (
                <span className="live-sync-pill" title="Connected to Supabase Realtime">
                  <span className="live-dot" aria-hidden="true" />
                  <span>LIVE</span>
                </span>
              )}
            </h1>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="refresh-db-btn"
            type="button"
            className="icon-action-btn"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh matches from Supabase"
            aria-label="Refresh matches from Supabase"
          >
            <RefreshCw size={16} className={isRefreshing ? 'spin-icon' : ''} />
          </button>
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Primary sections">
        <button
          id="tab-free-tips"
          type="button"
          className={`nav-tab-btn ${activeTab === 'free' ? 'active' : ''}`}
          onClick={() => onSelectTab('free')}
        >
          <Flame size={14} />
          <span>Free Tips</span>
        </button>

        <button
          id="tab-vip-tips"
          type="button"
          className={`nav-tab-btn ${activeTab === 'vip' ? 'active' : ''}`}
          onClick={() => onSelectTab('vip')}
        >
          <Crown size={14} />
          <span>VIP Tips</span>
        </button>

        <button
          id="tab-results"
          type="button"
          className={`nav-tab-btn ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => onSelectTab('results')}
        >
          <BarChart3 size={14} />
          <span>Results</span>
        </button>
      </nav>
    </header>
  );
}
