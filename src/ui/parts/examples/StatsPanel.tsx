"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { StatsPanel } from "../../projects/StatsPanel";
import { usePeriodFigures } from "../../projects/statsTexts";
import { NONE, periodOf } from "../periodSamples";
import { SampleBoard } from "../StateBoard";

const NOW = "2026-12-23", YEARS = [2026, 2025, 2024];

export function StatsPanelExample() {
  const [month, all, none, hold] = [usePeriodFigures(periodOf("2026-12")), usePeriodFigures(periodOf("all")), usePeriodFigures(NONE), usePeriodFigures(null)];
  return (
    <SampleBoard items={[
      { name: "A month", width: 300, draw: <StatsPanel period={<PeriodBar month="2026-12" year={2026} now={NOW} years={YEARS} prev="2026-11" />} figures={month} /> },
      { name: "All time", width: 300, draw: <StatsPanel period={<PeriodBar month={null} year={null} now={NOW} years={YEARS} />} figures={all} /> },
      { name: "Nothing logged, no year before it", width: 300, draw: <StatsPanel period={<PeriodBar month={null} year={2026} now={NOW} years={[2026]} />} figures={none} /> },
      { name: "Being read", width: 300, draw: <StatsPanel period={<PeriodBar month={null} year={2026} now={NOW} years={[2026]} />} figures={hold} hold /> },
    ]} />
  );
}
