"use client";

import { frame } from "../common/pageFrame";
import s from "./projects.module.css";
import { AsyncView, CardSkeleton, Skeleton, TileGridSkeleton } from "../kit";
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
          <AsyncView data={null} skeleton={
            <div className={s.statsSkeleton}>
              <Skeleton shape="line" width="30%" height={30} />
              <CardSkeleton height={120} />
              <CardSkeleton height={260} />
              <TileGridSkeleton count={4} />
            </div>
          }>{() => null}</AsyncView>
        </main>
      </div>
    );
  if (st.month) return <StatsMonthSection month={st.month} list={st.list} byProject={st.byProject} years={st.y.years} />;
  return <StatsYearSection st={st} />;
}
