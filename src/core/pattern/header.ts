import { calcSettings } from "../calculator/fabric";
import { entryUses, shoppingFromUses, type ColourSource, type EntryUse } from "../calculator/shopping";
import { needsFrom, onFabric, type Needs, type ProjectFabric } from "../projects/projects";
import { patternStats, type PatternStats } from "./stats";
import type { Pattern } from "./types";

/*
 * A pattern's header (B68 §15.10): what the lists, the project cards and the pull carry instead of the document. It is
 * derived, never edited — one pure function, wherever the document is saved (the server on PUT, the device for its
 * own lists) — and never sent up: the server works it out itself. Besides the name, size and figures, it holds what
 * the needs calculation reads from the document (§19 W2): each key entry's uses and the colours they name, and the
 * pattern's own fabric settings — so a project's needs and "which patterns use this colour" need no document.
 */
export interface PatternHeader {
  name: string;
  w: number;
  h: number;
  designer?: string;
  stats: PatternStats;
  /** The fabric the pattern is worked out on (a project may have its own). */
  fabric: Pick<Pattern, "count" | "base" | "thickness" | "margin" | "ease" | "tails" | "fabricRef">;
  /** Each key entry's uses (fabric-free). */
  uses: EntryUse[];
  /** The pattern's own colours its key entries name: its own floss and beads, blends, floss + bead. */
  colours: ColourSource;
}

/** The header of a pattern. */
export function patternHeader(p: Pattern): PatternHeader {
  const uses = entryUses(p);
  const named = new Set<string>();
  const add = (id: string | undefined) => {
    if (!id || named.has(id)) return;
    named.add(id);
    p.blends[id]?.parts.forEach((q) => add(q.id));
    const c = p.combos[id];
    if (c) [c.thread, c.bead].forEach(add);
  };
  uses.forEach((u) => add(u.e.src));
  const only = <T>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => named.has(id)));
  const fabric: PatternHeader["fabric"] = { count: p.count };
  for (const k of ["base", "thickness", "margin", "ease", "tails", "fabricRef"] as const) if (p[k] !== undefined) (fabric as Record<string, unknown>)[k] = p[k];
  return {
    name: p.name, w: p.w, h: p.h, ...(p.meta.designer ? { designer: p.meta.designer } : {}),
    stats: patternStats(p), fabric, uses, colours: { customs: only(p.customs), blends: only(p.blends), combos: only(p.combos) },
  };
}

/** A project's needs from its pattern's header, on the project's fabric — the same as from the document. */
export function needsFromHeader(h: PatternHeader, fabric?: ProjectFabric): Needs {
  const q = onFabric({ w: h.w, h: h.h, ...h.fabric } as Pattern, fabric);
  return needsFrom(q, shoppingFromUses(h.uses, h.colours, calcSettings(q)), h.stats.stitches);
}

/** The colours a pattern's key uses (its threads and beads, blends and floss + bead taken apart) — from its header. */
export function headerColourIds(h: Pick<PatternHeader, "uses" | "colours">): Set<string> {
  const out = new Set<string>();
  const add = (id: string | undefined) => {
    if (!id || out.has(id)) return;
    out.add(id);
    h.colours.blends[id]?.parts.forEach((q) => add(q.id));
    const c = h.colours.combos[id];
    if (c) [c.thread, c.bead].forEach(add);
  };
  h.uses.forEach((u) => add(u.e.src));
  return out;
}

/**
 * The header as lists and the pull carry it: everything but the uses (tens of KB a pattern — they come on their own,
 * when a project's needs are worked out), with the colours' ids for "in my patterns".
 */
export interface PatternListing extends Omit<PatternHeader, "uses" | "colours"> {
  colourIds: string[];
}

export function listingOf(h: PatternHeader): PatternListing {
  const { uses, colours, ...rest } = h;
  return { ...rest, colourIds: [...headerColourIds({ uses, colours })].sort() };
}
