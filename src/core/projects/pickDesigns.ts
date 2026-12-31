/*
 * Picking a design for a project: the same list in New project and in linking one to a project (redesign L8).
 */

interface Design {
  id: string;
  name: string;
  updatedAt: number;
}

/** What's found by `query`, the latest first; `fromStash`: those with the most of their colours in the stash before them. */
export function pickDesigns<D extends Design>(designs: readonly D[], { query, fromStash, coverage }: {
  query: string;
  fromStash: boolean;
  /** Of each design's colours, how many the stash has free (null: not known yet). */
  coverage: ReadonlyMap<string, { have: number; all: number }> | null;
}): D[] {
  const share = (id: string) => {
    const c = coverage?.get(id);
    return c?.all ? c.have / c.all : 0;
  };
  const q = query.trim().toLowerCase();
  return designs.filter((d) => !q || d.name.toLowerCase().includes(q))
    .sort((a, b) => (fromStash ? share(b.id) - share(a.id) : 0) || b.updatedAt - a.updatedAt);
}
