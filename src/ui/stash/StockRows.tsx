"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { FabricStock, Stock } from "@/core/stash/views";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import type { Want } from "@/core/stash/wants";
import { OwnStock } from "../common/OwnStock";
import { showError } from "../common/PageToast";
import { FabricStockRow as FabricRow, StockRow } from "./StockRow";
import { OwnSizeDialog } from "./StockRowView";
import { useAmountWords } from "./useAmountWords";
import { entered, undoOnKey } from "./useSitting";
import { useColourStockRow, useFabricStockRow } from "./useStockRows";

/* The Stash view's rows: the logic is in `useStockRows.ts`, the looks in `StockRow.tsx` (a fabric's own size: `StockRowView.tsx`). */

/** One row of a colour: one per Preciosa size (`line`), else the only one. */
export function ColourStockRow({ entry, kind, items, stock, want, canEdit, line, code, menuName, name, mark, note, on, onPick, copy, data }: {
  entry: ColorEntry; kind: "thread" | "bead"; items: readonly StashItem[]; stock: Stock; want: Want | undefined; canEdit: boolean; line: number;
} & Pick<Parameters<typeof StockRow>[0], "code" | "menuName" | "name" | "mark" | "note" | "on" | "onPick" | "copy" | "data">) {
  const t = useTranslations("stash");
  const words = useAmountWords();
  const r = useColourStockRow({ entry, kind, items, stock, want });
  const l = r.lines[line];
  if (!l) return null;
  const said = words(l.knob.kind, l.knob.amount);
  // the colour's own: its note, what the projects need and its ⋯ stand by its first row
  const meter = !line && r.meter.parts ? { label: r.meter.line1, parts: r.meter.parts, hints: r.meter.hints, word: r.meter.line2 } : null;
  return <StockRow testId="manager-row" code={code} menuName={menuName} name={[name, l.size].filter(Boolean).join(", ")} hex={entry.hex} round={kind === "bead"} mark={mark} note={line ? undefined : note} meter={meter}
    amount={{ ...l.knob, testId: "row-amount", onEntered: (button, by) => entered(entry.id, button, by) }} onAmountKey={undoOnKey} onUnread={() => showError(t("badAmount"))} read={!canEdit} on={on} onPick={onPick} copy={copy} data={{ ...data, "data-stash": l.item.id }} menu={r.actions}
    buttons={<OwnStock label={code} amount={[said.big, said.small].filter(Boolean).join(" ")} less={l.take} more={l.add} />} />;
}

/** A fabric's row: its pieces, "+ piece" (the usual cuts, or a size of one's own) and its ⋯. */
export function FabricStockRow({ refId, label, pieces, stock, booked, names, wanted, canEdit, ...row }: {
  refId: string; label: string; pieces: readonly FabricStash[]; stock: FabricStock; booked: ReadonlyMap<string, string> | undefined; names: ReadonlyMap<string, string>; wanted: readonly string[]; canEdit: boolean;
} & Pick<Parameters<typeof FabricRow>[0], "code" | "name" | "hex" | "mark" | "note" | "on" | "onPick" | "copy" | "data">) {
  const t = useTranslations("stash");
  const r = useFabricStockRow({ refId, label, pieces, stock, booked, names, wanted });
  const [own, setOwn] = useState(false);
  return (
    <>
      <FabricRow testId="manager-row" {...row} meter={r.meter} pieces={r.pieces} menu={canEdit ? r.actions : undefined}
        cuts={canEdit ? [...r.cuts, "-", { label: t("ownSize"), onClick: () => setOwn(true) }] : undefined} />
      {own && <OwnSizeDialog title={t("ownSizeTitle")} onAdd={r.add} onClose={() => setOwn(false)} />}
    </>
  );
}
