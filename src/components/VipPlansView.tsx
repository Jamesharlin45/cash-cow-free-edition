import { Check, Crown, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { VipStarPlan } from '../types';

interface VipPlansViewProps {
  plans: VipStarPlan[];
  vipActive: boolean;
  vipPlan: string | null;
  vipExpiresAt: string | null;
  payingPlanId: string | null;
  statusMessage: string | null;
  onSelectPlan: (plan: VipStarPlan) => void;
}

export function VipPlansView({
  plans,
  vipActive,
  vipPlan,
  vipExpiresAt,
  payingPlanId,
  statusMessage,
  onSelectPlan,
}: VipPlansViewProps) {
  return (
    <section className="plans-section" id="vip_plans_section" aria-label="VIP Telegram Stars Plans">
      <div className="plans-hero">
        <div className="plans-badge-pill">
          <Star size={12} fill="currentColor" />
          <span>TELEGRAM STARS VIP</span>
        </div>
        <h2 className="plans-heading">
          Unlock All <span className="brand-accent">VIP Rooms</span>
        </h2>
        <p className="plans-sub">
          Pay securely inside Telegram with Telegram Stars (XTR). Instant activation across VIP Safe,
          HT / FT &amp; Correct Score rooms.
        </p>
      </div>

      {vipActive && (
        <div className="vip-active-banner" id="vip-active-banner">
          <Crown size={18} color="#34d399" />
          <div>
            <strong>VIP Pass Active ({vipPlan === 'monthly_500' ? 'Monthly' : 'Weekly'})</strong>
            <span>
              {vipExpiresAt
                ? `Valid through ${vipExpiresAt.slice(0, 10)} • Buying again extends your pass.`
                : 'All VIP rooms are unlocked.'}
            </span>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="plans-feedback-box" role="status">
          <Sparkles size={14} color="#f5c400" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="plans-grid">
        {plans.map((plan) => {
          const isPaying = payingPlanId === plan.id;
          return (
            <article
              key={plan.id}
              id={`plan-card-${plan.id}`}
              className={`plan-card ${plan.isPopular ? 'plan-card-popular' : ''}`}
            >
              <div className="plan-card-head">
                <div>
                  <span className={`plan-tag ${plan.isPopular ? 'plan-tag-gold' : ''}`}>
                    {plan.badge}
                  </span>
                  <h3 className="plan-title">{plan.title}</h3>
                  <span className="plan-duration">{plan.durationLabel} Unlimited VIP</span>
                </div>

                <div className="plan-price-box">
                  <div className="plan-price-stars">
                    <Star size={16} fill="#f5c400" color="#f5c400" />
                    <span>{plan.stars}</span>
                  </div>
                  <span className="plan-currency">STARS (XTR)</span>
                </div>
              </div>

              <p className="plan-desc">{plan.description}</p>

              <ul className="plan-perks">
                {plan.perks.map((perk) => (
                  <li key={perk}>
                    <Check size={13} color="#34d399" strokeWidth={3} />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <button
                id={`buy-plan-${plan.id}`}
                type="button"
                disabled={Boolean(payingPlanId)}
                className={plan.isPopular ? 'primary-gold-btn' : 'plan-secondary-cta'}
                onClick={() => onSelectPlan(plan)}
              >
                <Star size={14} fill="currentColor" />
                <span>
                  {isPaying
                    ? 'Opening Telegram Stars...'
                    : `Pay ${plan.stars} Stars • ${plan.durationLabel}`}
                </span>
              </button>
            </article>
          );
        })}
      </div>

      <div className="plans-trust-note">
        <ShieldCheck size={14} color="#34d399" />
        <span>Native Telegram Stars checkout — verified server-side on Vercel.</span>
      </div>
    </section>
  );
}
