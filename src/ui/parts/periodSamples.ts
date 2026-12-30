import type { Project } from "@/core/projects/projects";
import { periodStats } from "@/core/projects/period";

/** Some stitching for the panel of My stats, its example and playground. */
const NOW = "2026-12-23";
const project = (id: string, name: string): Project => ({ id: `project:${id}`, name, status: "active", sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" }, created: 1 }) as Project;
const PROJECTS = [project("a", "Лелеки над озером"), project("b", "Волове очко"), project("c", "Соняшник"), project("d", "Маки"), project("e", "Вітраж")];
const day = (p: string, d: number, stitches: number) => ({ id: `progress:${p}:${d}`, project: `project:${p}`, day: `2026-12-${String(d).padStart(2, "0")}`, stitches, minutes: Math.round(stitches / 2) });
const DAYS = new Map([["a", [day("a", 19, 900), day("a", 21, 800), day("a", 22, 400)]], ["b", [day("b", 2, 150), day("b", 21, 500), day("b", 22, 40)]], ["c", [day("c", 22, 30)]], ["d", [day("d", 22, 20)]], ["e", [day("e", 22, 10)]]]
  .map(([p, l]) => [`project:${p as string}`, l as ReturnType<typeof day>[]]));
export const periodOf = (period: string) => periodStats(PROJECTS, DAYS, period, NOW);
export const NONE = periodStats([], new Map(), "2026", NOW);
