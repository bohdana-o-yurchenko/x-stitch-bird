"use client";

/* My stats' words and numbers as its views show them: the language's only, no data is read here. */

import { useLocale, useTranslations } from "next-intl";
import type { monthStats, yearStats } from "@/core/projects/stats";
import type { Figure } from "../common/Figures";
import { monthName } from "./StatsMonthView";
import { formatDate, formatNumber } from "../kit";

/** The panel's numbers of a year or all time; zeros stand for the places while it's read. */
export function useYearFigures(y: ReturnType<typeof yearStats> | null): Figure[] {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  return [
    { icon: "stitch" as const, value: n(y?.crosses ?? 0), label: t("figCrosses") },
    { icon: "done" as const, value: n(y?.finished.length ?? 0), label: t("figFinished") },
    { icon: "cal" as const, value: n(y?.daysStitched ?? 0), label: t("figDays") },
    { icon: "checks" as const, value: n(y?.longestStreak ?? 0), label: t("figStreak") },
    ...(!y || y.perDay !== null ? [{ icon: "stats" as const, value: n(y?.perDay ?? 0), label: t("figPerDay") }] : []),
    ...(!y || y.perHour !== null ? [{ icon: "clock" as const, value: n(y?.perHour ?? 0), label: t("figPerHour") }] : []),
  ];
}

/** The panel's numbers of a month. */
export function useMonthFigures(m: ReturnType<typeof monthStats> | null): Figure[] {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  return [
    { icon: "stitch", value: n(m?.crosses ?? 0), label: t("figCrosses") },
    { icon: "cal", value: n(m?.daysStitched ?? 0), label: t("figDays") },
    { icon: "checks", value: n(m?.longestStreak ?? 0), label: t("figStreak") },
    { icon: "stats", value: m && m.perDay !== null ? n(m.perDay) : "—", label: t("figPerDay") },
    { icon: "pulse", value: m?.best ? n(m.best.crosses) : "—", label: m?.best ? t("figBestDay", { day: formatDate(m.best.day, "dayShort", locale) }) : t("figBest") },
    { icon: "done", value: n(m?.finished.length ?? 0), label: t("figFinished") },
  ];
}

/** "Мій грудень 2026 у вишивці". */
export function useMonthTitle(month: string, locale: string) {
  const t = useTranslations("projectsPage");
  const title = t("statsMonth", { month: monthName(month, locale), year: month.slice(0, 4) });
  return title.charAt(0).toLocaleUpperCase(locale) + title.slice(1);
}
