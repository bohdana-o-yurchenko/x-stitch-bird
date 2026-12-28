"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { monthStats } from "@/core/projects/stats";
import { Tiles } from "../common/Tiles";
import { PeriodBar } from "./PeriodBar";
import { StatsShellView } from "./StatsShellView";
import { useMonthFigures, useMonthTitle } from "./statsTexts";
import s from "./stats.module.css";
import { Card, Icon } from "../kit";

/** A month: its numbers and what was finished in it at the side, its calendar; ‹ › to the months around it. */
export function StatsMonthPageView({ month, m, now, years, prev, next, calendar, renderFinished, shareDialog, onShare }: {
  month: string;
  m: ReturnType<typeof monthStats>;
  now: string;
  years: number[];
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
  const figures = useMonthFigures(m);
  const title = useMonthTitle(month, locale);
  return (
    <StatsShellView title={title} period={<PeriodBar month={month} year={Number(month.slice(0, 4))} now={now} years={years} prev={prev} next={next} />}
      figures={figures} share="share-month" onShare={onShare} dialog={shareDialog}
      more={m.finished.length > 0 && (
        <>
          <h2 className={s.done}><Icon name="done" />{t("finished")} <small className={s.count}>{m.finished.length}</small></h2>
          <Tiles>{m.finished.map(renderFinished)}</Tiles>
        </>
      )}>
      <Card section icon="cal" title={t("statsCalendar")} meta={m.projects.length ? t("statsMonthProjects", { n: m.projects.length }) : null} className={s.days}>
        {calendar}
        {!m.crosses && <p className={s.hint}>{t("statsMonthEmpty")}</p>}
      </Card>
    </StatsShellView>
  );
}
