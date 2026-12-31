"use client";

import { PeriodGraph } from "../../charts/PeriodGraph";
import { inThem, NOVEMBER, WHO, years } from "../graphSamples";
import { choice, definePlay, number, text, width } from "./play";

export const PeriodGraphPlay = definePlay({
  height: 300,
  knobs: {
    of: choice<"month" | "years">({ month: 1, years: 1 }, "month"),
    years: number(1, { min: 1, max: 40 }),
    label: text("Хрестиків за день"),
    project: choice<"none" | "hut" | "tit" | "fox" | "owl" | "storks">({ none: 1, hut: 1, tit: 1, fox: 1, owl: 1, storks: 1 }, "none"),
    bar: text(""),
    width: width(1000),
  },
  draw: ({ of, years: n, label, project, bar }, set) => {
    const bars = of === "month" ? NOVEMBER : years(n);
    return <PeriodGraph label={label} bars={bars} series={inThem(bars)} pointed={project !== "none" ? { series: project } : bar ? { bar } : null}
      onPoint={(to) => set({ project: to && "series" in to && WHO.some((w) => w.key === to.series) ? (to.series as "hut") : "none", bar: to && "bar" in to ? to.bar : "" })} />;
  },
});
