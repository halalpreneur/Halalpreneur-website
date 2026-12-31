// Dates in simple words. The database keeps the time in UTC, like 2026-12-28 09:30:00.
export function daysAgo(utc: string): string {
  const day = (time: number) => Math.floor((time + 5.5 * 3_600_000) / 86_400_000); // India is 5.5 hours ahead
  const days = day(Date.now()) - day(Date.parse(utc.replace(' ', 'T') + 'Z'));
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}
/** 2026-12-28 gives "28 December 2026" */
export const dayText = (day: string) => new Date(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
