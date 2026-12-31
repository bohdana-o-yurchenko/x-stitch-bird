"use client";

import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PeriodStats } from "@/core/projects/period";
import { totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { PeriodGraph, type Pointed } from "../charts/PeriodGraph";
import { seriesColour } from "../charts/series";
import { Tiles, type Tile } from "../common/Tiles";
import { useFormat } from "../common/useFormat";
import { Card, Placeholder, Swatch } from "../kit";
import { usePeriodGraph, usePeriodWords } from "./statsTexts";
import s from "./stats.module.css";

/** What the page says of a project's tile; its picture is the connected part's. */
export type StatsTile = Pick<ComponentProps<typeof Tile>, "sub" | "mark" | "square" | "stitched" | "pointed" | "onPoint" | "testId">;

/**
 * My stats of a month, a year or all time — one page (SPEC §15.75): the graph, the projects of the period (its legend and the way
 * into each), what was finished, colours and fabrics used. A project of the period or a bar pointed at shows in all of them;
 * what was finished stands lower, the graph out of sight, so pointing there changes nothing.
 */
export function PeriodStatsView({ st, pointed, onPoint, renderTile }: {
  st: PeriodStats;
  pointed: Pointed;
  onPoint: (to: Pointed) => void;
  renderTile: (p: Project, tile: StatsTile) => ReactNode;
}) {
  const t = useTranslations("projectsPage");
  const f = useFormat();
  const words = usePeriodWords(st.period);
  const { bars, series } = usePeriodGraph(st);
  const b = (c: ReactNode) => <b>{c}</b>;
  const counted = (title: string, count: number) => <>{title} <small className={s.count}>{count}</small></>;

  /** Nothing at all in the period: the page is the stork's. */
  const nothing = !st.crosses && !st.projects.length && !st.finished.length;

  const drawn = new Set(series.map((q) => q.key));
  const now = pointed && "bar" in pointed ? st.bars.find((x) => x.key === pointed.bar) : null;
  /** How a project's tile stands with the graph: one that isn't in it points at nothing. */
  const beside = (p: Project): StatsTile => ({
    mark: drawn.has(p.id) ? seriesColour(st.colourOf.get(p.id) ?? null) : undefined,
    pointed: !pointed ? undefined : "series" in pointed ? (pointed.series === p.id ? "ring" : "pale") : now?.byProject.has(p.id) ? undefined : "pale",
  });

  return (
    <div className={s.parts}>
      {st.crosses ? (
        <Card block icon="stats" title={words.graph} className={s.ground}>
          <PeriodGraph label={words.graph} bars={bars} series={series} pointed={pointed} onPoint={onPoint} testId="stats-graph" />
        </Card>
      ) : <Placeholder size={nothing ? "md" : "sm"} title={words.none} hint={t("statsEmptyHint")} testId="stats-none" />}

      {st.projects.length > 0 && (
        <Card section icon="needle" title={counted(words.projects, st.projects.length)} className={s.section} testId="stats-projects">
          <Tiles close onLeave={() => onPoint(null)}>
            {st.projects.map((x) => renderTile(x.project, {
              ...beside(x.project), onPoint: (on) => onPoint(on && drawn.has(x.project.id) ? { series: x.project.id } : null), square: x.crosses > 0, stitched: x.share, testId: "stats-project",
              sub: [t("tileCrosses", { n: x.crosses }), x.days ? t("tileDays", { n: x.days }) : null].filter(Boolean).join(", "),
            }))}
          </Tiles>
        </Card>
      )}

      {!nothing && <Card section icon="done" title={counted(t("finished"), st.finished.length)} className={s.section} testId="stats-finished"
        meta={st.fastest ? <span className={s.fastest}>{t.rich("fastest", { b, name: st.fastest.project.name, n: Math.round(st.fastest.perDay) })}</span> : null}>
        {st.finished.length ? (
          <Tiles close>
            {st.finished.map((p) => {
              const total = totalOf(p);
              return renderTile(p, { ...beside(p), sub: [f.date(p.finished!, "dayLong"), total ? f.number(total) : null].filter(Boolean).join(", ") });
            })}
          </Tiles>
        ) : <p className={s.hint}>{t("noneFinished")}</p>}
      </Card>}

      {(st.colours.length > 0 || st.fabrics.length > 0) && (
        <div className={s.used}>
          {st.colours.length > 0 && (
            <Card block icon="spool" title={t("coloursUsed")} meta={<span className={s.skeins}>{t.rich("skeinsInAll", { b, skeins: st.skeins })}</span>} className={s.ground}>
              <ul className={s.colours}>
                {st.colours.map((c) => <li key={c.ref} title={`${c.brand} ${c.code} ${c.name}`}><Swatch hex={c.hex} size="lg" /><span>{c.code}</span></li>)}
              </ul>
            </Card>
          )}
          {st.fabrics.length > 0 && (
            <Card block icon="cloth" title={t("fabricsUsed")} className={s.ground}>
              <ul className={s.fabrics}>
                {st.fabrics.map((x) => <li key={x.name}><Swatch hex={x.hex} unknown={!x.hex} cloth size="row" /><span>{x.name}</span>{x.n > 1 && <b>× {x.n}</b>}</li>)}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
