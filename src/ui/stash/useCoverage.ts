"use client";

import { useEffect, useMemo, useState } from "react";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { usePlan } from "../projects/useProjects";
import { useStash } from "./useStash";

/** How many of a pattern's colours the stash has free, of all of them. */
export interface Coverage {
  have: number;
  all: number;
}

/**
 * What can be stitched from the stash (SPEC §15.78): for each pattern, how many of its colours (floss and beads) the
 * stash has some of that no project has set aside. Null while unknown, or without the stash.
 */
export function useCoverage(lib: Library): ReadonlyMap<string, Coverage> | null {
  const { items, level } = useStash();
  const plan = usePlan();
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(() => lib.peekColourUses() ?? null);
  useEffect(() => {
    if (level === "none") return;
    let live = true;
    void lib.colourUses().then((m) => live && m && setUses(m));
    return () => {
      live = false;
    };
  }, [lib, level]);
  return useMemo(() => {
    if (level === "none" || !uses || !items) return null;
    const stashed = new Set([...items.values()].filter((i) => i.what !== "fabric").map((i) => i.ref));
    // with projects: what's left after they took theirs; without: what's there
    const free = (ref: string) => {
      if (!plan) return stashed.has(ref);
      const h = plan.held.get(ref);
      return !!h && h.have > h.booked;
    };
    const out = new Map<string, Coverage>();
    for (const [ref, patterns] of uses)
      for (const p of patterns) {
        const c = out.get(p.id) ?? { have: 0, all: 0 };
        c.all++;
        if (free(ref)) c.have++;
        out.set(p.id, c);
      }
    return out;
  }, [level, uses, items, plan]);
}
