"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import type { AmountKind } from "@/core/stash/amount";
import { OwnStock } from "../../common/OwnStock";
import { useDevice, type MenuItem } from "../../kit";
import { FabricStockRow, StockRow, type RowMeter } from "../../stash/StockRow";
import { stockAmount, stockItem } from "../sampleStock";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};
const menu: MenuItem[] = [{ label: "Додати до списку покупок", icon: "list", onClick: none }, { label: "Прибрати все", icon: "trash", danger: true, onClick: none }];
/** `over`, `under`: room for what floats round a held amount, px. */
const list = (rows: ReactNode, over = 0, under = over) => <ul aria-label="Запаси" style={{ margin: 0, padding: `${over}px 0 ${under}px`, listStyle: "none" }}>{rows}</ul>;
const enough: RowMeter = { label: "Треба 20 м", parts: { have: 20, coming: 0, missing: 0 }, hints: { value: "Вистачає: треба 20 м, лишиться 4 м" }, word: "вистачає" };
const short: RowMeter = { label: "Треба 20 м", parts: { have: 16, coming: 0, missing: 4 }, word: "бракує 4 м" };
const BLACK = { code: "310", name: "Black", hex: "#000000" }, ROSE = { code: "309", name: "Rose Dark", hex: "#BA4A4A" };
type Row = Partial<ComponentProps<typeof StockRow>>;
type RowAmount = NonNullable<Row["amount"]>;
const amount = (whole: number, part = 0, sample?: RowAmount["sample"], kind: AmountKind = "thread", ink?: string): RowAmount => ({ ...stockAmount(stockItem(kind, whole, part), kind, none), ink, sample });
const row = (p: Row) => <StockRow {...ROSE} amount={amount(1, 5.5)} menu={menu} {...p} />;

function Live() {
  const [item, setItem] = useState(stockItem("thread", 3));
  const a = stockAmount(item, "thread", setItem);
  const step = (by: 1 | -1) => [{ id: "skein", label: "моток", title: `${by > 0 ? "Додати" : "Забрати"} моток`, onClick: () => a.onStep(by, false) }, { id: "metre", label: "1 м", title: `${by > 0 ? "Додати" : "Забрати"} 1 м`, onClick: () => a.onStep(by, true) }];
  return <StockRow {...BLACK} meter={enough} note="коробка 2" menu={menu} testId="live-row" amount={a} buttons={<OwnStock label="DMC 310" amount={`${a.amount.whole} / ${a.amount.part}`} less={step(-1)} more={step(1)} />} />;
}
const PIECES = ["25 × 35 см", "35 × 50 см", "50 × 70 см"].map((size) => ({ id: size, size }));
const cuts: MenuItem[] = [...PIECES.map((p) => ({ label: p.size, onClick: none })), "-", { label: "Інший розмір…", onClick: none }];

export function StockRowExample() {
  const touch = useDevice() !== "laptop"; // there the amount is still slid to an exact one
  return (
    <SampleBoard items={[
      { name: "Rest: only the amount", width: 780, draw: list(<Live />) },
      { name: "The row pointed at, then the amount", width: 780, draw: <Posed as={["hover"]} on="[data-testid=amount]">{list(row({}))}</Posed> },
      { name: "Focus: Enter one more, arrows, digits", width: 780, draw: <Posed as={["focus"]} on="[data-testid=amount]">{list(row({ code: "315", name: "Antique Mauve Medium Dark", hex: "#814952", meter: short, amount: amount(2) }))}</Posed> },
      { name: "Held: over it adds, under it takes; on touch exactly two skeins", width: 780, draw: list(row({ amount: amount(1, 5.5, { held: { column: 1, at: 0 }, lane: { lane: "whole", at: 2 } }) }), 56) },
      { name: "Farther is how many: 3 skeins more; on touch metres of the open skein", width: 780, draw: list(row({ amount: amount(1, 5.5, { held: { side: "up", column: 0, at: 2 }, lane: { lane: "part", at: 3 } }) }), 160, 56) },
      ...(touch ? [] : [
      { name: "Halves: 2.5 m more", width: 780, draw: list(row({ amount: amount(1, 5.5, { held: { side: "up", column: 2, at: 2 } }) }), 220, 0) },
      { name: "Down: 2 m less, only what there is", width: 780, draw: list(row({ code: "743", name: "Yellow Medium", hex: "#FED376", amount: amount(0, 3, { held: { side: "down", column: 1, at: 1 } }, "thread", "#14170f") }), 0, 100) },
      { name: "Off to the side: nothing is chosen", width: 780, draw: list(row({ amount: amount(1, 5.5, { held: { side: "up", column: 1, at: 3, off: true } }) }), 220, 0) },
      ]),
      { name: "None, and only a piece of a skein", width: 780, draw: list(<>{row({ code: "307", name: "Lemon", hex: "#FDED54", amount: amount(0) })}{row({ code: "312", name: "Baby Blue Very Dark", hex: "#35668B", amount: amount(0, 3) })}</>) },
      { name: "Typed", width: 780, draw: list(row({ amount: amount(1, 5.5, { typing: touch ? "2 + 3м" : "+3м" }) })) },
      { name: "Chosen: its card is open", width: 780, draw: list(row({ ...BLACK, on: true, onPick: none, meter: enough, note: "коробка 2", amount: amount(3) })) },
      { name: "Read-only", width: 780, draw: list(row({ ...BLACK, read: true, meter: enough, amount: amount(3) })) },
      { name: "A long name, a long note: the same height", width: 780, draw: list(row({ code: "9842", name: "Шовковий дуже темний бордовий із металевим блиском", hex: "#8C2F39", meter: { label: "Треба 147 м", parts: { have: 14, coming: 16, missing: 117 }, word: "бракує 117 м" }, note: "у синій коробці на верхній полиці", testId: "live-long" })) },
      { name: "Beads by weight; packs, 60 beads more", width: 780, draw: list(<>{row({ code: "93190", name: "червоний, 10/0", hex: "#C4343E", round: true, amount: amount(20, 30, undefined, "gram") })}{row({ code: "00161", name: "Crystal", hex: "#E9EDF0", round: true, amount: amount(1, 60, { held: { side: "up", column: 1, at: 1 }, lane: { lane: "part", at: 1 } }, "bead", "#14170f") })}</>, 100, 56) },
      { name: "A fabric: its pieces, the one that is taken", width: 760, draw: list(<>
        <FabricStockRow code="Zweigart Aida 14 ct" name="White" hex="#FBFBF8" pieces={[{ id: "1", size: "50 × 70 см", kept: true }]} meter={{ label: "Треба 30 × 40 см", parts: { have: 1, coming: 0, missing: 0 }, word: "вистачає" }} cuts={cuts} menu={menu} onPick={none} />
        <FabricStockRow code="Zweigart Aida 14 ct" name="Ecru" hex="#F0E6CF" pieces={PIECES} cuts={cuts} menu={menu} onPick={none} testId="live-fabric" />
      </>) },
    ]} />
  );
}
