"use client";

import type { Project } from "@/core/projects/projects";
import type { monthStats } from "@/core/projects/stats";
import { FinishedCardSection, InProgressSection } from "./StatsSections";
import { DayPictureSection } from "./DayPictureSection";
import { MonthCalendar } from "./StatsMonthView";
import { ShareDialog } from "./Share";
import { StatsMonthPageView } from "./StatsMonthPageView";
import { StatsYearView } from "./StatsYearView";
import { useStatsMonth, useStatsPage } from "./useStatsPage";

type Ready = Extract<ReturnType<typeof useStatsPage>, { ready: true }>;

/** My stats for a year, or all time. */
export function StatsYearSection({ st }: { st: Ready }) {
  const { lib, patterns, canEdit, now, year, patternOf, y, years, used, active, list, sharing, setSharing } = st;
  return <StatsYearView y={y} year={year} now={now} years={years} used={used} active={active} canEdit={canEdit}
    renderInProgress={(p) => <InProgressSection key={p.id} lib={lib} p={p} pattern={patternOf(p)} />}
    renderFinished={(p) => <FinishedCardSection key={p.id} lib={lib} p={p} pattern={patternOf(p)} />}
    shareDialog={sharing && <ShareDialog kind="year" stats={y} year={year} projects={list} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}
    onShare={() => setSharing(true)} />;
}

/** My stats for a month. */
export function StatsMonthSection({ month, list, byProject, years }: { month: string; list: Project[]; byProject: Parameters<typeof monthStats>[1]; years: number[] }) {
  const { lib, patterns, sharing, setSharing, now, m, prev, next, patternOf } = useStatsMonth(month, list, byProject, years);
  return <StatsMonthPageView month={month} m={m} now={now} years={years} prev={prev} next={next}
    calendar={<MonthCalendar stats={m} today={now} patterns={patterns} picture={(p, pattern, style) => <DayPictureSection lib={lib} p={p} pattern={pattern} style={style} />} />}
    renderFinished={(p) => <FinishedCardSection key={p.id} lib={lib} p={p} pattern={patternOf(p)} />}
    shareDialog={sharing && <ShareDialog kind="month" stats={m} projects={list} lib={lib} patterns={patterns} onClose={() => setSharing(false)} />}
    onShare={() => setSharing(true)} />;
}
