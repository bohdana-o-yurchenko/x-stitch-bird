"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { frame } from "../common/pageFrame";
import { Waiting } from "../kit";
import { PeriodBar } from "./PeriodBar";
import { PeriodStatsView } from "./PeriodStatsView";
import { ShareDialog } from "./Share";
import { StatsShellView } from "./StatsShellView";
import { StatsTileSection } from "./StatsTileSection";
import { usePeriodFigures, useStatsTitle } from "./statsTexts";
import { useStatsPage } from "./useStatsPage";
import { useStatsReload } from "./useStatsReload";

/**
 * My stats (SPEC §15.75): a month ("/projects/stats/2026-12"), a year or all of it — one page, the period kept in the address. The
 * panel and the title are there at once; can't it be read, only that is said.
 */
export default function StatsPage({ year: param }: { year: string | null }) {
  const t = useTranslations("projectsPage");
  const { lib, allowed, patterns, patternOf, failed, list, now, month, year, st, years, prev, next, sharing, setSharing, shared, pointed, point } = useStatsPage(param);
  const reading = useStatsReload();
  const title = useStatsTitle(month, year), figures = usePeriodFigures(st);
  if (!allowed) return null;
  if (!st && (failed || reading.failed))
    return (
      <div className={frame.page}>
        <main className={frame.main} data-testid="stats-page">
          <Async data={null} failed offline onRetry={reading.reload} errorTitle={t("unreachableTitle")} errorHint={t("unreachableHint")}>{() => null}</Async>
        </main>
      </div>
    );
  const picture = sharing ? shared() : null;
  return (
    <StatsShellView title={title} figures={figures} hold={!st} share={month ? "share-month" : "share-year"} onShare={st ? () => setSharing(true) : undefined}
      period={<PeriodBar month={month} year={year} now={now} years={st || year === null ? years : [year]} prev={prev} next={next} />}
      dialog={picture && <ShareDialog {...picture} projects={list!} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}>
      {st ? <PeriodStatsView st={st} pointed={pointed} onPoint={point} renderTile={(p, tile) => <StatsTileSection key={p.id} lib={lib} p={p} pattern={patternOf(p)} {...tile} />} />
        : <Waiting height={620} />}
    </StatsShellView>
  );
}
