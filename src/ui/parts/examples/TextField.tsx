"use client";

import { useState, type ReactNode } from "react";
import { NumberField, Select, TextArea, TextField } from "../../kit";
import { DateField } from "../../common/DateField";
import { SearchField } from "../../common/SearchField";
import { useFormFactor } from "../../hooks/useFormFactor";
import { StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Disabled", "Error"] as const;
type State = (typeof STATES)[number];
interface Shown { value: string; onChange: (value: string) => void; disabled: boolean; error: boolean }

/** A field that really can be typed in. */
function Live({ start, state, draw }: { start: string; state: State; draw: (p: Shown) => ReactNode }) {
  const [value, onChange] = useState(start);
  return draw({ value, onChange, disabled: state === "Disabled", error: state === "Error" });
}
const row = (name: string, start: string, draw: (p: Shown) => ReactNode, wrong = true): StateRow<State> => ({
  name,
  on: '[class*="frame"]',
  draw: (state) => (state === "Error" && !wrong ? null : <Live start={start} state={state} draw={draw} />),
});
const wide = { width: 176 };

/** The board TextField-states: seven fields, one frame. */
export function TextFieldExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return (
    <StateBoard
      states={STATES}
      rows={[
        row("Text", "Лелеки", (p) => <TextField size={size} style={wide} aria-label="Назва" {...p} />),
        row("Empty", "", (p) => <TextField size={size} style={wide} aria-label="Назва" placeholder="Назва" {...p} />),
        row("Search", "310", ({ value, onChange, disabled }) => <div style={{ ...wide, display: "grid" }}><SearchField size={size} label="Пошук муліне" value={value} onChange={onChange} disabled={disabled} /></div>, false),
        row("Number", "28", (p) => <NumberField size={size} style={wide} label="Каунт" unit="ct" {...p} />),
        row("Select", "num", (p) => <Select size={size} style={wide} label="Порядок" {...p} options={[{ value: "num", label: "За номером" }, { value: "colour", label: "За кольором" }]} />),
        row("Day", "2026-12-14", ({ value, ...p }) => <div style={{ ...wide, display: "grid" }}><DateField size={size} label="День" value={value as "2026-12-14"} {...p} /></div>),
        row("Several lines", "Куплено в Києві", (p) => <TextArea size={size} style={wide} aria-label="Нотатка" {...p} />),
        row("Small", "Лелеки", (p) => <TextField size="sm" style={wide} aria-label="Назва" {...p} />),
      ]}
    />
  );
}
