"use client";

import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../../common/KeyIcon";
import { SampleBoard } from "../StateBoard";

const slot = (o: Partial<PaletteSlot>): PaletteSlot => ({ hex: "#466A8E", ink: "#fff", sym: "sym:circle", t: "thread", st: "full", n: 2, ...o });
const KINDS: readonly [string, PaletteSlot][] = [
  ["Хрестик", slot({})],
  ["Півхрестик /", slot({ st: "half", hex: "#8DA675", ink: "#000", sym: "sym:triangle" })],
  ["Півхрестик \\", slot({ st: "halfb", hex: "#8DA675", ink: "#000", sym: "sym:triangle" })],
  ["Бекстіч", slot({ t: "back", hex: "#424242", sym: "line:solid" })],
  ["Штрихова", slot({ t: "back", hex: "#D4A537", sym: "line:dashed" })],
  ["Вузлик", slot({ t: "knot", hex: "#C72B3B", sym: "×" })],
  ["Нитка + бісер", slot({ t: "combo", hex: "#1B2853", sym: "sym:star", bead: { hex: "#D4A537", ink: "#000", shape: { r: 0.44 } } })],
  ["Півхрестик / + бісер", slot({ t: "combo", st: "half", hex: "#8DA675", sym: "sym:star", bead: { hex: "#D4A537", ink: "#000", shape: { r: 0.44 } } })],
  ["Півхрестик \\ + бісер", slot({ t: "combo", st: "halfb", hex: "#8DA675", sym: "sym:star", bead: { hex: "#D4A537", ink: "#000", shape: { r: 0.44 } } })],
  ["Бісер", slot({ t: "bead", hex: "#A2193A", sym: "sym:heart", bead: { hex: "#A2193A", ink: "#fff", shape: { r: 0.44 } } })],
  ["Особливий", slot({ t: "special", hex: "#C72B3B", sym: "line:solid", special: { w: 2, h: 2, lines: [{ x1: 0, y1: 0, x2: 2, y2: 2 }, { x1: 0, y1: 2, x2: 2, y2: 0 }, { x1: 1, y1: 0, x2: 1, y2: 2 }, { x1: 0, y1: 1, x2: 2, y2: 1 }] } as never })],
];

const icon = (s: PaletteSlot, size: number) => <KeyIconView slot={s} size={size} view={s.t === "combo" ? "color" : "both"} theme={defaultCanvasTheme} fabric="#F7F4EC" />;
/** A colour's sample in a row of the key. */
export const keySample = (hex: string, sym: string, ink = "#fff") => icon(slot({ hex, sym, ink }), 36);

export function KeyIconExample() {
  return <SampleBoard items={[...KINDS.map(([name, s]) => ({ name, draw: icon(s, 44) })), { name: "In a row, 30", draw: icon(KINDS[0]![1], 30) }, { name: "Under the chart, 18", draw: icon(KINDS[0]![1], 18) }]} />;
}
