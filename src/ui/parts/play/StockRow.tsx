"use client";

import { useState } from "react";
import type { Amount, AmountKind } from "@/core/stash/amount";
import { FabricStockRow, StockRow } from "../../stash/StockRow";
import { choice, definePlay, flag, number, text, width } from "./play";

interface Shown { kind: AmountKind | "fabric"; code: string; name: string; hex: string; note: string; whole: number; part: number; round: boolean; meter: boolean; missing: number; menu: boolean; chosen: boolean; read: boolean }

function Row({ kind, code, name, hex, note, whole, part, round, meter, missing, menu, chosen, read }: Shown) {
  const [a, setA] = useState<Amount>({ whole, part });
  const need = meter ? { label: "Треба 20 м", parts: { have: 20 - missing, coming: 0, missing }, word: missing ? `бракує ${missing} м` : "вистачає" } : null;
  const shared = { code, name, hex, note: note || undefined, meter: need, on: chosen, onPick: () => {}, menu: menu ? [{ label: "Прибрати все", icon: "trash" as const, danger: true, onClick: () => {} }] : undefined };
  return (
    <ul aria-label="Запаси" style={{ margin: 0, padding: "56px 0", listStyle: "none" }}>
      {kind === "fabric"
        ? <FabricStockRow {...shared} pieces={[{ id: "1", size: "50 × 70 см" }, { id: "2", size: "35 × 50 см" }]} />
        : <StockRow {...shared} round={round} read={read} amount={{ kind, amount: a, onSet: setA, onStep: (by, small) => setA((x) => (small ? { ...x, part: Math.max(0, x.part + by) } : { ...x, whole: Math.max(0, x.whole + by) })) }} />}
    </ul>
  );
}

export const StockRowPlay = definePlay({
  height: 240,
  knobs: {
    kind: choice<AmountKind | "fabric">({ thread: 1, bead: 1, gram: 1, fabric: 1 }, "thread"),
    code: text("310"),
    name: text("Black"),
    hex: text("#000000"),
    note: text(),
    whole: number(3, { max: 99 }),
    part: number(0, { max: 99, step: 0.5 }),
    round: flag(),
    meter: flag(true),
    missing: number(0, { max: 20 }),
    menu: flag(true),
    chosen: flag(),
    read: flag(),
    width: width(780),
  },
  draw: (v) => <Row key={`${v.whole}/${v.part}`} {...v} />,
});
