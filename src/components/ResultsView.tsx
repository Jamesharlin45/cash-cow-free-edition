import { useMemo, useState } from 'react';
import { formatFriendlyDate } from '../utils/dates';
import type { MatchTip } from '../types';
import { MatchCard } from './MatchCard';
import { EmptyAnalyzer } from './EmptyAnalyzer';

interface ResultsViewProps {
  matches: MatchTip[];
}

export function ResultsView({ matches }: ResultsViewProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'vip'>('all');

  const settled = useMemo(
    () =>
      matches
        .filter((m) => m.status === 'win' || m.status === 'lose')
        .filter((m) => (tierFilter === 'all' ? true : m.type === tierFilter))
        .sort((a, b) => (b.dateId + b.time).localeCompare(a.dateId + a.time)),
    [matches, tierFilter]
  );

  const wins = settled.filter((m) => m.status === 'win').length;
  const losses = settled.filter((m) => m.status === 'lose').length;
  const winRate = settled.length > 0 ? Math.round((wins / settled.length) * 100) : 0;
  const avgOdds =
    settled.length > 0
      ? (settled.reduce((sum, m) => sum + (m.odds || 0), 0) / settled.length).toFixed(2)
      : '0.00';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="kpi-strip" aria-label="Settled Results Summary">
        <div className="kpi-box">
          <span className="kpi-label">Win Rate</span>
          <span className="kpi-value green">{winRate}%</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Record</span>
          <span className="kpi-value">
            {wins}W - {losses}L
          </span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Avg Odds</span>
          <span className="kpi-value gold">@{avgOdds}</span>
        </div>
      </div>

      <div className="chip-row scrollbar-none" role="group" aria-label="Filter settled results">
        <button
          id="results-tier-all"
          type="button"
          className={`filter-chip ${tierFilter === 'all' ? 'active' : ''}`}
          onClick={() => setTierFilter('all')}
        >
          All Settled
        </button>
        <button
          id="results-tier-free"
          type="button"
          className={`filter-chip ${tierFilter === 'free' ? 'active' : ''}`}
          onClick={() => setTierFilter('free')}
        >
          Free Tips
        </button>
        <button
          id="results-tier-vip"
          type="button"
          className={`filter-chip ${tierFilter === 'vip' ? 'active' : ''}`}
          onClick={() => setTierFilter('vip')}
        >
          VIP Tips
        </button>
      </div>

      <div className="section-head">
        <h2 className="section-title">Settled Results Archive</h2>
        <span className="section-count">{settled.length} Matches</span>
      </div>

      {settled.length === 0 ? (
        <EmptyAnalyzer />
      ) : (
        <div className="matches-list">
          {settled.map((match) => (
            <div key={match.id}>
              <div className="result-date-heading">{formatFriendlyDate(match.dateId)}</div>
              <MatchCard match={match} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
