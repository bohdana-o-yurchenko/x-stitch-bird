"use client";

import { useState, type ComponentProps } from "react";
import { makeColor } from "@/core/color/colorEntry";
import type { KeyDraft } from "@/core/pattern/keyEntryDraft";
import type { PaletteSlot } from "@/core/pattern/palette";
import { KeyEntryView } from "../dialogs/key-entry/KeyEntryView";

const thread = (code: string, name: string, hex: string) => makeColor({ id: `dmc:${code}`, kind: "thread", brand: "DMC", code, name, hex, order: 0 });
const BLACK = thread("310", "Black", "#000000"), RED = thread("321", "Red", "#C72B3B");
const none = () => {};

/** The key form with a key of its own to change: what the example and the playground show. */
export function KeySample({ blend, repeats = null, canSave = true, editing = false, onMode }: { blend?: boolean; repeats?: string | null; canSave?: boolean; editing?: boolean; /** With it, `blend` is the truth, not the form's own state. */ onMode?: (mode: KeyDraft["mode"]) => void }) {
  const [own, set] = useState({ t: "thread", st: "full", mode: blend ? "blend" : "single", sym: "sym:diamond", wraps: 1, n: 2 } as KeyDraft);
  const d = onMode ? { ...own, mode: blend ? "blend" : "single" } as KeyDraft : own;
  const two = d.mode === "blend";
  const slot: PaletteSlot = { hex: two ? "#911E29" : BLACK.hex, ink: "#fff", sym: d.sym, t: "thread", st: d.st, n: 2 };
  const vm = {
    d, update: (p: Partial<KeyDraft>) => set({ ...d, ...p }), close: none, commit: none, canSave, editing,
    kinds: [{ id: "thread" }, { id: "back" }, { id: "knot" }, { id: "combo" }, { id: "bead" }], setType: none, whyNot: () => null,
    way: undefined, specialsHere: false, special: undefined, picking: false, slid: false, openPicker: none, at: two ? 1 : 0, setLine: none,
    lines: two
      ? [BLACK, RED].map((entry, i) => ({ kind: "thread", id: entry.id, entry, slot: i, strands: { n: 1, max: 5 }, removable: false }))
      : [{ kind: "thread", id: BLACK.id, entry: BLACK, strands: { n: 2, max: 6 }, removable: false }],
    setStrands: none, removeLine: none, setMode: onMode ?? ((mode: KeyDraft["mode"]) => set({ ...d, mode })), canAddFloss: two, addFloss: none,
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
