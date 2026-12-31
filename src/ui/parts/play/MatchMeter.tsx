"use client";

import { MatchMeter } from "../../kit";
import { choice, definePlay, text } from "./play";

export const MatchMeterPlay = definePlay({
  knobs: { level: choice<"1" | "2" | "3" | "chart">({ "1": 1, "2": 1, "3": 1, chart: 1 }, "3"), label: text("Дуже близький") },
  draw: ({ level, label }) => <MatchMeter level={level === "chart" ? "chart" : (Number(level) as 1 | 2 | 3)} label={label} />,
});
