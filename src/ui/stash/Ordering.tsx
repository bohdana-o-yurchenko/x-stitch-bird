"use client";

import type { FabricStock, Stock } from "@/core/stash/views";
import type { Want } from "@/core/stash/wants";

import { useClosedGroups } from "../hooks/useClosedGroups";
import { OrderingView } from "./OrderingView";
import { useColourOrdering, useFabricOrdering, type OrderItem } from "./useOrdering";

/* The Ordering view: the rows in `useOrdering.ts`, the looks in `OrderingView.tsx`. */

export function ColourOrdering({ kind, items, stocks, wants, canEdit }: { kind: "thread" | "bead"; items: readonly OrderItem[]; stocks: ReadonlyMap<string, Stock>; wants: ReadonlyMap<string, Want> | null; canEdit: boolean }) {
  return <OrderingView vm={useColourOrdering(kind, items, stocks, wants)} canEdit={canEdit} closed={useClosedGroups("ordering")} />;
}

export function FabricOrdering({ items, stocks, wants, canEdit }: { items: readonly OrderItem[]; stocks: ReadonlyMap<string, FabricStock>; wants: ReadonlyMap<string, Want> | null; canEdit: boolean }) {
  return <OrderingView vm={useFabricOrdering(items, stocks, wants)} canEdit={canEdit} closed={useClosedGroups("ordering")} />;
}

/** Its place while the stash, the projects and the list are read. */
export const ORDERING_PLACE = 360;
