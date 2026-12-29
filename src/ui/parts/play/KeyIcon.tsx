"use client";

import type { PaletteSlot } from "@/core/pattern/palette";
import { icon, slot } from "../slotSamples";
import { choice, definePlay, flag, number, text } from "./play";

export const KeyIconPlay = definePlay({
  knobs: {
    t: choice<PaletteSlot["t"]>({ thread: 1, back: 1, knot: 1, combo: 1, bead: 1, special: 1 }, "thread"),
    st: choice<"full" | "half" | "halfb">({ full: 1, half: 1, halfb: 1 }, "full"),
    hex: text("#466A8E"),
    sym: choice<"sym:circle" | "sym:triangle" | "sym:star" | "sym:heart">({ "sym:circle": 1, "sym:triangle": 1, "sym:star": 1, "sym:heart": 1 }, "sym:circle"),
    dashed: flag(),
    size: number(44, { min: 16, max: 96, step: 2 }),
  },
  draw: ({ t, st, hex, sym, dashed, size }) => icon(slot({
    t, st, hex, sym: t === "back" || t === "special" ? (dashed ? "line:dashed" : "line:solid") : t === "knot" ? "×" : sym,
    bead: t === "bead" || t === "combo" ? { hex: t === "bead" ? hex : "#D4A537", ink: "#000", shape: { r: 0.44 } } : undefined,
    special: t === "special" ? { id: "x", name: "x", w: 2, h: 2, lines: [{ x1: 0, y1: 0, x2: 2, y2: 2 }, { x1: 0, y1: 2, x2: 2, y2: 0 }] } : undefined,
  }), size),
});
