/* The pictures of a day in a month's calendar (SPEC §15.75), on My stats and on a picture to share: which projects'. */

import type { Project } from "./projects";
import type { MonthDay } from "./stats";

/**
 * Up to four pictures in a place for four (one: the whole of it, two: its halves), most crosses first, a finish with no crosses
 * that day too; with more projects, three and "+N" in the fourth.
 */
export function dayTiles(data: MonthDay | undefined): { shown: Project[]; more: number } {
  if (!data) return { shown: [], more: 0 };
  const all = data.projects.map((x) => x.project);
  for (const p of data.finished) if (!all.some((x) => x.id === p.id)) all.push(p);
  return all.length > 4 ? { shown: all.slice(0, 3), more: all.length - 3 } : { shown: all, more: 0 };
}
