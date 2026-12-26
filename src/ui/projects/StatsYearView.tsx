"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { yearStats } from "@/core/projects/stats";
import { Link } from "@/i18n/navigation";
import { Bars } from "../charts/Charts";
import { HelpLink } from "../common/HelpLink";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { frame } from "../common/pageFrame";
import { FigureView } from "./StatsFiguresView";
import { StatsViewSwitchView } from "./StatsViewSwitchView";
import s from "./stats.module.css";
import { projectStyles as shared } from "../common/projectStyles";
import { Button, buttonClass, Card, formatDate, formatNumber, groupClass, Icon, iconButtonClass } from "../kit";

/**
 * My stats (SPEC §15.75) for a year, or all of it: headline numbers, crosses a month by project, what was finished,
 * colours and fabrics used, what's in progress; *Поділитися*; *Додати завершений проєкт*.
 */
export function StatsYearView({ y, year, now, years, at, used, active, canEdit, renderInProgress, renderFinished, shareDialog, onShare }: {
  y: ReturnType<typeof yearStats>;
  /** The year; null: all time. */
  year: number | null;
  now: string;
  years: number[];
  /** Where `year` is in `years` (-1: all time). */
  at: number;
  used: Project[];
  active: Project[];
  canEdit: boolean;
  renderInProgress: (p: Project) => ReactNode;
  renderFinished: (p: Project) => ReactNode;
  /** The share dialog, while it's open. */
  shareDialog: ReactNode;
  onShare: () => void;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (v: number) => formatNumber(v, locale);
  const monthLabel = (m: string) => formatDate(m.slice(0, 7), "monthShort", locale, { year: year === null });

  return (
    <div className={frame.page}>
      <main className={frame.main} data-testid="stats-page">
        <header className={s.pageHead}>
          <h1>{year === null ? t("statsAll") : t("statsYear", { year })}<HelpLink to="stats#stats-what" /></h1>
          <span className={s.pageActions}>
            <StatsViewSwitchView month={null} year={year} now={now} />
            <nav className={s.yearSwitch} aria-label={t("statsYears")}>
              {year !== null && at < years.length - 1 && <Link href={`/projects/stats/${years[at + 1]}`} className={iconButtonClass()} aria-label={t("prevYear")} title={t("prevYear")}><Icon name="back" /></Link>}
              <span className={groupClass()}>
                {years.slice(0, 6).map((x) => <Link key={x} href={`/projects/stats/${x}`} aria-current={x === year ? "page" : undefined}>{x}</Link>)}
                <Link href="/projects/stats/all" aria-current={year === null ? "page" : undefined}>{t("allTime")}</Link>
              </span>
              {year !== null && at > 0 && <Link href={`/projects/stats/${years[at - 1]}`} className={iconButtonClass()} aria-label={t("nextYear")} title={t("nextYear")}><Icon name="right" /></Link>}
            </nav>
            <Button onClick={onShare} testId="share-year">{t("share")}</Button>
          </span>
        </header>

        <div className={s.figures}>
          <FigureView value={n(y.crosses)} label={t("figCrosses")} />
          <FigureView value={n(y.finished.length)} label={t("figFinished")} />
          <FigureView value={n(y.daysStitched)} label={t("figDays")} />
          <FigureView value={n(y.longestStreak)} label={t("figStreak")} />
          {y.perDay !== null && <FigureView value={n(y.perDay)} label={t("figPerDay")} />}
          {y.perHour !== null && <FigureView value={n(y.perHour)} label={t("figPerHour")} />}
        </div>

        {y.months.length > 0 && (
          <Card title={t("crossesAMonth")}>
            <Bars label={t("crossesAMonth")} series={used.map((p) => ({ key: p.id, name: p.name }))}
              bars={y.months.map((m) => ({
                key: m.month, label: monthLabel(m.month),
                parts: used.map((p) => ({ series: p.id, value: m.byProject.get(p.id) ?? 0 })),
                tip: <>{monthLabel(m.month)}: <b>{n([...m.byProject.values()].reduce((a, b) => a + b, 0))}</b>{used.filter((p) => m.byProject.get(p.id)).map((p) => <div key={p.id}>{p.name}: {n(m.byProject.get(p.id)!)}</div>)}</>,
              }))} />
          </Card>
        )}

        {active.length > 0 && (year === null || year === Number(now.slice(0, 4))) && (
          <Card title={t("inProgressNow")} meta={String(active.length)} flush>
            <ul className={s.nowList}>{active.map(renderInProgress)}</ul>
          </Card>
        )}

        <Card title={t("finishedIn", { n: y.finished.length })} meta={y.fastest ? t("fastest", { name: y.fastest.project.name, n: n(Math.round(y.fastest.perDay)) }) : null}
          actions={canEdit ? <Link href="/projects?new=done" className={buttonClass({ size: "sm" })} data-testid="add-finished">{t("addFinished")}</Link> : null}>
          {y.finished.length ? (
            <div className={cx(frame.grid, s.cardGrid)}>{y.finished.map(renderFinished)}</div>
          ) : <p className={ui.hint}>{t("noneFinished")}</p>}
        </Card>

        {(y.colours.length > 0 || y.fabrics.length > 0) && (
          <div className={s.twoCards}>
            {y.colours.length > 0 && (
              <Card title={t("coloursUsed", { skeins: y.skeins })}>
                <div className={s.swatchRow}>
                  {y.colours.map((c) => <span key={c.ref} className={s.swatchItem} title={`${c.brand} ${c.code} ${c.name}`}><i style={{ background: c.hex }} /><small>{c.code}</small></span>)}
                </div>
              </Card>
            )}
            {y.fabrics.length > 0 && (
              <Card title={t("fabricsUsed")} flush>
                <ul className={shared.rows}>{y.fabrics.map((f) => <li key={f.name}>{f.name}{f.n > 1 ? <small className={ui.hint}>× {f.n}</small> : null}</li>)}</ul>
              </Card>
            )}
          </div>
        )}
      </main>
      <HomeFooter />
      {shareDialog}
    </div>
  );
}
