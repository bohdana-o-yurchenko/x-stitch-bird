"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { dayAtPace, daysBetween, type HistoryDay } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { Bars, ProgressLine } from "../charts/Charts";
import { HelpLink } from "../common/HelpLink";
import { cx, ui } from "../common/widgets";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./projectPage.module.css";
import { Button, ButtonGroup, Card, formatDate, formatNumber, GroupItem, Icon, iconButtonClass, Menu, NumberField } from "../kit";
import { percent } from "./progressFormat";
import type { useProgressLog } from "./useProgressLog";

const longDate = (d: string, locale: string) => formatDate(d, "dayLong", locale);
const monthOf = (d: string, locale: string) => formatDate(d, "month", locale);
const nf = (locale: string) => (n: number) => formatNumber(n, locale);

type Log = ReturnType<typeof useProgressLog>;

/**
 * A started project's progress, first on its page (SPEC §15.77, §15.92) — all of it in one card: the bar and how far;
 * the forecast, and beside it *what if* (at so many a day → done when); while it's being stitched, today's crosses
 * typed right there (`quickLog`); then the chart, by day or by week, with the pace under it. *Поділитися…* and (⋯)
 * another app's progress in its head. A point of the chart shows its day in the diary.
 */
export function ProgressCardView({ p, canEdit, log, quickLog, shareDialog, onShare, onImport, onWhatIf, onBy }: {
  p: Project;
  canEdit: boolean;
  log: Pick<Log, "g" | "todays" | "done" | "share" | "perDay" | "askWhatIf" | "yearEnd" | "whatIf" | "by">;
  /** Today's crosses, typed (connected part). */
  quickLog: ReactNode;
  /** The share dialog, while it's open. */
  shareDialog: ReactNode;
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
  // a point of the chart: its day in the diary
  const pick = (day: string) => {
    const row = document.getElementById(`day-${day}`);
    row?.scrollIntoView({ behavior: "smooth", block: "center" });
    row?.animate([{ background: "color-mix(in srgb, var(--accent) 18%, transparent)" }, { background: "transparent" }], { duration: 1300, easing: "ease-out" });
  };

  return (
    <Card title={<>{t("progressTitle")}<HelpLink to="project#log-crosses" /></>} testId="progress-card"
      actions={<>
        {(g.done > 0 || p.status === "done") && <Button size="sm" onClick={onShare} testId="share-project">{t("share")}</Button>}
        {canEdit && <Menu className={iconButtonClass({ size: "sm" })} title={t("moreFor", { name: t("progressTitle") })} label={<Icon name="dots" />} testId="progress-more"
          items={[{ label: t("progressFromFile"), hint: t("progressFromFileTitle"), onClick: onImport, testId: "import-progress" }]} />}
      </>}>
      <div className={cx(shared.progress, shared.progressBig)} data-testid="progress">
        {share !== null && <div className={shared.progressBar} aria-hidden><span style={{ width: `${Math.min(100, share * 100)}%` }} /></div>}
        <p className={shared.progressText}>
          {g.total ? <b>{t("doneOf", { done: n(done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
          {share !== null && <span> · {percent(share, locale)}</span>}
          {todays && <span className={shared.today}> · {t("plusToday", { n: n(todays.stitches) })}</span>}
        </p>
        {/* the forecast, always said — when there's none, days left at one's pace (B53), else why (SPEC §15.82); what
            if, beside it */}
        {p.status !== "done" && (
          <p className={s.forecast} data-testid="forecast">
            <span className={s.forecastLabel}>{t("forecastLabel")}</span>
            {g.forecast ? <span>{t("forecastLine", { date: longDate(g.forecast.day, locale), days: Math.max(1, daysBetween(g.until, g.forecast.day)), range: monthOf(g.forecast.early, locale) !== monthOf(g.forecast.late, locale) ? t("forecastRange", { from: monthOf(g.forecast.early, locale), to: monthOf(g.forecast.late, locale) }) : "" })}</span>
              : <span className={ui.hint}>{t(p.status === "paused" ? "forecastPaused" : !g.total ? "forecastNoTotal" : !g.days.length ? "forecastNoDays" : "tooLittle")}</span>}
            {askWhatIf && (
              <span className={s.whatIf} title={yearEnd ? t("whatIfYearEnd", { n: n(yearEnd) }) : undefined}>
                <span className={ui.hint}>·</span>
                <span>{t("whatIfAt")}</span>
                <NumberField className={s.whatIfInput} min={1} value={whatIf} placeholder={yearEnd ? String(yearEnd) : "500"} onChange={onWhatIf} label={t("whatIfTitle")} testId="what-if" />
                <span>{t("whatIfPerDay")}</span>
                {perDay > 0 && <b>{t("whatIfDone", { date: longDate(dayAtPace(g.left, perDay, g.until)!, locale) })}</b>}
              </span>
            )}
          </p>
        )}
        {canEdit && p.status === "active" && <div className={s.progressRow}>{quickLog}</div>}
      </div>

      {g.days.length > 0 && (
        <div className={s.progressChart}>
          {weeks.length > 1 && (
            <ButtonGroup className={s.chartSeg} label={t("progressTitle")}>
              {(["day", "week"] as const).map((v) => (
                <GroupItem key={v} on={by === v} onClick={() => onBy(v)} testId={`chart-${v}`}>{t(v === "day" ? "byDayTitle" : "byWeek")}</GroupItem>
              ))}
            </ButtonGroup>
          )}
          {by === "week" && weeks.length > 1 ? <Bars label={t("perWeek")} bars={weeks} /> : (
            <ProgressLine locale={locale} label={t("chartLabel", { name: p.name })} target={g.total} forecast={g.forecast} paused={g.paused} onPick={pick}
              points={g.days.map((d) => ({ day: d.entry.day, value: d.total, tip: <>{longDate(d.entry.day, locale)}<br /><b>+{n(d.stitches)}</b> · {n(d.total)}{d.done !== null ? ` · ${percent(d.done, locale)}` : ""}</> }))} />
          )}
          {stats && <p className={ui.hint}>{stats}</p>}
        </div>
      )}

      {shareDialog}
    </Card>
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
