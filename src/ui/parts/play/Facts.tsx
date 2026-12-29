"use client";

import { boldNumbers, Facts, type Fact } from "../../common/Facts";
import { definePlay, flag, icon, number, text, width } from "./play";

export const FactsPlay = definePlay({
  height: 220,
  knobs: {
    rows: number(3, { min: 1, max: 4 }),
    icon: icon("stitch"),
    label: text("Обсяг"),
    value: text("6 кольорів, 4 100 стібків"),
    note: text(),
    sum: flag(),
    width: width(320),
  },
  draw: ({ rows, icon, label, value, note, sum }) => {
    const all: Fact[] = [
      { icon, label, value: boldNumbers(value), note: note || undefined },
      { icon: "grid", label: "Дизайн", value: "не в пташечці" },
      { icon: "clock", label: "Займе", value: "≈ 11 днів" },
      { icon: "cal", label: "Почато", value: "22 жовтня" },
    ];
    return <Facts sum={sum} rows={all.slice(0, rows)} />;
  },
});
