/* My designs' list (SPEC §15.26): searched, sorted, and grouped by designer. */

export const DESIGN_SORTS = ["recent", "name", "designer"] as const;
export type DesignSort = (typeof DESIGN_SORTS)[number];

interface Listed {
  name: string;
  designer?: string;
  updatedAt: number;
}

/** Those whose name or designer has what was typed; all of them for nothing typed. */
export function searchDesigns<T extends Listed>(list: T[], query: string): T[] {
  const q = query.trim().toLocaleLowerCase();
  return list.filter((p) => !q || p.name.toLocaleLowerCase().includes(q) || p.designer?.toLocaleLowerCase().includes(q));
}

/** By name (A–Z), else the latest changed first — by designer too: they are grouped after, the latest first in each. */
export function sortDesigns<T extends Listed>(list: T[], sort: DesignSort): T[] {
  return [...list].sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt));
}

/** How many designs stand on top of the page, to go on with. */
const ON_TOP = 3;

/** Those to go on with: the one open in the editor last (`current`), then the latest changed. */
export function workedOnLast<T extends Listed & { id: string }>(list: T[], current: string | null): T[] {
  return sortDesigns(list, "recent").sort((a, b) => Number(b.id === current) - Number(a.id === current)).slice(0, ON_TOP);
}

/** Designs by their designer, a group each (A–Z; none last). */
export function byDesigner<T extends Listed>(list: T[], none: string): { key: string; title: string; items: T[] }[] {
  const names = [...new Set(list.map((p) => p.designer?.trim() ?? ""))].sort((a, b) => (!a ? 1 : !b ? -1 : a.localeCompare(b)));
  return names.map((name) => ({ key: name || "—", title: name || none, items: list.filter((p) => (p.designer?.trim() ?? "") === name) }));
}
