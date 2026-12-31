"use client";

import { CutSelect } from "../../common/CutSelect";
import { GetRow, type GetThing } from "../../common/GetRow";
import type { StateKind } from "../../common/StateCell";
import { Stepper, type MenuItem } from "../../kit";
import { choice, definePlay, flag, some, text, width } from "./play";

const THINGS: Record<"floss" | "bead" | "fabric" | "any" | "other", GetThing> = {
  floss: { hex: "#C72B3B", code: "DMC 321", title: "Red" },
  bead: { hex: "#EADFC3", round: true, code: "Mill Hill 00123", title: "Cream" },
  fabric: { cloth: true, hex: "#FBFBF8", code: "Zweigart Aida 14 ct", title: "White" },
  any: { cloth: true, code: "Будь-яка тканина 14 ct", copy: false, title: "" },
  other: { title: "Рамка 30 × 40" },
};
const MENU: MenuItem[] = [{ label: "Перейменувати", icon: "edit", onClick: () => {} }, { label: "Прибрати", icon: "trash", danger: true, onClick: () => {} }];

export const GetRowPlay = definePlay({
  height: 160,
  knobs: {
    view: choice<"buy" | "all" | "order">({ buy: 1, all: 1, order: 1 }, "buy"),
    thing: choice<keyof typeof THINGS>({ floss: 1, bead: 1, fabric: 1, any: 1, other: 1 }, "floss"),
    state: choice<"get" | "way" | "got">({ get: 1, way: 1, got: 1 }, "get"),
    mark: text(),
    need: text("2 мотки"),
    under: text("12 м"),
    kind: choice<StateKind | "none">({ none: 1, ok: 1, way: 1, miss: 1, free: 1, listed: 1 }, "none"),
    word: text(),
    wordNote: text(),
    amount: choice<"none" | "stepper" | "cut">({ none: 1, stepper: 1, cut: 1 }, "none"),
    actions: flag(true),
    menu: flag(true),
    read: flag(),
    width: width(760),
  },
  draw: ({ thing, mark, need, under, kind, word, wordNote, amount, actions, menu, ...v }) => (
    <ul aria-label="Купити" style={{ margin: 0, padding: 0, listStyle: "none" }}>
      <GetRow {...v} thing={{ ...THINGS[thing], mark: mark || undefined }} need={need || undefined} under={under || undefined} kind={some(kind)} word={word || undefined} wordNote={wordNote || undefined}
        amount={amount === "stepper" ? <Stepper wide value={2} onStep={() => {}} label="Скільки замовити" labels={{ dec: "Менше", inc: "Більше" }} /> : amount === "cut" ? <CutSelect label="Відріз" value="35x50" choices={["35x50", "50x70"]} onChange={() => {}} testId="pg-cut" /> : undefined}
        onOrdered={actions ? () => {} : undefined} onBought={actions ? () => {} : undefined} onReceived={actions ? () => {} : undefined} menu={menu ? MENU : undefined} />
    </ul>
  ),
});
