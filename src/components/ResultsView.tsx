import { useMemo, useState } from 'react';
import { formatFriendlyDate } from '../utils/dates';
import type { MatchTip } from '../types';
import { MatchCard } from './MatchCard';
import { EmptyAnalyzer } from './EmptyAnalyzer';

interface ResultsViewProps {
  matches: MatchTip[];
  followedIds: string[];
  onToggleFollow: (id: string) => void;
}

export function ResultsView({ matches, followedIds, onToggleFollow }: ResultsViewProps) {
  const [outcomeFilter, setOutcomeFilter] = useState<'all' | 'win' | 'lose'>('all');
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
      ? (settled.reduce((sum, m) => sum + m.odds, 0) / settled.length).toFixed(2)
      : '0.00';

  const visible =
    outcomeFilter === 'all' ? settled : settled.filter((m) => m.status === outcomeFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="kpi-strip" aria-label="Settled Tips performance">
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

      <div className="chip-row scrollbar-none" role="group" aria-label="Filter by tip type">
        <button
          id="results-tier-all"
          type="button"
          className={`filter-chip ${tierFilter === 'all' ? 'active' : ''}`}
          onClick={() => setTierFilter('all')}
        >
          All Tips
        </button>
        <button
          id="results-tier-free"
          type="button"
          className={`filter-chip ${tierFilter === 'free' ? 'active' : ''}`}
          onClick={() => setTierFilter('free')}
        >
          Free Only
        </button>
        <button
          id="results-tier-vip"
          type="button"
          className={`filter-chip ${tierFilter === 'vip' ? 'active' : ''}`}
          onClick={() => setTierFilter('vip')}
        >
          VIP Only
        </button>
        <button
          id="results-filter-win"
          type="button"
          className={`filter-chip ${outcomeFilter === 'win' ? 'active' : ''}`}
          onClick={() => setOutcomeFilter((prev) => (prev === 'win' ? 'all' : 'win'))}
        >
          Won ({wins})
        </button>
        <button
          id="results-filter-lose"
          type="button"
          className={`filter-chip ${outcomeFilter === 'lose' ? 'active' : ''}`}
          onClick={() => setOutcomeFilter((prev) => (prev === 'lose' ? 'all' : 'lose'))}
        >
          Lost ({losses})
        </button>
      </div>

      <div className="section-head">
        <h2 className="section-title">Settled Results Archive</h2>
        <span className="section-count">{visible.length} Matches</span>
      </div>

      {visible.length === 0 ? (
        <EmptyAnalyzer
          title="No Settled Results Yet"
          description="Matches marked as Win or Lose will appear here automatically with full performance stats."
        />
      ) : (
        <div className="matches-list">
          {visible.map((match) => (
            <div key={match.id}>
              <div
                style={{
                  fontSize: '0.62rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  marginBottom: '0.3rem',
                  paddingLeft: '0.25rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {formatFriendlyDate(match.dateId)}
              </div>
              <MatchCard
                match={match}
                isFollowed={followedIds.includes(match.id)}
                onToggleFollow={onToggleFollow}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
