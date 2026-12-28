"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { SampleBoard } from "../StateBoard";

const NOW = "2026-12-23", YEARS = [2026, 2025, 2024];

export function PeriodBarExample() {
  return (
    <SampleBoard items={[
      { name: "A month", width: 240, draw: <PeriodBar month="2026-12" year={2026} now={NOW} years={YEARS} prev="2026-11" /> },
      { name: "A year", width: 240, draw: <PeriodBar month={null} year={2025} now={NOW} years={YEARS} /> },
      { name: "All time", width: 240, draw: <PeriodBar month={null} year={null} now={NOW} years={YEARS} /> },
    ]} />
  );
}
