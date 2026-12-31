"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import type { Amount } from "@/core/stash/amount";
import { OwnStock } from "../../common/OwnStock";
import type { MenuItem } from "../../kit";
import { FabricStockRow, StockRow, type RowMeter } from "../../stash/StockRow";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};
const menu: MenuItem[] = [{ label: "Додати до списку покупок", icon: "list", onClick: none }, { label: "Прибрати все", icon: "trash", danger: true, onClick: none }];
const list = (rows: ReactNode, high = 0) => <ul aria-label="Запаси" style={{ margin: 0, padding: `${high}px 0`, listStyle: "none" }}>{rows}</ul>;
const enough: RowMeter = { label: "Треба 20 м", parts: { have: 20, coming: 0, missing: 0 }, hints: { value: "Вистачає: треба 20 м, лишиться 4 м" }, word: "вистачає" };
const short: RowMeter = { label: "Треба 20 м", parts: { have: 16, coming: 0, missing: 4 }, word: "бракує 4 м" };
const BLACK = { code: "310", name: "Black", hex: "#000000" }, ROSE = { code: "309", name: "Rose Dark", hex: "#BA4A4A" };
type Row = Partial<ComponentProps<typeof StockRow>>;
const amount = (whole: number, part = 0, more: Partial<ComponentProps<typeof StockRow>["amount"]> = {}) => ({ kind: "thread" as const, amount: { whole, part }, onSet: none, onStep: none, ...more });
const row = (p: Row) => <StockRow {...ROSE} amount={amount(1, 5.5)} menu={menu} {...p} />;

function Live() {
  const [a, setA] = useState<Amount>({ whole: 3, part: 0 });
  const add = (by: 1 | -1, small: boolean) => setA((x) => (small ? { ...x, part: Math.max(0, x.part + by) } : { ...x, whole: Math.max(0, x.whole + by) }));
  const step = (by: 1 | -1) => [{ id: "skein", label: "моток", title: `${by > 0 ? "Додати" : "Забрати"} моток`, onClick: () => add(by, false) }, { id: "metre", label: "1 м", title: `${by > 0 ? "Додати" : "Забрати"} 1 м`, onClick: () => add(by, true) }];
  return <StockRow {...BLACK} meter={enough} note="коробка 2" menu={menu} testId="live-row" amount={{ kind: "thread", amount: a, onSet: setA, onStep: add }} buttons={<OwnStock label="DMC 310" amount={`${a.whole} / ${a.part}`} less={step(-1)} more={step(1)} />} />;
}
const PIECES = ["25 × 35 см", "35 × 50 см", "50 × 70 см"].map((size) => ({ id: size, size }));
const cuts: MenuItem[] = [...PIECES.map((p) => ({ label: p.size, onClick: none })), "-", { label: "Інший розмір…", onClick: none }];

export function StockRowExample() {
  return (
    <SampleBoard items={[
      { name: "Rest: only the amount", width: 780, draw: list(<Live />) },
      { name: "The row pointed at, then the amount", width: 780, draw: <Posed as={["hover"]} on="[data-testid=amount]">{list(row({}))}</Posed> },
      { name: "Focus: Enter one more, arrows, digits", width: 780, draw: <Posed as={["focus"]} on="[data-testid=amount]">{list(row({ code: "315", name: "Antique Mauve Medium Dark", hex: "#814952", meter: short, amount: amount(2) }))}</Posed> },
      { name: "Held, slid up: exactly two skeins", width: 780, draw: list(row({ ...BLACK, meter: enough, amount: amount(3, 0, { sample: { held: { lane: "whole", at: 2 } } }) }), 56) },
      { name: "Held, slid down: metres of the open skein", width: 780, draw: list(row({ amount: amount(1, 5.5, { sample: { held: { lane: "part", at: 3 } } }) }), 56) },
      { name: "None, and only a piece of a skein", width: 780, draw: list(<>{row({ code: "307", name: "Lemon", hex: "#FDED54", amount: amount(0) })}{row({ code: "312", name: "Baby Blue Very Dark", hex: "#35668B", amount: amount(0, 3) })}</>) },
      { name: "Typed", width: 780, draw: list(row({ amount: amount(1, 5.5, { sample: { typing: "2 + 3м" } }) })) },
      { name: "Chosen: its card is open", width: 780, draw: list(row({ ...BLACK, on: true, onPick: none, meter: enough, note: "коробка 2", amount: amount(3) })) },
      { name: "Read-only", width: 780, draw: list(row({ ...BLACK, read: true, meter: enough, amount: amount(3) })) },
      { name: "A long name, a long note: the same height", width: 780, draw: list(row({ code: "9842", name: "Шовковий дуже темний бордовий із металевим блиском", hex: "#8C2F39", meter: { label: "Треба 147 м", parts: { have: 14, coming: 16, missing: 117 }, word: "бракує 117 м" }, note: "у синій коробці на верхній полиці", testId: "live-long" })) },
      { name: "Beads by weight; packs, slid down for beads", width: 780, draw: list(<>{row({ code: "93190", name: "червоний, 10/0", hex: "#C4343E", round: true, amount: { ...amount(20, 30), kind: "gram" } })}{row({ code: "00161", name: "Crystal", hex: "#E9EDF0", round: true, amount: { ...amount(1, 60, { sample: { held: { lane: "part", at: 1 } }, pack: 165, ink: "#14170f" }), kind: "bead" } })}</>, 56) },
      { name: "A fabric: its pieces, the one that is taken", width: 760, draw: list(<>
        <FabricStockRow code="Zweigart Aida 14 ct" name="White" hex="#FBFBF8" pieces={[{ id: "1", size: "50 × 70 см", kept: true }]} meter={{ label: "Треба 30 × 40 см", parts: { have: 1, coming: 0, missing: 0 }, word: "вистачає" }} cuts={cuts} menu={menu} onPick={none} />
        <FabricStockRow code="Zweigart Aida 14 ct" name="Ecru" hex="#F0E6CF" pieces={PIECES} cuts={cuts} menu={menu} onPick={none} testId="live-fabric" />
      </>) },
    ]} />
  );
}
