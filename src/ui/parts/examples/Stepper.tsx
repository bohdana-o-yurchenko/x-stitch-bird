"use client";

import { useState } from "react";
import { Stepper } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Focus", "Disabled", "Error"] as const;
type State = (typeof STATES)[number];

function Live({ start, state, ...look }: { start: number; state: State; size?: "sm" | "md" | "lg"; big?: boolean; wide?: boolean; centred?: boolean }) {
  const [n, setN] = useState(start);
  return (
    <div style={look.big ? { width: 168 } : look.wide ? { width: 148 } : { display: "inline-grid" }}>
      <Stepper {...look} value={n} onStep={(d) => setN(n + d)} onValue={setN} onEmpty={look.centred ? () => setN(start) : undefined} step={0.5} unit={look.big ? undefined : look.centred ? "см" : "мот."} label="Скільки купити" labels={{ dec: "Менше", inc: "Більше" }} locale="uk"
        disabled={state === "Disabled"} error={state === "Error"} />
    </div>
  );
}
const row = (name: string, start: number, look: { size?: "sm" | "md" | "lg"; big?: boolean; wide?: boolean; centred?: boolean } = {}, only?: readonly State[]): StateRow<State> => ({
  name,
  on: "input",
  draw: (state) => (only && !only.includes(state) ? null : <Live start={start} state={state} {...look} />),
});

export function StepperExample() {
  const touch = useFormFactor() !== "laptop";
  return (
    <StateBoard
      states={STATES}
      rows={touch
        ? [row("Touch", 2, { size: "lg" }), row("Phone sheet", 3, { big: true }, ["Normal", "Focus"])]
        : [row("Laptop", 2), row("Small", 2, { size: "sm" }), row("A setting", 5, { size: "sm", wide: true, centred: true }), row("At none", 0, {}, ["Normal"])]}
    />
  );
}
