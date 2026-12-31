import { useState } from 'react';
import { BarChart3, Crown, Flame, PlusCircle, RefreshCw, SlidersHorizontal, User } from 'lucide-react';
import type { TabId, UserProfile } from '../types';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  profile: UserProfile;
  followedCount: number;
  isSyncing: boolean;
  onRefreshServer: () => void;
  onOpenManager: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  profile,
  followedCount,
  isSyncing,
  onRefreshServer,
  onOpenManager,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand-group">
          <button
            id="brand-home-btn"
            type="button"
            className="brand-crest-btn"
            onClick={() => onSelectTab('free')}
            title="Return to Free Tips"
          >
            <img src="/logo.jpg" alt="Cash Cow Crest" />
          </button>

          <div className="brand-title-wrap">
            <h1 className="brand-title">
              <span>
                Cash <span className="brand-accent">Cow</span>
              </span>
              <span className="edition-tag">Open VIP</span>
            </h1>
            <span className="brand-sub">Live Server Picks • All Tiers Unlocked</span>
          </div>
        </div>

        <div className="header-actions">
          <button
            id="refresh-server-btn"
            type="button"
            className="icon-action-btn"
            onClick={onRefreshServer}
            disabled={isSyncing}
            title="Refresh tips from server"
            aria-label="Refresh tips from server"
          >
            <RefreshCw size={16} className={isSyncing ? 'spin-icon' : ''} />
          </button>

          <button
            id="open-tip-manager-btn"
            type="button"
            className="icon-action-btn"
            onClick={onOpenManager}
            title="Manage Tips"
            aria-label="Manage Tips"
          >
            <PlusCircle size={17} />
          </button>

          <button
            id="profile-menu-btn"
            type="button"
            className="avatar-btn"
            onClick={() => setMenuOpen((prev) => !prev)}
            title="Open Account Menu"
            aria-expanded={menuOpen}
            aria-label="Open Account Menu"
          >
            <span aria-hidden="true">{profile.mascot}</span>
            <span className="avatar-status-dot" aria-hidden="true" />
          </button>

          {menuOpen && (
            <>
              <div
                className="dropdown-overlay"
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="profile-dropdown" role="menu">
                <div className="dropdown-top-bar" aria-hidden="true" />
                <div className="dropdown-user">
                  <span className="dropdown-label">Active Member</span>
                  <span className="dropdown-name">{profile.username}</span>
                  <span className="dropdown-email">{profile.email}</span>
                </div>

                <div className="dropdown-meta-row">
                  <span className="dropdown-meta-key">VIP Access</span>
                  <span className="dropdown-meta-val val-free">Unlocked</span>
                </div>

                <div className="dropdown-meta-row">
                  <span className="dropdown-meta-key">Closed Tiers</span>
                  <span className="dropdown-meta-val val-free">Removed</span>
                </div>

                <div className="dropdown-meta-row">
                  <span className="dropdown-meta-key">Saved Picks</span>
                  <span className="dropdown-meta-val val-free">{followedCount} Tips</span>
                </div>

                <div className="dropdown-actions">
                  <button
                    id="dropdown-profile-btn"
                    type="button"
                    className="dropdown-btn dropdown-btn-gold"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectTab('profile');
                    }}
                  >
                    <User size={14} />
                    <span>Profile &amp; Saved Tips</span>
                  </button>

                  <button
                    id="dropdown-manage-btn"
                    type="button"
                    className="dropdown-btn"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenManager();
                    }}
                  >
                    <SlidersHorizontal size={14} />
                    <span>Manage Tips</span>
                  </button>
                </div>
              </div>
            </>
          )}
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
