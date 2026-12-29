"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { StatsPanel } from "../../projects/StatsPanel";
import { useMonthFigures, useYearFigures } from "../../projects/statsTexts";
import { choice, definePlay, flag } from "./play";

function Panel({ shown, hold, more }: { shown: "month" | "year"; hold: boolean; more: boolean }) {
  const month = useMonthFigures(null), year = useYearFigures(null);
  return (
    <StatsPanel hold={hold} more={more ? <p style={{ margin: 0 }}>Більше про період</p> : undefined} figures={shown === "month" ? month : year}
      period={<PeriodBar month={shown === "month" ? "2026-12" : null} year={2026} now="2026-12-23" years={[2026, 2025]} />} />
  );
}

export const StatsPanelPlay = definePlay({
  height: 520,
  contain: true,
  knobs: { shown: choice<"month" | "year">({ month: 1, year: 1 }, "month"), hold: flag(), more: flag() },
  draw: (v) => <div style={{ height: 480, display: "flex" }}><Panel {...v} /></div>,
});
