import { Check, Clock, Lock, ShieldCheck, Sparkles, Star, Target, X } from 'lucide-react';
import type { MatchTip } from '../types';

interface MatchCardProps {
  match: MatchTip;
  onUnlockClick?: () => void;
}

export function MatchCard({ match, onUnlockClick }: MatchCardProps) {
  const isVip = match.type === 'vip';
  const vipCategory = match.vipCategory ?? 'safe';

  // Reverse-built original Cash Cow Locked VIP Card (gold pulsing border + shimmer + Telegram Stars unlock pill)
  if (match.isLocked) {
    const tierLabel =
      vipCategory === 'ht_ft'
        ? '⏱️ HT/FT Special'
        : vipCategory === 'cs'
          ? '🎯 Correct Score (CS)'
          : '🛡️ VIP Safe Banker';

    return (
      <article
        className="match-card match-card-locked animate-vip-card-glow"
        id={`match-card-${match.id}`}
      >
        <div className="locked-shimmer" aria-hidden="true" />
        <div className="locked-card-inner">
          <div className="locked-card-top">
            <span className={`vip-badge vip-badge-${vipCategory}`}>{tierLabel}</span>
            <span className="locked-emblem-circle animate-lock-glowing" aria-hidden="true">
              <Lock size={13} />
            </span>
          </div>

          <div className="locked-card-mid">
            <div className="locked-teams-blur">
              <span>{match.dateId}</span>
              <span>•</span>
              <span>{match.time} EAT</span>
            </div>
            <p className="locked-headline">VIP Prediction Locked</p>
          </div>

          <button
            id={`unlock-btn-${match.id}`}
            type="button"
            className="unlock-stars-pill-btn"
            onClick={onUnlockClick}
          >
            <span className="unlock-pill-left">
              <Lock size={11} strokeWidth={2.75} />
              <span>Unlock VIP</span>
            </span>
            <span className="unlock-pill-price">
              <Star size={11} fill="currentColor" />
              <span>150 ⭐</span>
            </span>
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`match-card ${isVip ? 'match-card-vip' : ''}`}
      id={`match-card-${match.id}`}
    >
      <div className="match-top">
        <div className="match-meta-left">
          <span className="match-date-mono">{match.dateId}</span>
          {isVip ? (
            <span className="vip-unlocked-tag">
              <Star size={9} fill="currentColor" />
              <span>{match.isFinished ? 'Settled VIP' : 'VIP Pass'}</span>
            </span>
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
          <span
            className="match-prediction"
            title={`${match.prediction}${match.odds > 0 ? ` @${match.odds.toFixed(2)}` : ''}`}
          >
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
