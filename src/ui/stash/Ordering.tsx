"use client";

import type { FabricStock, Stock } from "@/core/stash/views";
import type { Want } from "@/core/stash/wants";
import { RowsSkeleton } from "../kit";
import { OrderingView } from "./OrderingView";
import { useColourOrdering, useFabricOrdering, type OrderItem } from "./useOrdering";

/* The Ordering view: the rows in `useOrdering.ts`, the looks in `OrderingView.tsx`. */

export function ColourOrdering({ kind, items, stocks, wants, canEdit }: { kind: "thread" | "bead"; items: readonly OrderItem[]; stocks: ReadonlyMap<string, Stock>; wants: ReadonlyMap<string, Want> | null; canEdit: boolean }) {
  return <OrderingView vm={useColourOrdering(kind, items, stocks, wants)} canEdit={canEdit} />;
}

export function FabricOrdering({ items, stocks, wants, canEdit }: { items: readonly OrderItem[]; stocks: ReadonlyMap<string, FabricStock>; wants: ReadonlyMap<string, Want> | null; canEdit: boolean }) {
  return <OrderingView vm={useFabricOrdering(items, stocks, wants)} canEdit={canEdit} />;
}

/** Its place while the stash, the projects and the list are read. */
export const OrderingSkeleton = () => <RowsSkeleton rows={6} thumb={36} height={60} lines={2} />;
