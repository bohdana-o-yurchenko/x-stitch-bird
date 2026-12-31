import { skeinMetres } from "../calculator/skeins";
import { catalogueFabric, lookHex } from "../fabrics/fabrics";
import { history, streaks, totalOf, type ProgressEntry } from "./progress";
import type { Project } from "./projects";

/*
 * My stats (SPEC §15.75): a year of stitching — or all of it — worked out from the projects and their logged days,
 * nothing stored. Crosses count on the day they were logged; a finished project with no days logged (one added from
 * before the app) counts its crosses on its finish day. Colours, skeins and fabrics used come from finished projects.
 */

export interface MonthRow {
  /** "2026-03". */
  month: string;
  /** Crosses by project id. */
  byProject: Map<string, number>;
  started: number;
  finished: number;
}

export interface YearStats {
  /** Years that have anything in them, newest first. */
  years: number[];
  crosses: number;
  daysStitched: number;
  longestStreak: number;
  minutes: number;
  /** Crosses an hour, when time was logged. */
  perHour: number | null;
  /** Crosses a day over the year's days (from the first logged day to the year's end or today). */
  perDay: number | null;
  started: Project[];
  finished: Project[];
  months: MonthRow[];
  /** Colours used most (finished projects' floss): metres, skeins. */
  colours: { ref: string; brand: string; code: string; name: string; hex: string; metres: number }[];
  skeins: number;
  /** `hex`: its colour as the app draws it (left out while it isn't known). */
  fabrics: { name: string; n: number; hex?: string }[];
  /** The finished project done fastest: crosses a day from start to finish. */
  fastest: { project: Project; perDay: number } | null;
}

export const yearOf = (ms: number) => new Date(ms).getFullYear();
/** The calendar day of a moment, "2026-03-14". */
export const dayOf = (ms: number) => {
  const d = new Date(ms), z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

/** Crosses of one project on one day (`whole`: a finished project's crosses all on its finish day — not a day of stitching). */
export interface CrossDay {
  project: Project;
  day: string;
  stitches: number;
  minutes: number;
  whole: boolean;
}

/** Every day a cross was stitched, by project: logged days, or a finished project's crosses on its finish day. */
export function crossDays(projects: readonly Project[], byProject: ReadonlyMap<string, readonly ProgressEntry[]>): CrossDay[] {
  const out: CrossDay[] = [];
  for (const p of projects) {
    const entries = byProject.get(p.id) ?? [];
    if (entries.length) for (const d of history(entries, totalOf(p))) out.push({ project: p, day: d.entry.day, stitches: d.stitches, minutes: d.entry.minutes ?? 0, whole: false });
    else if (p.status === "done" && p.finished && totalOf(p)) out.push({ project: p, day: dayOf(p.finished), stitches: totalOf(p)!, minutes: 0, whole: true });
  }
  return out;
}

/** Crosses an hour, only from the days whose time was logged. */
export function hourly(days: readonly CrossDay[]): number | null {
  const minutes = days.reduce((n, d) => n + d.minutes, 0);
  return minutes ? Math.round(days.filter((d) => d.minutes > 0).reduce((n, d) => n + d.stitches, 0) / (minutes / 60)) : null;
}

/** What went into the finished: the colours used most, skeins in all, the fabrics. */
export function usedIn(finished: readonly Project[], fabricHex: (ref: string) => string | null): Pick<YearStats, "colours" | "skeins" | "fabrics"> {
  const colours = new Map<string, YearStats["colours"][number]>();
  let skeins = 0;
  const fabrics = new Map<string, { n: number; hex?: string }>();
  for (const p of finished) {
    for (const t of p.needs?.threads ?? []) {
      const c = colours.get(t.ref) ?? { ref: t.ref, brand: t.brand, code: t.code, name: t.name, hex: t.hex, metres: 0 };
      c.metres += t.metres;
      colours.set(t.ref, c);
      skeins += Math.ceil(t.metres / skeinMetres(t) - 1e-9);
    }
    const f = p.needs?.fabric;
    if (f && f.base === "fabric") {
      const name = f.name ?? `${f.count} ct`;
      const was = fabrics.get(name), hex = was?.hex ?? (f.ref ? fabricHex(f.ref) : null);
      fabrics.set(name, { n: (was?.n ?? 0) + 1, ...(hex ? { hex } : {}) });
    }
  }
  return {
    colours: [...colours.values()].sort((a, b) => b.metres - a.metres).slice(0, 12),
    skeins,
    fabrics: [...fabrics].map(([name, f]) => ({ name, ...f })).sort((a, b) => b.n - a.n),
  };
}

/** The one done fastest: crosses a day from its start to its finish. */
export const fastestOf = (finished: readonly Project[]): YearStats["fastest"] => finished
  .map((p) => ({ project: p, total: totalOf(p), daysTaken: p.started && p.finished ? Math.max(1, Math.round((p.finished - p.started) / 86_400_000)) : 0 }))
  .filter((x) => x.total && x.daysTaken)
  .map((x) => ({ project: x.project, perDay: x.total! / x.daysTaken }))
  .sort((a, b) => b.perDay - a.perDay)[0] ?? null;

/** A catalogue fabric's colour; one's own are known to the page alone. */
export const catalogueHex = (ref: string) => lookHex(catalogueFabric(ref)?.look ?? null);

const yearsOf = (projects: readonly Project[], days: readonly CrossDay[]) =>
  [...new Set([...days.map((d) => Number(d.day.slice(0, 4))), ...projects.flatMap((p) => [p.started, p.finished].filter((x): x is number => !!x).map(yearOf))])].sort((a, b) => b - a);
/** The years that have anything in them, newest first. */
export const statsYears = (projects: readonly Project[], byProject: ReadonlyMap<string, readonly ProgressEntry[]>) => yearsOf(projects, crossDays(projects, byProject));

export function yearStats(projects: readonly Project[], byProject: ReadonlyMap<string, readonly ProgressEntry[]>, year: number | null, today: string, fabricHex: (ref: string) => string | null = catalogueHex): YearStats {
  const days = crossDays(projects, byProject);
  const inYear = (day: string) => year === null || day.startsWith(`${year}-`);
  const inYearMs = (ms: number | undefined) => ms !== undefined && (year === null || yearOf(ms) === year);
  const years = yearsOf(projects, days);

  const mine = days.filter((d) => inYear(d.day));
  const crosses = mine.reduce((n, d) => n + d.stitches, 0);
  const minutes = mine.reduce((n, d) => n + d.minutes, 0);
  // days of stitching: logged days only (a past project's crosses on its finish day aren't one)
  const logged = mine.filter((d) => !d.whole);
  const dayList = logged.filter((d) => d.stitches > 0).map((d) => d.day);
  const first = [...dayList].sort()[0];
  const end = year === null || `${year}-12-31` > today ? today : `${year}-12-31`;
  const span = first ? Math.max(1, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / 86_400_000) + 1) : 0;

  const started = projects.filter((p) => inYearMs(p.started));
  const finished = projects.filter((p) => p.status === "done" && inYearMs(p.finished));

  const months = new Map<string, MonthRow>();
  const month = (m: string) => {
    if (!months.has(m)) months.set(m, { month: m, byProject: new Map(), started: 0, finished: 0 });
    return months.get(m)!;
  };
  for (const d of mine) {
    const row = month(d.day.slice(0, 7));
    row.byProject.set(d.project.id, (row.byProject.get(d.project.id) ?? 0) + d.stitches);
  }
  for (const p of started) month(dayOf(p.started!).slice(0, 7)).started++;
  for (const p of finished) month(dayOf(p.finished!).slice(0, 7)).finished++;

  return {
    years,
    crosses,
    daysStitched: new Set(dayList).size,
    longestStreak: streaks(dayList, end).longest,
    minutes,
    perHour: hourly(mine),
    perDay: span ? Math.round(logged.reduce((n, d) => n + d.stitches, 0) / span) : null,
    started,
    finished,
    months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
    ...usedIn(finished, fabricHex),
    fastest: fastestOf(finished),
  };
}

