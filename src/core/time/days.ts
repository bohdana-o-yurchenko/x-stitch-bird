/* Days as they are counted: UTC days as "YYYY-MM-DD", ranges of them, and how many a piece of work took. */

export const DAY_MS = 86_400_000;

/** The UTC day of a moment, or `back` days before it. */
export function utcDay(now: number, back = 0): string {
  return new Date(now - back * DAY_MS).toISOString().slice(0, 10);
}

export const DAY_RANGES = ["all", "7", "30", "90", "custom"] as const;
export type DayRange = (typeof DAY_RANGES)[number];

/** The first and last day a range asks for, today (now's day) counted in; null = open. */
export function dayBounds(range: DayRange, from: string, to: string, now: number = Date.now()): [string | null, string | null] {
  if (range === "all") return [null, null];
  if (range === "custom") return [from || null, to || null];
  return [utcDay(now, Number(range) - 1), null];
}

/** The days from start to finish (moments), at least one; 0 while either isn't known. */
export function daysBetween(started: number | undefined, finished: number | undefined): number {
  return started && finished ? Math.max(1, Math.round((finished - started) / DAY_MS)) : 0;
}

/** The day of an ISO time, as a date field takes it; "" for none. */
export function dayOfIso(iso: string | null | undefined): string {
  return iso ? iso.slice(0, 10) : "";
}

/** The last moment of a day (UTC), as an ISO time; undefined for none. */
export function endOfDay(day: string): string | undefined {
  return day ? `${day}T23:59:59.000Z` : undefined;
}
