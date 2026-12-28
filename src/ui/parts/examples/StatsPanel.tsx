"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { StatsPanel } from "../../projects/StatsPanel";
import { useMonthFigures, useYearFigures } from "../../projects/statsTexts";
import { SampleBoard } from "../StateBoard";

const NOW = "2026-12-23", YEARS = [2026, 2025, 2024];

export function StatsPanelExample() {
  const month = useMonthFigures(null), year = useYearFigures(null);
  return (
    <SampleBoard items={[
      { name: "A month without crosses", width: 300, draw: <StatsPanel period={<PeriodBar month="2026-12" year={2026} now={NOW} years={YEARS} prev="2026-11" />} figures={month} /> },
      { name: "Being read", width: 300, draw: <StatsPanel period={<PeriodBar month={null} year={2026} now={NOW} years={[2026]} />} figures={year} hold /> },
    ]} />
  );
}
