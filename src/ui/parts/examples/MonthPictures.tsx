"use client";

import { Preview } from "../../kit";
import { MonthCalendar } from "../../projects/StatsMonthView";
import { MONTH, NOW } from "../monthSamples";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

/** One picture, several, more than fit ("+2"), today. */
export function MonthPicturesExample() {
  return (
    <SampleBoard items={[
      { name: "A month", width: 900, draw: <MonthCalendar stats={MONTH} today={NOW} patterns={null}
        picture={(p) => <Preview alt={p.name} src={PICTURE} fit="contain" pixelated />} /> },
    ]} />
  );
}
