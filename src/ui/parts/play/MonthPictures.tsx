"use client";

import { Preview } from "../../kit";
import { MonthCalendar } from "../../projects/StatsMonthView";
import { MONTH, NOW } from "../monthSamples";
import { PICTURE } from "../samples";
import { choice, definePlay, flag, width } from "./play";

export const MonthPicturesPlay = definePlay({
  height: 520,
  knobs: { today: choice<"19" | "22" | "23">({ "19": 1, "22": 1, "23": 1 }, "23"), pictures: flag(true), width: width(900) },
  draw: ({ today, pictures }) => (
    <MonthCalendar stats={MONTH} today={today === "23" ? NOW : `2026-12-${today}`} patterns={null} picture={(p) => <Preview alt={p.name} src={pictures ? PICTURE : null} fit="contain" pixelated />} />
  ),
});
