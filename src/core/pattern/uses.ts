// What a pattern uses (SPEC §15.63), read off the pattern: its kinds of stitches and materials, what it can't turn
// off, and the brands to offer.
import type { PatternUses } from "../presets/presets";
import { hasSpecials, usedSpecials } from "../specials/specials";
import { BUILT_IN_BEAD_BRANDS, BUILT_IN_THREAD_BRANDS, ORGANIZER, materialsOf, usedBeadBrands, usedThreadBrands, usesBeads } from "./brands";
import type { CustomColor, Pattern } from "./types";

/** What can't be turned off or changed: the pattern already has it. */
export interface UsesLocks {
  back: boolean;
  knots: boolean;
  partials: boolean;
  beads: boolean;
  specials: boolean;
  threads: ReadonlySet<string>;
  beadBrands: ReadonlySet<string>;
}

export const NO_LOCKS: UsesLocks = { back: false, knots: false, partials: false, beads: false, specials: false, threads: new Set(), beadBrands: new Set() };

/** What a pattern uses now. */
export const usesOf = (p: Pattern): PatternUses => ({
  back: !p.noBack, knots: !p.noKnots, partials: !p.noPartials, specials: hasSpecials(p), materials: materialsOf(p),
  fabric: { base: p.base ?? "fabric", count: p.count, colour: p.fabric },
});

/** What a pattern has, so can't turn off: knots, partial stitches, beads, special stitches, brands its key uses. */
export const locksOf = (p: Pattern): UsesLocks => ({
  back: p.layers.segments.some((l) => p.key[l.k]?.t === "back"),
  knots: p.layers.knots.some((o) => p.key[o.k]?.t === "knot"),
  partials: [...p.layers.partials.values()].some((l) => l.length > 0),
  beads: usesBeads(p),
  specials: usedSpecials(p).size > 0,
  threads: usedThreadBrands(p),
  beadBrands: usedBeadBrands(p),
});

/** Brands to offer: the built-in ones, then your own (the pattern's and, signed in, your inventory's). */
export function brandChoices(p: Pick<Pattern, "customs">, inventory: readonly CustomColor[] | null) {
  const own = (kind: "thread" | "bead") => [...Object.values(p.customs), ...(inventory ?? [])].filter((c) => c.kind === kind && c.brand !== ORGANIZER).map((c) => c.brand);
  return {
    threads: [...new Set([...BUILT_IN_THREAD_BRANDS, ...own("thread")])],
    beads: [...new Set([...BUILT_IN_BEAD_BRANDS, ...own("bead")])],
  };
}
