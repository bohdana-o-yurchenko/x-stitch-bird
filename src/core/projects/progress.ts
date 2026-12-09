import type { Project, Status } from "./projects";
import { fields, keepUnknown } from "../items/unknown";
import { NOTE, storedText, type Writing } from "../text/limits";

/*
 * How far a project is, over time (SPEC §15.74): one entry a day, each what was stitched **that day** — the totals are
 * sums, so deleting a day takes its crosses away and editing one changes only that day. Crosses are the unit; a
 * share (0…1) only for a project whose total isn't known. Pace, the forecast and streaks are worked out, never stored.
 */

export interface ProgressEntry {
  /** `progress:<project id without its prefix>:<day>`. */
  id: string;
  project: string;
  /** The stitcher's calendar day, "2026-12-01". */
  day: string;
  /** Crosses stitched that day. */
  stitches?: number;
  /** Without a total: the share stitched that day, 0…1 (unrounded: 0.003). */
  done?: number;
  /** Minutes stitched that day (only with *Записувати час*). */
  minutes?: number;
  note?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (v: unknown): v is string => typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export const progressId = (project: string, day: string) => `progress:${project.replace(/^project:/, "")}:${day}`;

const PROGRESS_FIELDS = fields("id", "project", "day", "stitches", "done", "minutes", "note");

/** An entry as stored, cleaned; null when it isn't one. Fields of a newer app are kept (B68 §7.5). */
export function cleanProgress(v: unknown, write?: Writing): ProgressEntry | null {
  const e = v as Record<string, unknown> | null;
  if (!e || typeof e !== "object" || typeof e.project !== "string" || !/^project:[a-z0-9]{4,24}$/.test(e.project) || !isDay(e.day) || e.id !== progressId(e.project, e.day)) return null;
  const n = (x: unknown, max: number) => (x === undefined ? undefined : typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= max ? x : null);
  const stitches = n(e.stitches, 10_000_000), done = n(e.done, 1), minutes = n(e.minutes, 24 * 60);
  if (stitches === null || done === null || minutes === null || (stitches === undefined && done === undefined && minutes === undefined)) return null;
  return keepUnknown(e, {
    id: e.id, project: e.project, day: e.day,
    ...(stitches !== undefined ? { stitches: Math.round(stitches) } : {}),
    ...(done !== undefined ? { done } : {}),
    ...(minutes !== undefined ? { minutes: Math.round(minutes) } : {}),
    ...(typeof e.note === "string" && e.note.trim() ? { note: storedText(e.note, NOTE, write, "note") } : {}),
  }, PROGRESS_FIELDS);
}

/** A project's crosses in all: typed for one without a pattern, else its pattern's (when its needs were read). */
export const totalOf = (p: Project): number | null => p.stitches ?? p.needs?.stitches ?? null;

/** Today in the stitcher's calendar (local time). */
export function today(now = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${z(now.getMonth() + 1)}-${z(now.getDate())}`;
}
const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
export const daysBetween = (a: string, b: string) => Math.round((dayMs(b) - dayMs(a)) / 86_400_000);
export const addDays = (d: string, n: number) => new Date(dayMs(d) + n * 86_400_000).toISOString().slice(0, 10);

/** At most this many days added at once (a year and a half): a mistyped year doesn't make thousands. */
export const MAX_RUN = 550;

/**
 * Days stitched, said at once (SPEC §15.91): every day from `from` to `to`, but those already logged (`skip`) — the
 * same crosses each day, or crosses in all spread over them (the odd ones on the first days). Empty when the dates
 * are wrong way round, too many, or nothing's left to log.
 */
export function daysRun(from: string, to: string, crosses: number, spread: "each" | "total", skip: ReadonlySet<string> = new Set()): { day: string; stitches: number }[] {
  if (!isDay(from) || !isDay(to) || from > to || !(crosses > 0)) return [];
  const n = daysBetween(from, to) + 1;
  if (n > MAX_RUN) return [];
  const days = Array.from({ length: n }, (_, i) => addDays(from, i)).filter((d) => !skip.has(d));
  if (!days.length) return [];
  const all = Math.round(crosses);
  if (spread === "each") return days.map((day) => ({ day, stitches: all }));
  const per = Math.floor(all / days.length), odd = all - per * days.length;
  return days.map((day, i) => ({ day, stitches: per + (i < odd ? 1 : 0) })).filter((d) => d.stitches > 0);
}

/** One day of the history, with the running totals. */
export interface HistoryDay {
  entry: ProgressEntry;
  /** Crosses that day (from the share, when only that's known and the total is). */
  stitches: number;
  /** Crosses done by the end of that day. */
  total: number;
  /** Done by then, 0…1 (null without a total and without shares). */
  done: number | null;
}

/** The entries in date order, with crosses and shares filled in from each other where the total allows. */
export function history(entries: readonly ProgressEntry[], total: number | null): HistoryDay[] {
  let sum = 0, share = 0;
  return [...entries].sort((a, b) => a.day.localeCompare(b.day)).map((entry) => {
    const stitches = entry.stitches ?? (entry.done !== undefined && total ? Math.round(entry.done * total) : 0);
    sum += stitches;
    share += entry.done ?? (total ? stitches / total : 0);
    return { entry, stitches, total: sum, done: total ? Math.min(1, sum / total) : share || null };
  });
}

/** Spans a project spent paused (from its status changes), days. */
export function pausedSpans(events: readonly { day: string; status: Status }[] | undefined, until: string): [string, string][] {
  const out: [string, string][] = [];
  let from: string | null = null;
  for (const e of [...(events ?? [])].sort((a, b) => a.day.localeCompare(b.day))) {
    if (e.status === "paused" && !from) from = e.day;
    else if (e.status !== "paused" && from) {
      out.push([from, e.day]);
      from = null;
    }
  }
  if (from) out.push([from, until]);
  return out;
}

/** Calendar days from `a` to `b` (inclusive of a), paused spans left out. */
function activeDays(a: string, b: string, paused: [string, string][]): number {
  let n = daysBetween(a, b) + 1;
  for (const [x, y] of paused) {
    const from = x > a ? x : a, to = y < b ? y : b;
    if (to > from) n -= daysBetween(from, to);
  }
  return Math.max(1, n);
}

export interface Pace {
  /** Crosses a day over the last 4 weeks (calendar days, paused ones left out); null with too little to go on. */
  recent: number | null;
  /** …over the whole project. */
  overall: number | null;
}

/** Too little to go on: under a week of history, or fewer than 3 entries. */
const ENOUGH = { days: 7, entries: 3 };

export function pace(days: readonly HistoryDay[], paused: [string, string][], until: string): Pace {
  if (days.length < ENOUGH.entries) return { recent: null, overall: null };
  const first = days[0]!.entry.day;
  if (daysBetween(first, until) + 1 < ENOUGH.days) return { recent: null, overall: null };
  const from = addDays(until, -27);
  const recentDays = days.filter((d) => d.entry.day >= from);
  const sum = (list: readonly HistoryDay[]) => list.reduce((n, d) => n + d.stitches, 0);
  return {
    recent: recentDays.length ? sum(recentDays) / activeDays(from > first ? from : first, until, paused) : 0,
    overall: sum(days) / activeDays(first, until, paused),
  };
}

export interface Forecast {
  /** The day it'd be done at the recent pace (or the overall one). */
  day: string;
  /** The range from the two paces, when they differ. */
  early: string;
  late: string;
}

/** When it'd be done: crosses left ÷ pace; none without a total, a pace, or when it's paused or done. */
export function forecast(left: number, p: Pace, from: string): Forecast | null {
  const paces = [p.recent, p.overall].filter((x): x is number => !!x && x > 0);
  if (left <= 0 || !paces.length) return null;
  const at = (perDay: number) => addDays(from, Math.ceil(left / perDay));
  const day = at(paces[0]!), ends = paces.map(at).sort();
  return { day, early: ends[0]!, late: ends[ends.length - 1]! };
}

/** Crosses a day taken when there's nothing of one's own to go on yet (B53). */
export const DEFAULT_PACE = 400;
/** How far back one's usual pace looks: the last 12 weeks. */
const USUAL_WEEKS = 12;

/**
 * One's usual pace, over all projects (B53): crosses a day in the last 12 weeks — from the first day logged in them
 * to today, days off counted (as a project's pace). Days logged only as a share have no crosses and aren't counted.
 * Null with too little to go on (as a project's: under a week, or fewer than 3 days).
 */
export function usualPace(all: Iterable<readonly ProgressEntry[]>, until: string): number | null {
  const from = addDays(until, -(USUAL_WEEKS * 7 - 1));
  const days = new Set<string>();
  let sum = 0;
  for (const list of all)
    for (const e of list)
      if (e.stitches && e.day >= from && e.day <= until) {
        days.add(e.day);
        sum += e.stitches;
      }
  if (days.size < ENOUGH.entries) return null;
  const first = [...days].sort()[0]!;
  const span = daysBetween(first, until) + 1;
  return span < ENOUGH.days ? null : sum / span;
}

/** Days of stitching left at a pace (B53): a project's own, else one's usual, else DEFAULT_PACE. */
export const daysLeft = (left: number, perDay: number | null): number => (left > 0 ? Math.ceil(left / (perDay && perDay > 0 ? perDay : DEFAULT_PACE)) : 0);

/** What-if: the day at a pace; and the pace to be done by a day. */
export const dayAtPace = (left: number, perDay: number, from: string) => (perDay > 0 && left > 0 ? addDays(from, Math.ceil(left / perDay)) : null);
export const paceToFinishBy = (left: number, by: string, from: string) => {
  const n = daysBetween(from, by);
  return n > 0 && left > 0 ? Math.ceil(left / n) : null;
};

/** Days stitched in a row, the longest and the one going now (a day off ends one; today not stitched yet doesn't). */
export function streaks(days: readonly string[], until: string): { longest: number; current: number } {
  const set = [...new Set(days)].sort();
  let longest = 0, run = 0, prev: string | null = null;
  for (const d of set) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  const last = set[set.length - 1];
  const current = last && daysBetween(last, until) <= 1 ? run : 0;
  return { longest, current };
}
