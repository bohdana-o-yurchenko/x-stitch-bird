"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { MonthDay, MonthStats } from "@/core/projects/stats";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { projectHref, useProjectPicture } from "./parts";
import s from "./projects.module.css";
import { Preview, weekStart } from "../kit";

const DAY = 86_400_000;

/** "December" and "2026" of a month "2026-12", as the language says them (the month on its own: uk "грудень"). */
export function monthName(month: string, locale: string) {
  const d = Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1, 15);
  return new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(d);
}

/** The month's weeks: the days in their places, `null` before the 1st (Monday or Sunday first, as the language has it). */
export function monthWeeks(month: string, locale: string): { weekdays: string[]; cells: (string | null)[] } {
  const first = weekStart(locale);
  const start = Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1, 1);
  const count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const lead = (new Date(start).getUTCDay() - first + 7) % 7;
  const fmt = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  // 4 Jan 1970 was a Sunday
  const weekdays = Array.from({ length: 7 }, (_, i) => fmt.format((3 + ((first + i) % 7)) * DAY));
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10))];
  return { weekdays, cells };
}

/** At most this many pictures in a day: more projects than that are "+N". */
export const DAY_PICTURES = 3;

/**
 * Where a day's pictures sit in its square, as fractions of it ([x, y, w, h]), `gap` between them: one fills it; two side
 * by side; three — the day's most on the left, the next two stacked on the right.
 */
export function daySlots(k: number, gap: number): [number, number, number, number][] {
  const h = (1 - gap) / 2;
  if (k <= 1) return [[0, 0, 1, 1]];
  if (k === 2) return [[0, 0, h, 1], [h + gap, 0, h, 1]];
  return [[0, 0, h, 1], [h + gap, 0, h, h], [h + gap, h + gap, h, h]];
}

/** The projects a day shows pictures of (most crosses first; a finish with no crosses that day too), and how many more. */
export function dayProjects(data: MonthDay | undefined): { shown: Project[]; more: number } {
  if (!data) return { shown: [], more: 0 };
  const all = data.projects.map((x) => x.project);
  for (const p of data.finished) if (!all.some((x) => x.id === p.id)) all.push(p);
  return { shown: all.slice(0, DAY_PICTURES), more: Math.max(0, all.length - DAY_PICTURES) };
}

/**
 * A month of stitching as a calendar (the month view): each day the pictures of what was stitched that day (up to three,
 * more as "+N"), its crosses under it, ✓ when one was finished. A day leads to the project stitched most.
 */
export function MonthCalendar({ stats, today, lib, patterns }: { stats: MonthStats; today: string; lib: Library; patterns: PatternSummary[] | null }) {
  const locale = useLocale();
  const { weekdays, cells } = monthWeeks(stats.month, locale);
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  return (
    <div className={s.month} data-testid="stats-month-calendar">
      {weekdays.map((w, i) => <span key={`w${i}`} className={s.monthWeekday} aria-hidden>{w}</span>)}
      {cells.map((day, i) => day === null
        ? <span key={`e${i}`} aria-hidden />
        : <DayCell key={day} day={day} data={stats.days.get(day)} today={day === today} future={day > today} lib={lib} patternOf={patternOf} locale={locale} />)}
    </div>
  );
}

function DayCell({ day, data, today, future, lib, patternOf, locale }: { day: string; data: MonthDay | undefined; today: boolean; future: boolean; lib: Library; patternOf: (p: Project) => PatternSummary | undefined; locale: string }) {
  const t = useTranslations("projectsPage");
  const n = (v: number) => v.toLocaleString(locale);
  const { shown, more } = dayProjects(data);
  const top = shown[0];
  const label = new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const tip = data ? [label, ...data.projects.map((x) => `${x.project.name}: ${t("crossesN", { n: n(x.stitches) })}`), ...data.finished.map((p) => `✓ ${p.name}`)].join("\n") : label;
  const body = (
    <>
      <span className={s.mdayHead}>
        <span className={s.mdayNum}>{+day.slice(8)}</span>
        {!!data?.finished.length && <span className={s.mdayMarks}><i aria-label={t("status_done")}>✓</i></span>}
      </span>
      {shown.length ? (
        <span className={s.mdayPics} data-count={shown.length}>
          {shown.map((p, i) => {
            const [x, y, w, h] = daySlots(shown.length, 0.06)[i]!;
            return <DayPicture key={p.id} lib={lib} p={p} pattern={patternOf(p)} style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }} />;
          })}
          {more > 0 && <span className={s.mdayMore} aria-label={t("statsMoreProjects", { n: more })}>+{more}</span>}
        </span>
      ) : <span className={s.mdayBlank} />}
      <b className={s.mdayCount}>{data?.crosses ? n(data.crosses) : ""}</b>
    </>
  );
  const attrs = { className: s.mday, title: tip, "data-day": day, "data-on": !!data?.crosses || undefined, "data-today": today || undefined, "data-future": future || undefined };
  return top ? <Link href={projectHref(top)} {...attrs} data-testid="stats-day">{body}</Link> : <span {...attrs}>{body}</span>;
}

function DayPicture({ lib, p, pattern, style }: { lib: Library; p: Project; pattern: PatternSummary | undefined; style: React.CSSProperties }) {
  const pic = useProjectPicture(lib, p, pattern);
  return <Preview className={s.mdayPic} style={style} alt={p.name} src={pic.src} fit={pic.photo ? "cover" : "contain"} grow pixelated={!pic.photo} loading={!pic.src && (!!p.image || !!pattern)} fallback={<span className={s.mdayInitial}>{p.name.slice(0, 1)}</span>} />;
}
