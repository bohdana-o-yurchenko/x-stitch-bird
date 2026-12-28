"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { yearStats } from "@/core/projects/stats";
import { Link } from "@/i18n/navigation";
import { Bars } from "../charts/Charts";
import { Tiles } from "../common/Tiles";
import { PeriodBar } from "./PeriodBar";
import { StatsShellView } from "./StatsShellView";
import { useYearFigures } from "./statsTexts";
import s from "./stats.module.css";
import { buttonClass, Card, formatDate, formatNumber, Icon, Swatch } from "../kit";

const newestFirst = (l: Project[]) => [...l].sort((a, b) => (b.finished ?? 0) - (a.finished ?? 0));

/**
 * My stats (SPEC §15.75) for a year, or all of it: headline numbers, crosses a month by project, what's in progress,
 * what was finished, colours and fabrics used; *Поділитися*; *Додати завершений проєкт*.
 */
export function StatsYearView({ y, year, now, years, used, active, canEdit, renderInProgress, renderFinished, shareDialog, onShare }: {
  y: ReturnType<typeof yearStats>;
  /** The year; null: all time. */
  year: number | null;
  now: string;
  years: number[];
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
  const figures = useYearFigures(y);
  const n = (v: number) => formatNumber(v, locale);
  const b = (c: ReactNode) => <b>{c}</b>;
  const monthLabel = (m: string) => formatDate(m.slice(0, 7), "monthShort", locale, { year: year === null });
  const counted = (title: string, count: number) => <>{title} <small className={s.count}>{count}</small></>;

  return (
    <StatsShellView title={year === null ? t("statsAll") : t("statsYear", { year })} period={<PeriodBar month={null} year={year} now={now} years={years} />}
      figures={figures} share="share-year" onShare={onShare} dialog={shareDialog}>
      {y.months.length > 0 && (
        <Card block icon="stats" title={t("crossesAMonth")} className={s.ground}>
          <Bars label={t("crossesAMonth")} series={used.map((p) => ({ key: p.id, name: p.name }))}
            bars={y.months.map((m) => ({
              key: m.month, label: monthLabel(m.month),
              parts: used.map((p) => ({ series: p.id, value: m.byProject.get(p.id) ?? 0 })),
              tip: <>{monthLabel(m.month)}: <b>{n([...m.byProject.values()].reduce((a, v) => a + v, 0))}</b>{used.filter((p) => m.byProject.get(p.id)).map((p) => <div key={p.id}>{p.name}: {n(m.byProject.get(p.id)!)}</div>)}</>,
            }))} />
        </Card>
      )}

      {active.length > 0 && (year === null || year === Number(now.slice(0, 4))) && (
        <Card section icon="needle" title={counted(t("inProgressNow"), active.length)} className={s.section}>
          <ul className={s.list}>{active.map(renderInProgress)}</ul>
        </Card>
      )}

      <Card section icon="done" title={counted(t("finished"), y.finished.length)} className={s.section}
        meta={y.fastest ? t.rich("fastest", { b, name: y.fastest.project.name, n: n(Math.round(y.fastest.perDay)) }) : null}
        actions={canEdit ? <Link href="/projects?new=done" className={buttonClass()} data-testid="add-finished"><Icon name="plus" />{t("addFinished")}</Link> : null}>
        {y.finished.length ? <Tiles>{newestFirst(y.finished).map(renderFinished)}</Tiles> : <p className={s.hint}>{t("noneFinished")}</p>}
      </Card>

      {(y.colours.length > 0 || y.fabrics.length > 0) && (
        <div className={s.used}>
          {y.colours.length > 0 && (
            <Card block icon="spool" title={t("coloursUsed")} meta={t.rich("skeinsInAll", { b, skeins: y.skeins })} className={s.ground}>
              <ul className={s.colours}>
                {y.colours.map((c) => <li key={c.ref} title={`${c.brand} ${c.code} ${c.name}`}><Swatch hex={c.hex} size="lg" /><span>{c.code}</span></li>)}
              </ul>
            </Card>
          )}
          {y.fabrics.length > 0 && (
            <Card block icon="cloth" title={t("fabricsUsed")} className={s.ground}>
              <ul className={s.fabrics}>
                {y.fabrics.map((f) => <li key={f.name}><Swatch hex={f.hex} unknown={!f.hex} cloth size="lg" /><span>{f.name}</span>{f.n > 1 && <b>× {f.n}</b>}</li>)}
              </ul>
            </Card>
          )}
        </div>
      )}
    </StatsShellView>
  );
}
