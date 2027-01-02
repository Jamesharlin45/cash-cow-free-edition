import type { MatchTip, VipStarPlan } from '../types';
import { getEatDateId } from '../utils/dates';

export type InvoiceStatus = 'paid' | 'cancelled' | 'failed' | 'pending';

export interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: {
      id: number;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
  };
  platform?: string;
  version?: string;
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openInvoice?: (url: string, callback?: (status: InvoiceStatus) => void) => void;
  HapticFeedback?: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  return window.Telegram?.WebApp ?? null;
}

export function getTelegramInitData(): string {
  const tg = getTelegramWebApp();
  return (tg?.initData || '').trim();
}

export function isDevPreviewAllowed(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('dev_tma') === '1';
}

export function initTelegramChrome(): void {
  const tg = getTelegramWebApp();
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.('#05070F');
    tg.setBackgroundColor?.('#05070F');
  } catch {
    // ignore unsupported methods on older Telegram clients
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'error'): void {
  const hf = getTelegramWebApp()?.HapticFeedback;
  if (!hf) return;
  try {
    if (type === 'success' || type === 'error') {
      hf.notificationOccurred(type);
    } else {
      hf.impactOccurred(type);
    }
  } catch {
    // ignore
  }
}

export function openTelegramStarsInvoice(invoiceUrl: string): Promise<InvoiceStatus> {
  return new Promise((resolve) => {
    const tg = getTelegramWebApp();
    if (!tg?.openInvoice) {
      resolve('failed');
      return;
    }
    tg.openInvoice(invoiceUrl, (status) => {
      resolve(status || 'cancelled');
    });
  });
}

