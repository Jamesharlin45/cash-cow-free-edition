import { Check, Clock, ShieldCheck, Sparkles, Target, X } from 'lucide-react';
import type { MatchTip } from '../types';

interface MatchCardProps {
  match: MatchTip;
}

export function MatchCard({ match }: MatchCardProps) {
  const isVip = match.type === 'vip';
  const vipCategory = match.vipCategory ?? 'safe';

  return (
    <article
      className={`match-card ${isVip ? 'match-card-vip' : ''}`}
      id={`match-card-${match.id}`}
    >
      <div className="match-top">
        <div className="match-meta-left">
          <span className="match-date-mono">{match.dateId}</span>
          {isVip ? (
            <span className="free-pill">🎁 Unlocked</span>
          ) : (
            <span className="free-pill">⚡ Free Tip</span>
          )}
          {match.league && <span className="match-league">{match.league}</span>}
        </div>

        <div className="match-top-right">
          {isVip ? (
            <span className={`vip-badge vip-badge-${vipCategory}`}>
              {vipCategory === 'safe' && <ShieldCheck size={11} />}
              {vipCategory === 'ht_ft' && <Clock size={11} />}
              {vipCategory === 'cs' && <Target size={11} />}
              <span>
                {vipCategory === 'safe'
                  ? 'VIP SAFE'
                  : vipCategory === 'ht_ft'
                    ? 'HT/FT VIP'
                    : 'CS VIP'}
              </span>
            </span>
          ) : (
            <span className="free-pulse-label">
              <Sparkles size={12} />
              <span>FREE</span>
            </span>
          )}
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
          <span className="match-prediction" title={`${match.prediction}${match.odds > 0 ? ` @${match.odds.toFixed(2)}` : ''}`}>
            {match.prediction}
            {match.odds > 0 && <span className="match-odds">@{match.odds.toFixed(2)}</span>}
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
    </article>
  );
}