/** A day of a month (the month view's calendar): its crosses, and the projects they went to, most first. */
export interface MonthDay {
  day: string;
  crosses: number;
  projects: { project: Project; stitches: number }[];
  /** Projects finished that day. */
  finished: Project[];
  /** Only a past project's crosses, put on its finish day — not a day of stitching. */
  whole: boolean;
}

export interface MonthStats {
  /** "2026-12". */
  month: string;
  /** The days with anything in them, by "YYYY-MM-DD". */
  days: Map<string, MonthDay>;
  crosses: number;
  daysStitched: number;
  longestStreak: number;
  /** Crosses a day over the month's days so far (to today in the month going now). */
  perDay: number | null;
  /** The day with the most crosses stitched. */
  best: MonthDay | null;
  finished: Project[];
  /** The projects stitched in the month, most crosses first. */
  projects: { project: Project; stitches: number }[];
}

/** One month of stitching, day by day (the month view and its share picture): worked out as the year is. */
export function monthStats(projects: readonly Project[], byProject: ReadonlyMap<string, readonly ProgressEntry[]>, month: string, today: string): MonthStats {
  const mine = crossDays(projects, byProject).filter((d) => d.day.startsWith(`${month}-`) && d.stitches > 0);
  const finished = projects.filter((p) => p.status === "done" && p.finished !== undefined && dayOf(p.finished).startsWith(`${month}-`));
  const days = new Map<string, MonthDay>();
  const of = (day: string) => {
    if (!days.has(day)) days.set(day, { day, crosses: 0, projects: [], finished: [], whole: true });
    return days.get(day)!;
  };
  const totals = new Map<string, { project: Project; stitches: number }>();
  for (const d of mine) {
    const row = of(d.day);
    row.crosses += d.stitches;
    row.whole &&= d.whole;
    const at = row.projects.find((x) => x.project.id === d.project.id);
    if (at) at.stitches += d.stitches;
    else row.projects.push({ project: d.project, stitches: d.stitches });
    const t = totals.get(d.project.id) ?? { project: d.project, stitches: 0 };
    t.stitches += d.stitches;
    totals.set(d.project.id, t);
  }
  for (const p of finished) of(dayOf(p.finished!)).finished.push(p);
  for (const row of days.values()) row.projects.sort((a, b) => b.stitches - a.stitches);

  const logged = mine.filter((d) => !d.whole);
  const dayList = [...new Set(logged.map((d) => d.day))];
  const last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).toISOString().slice(0, 10);
  const end = last > today ? today : last;
  const span = end >= `${month}-01` ? Number(end.slice(8, 10)) : 0;
  const stitched = [...days.values()].filter((d) => !d.whole);
  return {
    month,
    days,
    crosses: mine.reduce((n, d) => n + d.stitches, 0),
    daysStitched: dayList.length,
    longestStreak: streaks(dayList, end).longest,
    perDay: span && logged.length ? Math.round(logged.reduce((n, d) => n + d.stitches, 0) / span) : null,
    best: stitched.sort((a, b) => b.crosses - a.crosses)[0] ?? null,
    finished,
    projects: [...totals.values()].sort((a, b) => b.stitches - a.stitches),
  };
}
