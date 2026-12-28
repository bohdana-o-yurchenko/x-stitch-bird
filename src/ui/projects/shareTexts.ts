/* A picture to share's words, in the page's language. */

import type { useTranslations } from "next-intl";
import { today } from "@/core/projects/progress";
import type { ShareTexts } from "@/render/share/types";
import { formatDate, formatNumber } from "../kit";
import { percent } from "../common/progressFormat";
import type { ShareData } from "./Share";
import { monthName, monthWeeks } from "./StatsMonthView";

export function shareTexts(data: ShareData, t: ReturnType<typeof useTranslations<"projectsPage">>, locale: string): ShareTexts {
  const n = (v: number) => formatNumber(v, locale);
  // a day without its year, unless that isn't this one
  const dayOf = (d: string | number) => formatDate(d, new Date(d).getUTCFullYear() === Number(today().slice(0, 4)) ? "dayMonth" : "dayLong", locale);
  const datesLine = () => {
    if (data.kind !== "project" || !data.days) return null;
    const { started, finished } = data.project;
    if (!started || !finished) return null;
    const stitched = data.history.length;
    // the days with crosses, else (no diary) how many it took
    return `${stitched ? `${n(stitched)} ${t("shareStatDays", { n: stitched })}` : `${n(data.days)} ${t("shareStatDaysTaken", { n: data.days })}`}, ${dayOf(started)} — ${dayOf(finished)}`;
  };
  return {
    title: data.kind === "year" ? (data.year === null ? t("shareAllTitle") : t("shareYearTitle", { year: data.year }))
      : data.kind === "month" ? t("shareMonthTitle", { month: `${monthName(data.stats.month, locale)} ${data.stats.month.slice(0, 4)}` }) : "",
    crossesLabel: t("shareCrosses"),
    finishedLabel: (k) => t("shareStatFinished", { n: k }),
    daysLabel: (k) => t("shareStatDays", { n: k }),
    streakLabel: (k) => t("shareStatStreak", { n: k }),
    paceLabel: t("shareStatPace"),
    picturesLabel: t("sharePicturesLabel"),
    coloursLabel: t("shareColoursLabel"),
    inProgress: t("shareInProgress"),
    finishedTitle: t("shareFinishedTitle"),
    crossesWord: (k) => t("shareStatCrosses", { n: k }),
    doneOf: data.kind === "project" ? (data.total ? t("shareDoneOf", { done: n(data.done), total: n(data.total) }) : t("shareDone", { done: n(data.done) })) : "",
    forecast: data.kind === "project" && data.forecast ? t("shareForecast", { date: dayOf(data.forecast) }) : null,
    monthsLabel: t("shareMonthsLabel"),
    historyLine: data.kind === "project" ? t("shareHistoryLine", { days: data.history.length, best: n(data.best) }) : "",
    datesLine: datesLine(),
    bestLine: data.kind === "project" ? `${t("shareStatBest")} ${n(data.best)}` : "",
    date: formatDate(Date.now(), "dayLong", locale),
    month: (m) => formatDate(m.slice(0, 7), "monthShort", locale).replace(/\.$/, ""),
    day: (d, year) => formatDate(d, "dayShort", locale, { year: !!year }),
    bestLabel: t("shareStatBest"),
    today: today(),
    brand: t("shareBrand"),
    footer: t("shareFooter"),
    n,
    percent: (share) => percent(share, locale),
    calendar: data.kind === "month" ? monthWeeks(data.stats.month, locale) : null,
  };
}
