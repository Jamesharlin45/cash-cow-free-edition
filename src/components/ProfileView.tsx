import { useMemo, useState } from 'react';
import { Bell, Bookmark, Check, Edit3, Globe, MapPin, Unlock, X } from 'lucide-react';
import { BUILTIN_COUNTRIES, MASCOT_ICONS } from '../data/locations';
import type { MatchTip, NotificationPrefs, UserProfile } from '../types';
import { MatchCard } from './MatchCard';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
  prefs: NotificationPrefs;
  onUpdatePrefs: (next: NotificationPrefs) => void;
  matches: MatchTip[];
  followedIds: string[];
  onToggleFollow: (id: string) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export function ProfileView({
  profile,
  onUpdateProfile,
  prefs,
  onUpdatePrefs,
  matches,
  followedIds,
  onToggleFollow,
  onNotify,
}: ProfileViewProps) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.username);
  const [editingLoc, setEditingLoc] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(profile.country);
  const [selectedCity, setSelectedCity] = useState(profile.city);

  const countryEntry = useMemo(
    () => BUILTIN_COUNTRIES.find((c) => c.country === selectedCountry) ?? BUILTIN_COUNTRIES[0],
    [selectedCountry]
  );

  const savedMatches = useMemo(
    () => matches.filter((m) => followedIds.includes(m.id)),
    [matches, followedIds]
  );

  const handleSaveName = () => {
    const clean = draftName.trim();
    if (!clean) return;
    onUpdateProfile({ ...profile, username: clean });
    setEditingName(false);
    onNotify('Display name updated.', 'success');
  };

  const handleSaveLocation = () => {
    onUpdateProfile({ ...profile, country: selectedCountry, city: selectedCity });
    setEditingLoc(false);
    onNotify(`Location set to ${selectedCity}, ${selectedCountry}.`, 'success');
  };

  const togglePref = (key: keyof NotificationPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    onUpdatePrefs(next);
    onNotify('Notification preferences saved.', 'info');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <section className="profile-card">
        <div className="profile-hero">
          <div className="profile-avatar-lg" aria-hidden="true">
            {profile.mascot}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <span className="dropdown-label">Member Profile</span>
            {editingName ? (
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginTop: 4 }}>
                <input
                  id="profile-name-input"
                  className="form-input"
                  value={draftName}
                  maxLength={32}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                  autoFocus
                />
                <button
                  id="profile-name-save"
                  type="button"
                  className="icon-action-btn"
                  onClick={handleSaveName}
                  title="Save name"
                >
                  <Check size={15} color="#34d399" />
                </button>
                <button
                  type="button"
                  className="icon-action-btn"
                  onClick={() => {
                    setDraftName(profile.username);
                    setEditingName(false);
                  }}
                  title="Cancel"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#fff' }}>
                  {profile.username}
                </h2>
                <button
                  id="profile-edit-name-btn"
                  type="button"
                  onClick={() => setEditingName(true)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    padding: 4,
                    display: 'inline-flex',
                  }}
                  title="Edit display name"
                >
                  <Edit3 size={13} />
                </button>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.45rem' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.66rem',
                  fontFamily: 'var(--font-mono)',
                  color: '#cbd5e1',
                  background: '#080c17',
                  border: '1px solid var(--border-subtle)',
                  padding: '0.22rem 0.55rem',
                  borderRadius: '999px',
                }}
              >
                <MapPin size={11} color="#f5c400" />
                <span>
                  {profile.city}, {profile.country}
                </span>
              </span>

              <button
                id="profile-change-location-btn"
                type="button"
                className="filter-chip active"
                style={{ padding: '0.2rem 0.55rem', fontSize: '0.62rem' }}
                onClick={() => setEditingLoc((v) => !v)}
              >
                {editingLoc ? 'Close' : 'Change Location'}
              </button>
            </div>
          </div>
        </div>

        {editingLoc && (
          <div
            style={{
              background: '#080c17',
              border: '1px solid var(--gold-border)',
              borderRadius: '14px',
              padding: '0.8rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 800, color: '#fff' }}>
              <Globe size={14} color="#f5c400" />
              <span>Select Country &amp; City</span>
            </div>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="country-select">
                  Country
                </label>
                <select
                  id="country-select"
                  className="form-input"
                  value={selectedCountry}
                  onChange={(e) => {
                    const nextC = e.target.value;
                    setSelectedCountry(nextC);
                    const found = BUILTIN_COUNTRIES.find((c) => c.country === nextC);
                    setSelectedCity(found?.cities[0] ?? '');
                  }}
                >
                  {BUILTIN_COUNTRIES.map((c) => (
                    <option key={c.country} value={c.country}>
                      {c.country}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="city-select">
                  City
                </label>
                <select
                  id="city-select"
                  className="form-input"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                >
                  {countryEntry.cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              id="confirm-location-btn"
              type="button"
              className="primary-gold-btn"
              onClick={handleSaveLocation}
            >
              Confirm Location
            </button>
          </div>
        )}

        <div>
          <span className="form-label" style={{ display: 'block', marginBottom: '0.45rem' }}>
            Choose Mascot Icon
          </span>
          <div className="mascot-grid">
            {MASCOT_ICONS.map((icon) => (
              <button
                key={icon}
                type="button"
                className={`mascot-btn ${profile.mascot === icon ? 'active' : ''}`}
                onClick={() => {
                  onUpdateProfile({ ...profile, mascot: icon });
                  onNotify('Mascot icon updated.', 'success');
                }}
                aria-label={`Select mascot ${icon}`}
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#080c17',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '0.65rem 0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Unlock size={15} color="#34d399" />
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#fff' }}>Open VIP Access</div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                Closed tiers removed • All server tips unlocked
              </div>
            </div>
          </div>
          <span className="unlocked-pill">Open</span>
        </div>
      </section>

      <section className="profile-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <Bell size={15} color="#f5c400" />
          <h3 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Notification Preferences
          </h3>
        </div>

        <div>
          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f1f5f9' }}>Daily Free Tips Alerts</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                Notify when new daily free picks are published
              </div>
            </div>
            <button
              id="pref-daily-free"
              type="button"
              role="switch"
              aria-checked={prefs.dailyFreeTips}
              className={`toggle-switch ${prefs.dailyFreeTips ? 'on' : ''}`}
              onClick={() => togglePref('dailyFreeTips')}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f1f5f9' }}>VIP Tips Alerts</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                Notify when new Safe, HT/FT, or CS VIP picks load
              </div>
            </div>
            <button
              id="pref-vip-alerts"
              type="button"
              role="switch"
              aria-checked={prefs.vipTipsAlerts}
              className={`toggle-switch ${prefs.vipTipsAlerts ? 'on' : ''}`}
              onClick={() => togglePref('vipTipsAlerts')}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f1f5f9' }}>Match Outcome Updates</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                Alerts when tracked matches settle as Win or Lose
              </div>
            </div>
            <button
              id="pref-outcomes"
              type="button"
              role="switch"
              aria-checked={prefs.matchOutcomes}
              className={`toggle-switch ${prefs.matchOutcomes ? 'on' : ''}`}
              onClick={() => togglePref('matchOutcomes')}
            >
              <span className="toggle-knob" />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#f1f5f9' }}>Weekly Performance Report</div>
              <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                Summary of prediction hit rate and streaks
              </div>
            </div>
            <button
              id="pref-weekly"
              type="button"
              role="switch"
              aria-checked={prefs.weeklyReport}
              className={`toggle-switch ${prefs.weeklyReport ? 'on' : ''}`}
              onClick={() => togglePref('weeklyReport')}
            >
              <span className="toggle-knob" />
            </button>
          </div>
        </div>
      </section>

      <section className="profile-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Bookmark size={15} color="#f5c400" />
            <h3 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Saved Picks
            </h3>
          </div>
          <span className="section-count">{savedMatches.length} Saved</span>
        </div>

        {savedMatches.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center', padding: '1rem 0' }}>
            Tap the bookmark icon on any Free or VIP card to track it here.
          </p>
        ) : (
          <div className="matches-list">
            {savedMatches.map((m) => (
              <MatchCard
                key={m.id}
                match={m}
                isFollowed
                onToggleFollow={onToggleFollow}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
