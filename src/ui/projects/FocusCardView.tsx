"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { cx, ui } from "../common/widgets";
import { TopCard } from "../common/Tiles";
import { projectHref } from "./projectHref";
import { percent } from "./progressFormat";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./list.module.css";
import { formatDate, formatNumber } from "../kit";
import type { useProgressOf } from "./useProgress";

/** A project in focus (the top card, as My designs' continue card): its name, manufacturer, the bar, the forecast, + today. */
export function FocusCardView({ p, pic, g, guessDays, hasNeeds, lacks, star, quickLog }: {
  p: Project;
  pic: { src: string | null; photo: boolean };
  g: ReturnType<typeof useProgressOf>;
  /** Days left, guessed without a forecast. */
  guessDays: number | null;
  /** Its materials are known; how many colours it lacks. */
  hasNeeds: boolean;
  lacks: number;
  /** ★ and today's crosses (connected parts; none to log without Pro). */
  star: ReactNode;
  quickLog: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const n = (x: number) => formatNumber(x, locale);
  const date = (d: string) => formatDate(d, "day", locale);
  // the pace, then when it'd be done: short, each kept whole — a narrow card puts the date on a line of its own
  const line = [g.pace.recent ? t("paceShort", { n: n(Math.round(g.pace.recent)) }) : null, g.forecast ? t("forecastShort", { date: date(g.forecast.day) }) : guessDays !== null ? t("daysLeftShort", { days: guessDays }) : null].filter(Boolean);
  return (
    <TopCard href={projectHref(p)} src={pic.src} photo={pic.photo} title={p.name} label={t("openProject", { name: p.name })} sub={p.maker} testId="focus-card"
      corner={star}
      foot={quickLog}>
      {g.share !== null && <div className={shared.progressBar} aria-hidden><span style={{ width: `${Math.min(100, g.share * 100)}%` }} /></div>}
      <p className={s.focusFigures}>
        {g.total ? <b>{t("doneOf", { done: n(g.done), total: n(g.total) })}</b> : g.done ? <b>{t("doneN", { done: n(g.done) })}</b> : <span className={ui.hint}>{t("notStarted")}</span>}
        {g.share !== null && ` · ${percent(g.share, locale)}`}
      </p>
      <p className={cx(ui.hint, s.focusLine)} title={g.pace.recent ? t("paceLine", { n: n(Math.round(g.pace.recent)) }) : undefined}>{line.length ? line.map((x) => <span key={x}>{x}</span>) : "\u00a0"}</p>
      {hasNeeds && lacks > 0 && <p className={s.focusLacks}>{t("lacksN", { n: lacks })}</p>}
    </TopCard>
  );
}
