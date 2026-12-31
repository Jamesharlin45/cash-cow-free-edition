import { useState } from 'react';
import { Bookmark, Check, ChevronDown, ChevronUp, Clock, ShieldCheck, Target, Unlock, X } from 'lucide-react';
import type { MatchTip } from '../types';

interface MatchCardProps {
  match: MatchTip;
  isFollowed: boolean;
  onToggleFollow: (id: string) => void;
}

export function MatchCard({ match, isFollowed, onToggleFollow }: MatchCardProps) {
  const [expanded, setExpanded] = useState(false);

  const isVip = match.type === 'vip';
  const vipCategory = match.vipCategory ?? 'safe';

  return (
    <article
      className={`match-card ${isVip ? 'match-card-vip' : ''}`}
      id={`match-card-${match.id}`}
    >
      <div className="match-top">
        <div className="match-meta-left">
          {isVip ? (
            <span className={`vip-badge vip-badge-${vipCategory}`}>
              {vipCategory === 'safe' && <ShieldCheck size={11} />}
              {vipCategory === 'ht_ft' && <Clock size={11} />}
              {vipCategory === 'cs' && <Target size={11} />}
              <span>
                {vipCategory === 'safe'
                  ? 'VIP Safe'
                  : vipCategory === 'ht_ft'
                    ? 'HT/FT VIP'
                    : 'CS VIP'}
              </span>
            </span>
          ) : (
            <span className="free-pill">⚡ Free Tip</span>
          )}
          <span className="match-league">{match.league}</span>
        </div>

        <div className="match-top-right">
          {isVip && (
            <span className="unlocked-pill" title="Unlocked — no subscription required">
              <Unlock size={10} />
              <span>Open</span>
            </span>
          )}
          <button
            id={`bookmark-${match.id}`}
            type="button"
            className={`bookmark-btn ${isFollowed ? 'saved' : ''}`}
            onClick={() => onToggleFollow(match.id)}
            title={isFollowed ? 'Remove from Saved Picks' : 'Save Pick'}
            aria-label={isFollowed ? 'Remove from Saved Picks' : 'Save Pick'}
            aria-pressed={isFollowed}
          >
            <Bookmark size={13} fill={isFollowed ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="match-teams-grid">
        <div className="team-box">
          {match.homeTeamLogo && (
            <img
              src={match.homeTeamLogo}
              alt=""
              className="team-crest-sm"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}
          <span className="team-name">{match.homeTeam}</span>
        </div>

        {match.score ? (
          <span className="score-pill">{match.score}</span>
        ) : (
          <span className="vs-label">vs</span>
        )}

        <div className="team-box">
          {match.awayTeamLogo && (
            <img
              src={match.awayTeamLogo}
              alt=""
              className="team-crest-sm"
              loading="lazy"
              referrerPolicy="no-referrer"
            />
          )}
          <span className="team-name">{match.awayTeam}</span>
        </div>
      </div>

      <div className="match-bottom">
        <div className="match-pick-row">
          <span className="match-time">{match.time}</span>
          <span className="match-arrow" aria-hidden="true">→</span>
          <span className="match-prediction" title={`${match.prediction} @${match.odds.toFixed(2)}`}>
            {match.prediction}
            <span className="match-odds">@{match.odds.toFixed(2)}</span>
          </span>
        </div>

        {match.status === 'win' && (
          <span className="status-badge status-win">
            <Check size={11} strokeWidth={3.2} />
            <span>Win</span>
          </span>
        )}

        {match.status === 'lose' && (
          <span className="status-badge status-lose">
            <X size={11} strokeWidth={3.2} />
            <span>Lose</span>
          </span>
        )}

        {match.status === 'live' && (
          <span className="status-badge status-live">
            <span className="live-dot" aria-hidden="true" />
            <span>Live</span>
          </span>
        )}

        {match.status === 'pending' && (
          <span className="status-badge status-pending">Pending</span>
        )}
      </div>

      <button
        id={`insight-toggle-${match.id}`}
        type="button"
        className="match-expand-toggle"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <span className="confidence-inline">
          <span>Confidence {match.confidence}%</span>
          <span className="confidence-bar" aria-hidden="true">
            <span className="confidence-fill" style={{ width: `${match.confidence}%` }} />
          </span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span>{expanded ? 'Hide Insight' : 'Match Insight'}</span>
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </span>
      </button>

      {expanded && (
        <div className="match-analysis-box">
          <strong style={{ color: '#f5c400', fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {match.market} Analysis
          </strong>
          <p style={{ margin: '0.3rem 0 0' }}>{match.analysis}</p>
        </div>
      )}
    </article>
  );
}
