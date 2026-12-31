"use client";

import { Figures, type Figure } from "../../common/Figures";
import { choice, definePlay, flag, number, text, width } from "./play";

export const FiguresPlay = definePlay({
  height: 320,
  knobs: {
    look: choice<"list" | "grid" | "row" | "tiles">({ list: 1, grid: 1, row: 1, tiles: 1 }, "grid"),
    count: number(4, { min: 1, max: 6 }),
    value: text("18 814"),
    label: text("хрестиків"),
    icons: flag(true),
    width: width(420),
  },
  draw: ({ look, count, value, label, icons }) => {
    const all: Figure[] = [
      { icon: "stitch", value, label }, { icon: "done", value: "3", label: "завершено" }, { icon: "cal", value: "96", label: "днів вишивання" },
      { icon: "checks", value: "14", label: "днів поспіль найбільше" }, { icon: "stats", value: "196", label: "в середньому на день" }, { icon: "clock", value: "120", label: "за годину" },
    ];
    return <Figures look={look} rows={all.slice(0, count).map((f) => (icons ? f : { value: f.value, label: f.label }))} />;
  },
});
