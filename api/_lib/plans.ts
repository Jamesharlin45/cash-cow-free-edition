export interface VipStarPlan {
  id: 'weekly_150' | 'monthly_500';
  title: string;
  label: string;
  durationLabel: string;
  durationDays: number;
  stars: number;
  currency: 'XTR';
  badge: string;
  isPopular: boolean;
  description: string;
  perks: string[];
}

export const VIP_STAR_PLANS: VipStarPlan[] = [
  {
    id: 'weekly_150',
    title: 'Weekly VIP Pass',
    label: '7-Day VIP Access',
    durationLabel: '7 Days',
    durationDays: 7,
    stars: 150,
    currency: 'XTR',
    badge: 'FLEXIBLE',
    isPopular: false,
    description: 'Unlock all VIP Safe, HT/FT & Correct Score rooms for 7 days with Telegram Stars.',
    perks: [
      'Full access to VIP Safe Bankers (2.00+ Odds)',
      'Full access to HT / FT Special Picks',
      'Full access to Correct Score (CS) VIP Room',
      'Instant unlock inside Telegram — zero forms',
    ],
  },
  {
    id: 'monthly_500',
    title: 'Monthly VIP Pass',
    label: '30-Day VIP Access',
    durationLabel: '30 Days',
    durationDays: 30,
    stars: 500,
    currency: 'XTR',
    badge: 'BEST VALUE',
    isPopular: true,
    description: '30 days of uninterrupted access to every VIP Safe, HT/FT & Correct Score room.',
    perks: [
      'Save 17% vs paying weekly (30 full days)',
      'All VIP Safe, HT/FT & CS VIP rooms unlocked',
      'Daily finished results archive & live match updates',
      'Instant activation via Telegram Stars (XTR)',
    ],
  },
];

export function getStarPlanById(planId: string): VipStarPlan | null {
  return VIP_STAR_PLANS.find((p) => p.id === planId) ?? null;
}
