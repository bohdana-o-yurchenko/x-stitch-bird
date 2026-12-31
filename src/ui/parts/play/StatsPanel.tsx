"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { StatsPanel } from "../../projects/StatsPanel";
import { usePeriodFigures } from "../../projects/statsTexts";
import { NONE, periodOf } from "../periodSamples";
import { choice, definePlay, flag } from "./play";

type Shown = "month" | "year" | "all" | "nothing";

function Panel({ shown, hold }: { shown: Shown; hold: boolean }) {
  const figures = usePeriodFigures(shown === "nothing" ? NONE : periodOf(shown === "month" ? "2026-12" : shown === "year" ? "2026" : "all"));
  return (
    <StatsPanel hold={hold} figures={figures}
      period={<PeriodBar month={shown === "month" ? "2026-12" : null} year={shown === "all" ? null : 2026} now="2026-12-23" years={[2026, 2025]} />} />
  );
}

export const StatsPanelPlay = definePlay({
  height: 520,
  contain: true,
  knobs: { shown: choice<Shown>({ month: 1, year: 1, all: 1, nothing: 1 }, "month"), hold: flag() },
  draw: (v) => <div style={{ height: 480, display: "flex" }}><Panel {...v} /></div>,
});
