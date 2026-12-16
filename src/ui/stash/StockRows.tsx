"use client";

import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { FabricStock, Stock } from "@/core/stash/views";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import type { Want } from "@/core/stash/wants";
import { AmountField } from "./AmountField";
import { ColourStockRowView, FabricStockRowView } from "./StockRowView";
import { useColourStockRow, useFabricStockRow } from "./useStockRows";

/* The Stash view's rows: the logic is in `useStockRows.ts`, the looks in `StockRowView.tsx`. */

export { StockHeadView as StockHead } from "./StockRowView";

export function ColourStockRow({ entry, kind, items, stock, want, canEdit }: { entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; stock: Stock; want: Want | undefined; canEdit: boolean }) {
  const t = useTranslations("stash");
  const r = useColourStockRow({ entry, kind, items, stock, want });
  return <ColourStockRowView meter={r.meter} lines={r.lines} actions={r.actions} menuTitle={t("moreFor", { colour: r.label })} just={r.just} canEdit={canEdit}
    field={(l) => <AmountField item={l.item} entry={entry} stored={l.stored} words={l.words} canEdit={canEdit} />} />;
}

export function FabricStockRow({ refId, label, pieces, stock, booked, names, wanted, canEdit }: { refId: string; label: string; pieces: readonly FabricStash[]; stock: FabricStock; booked: ReadonlyMap<string, string> | undefined; names: ReadonlyMap<string, string>; wanted: readonly string[]; canEdit: boolean }) {
  const t = useTranslations("stash");
  const r = useFabricStockRow({ refId, label, pieces, stock, booked, names, wanted });
  return <FabricStockRowView meter={r.meter} chips={r.chips} cuts={r.cuts} add={r.add} actions={r.actions} menuTitle={t("moreFor", { colour: label })} just={r.just} canEdit={canEdit} />;
}
