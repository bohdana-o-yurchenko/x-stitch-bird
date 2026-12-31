"use client";

import { Bars, ProgressLine } from "../../charts/Charts";
import { choice, definePlay, flag, number, text, width } from "./play";

const DAYS: [string, number][] = [["2026-12-19", 900], ["2026-12-20", 1500], ["2026-12-21", 2700], ["2026-12-22", 3100], ["2026-12-23", 3900]];

export const GraphPlay = definePlay({
  height: 320,
  knobs: {
    kind: choice<"bars" | "line">({ bars: 1, line: 1 }, "bars"),
    label: text("Хрестиків за тиждень"),
    count: number(4, { min: 1, max: 5 }),
    series: flag(),
    target: number(4100, { max: 10000, step: 100 }),
    forecast: flag(true),
    paused: flag(),
    locale: choice<"uk" | "en">({ uk: 1, en: 1 }, "uk"),
    width: width(560),
  },
  draw: ({ kind, label, count, series, target, forecast, paused, locale }) => {
    if (kind === "line")
      return <ProgressLine locale={locale} label={label} points={DAYS.slice(0, count).map(([day, value]) => ({ day, value, tip: <>{day}<br /><b>{value}</b></> }))} target={target || null}
        forecast={forecast ? { day: "2026-12-26", early: "2026-12-25", late: "2026-12-29" } : null} paused={paused ? [["2026-12-20", "2026-12-21"]] : undefined} />;
    const who = [{ key: "a", name: "Гілка калини" }, { key: "b", name: "Соняшник" }];
    const bars = [["січ", 900, 0], ["лют", 1400, 300], ["бер", 1300, 800], ["кві", 700, 1600], ["тра", 2100, 400]] as const;
    return <Bars label={label} series={series ? who : undefined} bars={bars.slice(0, count).map(([month, a, b]) => ({ key: month, label: month, parts: series ? [{ series: "a", value: a }, { series: "b", value: b }] : [{ series: "x", value: a }], tip: <>{month}: <b>{series ? a + b : a}</b></> }))} />;
  },
});
