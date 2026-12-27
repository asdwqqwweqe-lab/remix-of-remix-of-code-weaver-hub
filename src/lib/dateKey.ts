/**
 * Local-calendar date keys (YYYY-MM-DD).
 *
 * The app used `new Date().toISOString().slice(0, 10)` for "today", which is
 * the UTC day. For a user in Egypt (UTC+2/UTC+3) anything done between
 * midnight and 03:00 local time was filed under the previous day, which broke
 * streaks, "today" filters and reminder bookkeeping. These helpers always use
 * the device's own calendar day.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD for the device's local day. */
export function localDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parse a YYYY-MM-DD key as UTC midnight so day arithmetic is exact. */
export function parseDateKey(key: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Whole days from `from` to `to` (both YYYY-MM-DD keys). */
export function daysBetweenKeys(from: string, to: string): number {
  const a = parseDateKey(from);
  const b = parseDateKey(to);
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return Math.round((b - a) / 86400000);
}
