"use client";

import { useRef, useState } from "react";
import { ShortcutsInfoView } from "../../header/ShortcutsInfoView";
import { definePlay, number, text } from "./play";

const GROUPS = [
  { title: "Tools", rows: [{ label: "Pencil", keys: ["P", "B"] }, { label: "Picker", keys: ["I", "hold ⌥"] }] },
  { title: "View & file", rows: [{ label: "Zoom in · out", keys: ["+", "-"] }, { label: "Fit to screen", keys: ["0"] }] },
];

// opened by its own button: a knob for it would fight the press outside that closes it
function Panel({ groups, first }: { groups: number; first: string }) {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <ShortcutsInfoView open={open} button={button} close={() => setOpen(false)} toggle={() => setOpen((o) => !o)} groups={GROUPS.slice(0, groups).map((g, i) => (i ? g : { ...g, title: first }))} />;
}

export const ShortcutsPlay = definePlay({
  knobs: { groups: number(2, { min: 1, max: 2 }), first: text("Tools") },
  draw: (v) => <Panel {...v} />,
});
