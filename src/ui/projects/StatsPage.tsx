"use client";

import { StatsLoadingView } from "./StatsLoadingView";
import { StatsMonthSection, StatsYearSection } from "./StatsSection";
import { useStatsReload } from "./useStatsReload";
import { useStatsPage } from "./useStatsPage";

/**
 * My stats (SPEC §15.75): a year of stitching, all of it, or a month ("/projects/stats/2026-12") as a calendar — the
 * switch keeps it in the address. This lays out the section for what the address asks for.
 */
export default function StatsPage({ year: param }: { year: string | null }) {
  const st = useStatsPage(param);
  const reading = useStatsReload();
  if (!st.allowed) return null;
  if (!st.ready)
    return <StatsLoadingView month={st.month} year={st.year} now={st.now} failed={st.projects.failed || reading.failed}
      onRetry={reading.reload} />;
  if (st.month) return <StatsMonthSection month={st.month} list={st.list} byProject={st.byProject} years={st.years} />;
  return <StatsYearSection st={st} />;
}
