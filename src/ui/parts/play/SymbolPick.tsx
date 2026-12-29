"use client";

import { SymbolPicker } from "../../dialogs/key-entry/SymbolPicker";
import { InEditor } from "../InEditor";
import { choice, definePlay, flag, text, width } from "./play";

const SHAPES = ["circle", "square", "triangle", "diamond", "star", "heart", "hexagon", "triangle-down", "circle-o", "square-o"].map((x) => `sym:${x}`);
const LINES = ["line:solid", "line:dashed", "line:dotted", "line:longdash", "line:dashdot"];

export const SymbolPickPlay = definePlay({
  height: 220,
  knobs: {
    value: text("sym:diamond"),
    symbols: choice<"shapes" | "lines">({ shapes: 1, lines: 1 }, "shapes"),
    taken: flag(true),
    width: width(328),
  },
  draw: ({ value, symbols, taken }, set) => (
    <InEditor><SymbolPicker value={value} used={new Set(taken ? ["sym:square"] : [])} symbols={symbols === "shapes" ? SHAPES : LINES} onPick={(next) => set({ value: next })} /></InEditor>
  ),
});
