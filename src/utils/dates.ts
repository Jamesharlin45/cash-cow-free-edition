import type { DateOption } from '../types';

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** Returns YYYY-MM-DD in East Africa Time (UTC+3), matching the original Cash Cow schedule anchor */
export function getEatDateId(offsetDays = 0): string {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const eat = new Date(utcMs + 3 * 3_600_000 + offsetDays * 86_400_000);
  const y = eat.getFullYear();
  const m = String(eat.getMonth() + 1).padStart(2, '0');
  const d = String(eat.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getRelativeLabel(dateId: string): 'YESTERDAY' | 'TODAY' | 'TOMORROW' | null {
  if (dateId === getEatDateId(0)) return 'TODAY';
  if (dateId === getEatDateId(-1)) return 'YESTERDAY';
  if (dateId === getEatDateId(1)) return 'TOMORROW';
  return null;
}

export function buildDateStrip(pastDays = 4, futureDays = 3): DateOption[] {
  const list: DateOption[] = [];
  for (let offset = -pastDays; offset <= futureDays; offset++) {
    const id = getEatDateId(offset);
    const [y, m, d] = id.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    list.push({
      id,
      dayName: DAY_NAMES[dt.getUTCDay()],
      dayNumber: d,
      month: MONTH_NAMES[dt.getUTCMonth()],
      relativeLabel: getRelativeLabel(id),
    });
  }
  return list;
}

export function formatFriendlyDate(dateId: string): string {
  const parts = dateId.split('-').map(Number);
  if (parts.length !== 3) return dateId;
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getUTCDay()];
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][dt.getUTCMonth()];
  return `${day}, ${mon} ${d}`;
}
