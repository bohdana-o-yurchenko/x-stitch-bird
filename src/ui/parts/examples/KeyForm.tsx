"use client";

import { useState, type ComponentProps } from "react";
import { makeColor } from "@/core/color/colorEntry";
import type { KeyDraft } from "@/core/pattern/keyEntryDraft";
import type { PaletteSlot } from "@/core/pattern/palette";
import { KeyEntryView } from "../../dialogs/key-entry/KeyEntryView";
import { InEditor } from "../InEditor";
import { SampleBoard } from "../StateBoard";

const thread = (code: string, name: string, hex: string) => makeColor({ id: `dmc:${code}`, kind: "thread", brand: "DMC", code, name, hex, order: 0 });
const BLACK = thread("310", "Black", "#000000"), RED = thread("321", "Red", "#C72B3B");
const none = () => {};

function Sample({ blend, repeats = null }: { blend?: boolean; repeats?: string | null }) {
  const [d, set] = useState({ t: "thread", st: "full", mode: blend ? "blend" : "single", sym: "sym:diamond", wraps: 1, n: 2 } as KeyDraft);
  const two = d.mode === "blend";
  const slot: PaletteSlot = { hex: two ? "#911E29" : BLACK.hex, ink: "#fff", sym: d.sym, t: "thread", st: d.st, n: 2 };
  const vm = {
    d, update: (p: Partial<KeyDraft>) => set({ ...d, ...p }), close: none, commit: none, canSave: true, editing: false,
    kinds: [{ id: "thread" }, { id: "back" }, { id: "knot" }, { id: "combo" }, { id: "bead" }], setType: none, whyNot: () => null,
    way: undefined, specialsHere: false, special: undefined, picking: false, slid: false, openPicker: none, at: two ? 1 : 0, setLine: none,
    lines: two
      ? [BLACK, RED].map((entry, i) => ({ kind: "thread", id: entry.id, entry, slot: i, strands: { n: 1, max: 5 }, removable: false }))
      : [{ kind: "thread", id: BLACK.id, entry: BLACK, strands: { n: 2, max: 6 }, removable: false }],
    setStrands: none, removeLine: none, setMode: (mode: KeyDraft["mode"]) => set({ ...d, mode }), canAddFloss: two, addFloss: none,
    stitchChoices: ["full", "half-f", "half-b"], symbols: ["sym:diamond", "sym:star", "sym:heart"], used: new Set<string>(), pickSymbol: (sym: string) => set({ ...d, sym }), setInk: none,
    colour: two ? RED : BLACK, slot,
    label: two ? { title: "DMC 310 + 321", sub: "Black + Red, 2 strands, full cross" } : { title: "DMC 310", sub: "Black, 2 strands, full cross" },
    repeats,
    picker: null, specialPicker: null,
  } as unknown as ComponentProps<typeof KeyEntryView>;
  return (
    <div style={{ display: "flex", height: 560 }}>
      <KeyEntryView {...vm} />
    </div>
  );
}

/** The key form in the side panel. The colour list under the lines is the app's own (`ColourPicker`), not drawn here. */
export function KeyFormExample() {
  return (
    <InEditor><SampleBoard items={[
      { name: "A cross stitch", width: 360, draw: <Sample /> },
      { name: "A blend of two", width: 360, draw: <Sample blend /> },
      { name: "Already in the key", width: 360, draw: <Sample repeats="◆ DMC 310" /> },
    ]} /></InEditor>
  );
}
