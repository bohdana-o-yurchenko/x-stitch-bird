// Choosing a real fabric (SPEC §15.69): which are listed, in what order, and the count picking one gives.
import { matchesQuery } from "../catalog/catalog";
import { articleName, fabricEntry, type Fabric, type FabricType } from "./fabrics";

export interface FabricFilter {
  /** "": every maker. */
  maker: string;
  type: FabricType | "";
  query: string;
  /** The design's stitches per inch. */
  count: number;
  /** The colour names' language: what's searched is what's shown. */
  locale?: string;
}

/** The maker's and type's fabrics the words match (number, name, "dmc 3865", the article), those of the design's count
 * (or twice it: stitched over two) first. */
export function pickFabrics(all: readonly Fabric[], { maker, type, query, count, locale }: FabricFilter): Fabric[] {
  const words = query.trim().toLowerCase();
  const fits = (f: Fabric) => f.count === count || f.count === count * 2;
  return all
    .filter((f) => (!maker || f.maker === maker) && (!type || f.type === type) && (!words || matchesQuery(fabricEntry(f, 0, locale), query) || articleName(f).toLowerCase().includes(words)))
    .sort((a, b) => Number(fits(b)) - Number(fits(a)));
}

/** The stitches per inch a picked fabric gives: aida's own count; evenweave and linen over one or two threads. */
export const pickedCount = (f: Fabric, over: 1 | 2): number => (f.type === "aida" ? f.count : f.count / over);
