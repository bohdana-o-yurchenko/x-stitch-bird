import { history, streaks, totalOf, type ProgressEntry } from "./progress";
import { projectColours } from "./projectColours";
import type { Project } from "./projects";
import { catalogueHex, crossDays, dayOf, fastestOf, hourly, usedIn, yearOf, type YearStats } from "./stats";

/*
 * My stats' page (SPEC §15.75): a month, a year and all time in one shape, worked out from the projects and their logged days.
 * What counts where is as in stats.ts, which the pictures to share are drawn from.
 */

/** A month "2026-12", a year "2026", or all of it. */
export type Period = string | "all";

/** A day of the month, or a month of the year or of all time: there with nothing in it too, and when it is still to come. */
export interface PeriodBar {
  /** "2026-12-07", "2026-12". */
  key: string;
  crosses: number;
  /** Crosses by project id, only those stitched. */
  byProject: Map<string, number>;
  /** Projects finished in it. */
  finished: Project[];
}

export interface PeriodProject {
  project: Project;
  crosses: number;
  /** Days of stitching; 0 for one from before the app. */
  days: number;
  /** How much of all of it is stitched (0…1), while it is being stitched and the period has today in it; null: not said. */
  share: number | null;
}

export interface PeriodStats extends Pick<YearStats, "colours" | "skeins" | "fabrics"> {
  period: Period;
  /** Today is in it. */
  current: boolean;
  bars: PeriodBar[];
  crosses: number;
  /** The last finished first. */
  finished: Project[];
  daysStitched: number;
  longestStreak: number;
  /** Null when no day of stitching is logged. */
  perDay: number | null;
  best: { day: string; crosses: number } | null;
  /** Null when no time is logged. */
  perHour: number | null;
  /** Most crosses first; then, where today is in it, those being stitched without any. */
  projects: PeriodProject[];
  /** Each project's colour (0…7; null: grey), whatever the period; none for one never stitched. */
  colourOf: Map<string, number | null>;
  /** From two finished on. */
  fastest: YearStats["fastest"];
}

const two = (n: number) => String(n).padStart(2, "0");
const monthsOf = (year: number) => Array.from({ length: 12 }, (_, i) => `${String(year).padStart(4, "0")}-${two(i + 1)}`);
/** All time goes back so far at most: a mistyped year ("0202") doesn't make thousands of bars. */
const MAX_YEARS = 60;
const daysIn = (month: string) => new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
const sum = (l: readonly { stitches: number }[]) => l.reduce((n, d) => n + d.stitches, 0);

export function periodStats(projects: readonly Project[], byProject: ReadonlyMap<string, readonly ProgressEntry[]>, period: Period, today: string, fabricHex: (ref: string) => string | null = catalogueHex): PeriodStats {
  const all = crossDays(projects, byProject).filter((d) => d.stitches > 0 || d.minutes > 0);
  const within = (day: string) => period === "all" || day.startsWith(`${period}-`);
  const month = /^\d{4}-\d{2}$/.test(period);
  const mine = all.filter((d) => within(d.day)), logged = mine.filter((d) => !d.whole);
  const finished = projects.filter((p) => p.status === "done" && p.finished !== undefined && within(dayOf(p.finished))).sort((a, b) => b.finished! - a.finished!);

  // the bars: also the empty ones and those to come. All time begins with January of the first year with anything to show
  const bars = new Map<string, PeriodBar>();
  const keys = () => {
    if (month) return Array.from({ length: daysIn(period) }, (_, i) => `${period}-${two(i + 1)}`);
    if (period !== "all") return monthsOf(+period);
    const to = +today.slice(0, 4);
    const from = Math.max(to - MAX_YEARS + 1, Math.min(to, ...mine.map((d) => +d.day.slice(0, 4)), ...finished.map((p) => yearOf(p.finished!))));
    return Array.from({ length: to - from + 1 }, (_, i) => monthsOf(from + i)).flat();
  };
  for (const key of keys()) bars.set(key, { key, crosses: 0, byProject: new Map(), finished: [] });
  const barOf = (day: string) => bars.get(month ? day : day.slice(0, 7));

  const totals = new Map<string, { project: Project; crosses: number; days: Set<string> }>(), byDay = new Map<string, number>();
  for (const d of mine) {
    if (!d.stitches) continue;
    const id = d.project.id, bar = barOf(d.day), total = totals.get(id) ?? { project: d.project, crosses: 0, days: new Set<string>() };
    if (bar) {
      bar.crosses += d.stitches;
      bar.byProject.set(id, (bar.byProject.get(id) ?? 0) + d.stitches);
    }
    total.crosses += d.stitches;
    if (!d.whole) total.days.add(d.day);
    totals.set(id, total);
    if (!d.whole) byDay.set(d.day, (byDay.get(d.day) ?? 0) + d.stitches);
  }
  for (const p of finished) barOf(dayOf(p.finished!))?.finished.push(p);

  const current = within(today);
  const shareOf = (p: Project) => {
    if (!current || p.status !== "active") return null;
    const days = history(byProject.get(p.id) ?? [], totalOf(p));
    return days.length ? days[days.length - 1]!.done : 0;
  };
  const stitched = [...totals.values()].sort((a, b) => b.crosses - a.crosses || a.project.created - b.project.created);
  const idle = current ? projects.filter((p) => p.status === "active" && !totals.has(p.id)).sort((a, b) => a.created - b.created) : [];

  // a day on average: over the month's days so far; in a year and in all time from the first day logged
  const dayList = [...byDay.keys()].sort(), first = dayList[0];
  const last = month ? `${period}-${two(daysIn(period))}` : period === "all" ? today : `${period}-12-31`;
  const end = last > today ? today : last, from = month ? `${period}-01` : first;
  const span = first && from ? Math.max(1, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1) : 0;
  const best = [...byDay].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];

  return {
    period, current,
    bars: [...bars.values()],
    crosses: sum(mine),
    finished,
    daysStitched: dayList.length,
    longestStreak: streaks(dayList, end).longest,
    perDay: span ? Math.round(sum(logged) / span) : null,
    best: best ? { day: best[0], crosses: best[1] } : null,
    perHour: hourly(mine),
    projects: [
      ...stitched.map((t) => ({ project: t.project, crosses: t.crosses, days: t.days.size, share: shareOf(t.project) })),
      ...idle.map((p) => ({ project: p, crosses: 0, days: 0, share: shareOf(p) })),
    ],
    colourOf: projectColours(all),
    ...usedIn(finished, fabricHex),
    fastest: finished.length > 1 ? fastestOf(finished) : null,
  };
}
