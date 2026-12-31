import { useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import type { MatchTip, TipType, VipCategory } from '../types';

interface TipManagerModalProps {
  selectedDateId: string;
  defaultType: TipType;
  matches: MatchTip[];
  onAddMatch: (match: MatchTip) => void;
  onCycleStatus: (id: string) => void;
  onDeleteMatch: (id: string) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

const MARKETS: MatchTip['market'][] = [
  '1X2',
  'Goals',
  'BTTS',
  'Double Chance',
  'Corners',
  'HT/FT',
  'Correct Score',
];

export function TipManagerModal({
  selectedDateId,
  defaultType,
  matches,
  onAddMatch,
  onCycleStatus,
  onDeleteMatch,
  onResetDefaults,
  onClose,
}: TipManagerModalProps) {
  const [homeTeam, setHomeTeam] = useState('');
  const [awayTeam, setAwayTeam] = useState('');
  const [league, setLeague] = useState('Premier League');
  const [dateId, setDateId] = useState(selectedDateId);
  const [time, setTime] = useState('20:00');
  const [tipType, setTipType] = useState<TipType>(defaultType);
  const [vipCategory, setVipCategory] = useState<VipCategory>('safe');
  const [prediction, setPrediction] = useState('Over 2.5 Goals');
  const [market, setMarket] = useState<MatchTip['market']>('Goals');
  const [odds, setOdds] = useState('1.85');
  const [confidence, setConfidence] = useState('84');
  const [analysis, setAnalysis] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!homeTeam.trim() || !awayTeam.trim() || !prediction.trim()) return;

    const parsedOdds = Math.max(1.05, Number.parseFloat(odds) || 1.65);
    const parsedConf = Math.min(99, Math.max(50, Number.parseInt(confidence, 10) || 80));

    onAddMatch({
      id: `${tipType}-custom-${Date.now()}`,
      homeTeam: homeTeam.trim(),
      awayTeam: awayTeam.trim(),
      league: league.trim() || 'Club Match',
      dateId,
      time,
      prediction: prediction.trim(),
      market,
      odds: Number(parsedOdds.toFixed(2)),
      confidence: parsedConf,
      status: 'pending',
      analysis:
        analysis.trim() ||
        'Custom prediction published unlocked in Cash Cow Open VIP.',
      type: tipType,
      vipCategory: tipType === 'vip' ? vipCategory : undefined,
      locked: false,
    });

    setHomeTeam('');
    setAwayTeam('');
    setAnalysis('');
  };

  const dayMatches = matches.filter((m) => m.dateId === dateId);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Manage Tips">
      <div className="modal-sheet">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#fff' }}>
              Tip Studio
            </h2>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
              Publish Free or Unlocked VIP picks (no closed tiers)
            </span>
          </div>
          <button
            id="close-tip-manager-btn"
            type="button"
            className="icon-action-btn"
            onClick={onClose}
            aria-label="Close Tip Studio"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-grid" style={{ marginBottom: '1rem' }}>
          <div className="form-field">
            <label className="form-label" htmlFor="tm-type">
              Feed
            </label>
            <select
              id="tm-type"
              className="form-input"
              value={tipType}
              onChange={(e) => setTipType(e.target.value as TipType)}
            >
              <option value="free">Free Tips</option>
              <option value="vip">VIP Tips (Unlocked)</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-vip-cat">
              VIP Room
            </label>
            <select
              id="tm-vip-cat"
              className="form-input"
              value={vipCategory}
              disabled={tipType !== 'vip'}
              onChange={(e) => setVipCategory(e.target.value as VipCategory)}
            >
              <option value="safe">VIP Safe</option>
              <option value="ht_ft">HT / FT</option>
              <option value="cs">Correct Score (CS)</option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-home">
              Home Team *
            </label>
            <input
              id="tm-home"
              className="form-input"
              placeholder="e.g. Arsenal"
              value={homeTeam}
              onChange={(e) => setHomeTeam(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-away">
              Away Team *
            </label>
            <input
              id="tm-away"
              className="form-input"
              placeholder="e.g. Everton"
              value={awayTeam}
              onChange={(e) => setAwayTeam(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-league">
              League
            </label>
            <input
              id="tm-league"
              className="form-input"
              value={league}
              onChange={(e) => setLeague(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-market">
              Market
            </label>
            <select
              id="tm-market"
              className="form-input"
              value={market}
              onChange={(e) => setMarket(e.target.value as MatchTip['market'])}
            >
              {MARKETS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-date">
              Date
            </label>
            <input
              id="tm-date"
              type="date"
              className="form-input"
              value={dateId}
              onChange={(e) => setDateId(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-time">
              Kickoff (EAT)
            </label>
            <input
              id="tm-time"
              type="time"
              className="form-input"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="tm-prediction">
              Prediction *
            </label>
            <input
              id="tm-prediction"
              className="form-input"
              placeholder="e.g. Home Win & Over 1.5"
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-odds">
              Decimal Odds
            </label>
            <input
              id="tm-odds"
              type="number"
              step="0.01"
              min="1.05"
              max="50"
              className="form-input"
              value={odds}
              onChange={(e) => setOdds(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="tm-conf">
              Confidence (%)
            </label>
            <input
              id="tm-conf"
              type="number"
              min="50"
              max="99"
              className="form-input"
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
            />
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="tm-analysis">
              Match Note
            </label>
            <input
              id="tm-analysis"
              className="form-input"
              placeholder="Brief form or tactical summary..."
              value={analysis}
              onChange={(e) => setAnalysis(e.target.value)}
            />
          </div>

          <div className="form-field full">
            <button id="tm-submit-btn" type="submit" className="primary-gold-btn">
              <Plus size={15} />
              <span>Publish Unlocked Tip</span>
            </button>
          </div>
        </form>

        <div className="section-head" style={{ marginBottom: '0.6rem' }}>
          <h3 className="section-title">Tips on {dateId}</h3>
          <button
            id="tm-reset-btn"
            type="button"
            className="secondary-btn"
            style={{ padding: '0.28rem 0.6rem', fontSize: '0.65rem' }}
            onClick={onResetDefaults}
          >
            <RotateCcw size={12} />
            <span>Sync Server Defaults</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {dayMatches.length === 0 ? (
            <p style={{ margin: '0.5rem 0', fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
              No tips scheduled on {dateId}.
            </p>
          ) : (
            dayMatches.map((m) => (
              <div
                key={m.id}
                style={{
                  background: '#080c17',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '12px',
                  padding: '0.55rem 0.7rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    [{m.type.toUpperCase()}] {m.homeTeam} vs {m.awayTeam}
                  </div>
                  <div style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                    {m.prediction} @{m.odds.toFixed(2)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className={`status-badge status-${m.status}`}
                    style={{ border: 'none' }}
                    onClick={() => onCycleStatus(m.id)}
                    title="Click to cycle status (Pending → Live → Win → Lose)"
                  >
                    {m.status}
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn"
                    style={{ width: 28, height: 28, borderRadius: 8 }}
                    onClick={() => onDeleteMatch(m.id)}
                    title="Delete tip"
                    aria-label={`Delete ${m.homeTeam} vs ${m.awayTeam}`}
                  >
                    <Trash2 size={13} color="#fb7185" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
