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

  const finished = useMemo(
    () =>
      matches
        .filter((m) => m.isFinished || m.status === 'win' || m.status === 'lose')
        .filter((m) => (tierFilter === 'all' ? true : m.type === tierFilter))
        .sort((a, b) => (b.dateId + b.time).localeCompare(a.dateId + a.time)),
    [matches, tierFilter]
  );

  const wins = finished.filter((m) => m.status === 'win').length;
  const losses = finished.filter((m) => m.status === 'lose').length;
  const winRate = finished.length > 0 ? Math.round((wins / finished.length) * 100) : 0;
  const avgOdds =
    finished.length > 0
      ? (finished.reduce((sum, m) => sum + (m.odds || 0), 0) / finished.length).toFixed(2)
      : '0.00';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="kpi-strip" aria-label="Daily Finished Matches Performance">
        <div className="kpi-box">
          <span className="kpi-label">Win Rate</span>
          <span className="kpi-value green">{winRate}%</span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Finished</span>
          <span className="kpi-value">
            {wins}W - {losses}L
          </span>
        </div>
        <div className="kpi-box">
          <span className="kpi-label">Avg Odds</span>
          <span className="kpi-value gold">@{avgOdds}</span>
        </div>
      </div>

      <div className="chip-row scrollbar-none" role="group" aria-label="Filter finished matches">
        <button
          id="results-tier-all"
          type="button"
          className={`filter-chip ${tierFilter === 'all' ? 'active' : ''}`}
          onClick={() => setTierFilter('all')}
        >
          All Finished
        </button>
        <button
          id="results-tier-free"
          type="button"
          className={`filter-chip ${tierFilter === 'free' ? 'active' : ''}`}
          onClick={() => setTierFilter('free')}
        >
          Free
        </button>
        <button
          id="results-tier-vip"
          type="button"
          className={`filter-chip ${tierFilter === 'vip' ? 'active' : ''}`}
          onClick={() => setTierFilter('vip')}
        >
          VIP
        </button>
      </div>

      <div className="section-head">
        <h2 className="section-title">Daily Finished Matches</h2>
        <span className="section-count">{finished.length} Matches</span>
      </div>

      {finished.length === 0 ? (
        <EmptyAnalyzer />
      ) : (
        <div className="matches-list">
          {finished.map((match) => (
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
