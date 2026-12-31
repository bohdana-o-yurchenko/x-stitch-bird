"use client";

import { Bars, ProgressLine } from "../../charts/Charts";
import { SampleBoard } from "../StateBoard";

const WHO = [{ key: "a", name: "Гілка калини" }, { key: "b", name: "Соняшник" }, { key: "c", name: "Волове очко" }];
const MONTHS: [string, number, number, number][] = [["січ", 900, 0, 0], ["лют", 1400, 0, 0], ["бер", 1300, 300, 0], ["кві", 700, 800, 0], ["тра", 0, 1600, 0], ["чер", 0, 900, 600]];
const month = ([label, ...v]: (typeof MONTHS)[number]) => ({ key: label, label, parts: WHO.map((w, i) => ({ series: w.key, value: v[i]! })), tip: <>{label}: <b>{v.reduce((a, b) => a + b, 0)}</b>{WHO.map((w, i) => v[i]! > 0 && <div key={w.key}>{w.name}: {v[i]}</div>)}</> });
const one = (label: string, value: number) => ({ key: label, label, parts: [{ series: "x", value }], tip: <>{label}<br /><b>{value}</b> хрестиків</> });
const DAYS: [string, number][] = [["2026-12-19", 900], ["2026-12-20", 1500], ["2026-12-21", 2700], ["2026-12-22", 3100], ["2026-12-23", 3900]];
const point = ([day, value]: (typeof DAYS)[number], i: number) => ({ day, value, tip: <>{day}<br /><b>+{value - (DAYS[i - 1]?.[1] ?? 0)}</b>, разом {value}</> });

export function GraphExample() {
  return (
    <SampleBoard items={[
      { name: "Weeks, one colour", width: 560, draw: <div data-testid="live-weeks"><Bars label="Хрестиків за тиждень" bars={[["16 лист.", 900], ["23 лист.", 2300], ["30 лист.", 1700], ["7 груд.", 3100], ["14 груд.", 2400], ["21 груд.", 1900]].map(([l, v]) => one(l as string, v as number))} /></div> },
      { name: "Months, each project its colour", width: 400, draw: <Bars label="Хрестиків за місяць" series={WHO} bars={MONTHS.map(month)} /> },
      { name: "Days, the goal and the day it will be ready", width: 560, draw: <div data-testid="live-days"><ProgressLine locale="uk" label="Хрестики за днями" points={DAYS.map(point)} target={4100} forecast={{ day: "2026-12-26", early: "2026-12-25", late: "2026-12-28" }} /></div> },
      { name: "Finished", width: 348, draw: <ProgressLine locale="uk" label="Хрестики за днями" points={DAYS.map(point)} target={3900} /> },
      { name: "Only begun", width: 348, draw: <Bars label="Хрестиків за місяць" bars={[one("груд", 240)]} /> },
    ]} />
  );
}
