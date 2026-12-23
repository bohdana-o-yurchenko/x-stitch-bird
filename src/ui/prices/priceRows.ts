/* The rows of the prices dialog: its sections, in order, and a row's own key. */

import type { PriceLine } from "@/core/stash/prices";
import type { PriceTable } from "@/core/projects/projectPrices";

type Table = PriceTable | "fabric";
export const SECTIONS: readonly Table[] = ["floss", "beads", "own", "fabric", "items"];
export const rowKey = (l: Pick<PriceLine, "table" | "key">) => `${l.table}|${l.key}`;
