import { ArrowLeft, Ban, Lock, ShieldOff } from 'lucide-react';

interface VipDisabledViewProps {
  onGoToFreeTips: () => void;
}

const DISABLED_TIERS = [
  {
    name: 'VIP Safe Bankers',
    detail: 'Locked tier — unavailable in Free Edition',
  },
  {
    name: 'HT / FT Special Picks',
    detail: 'Locked tier — unavailable in Free Edition',
  },
  {
    name: 'Correct Score (CS) Room',
    detail: 'Locked tier — unavailable in Free Edition',
  },
];

export function VipDisabledView({ onGoToFreeTips }: VipDisabledViewProps) {
  return (
    <section className="vip-disabled-card" id="vip-disabled-panel" aria-label="VIP Access Disabled">
      <div className="vip-lock-emblem" aria-hidden="true">
        <ShieldOff size={28} />
      </div>

      <div>
        <h2 className="vip-disabled-title">VIP Access Is Disabled</h2>
        <p className="vip-disabled-desc">
          This standalone rebuild of Cash Cow operates strictly as a <strong>Free Tips Edition</strong>.
          All VIP prediction rooms, coin wallets, payment proofs, and unlock endpoints have been permanently
          removed.
        </p>
      </div>

      <div className="vip-tier-list">
        {DISABLED_TIERS.map((tier) => (
          <div key={tier.name} className="vip-tier-row">
            <div className="vip-tier-info">
              <strong>{tier.name}</strong>
              <span>{tier.detail}</span>
            </div>
            <span className="vip-locked-pill">
              <Lock size={10} />
              <span>Disabled</span>
            </span>
          </div>
        ))}
      </div>

      <div
        style={{
          width: '100%',
          background: '#080c17',
          border: '1px solid var(--border-subtle)',
          borderRadius: '12px',
          padding: '0.65rem 0.8rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.55rem',
          textAlign: 'left',
          fontSize: '0.7rem',
          color: 'var(--text-secondary)',
        }}
      >
        <Ban size={16} color="#fb7185" style={{ flexShrink: 0 }} />
        <span>
          No coins are sold, no crypto/M-Pesa receipts are collected, and <code>/api/tips?tier=vip</code> is
          blocked at the server layer.
        </span>
      </div>

      <button
        id="vip-return-free-btn"
        type="button"
        className="primary-gold-btn"
        onClick={onGoToFreeTips}
      >
        <ArrowLeft size={15} />
        <span>Back to Daily Free Tips</span>
      </button>
    </section>
  );
}
