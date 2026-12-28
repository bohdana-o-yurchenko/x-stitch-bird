"use client";

import { useRef, useState } from "react";
import { ShortcutsInfoView } from "../../header/ShortcutsInfoView";
import { SampleBoard } from "../StateBoard";

/** A few rows of two groups; in the editor they come from the keymap. */
const GROUPS = [
  { title: "Tools", rows: [{ label: "Pencil", keys: ["P", "B"] }, { label: "Picker", keys: ["I", "hold ⌥"] }] },
  { title: "View & file", rows: [{ label: "Zoom in · out", keys: ["+", "-"] }, { label: "Fit to screen", keys: ["0"] }] },
];

/** The button and its panel, open only while pressed. */
function Panel() {
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <ShortcutsInfoView open={open} groups={GROUPS} button={button} close={() => setOpen(false)} toggle={() => setOpen((o) => !o)} />;
}

export function ShortcutsExample() {
  return <SampleBoard items={[{ name: "⌨: open it", width: 200, draw: <Panel /> }]} />;
}
