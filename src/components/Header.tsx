import { BarChart3, Crown, Flame, RefreshCw, Star } from 'lucide-react';
import type { TabId } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  vipActive: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  vipActive,
  isRefreshing,
  onRefresh,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand-group">
          <button
            id="brand-home-btn"
            type="button"
            className="brand-crest-btn"
            onClick={() => onSelectTab('free')}
            title="Cash Cow VIP"
          >
            <img src="/logo.jpg" alt="Cash Cow Crest" />
          </button>

          <div className="brand-title-wrap">
            <h1 className="brand-title">
              <span>
                Cash Cow <span className="brand-accent">VIP</span>
              </span>
              <button
                id="header-stars-pill"
                type="button"
                className={`stars-status-pill ${vipActive ? 'is-vip' : ''}`}
                onClick={() => onSelectTab('plans')}
              >
                <Star size={10} fill="currentColor" />
                <span>{vipActive ? 'VIP ACTIVE' : 'STARS VIP'}</span>
              </button>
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
            title="Refresh matches"
            aria-label="Refresh matches"
          >
            <RefreshCw size={16} className={isRefreshing ? 'spin-icon' : ''} />
          </button>
        </div>
      </div>

      <nav className="nav-tabs nav-tabs-4" aria-label="Primary sections">
        <button
          id="tab-free-tips"
          type="button"
          className={`nav-tab-btn ${activeTab === 'free' ? 'active' : ''}`}
          onClick={() => onSelectTab('free')}
        >
          <Flame size={13} />
          <span>Free</span>
        </button>

        <button
          id="tab-vip-tips"
          type="button"
          className={`nav-tab-btn ${activeTab === 'vip' ? 'active' : ''}`}
          onClick={() => onSelectTab('vip')}
        >
          <Crown size={13} />
          <span>VIP</span>
        </button>

        <button
          id="tab-results"
          type="button"
          className={`nav-tab-btn ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => onSelectTab('results')}
        >
          <BarChart3 size={13} />
          <span>Finished</span>
        </button>

        <button
          id="tab-plans"
          type="button"
          className={`nav-tab-btn ${activeTab === 'plans' ? 'active' : ''}`}
          onClick={() => onSelectTab('plans')}
        >
          <Star size={13} />
          <span>Plans</span>
        </button>
      </nav>
    </header>
  );
}
