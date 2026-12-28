"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { dayAtPace, daysBetween, type HistoryDay } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { Bars, ProgressLine } from "../charts/Charts";
import { ui } from "../common/widgets";
import s from "./projectPage.module.css";
import { Button, Card, formatDate, formatNumber, Meter, MoreMenu, NumberField, Tabs } from "../kit";
import { percent } from "../common/progressFormat";
import type { useProgressLog } from "./useProgressLog";

const longDate = (d: string, locale: string) => formatDate(d, "dayLong", locale);
const monthOf = (d: string, locale: string) => formatDate(d, "month", locale);
const nf = (locale: string) => (n: number) => formatNumber(n, locale);

type Log = ReturnType<typeof useProgressLog>;

/**
 * A started project's Progress tab (SPEC §15.77, §15.92): how far it is, today's crosses typed right there
 * (`quickLog`), the forecast with *what if* (at so many a day → done when), the chart by day or by week with the pace
 * under it, and the last days (`recent`). *Share…* and (⋯) another app's progress stand on the tabs' line (`end`).
 * A point of the chart shows its day in the diary.
 */
export function ProgressCardView({ p, canEdit, log, quickLog, shareDialog, recent, end, onPick, onShare, onImport, onWhatIf, onBy }: {
  p: Project;
  canEdit: boolean;
  log: Pick<Log, "g" | "todays" | "done" | "share" | "perDay" | "askWhatIf" | "yearEnd" | "whatIf" | "by">;
  /** Today's crosses, typed (connected part). */
  quickLog: ReactNode;
  /** The share dialog, while it's open. */
  shareDialog: ReactNode;
  /** The last days of the diary (connected part). */
  recent: ReactNode;
  end: HTMLElement | null;
  onPick: (day: string) => void;
  onShare: () => void;
  onImport: () => void;
  onWhatIf: (v: string) => void;
  onBy: (by: "day" | "week") => void;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = nf(locale);
  const { g, todays, done, share, perDay, askWhatIf, yearEnd, whatIf, by } = log;
  const weeks = weekly(g.days, locale);
  const stats = [
    g.pace.overall ? t("paceLine", { n: n(Math.round(g.pace.overall)) }) : null,
    g.days.length ? t("daysStitched", { n: g.days.length }) : null,
    g.days.length ? t("bestDay", { n: n(Math.max(...g.days.map((d) => d.stitches))) }) : null,
  ].filter(Boolean).join(" · ");
  const figure = g.total ? done : g.done;

  return (
    <div className={s.progress} data-testid="progress-card">
      {end && createPortal(<>
        {(g.done > 0 || p.status === "done") && <Button icon="share" onClick={onShare} testId="share-project">{t("share")}</Button>}
        {canEdit && <MoreMenu label={t("moreFor", { name: t("progressTitle") })} of={t("progressTitle")} testId="progress-more"
          items={[{ label: t("progressFromFile"), icon: "clock", hint: t("progressFromFileTitle"), onClick: onImport, testId: "import-progress" }]} />}
      </>, end)}

      <div data-testid="progress">
        {share !== null ? (
          <Meter size="big" words="main" label={t("progressTitle")} value={Math.round(share * 100)}
            left={<><b>{n(figure)}</b> {t("ofTotal", { total: n(g.total!) })}{todays && <em>{t("plusToday", { n: n(todays.stitches) })}</em>}</>}
            right={<>{percent(share, locale).replace(/\s*%/, "")}<small>%</small></>} />
        ) : <p className={s.line}>{g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}{todays && <span className={s.today}>{t("plusToday", { n: n(todays.stitches) })}</span>}</p>}
      </div>

      {canEdit && p.status === "active" && <Card block className={s.out}>{quickLog}</Card>}

      {/* the forecast, always said — when there's none, why (SPEC §15.82); what if, under it */}
      {p.status !== "done" && (
        <Card section icon="cal" title={t("forecastLabel")} testId="forecast">
          <p className={s.line}>
            {g.forecast ? <span>{t("forecastLine", { date: longDate(g.forecast.day, locale), days: Math.max(1, daysBetween(g.until, g.forecast.day)), range: monthOf(g.forecast.early, locale) !== monthOf(g.forecast.late, locale) ? t("forecastRange", { from: monthOf(g.forecast.early, locale), to: monthOf(g.forecast.late, locale) }) : "" })}</span>
              : <span className={ui.hint}>{t(p.status === "paused" ? "forecastPaused" : !g.total ? "forecastNoTotal" : !g.days.length ? "forecastNoDays" : "tooLittle")}</span>}
          </p>
          {askWhatIf && (
            <p className={s.line} title={yearEnd ? t("whatIfYearEnd", { n: n(yearEnd) }) : undefined}>
              <span>{t("whatIfAt")}</span>
              <NumberField className={s.whatIfInput} min={1} value={whatIf} placeholder={yearEnd ? String(yearEnd) : "500"} onChange={onWhatIf} label={t("whatIfTitle")} testId="what-if" />
              <span>{t("whatIfPerDay")}</span>
              {perDay > 0 && <b>{t("whatIfDone", { date: longDate(dayAtPace(g.left, perDay, g.until)!, locale) })}</b>}
            </p>
          )}
        </Card>
      )}

      {g.days.length > 0 && (
        <Card block className={s.out}>
          {weeks.length > 1 && (
            <Tabs size="sm" soft className={s.chartTabs} label={t("progressTitle")} value={by} onChange={onBy}
              options={(["day", "week"] as const).map((v) => ({ value: v, label: t(v === "day" ? "byDayTitle" : "byWeek"), testId: `chart-${v}` }))} />
          )}
          {by === "week" && weeks.length > 1 ? <Bars label={t("perWeek")} bars={weeks} /> : (
            <ProgressLine locale={locale} label={t("chartLabel", { name: p.name })} target={g.total} forecast={g.forecast} paused={g.paused} onPick={onPick}
              points={g.days.map((d) => ({ day: d.entry.day, value: d.total, tip: <>{longDate(d.entry.day, locale)}<br /><b>+{n(d.stitches)}</b> · {n(d.total)}{d.done !== null ? ` · ${percent(d.done, locale)}` : ""}</> }))} />
          )}
          {stats && <p className={ui.hint}>{stats}</p>}
        </Card>
      )}

      {recent}
      {shareDialog}
    </div>
  );
}

/** Crosses a week (Monday-started weeks), for the bars. */
function weekly(days: readonly HistoryDay[], locale: string) {
  const weeks = new Map<string, number>();
  for (const d of days) {
    const date = new Date(`${d.entry.day}T12:00:00Z`), monday = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * 86_400_000).toISOString().slice(0, 10);
    weeks.set(monday, (weeks.get(monday) ?? 0) + d.stitches);
  }
  return [...weeks].sort(([a], [b]) => a.localeCompare(b)).map(([monday, value]) => {
    const label = formatDate(monday, "dayShort", locale);
    return { key: monday, label, parts: [{ series: "x", value }], tip: <>{label}: <b>{formatNumber(value, locale)}</b></> };
  });
}
