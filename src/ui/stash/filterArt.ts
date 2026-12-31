import type { StashFilter } from "@/core/stash/filters";
import type { LargeBird, SmallBird } from "../kit";

/** The stork of a stash filter that has nothing in it: no stash yet, nothing to buy; the others are as a search without a result. */
export const filterArt = (of: StashFilter): LargeBird & SmallBird => (of === "in" ? "empty" : of === "buy" ? "done" : "noMatch");
