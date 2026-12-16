import { useState } from "react";
import type { Plan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import type { Want } from "@/core/stash/wants";

/** My stash's filters on the Floss and Beads pages (SPEC §15.78), one at a time. */
export const STASH_FILTERS = ["in", "buy", "coming", "setAside", "free", "usedUp"] as const;
export type StashFilter = (typeof STASH_FILTERS)[number];

/**
 * Which colours each filter keeps: in the stash; to buy (the queue lacks it — also when there's none of it — or it's
 * on the shopping list); on its
 * way; set aside for a project; free (some left after what's set aside); used up (a finished project took it from the
 * stash and none is left).
 */
export function stashFilters(kind: "thread" | "bead", stash: ReadonlyMap<string, StashItem> | null, plan: Plan | null, wants?: Iterable<Want>): Record<StashFilter, Set<string>> {
  const mine = [...(stash?.values() ?? [])].filter((i) => i.what === kind) as Extract<StashItem, { what: "thread" | "bead" }>[];
  const has = new Set(mine.map((i) => i.ref));
  const buy = new Set((kind === "thread" ? plan?.toBuy.threads : plan?.toBuy.beads)?.map((x) => x.need.ref) ?? []);
  for (const w of wants ?? []) if (w.what === kind) buy.add(w.ref);
  const setAside = new Set<string>(), free = new Set<string>();
  for (const ref of has) {
    const h = plan?.held.get(ref);
    if (h && h.booked > 0) setAside.add(ref);
    if (!h || h.have > h.booked) free.add(ref);
  }
  const usedUp = new Set<string>();
  for (const pp of plan?.projects ?? [])
    if (pp.project.status === "done")
      for (const l of kind === "thread" ? pp.threads : pp.beads) {
        const ref = l.sub ?? l.need.ref;
        if (l.source === "stash" && !(plan?.held.get(ref)?.have ?? 0)) usedUp.add(ref);
      }
  return { in: has, buy, coming: new Set(mine.filter((i) => i.ordered).map((i) => i.ref)), setAside, free, usedUp };
}

/** My stash's filters on the Fabrics page: in it, to buy, a piece set aside for a project, a piece free. */
export const FABRIC_FILTERS = ["in", "buy", "coming", "setAside", "free"] as const;
export type FabricFilter = (typeof FABRIC_FILTERS)[number];

export function fabricFilters(stash: ReadonlyMap<string, StashItem> | null, plan: Plan | null, wants?: Iterable<Want>): Record<FabricFilter, Set<string>> {
  const all = [...(stash?.values() ?? [])].filter((i) => i.what === "fabric"), pieces = all.filter((p) => !p.ordered);
  const setAside = new Set<string>(), free = new Set<string>();
  for (const p of pieces) (plan?.pieces.has(p.id) ? setAside : free).add(p.ref);
  const buy = new Set(plan?.toBuy.fabrics.map((x) => x.need.ref).filter((r): r is string => !!r) ?? []);
  for (const w of wants ?? []) if (w.what === "fabric") buy.add(w.ref);
  return { in: new Set(pieces.map((p) => p.ref)), coming: new Set(all.filter((p) => p.ordered).map((p) => p.ref)), buy, setAside, free };
}

const NONE: ReadonlySet<string> = new Set();

/**
 * The Ordering view with a stash filter on (`on`, null: none): what the filter kept stays kept, though ordering or
 * receiving takes it out of the filter (to buy → on its way), so a row moves instead of vanishing. Forgotten when the
 * filter or the view changes.
 */
export function useHeld(on: string | null, now: ReadonlySet<string> | null): ReadonlySet<string> {
  const [held, setHeld] = useState({ on: null as string | null, ids: NONE });
  const base = on === held.on ? held.ids : NONE;
  const ids = on && now && [...now].some((id) => !base.has(id)) ? new Set([...base, ...now]) : base;
  if (on !== held.on || ids !== held.ids) setHeld({ on, ids });
  return ids;
}
