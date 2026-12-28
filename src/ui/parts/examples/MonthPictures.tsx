"use client";

import type { Project } from "@/core/projects/projects";
import { monthStats } from "@/core/projects/stats";
import { Preview } from "../../kit";
import { MonthCalendar } from "../../projects/StatsMonthView";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const NOW = "2026-12-23";
const project = (id: string, name: string): Project => ({ id: `project:${id}`, name, status: "active", sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" }, created: 1 }) as Project;
const PROJECTS = [project("a", "Лелеки над озером"), project("b", "Волове очко"), project("c", "Соняшник"), project("d", "Маки"), project("e", "Вітраж")];
const day = (p: string, d: number, stitches: number) => ({ id: `progress:${p}:${d}`, project: `project:${p}`, day: `2026-12-${String(d).padStart(2, "0")}`, stitches });
const DAYS = new Map([["a", [day("a", 19, 900), day("a", 21, 800), day("a", 22, 400)]], ["b", [day("b", 2, 150), day("b", 21, 500), day("b", 22, 40)]], ["c", [day("c", 22, 30)]], ["d", [day("d", 22, 20)]], ["e", [day("e", 22, 10)]]]
  .map(([p, l]) => [`project:${p as string}`, l as ReturnType<typeof day>[]]));
const MONTH = monthStats(PROJECTS, DAYS, "2026-12", NOW);

/** One picture, several, more than fit ("+2"), today. */
export function MonthPicturesExample() {
  return (
    <SampleBoard items={[
      { name: "A month", width: 900, draw: <MonthCalendar stats={MONTH} today={NOW} patterns={null}
        picture={(p) => <Preview alt={p.name} src={PICTURE} fit="contain" pixelated />} /> },
    ]} />
  );
}
