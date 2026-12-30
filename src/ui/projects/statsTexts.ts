"use client";

/* My stats' words and numbers as its views show them: the language's only, no data is read here. */

import { useLocale, useTranslations } from "next-intl";
import type { PeriodStats } from "@/core/projects/period";
import type { GraphBar, GraphSeries } from "../charts/PeriodGraph";
import type { Figure } from "../common/Figures";
import { useFormat } from "../common/useFormat";
import { monthLetters, monthName } from "./monthWords";
import { projectHref } from "./projectHref";

const isMonth = (period: string) => period.length === 7;

/** The panel's seven numbers, the same in one order whatever the period; the last three only when there is something to count from. Zeros stand for their places while it's read. */
export function usePeriodFigures(st: PeriodStats | null): Figure[] {
  const t = useTranslations("projectsPage");
  const f = useFormat(), n = f.number;
  const some = (icon: "stats" | "pulse" | "clock", v: number | null | undefined, label: string): Figure[] => (st && v == null ? [] : [{ icon, value: n(v ?? 0), label }]);
  return [
    { icon: "stitch", value: n(st?.crosses ?? 0), label: t("figCrosses") },
    { icon: "done", value: n(st?.finished.length ?? 0), label: t("figFinished") },
    { icon: "cal", value: n(st?.daysStitched ?? 0), label: t("figDays") },
    { icon: "checks", value: n(st?.longestStreak ?? 0), label: t("figStreak") },
    ...some("stats", st?.perDay, t("figPerDay")),
    ...some("pulse", st?.best?.crosses, st?.best ? t("figBestDay", { day: f.date(st.best.day, "dayShort") }) : t("figBest")),
    ...some("clock", st?.perHour, t("figPerHour")),
  ];
}

/** "Мій грудень 2026 у вишивці", "Мій 2026 у вишивці", "Уся моя вишивка". */
export function useStatsTitle(month: string | null, year: number | null) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  if (!month) return year === null ? t("statsAll") : t("statsYear", { year });
  const title = t("statsMonth", { month: monthName(month, locale), year: month.slice(0, 4) });
  return title.charAt(0).toLocaleUpperCase(locale) + title.slice(1);
}

/** The period's own words: over the graph, over the projects, and instead of the graph when no cross is logged. */
export function usePeriodWords(period: string) {
  const t = useTranslations("projectsPage");
  if (isMonth(period)) return { graph: t("crossesADay"), projects: t("projectsOfMonth"), none: t("statsMonthEmpty") };
  if (period === "all") return { graph: t("crossesAMonth"), projects: t("projectsOfAll"), none: t("statsAllEmpty") };
  return { graph: t("crossesAMonth"), projects: t("projectsOfYear"), none: t("statsYearEmpty") };
}

/** The graph of a period: its bars and, most crosses first, its projects with their colours. A day leads to the project stitched most, a month to itself. */
export function usePeriodGraph(st: PeriodStats): { bars: GraphBar[]; series: GraphSeries[] } {
  const f = useFormat(), { locale } = f;
  const byId = new Map(st.projects.map((p) => [p.project.id, p.project]));
  const series = st.projects.filter((p) => p.crosses).map(({ project: p }) => ({ key: p.id, name: p.name, colour: st.colourOf.get(p.id) ?? null }));
  const bars = st.bars.map((b): GraphBar => {
    const rest = { key: b.key, values: b.byProject, done: b.finished.map((p) => ({ key: p.id, name: p.name })) };
    if (isMonth(b.key)) {
      const year = b.key.slice(0, 4), all = st.period === "all";
      return { ...rest, label: monthLetters(b.key, locale), small: all && b.key.endsWith("-01") ? year : undefined, name: all ? `${monthName(b.key, locale)} ${year}` : monthName(b.key, locale), href: `/projects/stats/${b.key}` };
    }
    const weekday = f.date(b.key, "weekdayShort"), weekend = [0, 6].includes(new Date(`${b.key}T12:00:00Z`).getUTCDay());
    const most = [...b.byProject].sort((x, y) => y[1] - x[1])[0];
    return { ...rest, label: String(+b.key.slice(8)), small: weekend ? weekday : undefined, weekend, name: `${f.date(b.key, "dayMonth")}, ${weekday}`, href: most ? projectHref(byId.get(most[0])!) : "/projects/stats" };
  });
  return { bars, series };
}
