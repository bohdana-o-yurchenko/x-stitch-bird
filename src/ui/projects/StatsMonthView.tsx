"use client";

import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { dayProjects, daySlots } from "@/core/projects/dayPictures";
import type { MonthDay, MonthStats } from "@/core/projects/stats";
import type { PatternSummary } from "@/editor/types";
import { Link } from "@/i18n/navigation";
import { projectHref } from "./projectHref";
import s from "./stats.module.css";
import { weekStart, formatDate, formatNumber, Icon } from "../kit";

const DAY = 86_400_000;

/** A project's picture in a day: connected, so it is given to the view. */
type DayPictureOf = (p: Project, pattern: PatternSummary | undefined, style: React.CSSProperties) => React.ReactNode;

/** "December" and "2026" of a month "2026-12", as the language says them (the month on its own: uk "грудень"). */
export function monthName(month: string, locale: string) {
  return formatDate(month.slice(0, 7), "monthName", locale);
}

/** The month's weeks: the days in their places, `null` before the 1st (Monday or Sunday first, as the language has it). */
export function monthWeeks(month: string, locale: string): { weekdays: string[]; cells: (string | null)[] } {
  const first = weekStart(locale);
  const start = Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1, 1);
  const count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const lead = (new Date(start).getUTCDay() - first + 7) % 7;
  // 4 Jan 1970 was a Sunday
  const weekdays = Array.from({ length: 7 }, (_, i) => formatDate(new Date((3 + ((first + i) % 7)) * DAY).toISOString().slice(0, 10), "weekdayShort", locale));
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10))];
  return { weekdays, cells };
}

/**
 * A month of stitching as a calendar (the month view): each day the pictures of what was stitched that day (up to three,
 * more as "+N"), its crosses under it, ✓ when one was finished. A day leads to the project stitched most.
 */
export function MonthCalendar({ stats, today, patterns, picture }: { stats: MonthStats; today: string; patterns: PatternSummary[] | null; picture: DayPictureOf }) {
  const locale = useLocale();
  const { weekdays, cells } = monthWeeks(stats.month, locale);
  const patternOf = (p: Project) => (p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined);
  return (
    <div className={s.month} data-testid="stats-month-calendar">
      {weekdays.map((w, i) => <span key={`w${i}`} className={s.monthWeekday} aria-hidden>{w}</span>)}
      {cells.map((day, i) => day === null
        ? <span key={`e${i}`} aria-hidden />
        : <DayCell key={day} day={day} data={stats.days.get(day)} today={day === today} future={day > today} patternOf={patternOf} picture={picture} locale={locale} />)}
    </div>
  );
}

function DayCell({ day, data, today, future, patternOf, picture, locale }: { day: string; data: MonthDay | undefined; today: boolean; future: boolean; patternOf: (p: Project) => PatternSummary | undefined; picture: DayPictureOf; locale: string }) {
  const t = useTranslations("projectsPage");
  const n = (v: number) => formatNumber(v, locale);
  const { shown, more } = dayProjects(data);
  const top = shown[0];
  const label = formatDate(day, "dayMonth", locale);
  const tip = data ? [label, ...data.projects.map((x) => `${x.project.name}: ${t("crossesN", { n: n(x.stitches) })}`), ...data.finished.map((p) => `✓ ${p.name}`)].join("\n") : label;
  const body = (
    <>
      <span className={s.mdayHead}>
        <span className={s.mdayNum}>{+day.slice(8)}</span>
        {!!data?.finished.length && <span className={s.mdayDone} role="img" aria-label={t("status_done")}><Icon name="check" size="sm" /></span>}
      </span>
      {shown.length ? (
        <span className={s.mdayPics} data-count={shown.length}>
          {shown.map((p, i) => {
            const [x, y, w, h] = daySlots(shown.length, 0.06)[i]!;
            return <Fragment key={p.id}>{picture(p, patternOf(p), { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` })}</Fragment>;
          })}
          {more > 0 && <span className={s.mdayMore} aria-label={t("statsMoreProjects", { n: more })}>+{more}</span>}
        </span>
      ) : null}
      {!!data?.crosses && <b className={s.mdayCount}>{n(data.crosses)}</b>}
    </>
  );
  const attrs = { className: s.mday, title: tip, "data-day": day, "data-on": !!data?.crosses || undefined, "data-today": today || undefined, "data-future": future || undefined };
  return top ? <Link href={projectHref(top)} {...attrs} data-testid="stats-day">{body}</Link> : <span {...attrs}>{body}</span>;
}
