"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { monthStats } from "@/core/projects/stats";
import { Link } from "@/i18n/navigation";
import { HelpLink } from "../common/HelpLink";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { frame } from "../common/pageFrame";
import { monthName } from "./StatsMonthView";
import { FigureView } from "./StatsFiguresView";
import { StatsViewSwitchView } from "./StatsViewSwitchView";
import s from "./stats.module.css";
import { Button, Card, IconButton, iconButtonClass, formatDate, formatNumber } from "../kit";

/** A month: its numbers, its calendar, what was finished in it; ‹ › to the months around it (none after this one). */
export function StatsMonthPageView({ month, m, now, prev, next, calendar, renderFinished, shareDialog, onShare }: {
  month: string;
  m: ReturnType<typeof monthStats>;
  now: string;
  prev: string | null;
  next: string | null;
  /** The month's calendar (connected part). */
  calendar: ReactNode;
  renderFinished: (p: Project) => ReactNode;
  shareDialog: ReactNode;
  onShare: () => void;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  const name = monthName(month, locale);
  const title = t("statsMonth", { month: name, year: month.slice(0, 4) });
  const bestDay = m.best ? formatDate(m.best.day, "dayShort", locale) : null;
  return (
    <div className={frame.page}>
      <main className={frame.main} data-testid="stats-page">
        <header className={s.pageHead}>
          <h1>{title.charAt(0).toLocaleUpperCase(locale) + title.slice(1)}<HelpLink to="stats#stats-what" /></h1>
          <span className={s.pageActions}>
            <StatsViewSwitchView month={month} year={Number(month.slice(0, 4))} now={now} />
            <nav className={s.yearSwitch} aria-label={t("statsMonths")}>
              {prev ? <Link href={`/projects/stats/${prev}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("prevMonth")} title={t("prevMonth")} data-testid="stats-prev-month">‹</Link>
                : <IconButton kind="pager" label={t("prevMonth")} disabled>‹</IconButton>}
              {next ? <Link href={`/projects/stats/${next}`} className={iconButtonClass({ kind: "pager" })} aria-label={t("nextMonth")} title={t("nextMonth")} data-testid="stats-next-month">›</Link>
                : <IconButton kind="pager" label={t("nextMonth")} disabled>›</IconButton>}
            </nav>
            <Button onClick={onShare} testId="share-month">{t("share")}</Button>
          </span>
        </header>

        <div className={s.figures}>
          <FigureView value={n(m.crosses)} label={t("figCrosses")} />
          <FigureView value={n(m.daysStitched)} label={t("figDays")} />
          <FigureView value={n(m.longestStreak)} label={t("figStreak")} />
          <FigureView value={m.perDay !== null ? n(m.perDay) : "—"} label={t("figPerDay")} />
          <FigureView value={m.best ? n(m.best.crosses) : "—"} label={bestDay ? t("figBestDay", { day: bestDay }) : t("figBest")} />
          <FigureView value={n(m.finished.length)} label={t("figFinished")} />
        </div>

        <Card title={t("statsCalendar")} meta={m.projects.length ? t("statsMonthProjects", { n: m.projects.length }) : null}>
          {calendar}
          {!m.crosses && <p className={ui.hint}>{t("statsMonthEmpty")}</p>}
        </Card>

        {m.finished.length > 0 && (
          <Card title={t("finishedIn", { n: m.finished.length })}>
            <div className={cx(frame.grid, s.cardGrid)}>{m.finished.map(renderFinished)}</div>
          </Card>
        )}
      </main>
      <HomeFooter />
      {shareDialog}
    </div>
  );
}
