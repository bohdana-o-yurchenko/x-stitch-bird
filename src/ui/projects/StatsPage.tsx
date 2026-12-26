"use client";

import { frame } from "../common/pageFrame";
import { Waiting } from "../kit";
import { StatsMonthSection, StatsYearSection } from "./StatsSection";
import { useStatsPage } from "./useStatsPage";

/**
 * My stats (SPEC §15.75): a year of stitching, or all of it — the switch keeps it in the address. Year | Month: a
 * month ("/projects/stats/2026-12") is a calendar. This lays out the section for what the address asks for.
 */
export default function StatsPage({ year: param }: { year: string | null }) {
  const st = useStatsPage(param);
  if (!st.allowed) return null;
  if (!st.ready)
    return (
      <div className={frame.page}>
        <main className={frame.main}>
          <div aria-busy="true"><Waiting height={620} /></div>
        </main>
      </div>
    );
  if (st.month) return <StatsMonthSection month={st.month} list={st.list} byProject={st.byProject} years={st.y.years} />;
  return <StatsYearSection st={st} />;
}