export const FALLBACK_STAR_PLANS: VipStarPlan[] = [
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

/** Strictly local DEV preview fixture set (stripped out of production builds by Vite dead-code elimination). */
export function buildDevPreviewMatches(vipActive: boolean): MatchTip[] {
  if (!import.meta.env.DEV) return [];
  const today = getEatDateId(0);
  const yesterday = getEatDateId(-1);

  const raw: MatchTip[] = [
    // Today: 2 per section (Future dates strictly empty!)
    {
      id: 'free-today-1',
      homeTeam: 'Arsenal',
      awayTeam: 'Aston Villa',
      league: 'Premier League',
      dateId: today,
      time: '17:30',
      prediction: 'Home Win or Draw & Over 1.5',
      market: 'Double Chance',
      odds: 1.58,
      confidence: 86,
      status: 'live',
      score: '2 - 1',
      isFinished: false,
      type: 'free',
      isLocked: false,
    },
    {
      id: 'free-today-2',
      homeTeam: 'Barcelona',
      awayTeam: 'Real Sociedad',
      league: 'La Liga',
      dateId: today,
      time: '20:00',
      prediction: 'Over 2.5 Goals',
      market: 'Goals',
      odds: 1.72,
      confidence: 83,
      status: 'pending',
      isFinished: false,
      type: 'free',
      isLocked: false,
    },
    {
      id: 'vip-today-safe-1',
      homeTeam: 'Manchester City',
      awayTeam: 'West Ham',
      league: 'Premier League',
      dateId: today,
      time: '18:00',
      prediction: 'Home Win & Over 2.5',
      market: 'Goals',
      odds: 2.15,
      confidence: 91,
      status: 'pending',
      isFinished: false,
      type: 'vip',
      vipCategory: 'safe',
      isLocked: false,
    },
    {
      id: 'vip-today-safe-2',
      homeTeam: 'Sporting CP',
      awayTeam: 'Vitoria Guimaraes',
      league: 'Primeira Liga',
      dateId: today,
      time: '20:30',
      prediction: 'Home Win & Under 4.5',
      market: '1X2',
      odds: 2.04,
      confidence: 89,
      status: 'pending',
      isFinished: false,
      type: 'vip',
      vipCategory: 'safe',
      isLocked: false,
    },
    {
      id: 'vip-today-htft-1',
      homeTeam: 'Real Madrid',
      awayTeam: 'Athletic Bilbao',
      league: 'La Liga',
      dateId: today,
      time: '21:00',
      prediction: 'Draw / Home (X/1)',
      market: 'HT/FT',
      odds: 4.6,
      confidence: 84,
      status: 'pending',
      isFinished: false,
      type: 'vip',
      vipCategory: 'ht_ft',
      isLocked: false,
    },
    {
      id: 'vip-today-htft-2',
      homeTeam: 'Bayer Leverkusen',
      awayTeam: 'Stuttgart',
      league: 'Bundesliga',
      dateId: today,
      time: '19:30',
      prediction: 'Home / Home (1/1)',
      market: 'HT/FT',
      odds: 2.95,
      confidence: 86,
      status: 'live',
      score: '1 - 0',
      isFinished: false,
      type: 'vip',
      vipCategory: 'ht_ft',
      isLocked: false,
    },
    {
      id: 'vip-today-cs-1',
      homeTeam: 'Juventus',
      awayTeam: 'Bologna',
      league: 'Serie A',
      dateId: today,
      time: '20:45',
      prediction: 'Correct Score 2 - 0',
      market: 'Correct Score',
      odds: 7.5,
      confidence: 79,
      status: 'pending',
      isFinished: false,
      type: 'vip',
      vipCategory: 'cs',
      isLocked: false,
    },
    {
      id: 'vip-today-cs-2',
      homeTeam: 'Simba SC',
      awayTeam: 'Coastal Union',
      league: 'Tanzania Premier League',
      dateId: today,
      time: '16:00',
      prediction: 'Correct Score 2 - 1',
      market: 'Correct Score',
      odds: 8.2,
      confidence: 77,
      status: 'pending',
      isFinished: false,
      type: 'vip',
      vipCategory: 'cs',
      isLocked: false,
    },
    // Yesterday: 2 finished per section
    {
      id: 'free-yest-1',
      homeTeam: 'Liverpool',
      awayTeam: 'Newcastle Utd',
      league: 'Premier League',
      dateId: yesterday,
      time: '18:00',
      prediction: 'Home Win (1)',
      market: '1X2',
      odds: 1.52,
      confidence: 88,
      status: 'win',
      score: '3 - 1',
      isFinished: true,
      type: 'free',
      isLocked: false,
    },
    {
      id: 'free-yest-2',
      homeTeam: 'Young Africans',
      awayTeam: 'Azam FC',
      league: 'Tanzania Premier League',
      dateId: yesterday,
      time: '16:00',
      prediction: 'Under 3.5 & 1X',
      market: 'Double Chance',
      odds: 1.48,
      confidence: 85,
      status: 'win',
      score: '2 - 0',
      isFinished: true,
      type: 'free',
      isLocked: false,
    },
    {
      id: 'vip-yest-safe-1',
      homeTeam: 'PSG',
      awayTeam: 'Lens',
      league: 'Ligue 1',
      dateId: yesterday,
      time: '21:00',
      prediction: 'Home Win & BTTS No',
      market: '1X2',
      odds: 2.25,
      confidence: 90,
      status: 'win',
      score: '2 - 0',
      isFinished: true,
      type: 'vip',
      vipCategory: 'safe',
      isLocked: false,
    },
    {
      id: 'vip-yest-safe-2',
      homeTeam: 'Al Ahly',
      awayTeam: 'Pyramids FC',
      league: 'Egyptian Premier League',
      dateId: yesterday,
      time: '20:00',
      prediction: 'Home Win & Over 1.5',
      market: 'Goals',
      odds: 2.18,
      confidence: 88,
      status: 'win',
      score: '2 - 0',
      isFinished: true,
      type: 'vip',
      vipCategory: 'safe',
      isLocked: false,
    },
    {
      id: 'vip-yest-htft-1',
      homeTeam: 'Ajax',
      awayTeam: 'Feyenoord',
      league: 'Eredivisie',
      dateId: yesterday,
      time: '19:45',
      prediction: 'Home / Home (1/1)',
      market: 'HT/FT',
      odds: 3.4,
      confidence: 84,
      status: 'win',
      score: '2 - 1',
      isFinished: true,
      type: 'vip',
      vipCategory: 'ht_ft',
      isLocked: false,
    },
    {
      id: 'vip-yest-htft-2',
      homeTeam: 'Inter Milan',
      awayTeam: 'Atalanta',
      league: 'Serie A',
      dateId: yesterday,
      time: '20:45',
      prediction: 'Draw / Home (X/1)',
      market: 'HT/FT',
      odds: 4.4,
      confidence: 82,
      status: 'win',
      score: '2 - 1',
      isFinished: true,
      type: 'vip',
      vipCategory: 'ht_ft',
      isLocked: false,
    },
    {
      id: 'vip-yest-cs-1',
      homeTeam: 'FC Porto',
      awayTeam: 'Boavista',
      league: 'Primeira Liga',
      dateId: yesterday,
      time: '21:30',
      prediction: 'Correct Score 3 - 0',
      market: 'Correct Score',
      odds: 8.5,
      confidence: 78,
      status: 'win',
      score: '3 - 0',
      isFinished: true,
      type: 'vip',
      vipCategory: 'cs',
      isLocked: false,
    },
    {
      id: 'vip-yest-cs-2',
      homeTeam: 'AC Milan',
      awayTeam: 'Fiorentina',
      league: 'Serie A',
      dateId: yesterday,
      time: '20:45',
      prediction: 'Correct Score 2 - 1',
      market: 'Correct Score',
      odds: 7.9,
      confidence: 75,
      status: 'lose',
      score: '1 - 0',
      isFinished: true,
      type: 'vip',
      vipCategory: 'cs',
      isLocked: false,
    },
  ];

  return raw.map((m) =>
    m.type === 'vip' && !m.isFinished && !vipActive
      ? {
          ...m,
          homeTeam: 'Protected Fixture',
          awayTeam: 'VIP Locked',
          prediction: 'Unlock with Telegram Stars',
          odds: 0,
          score: undefined,
          isLocked: true,
        }
      : m
  );
}
