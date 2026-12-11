const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

/** Paise to a rupee string with Indian digit grouping, e.g. 14999900 → "₹1,49,999.00". */
export function formatRupees(paise: number): string {
  return rupees.format(paise / 100);
}

/** Like formatRupees, but a zero price reads "Free". */
export function formatPrice(paise: number): string {
  return paise === 0 ? 'Free' : formatRupees(paise);
}

type Parts = Record<Intl.DateTimeFormatPartTypes, string>;

function partsOf(iso: string, options: Intl.DateTimeFormatOptions, timeZone?: string): Parts {
  const formatter = new Intl.DateTimeFormat('en-US', { ...options, timeZone });
  const parts = {} as Parts;
  for (const part of formatter.formatToParts(new Date(iso))) parts[part.type] = part.value;
  return parts;
}

const DATE = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } as const;
const TIME = { hour: 'numeric', minute: '2-digit', hour12: true } as const;

/** "Sun, 24 Jan 2027 · 7:30 PM" in the viewer's time zone (or the one given). */
export function formatEventDate(iso: string, timeZone?: string): string {
  const p = partsOf(iso, { ...DATE, ...TIME }, timeZone);
  return `${p.weekday}, ${p.day} ${p.month} ${p.year} · ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** "11 Dec 2026, 4:20 PM", for booking and cancellation times. */
export function formatDateTime(iso: string, timeZone?: string): string {
  const p = partsOf(iso, { day: 'numeric', month: 'short', year: 'numeric', ...TIME }, timeZone);
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

/** Month and day for the calendar tile on cards, e.g. { month: 'JAN', day: '24' }. */
export function calendarTile(iso: string, timeZone?: string): { month: string; day: string } {
  const p = partsOf(iso, { month: 'short', day: '2-digit' }, timeZone);
  return { month: p.month.toUpperCase(), day: p.day };
}
