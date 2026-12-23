/* The pictures of a day in a month's calendar (SPEC §15.75): which projects', and where each sits in its square. */

import type { Project } from "./projects";
import type { MonthDay } from "./stats";

/** At most this many pictures in a day: more projects than that are "+N". */
export const DAY_PICTURES = 3;

/**
 * Where a day's pictures sit in its square, as fractions of it ([x, y, w, h]), `gap` between them: one fills it; two side
 * by side; three — the day's most on the left, the next two stacked on the right.
 */
export function daySlots(k: number, gap: number): [number, number, number, number][] {
  const h = (1 - gap) / 2;
  if (k <= 1) return [[0, 0, 1, 1]];
  if (k === 2) return [[0, 0, h, 1], [h + gap, 0, h, 1]];
  return [[0, 0, h, 1], [h + gap, 0, h, h], [h + gap, h + gap, h, h]];
}

/** The projects a day shows pictures of (most crosses first; a finish with no crosses that day too), and how many more. */
export function dayProjects(data: MonthDay | undefined): { shown: Project[]; more: number } {
  if (!data) return { shown: [], more: 0 };
  const all = data.projects.map((x) => x.project);
  for (const p of data.finished) if (!all.some((x) => x.id === p.id)) all.push(p);
  return { shown: all.slice(0, DAY_PICTURES), more: Math.max(0, all.length - DAY_PICTURES) };
}
