"use client";

import { useState } from "react";
import { Select } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Disabled", "Error"] as const;
type State = (typeof STATES)[number];
const ORDER = [{ value: "num", label: "За номером" }, { value: "name", label: "За назвою" }, { value: "colour", label: "За кольором" }, { value: "light", label: "Від світлих до темних" }];
const COUNTS = [11, 14, 16, 18, 20, 22, 24, 25, 27, 28, 30, 32, 36, 40, 46].map((n) => ({ value: n, label: `${n} ct` }));
const GROUND = [{ value: "all", label: "Вишивати все" }, { value: "skip", label: "Залишити найсвітліший колір невишитим" }, { value: "cut", label: "Прибрати фон", disabled: true }];

function Live({ size, state }: { size?: "sm" | "md" | "lg"; state: State }) {
  const [value, onChange] = useState("num");
  return <Select size={size} style={{ width: 176 }} label="Порядок" value={value} onChange={onChange} options={ORDER} disabled={state === "Disabled"} error={state === "Error"} />;
}
const row = (name: string, size?: "sm" | "md" | "lg"): StateRow<State> => ({ name, on: '[class*="frame"]', draw: (state) => <Live size={size} state={state} /> });

/** The board Select-states: closed in its states; pressed, the list is live. */
export function SelectExample() {
  const touch = useFormFactor() !== "laptop";
  const [order, setOrder] = useState("num"), [count, setCount] = useState(32), [ground, setGround] = useState("all");
  const size = touch ? "lg" : "md";
  return (
    <>
      <StateBoard states={STATES} rows={touch ? [row("lg", "lg")] : [row("sm", "sm"), row("md"), row("lg", "lg")]} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 32, marginTop: 24 }}>
        <Select size={size} label="Порядок" testId="live-select" value={order} onChange={setOrder} options={ORDER} />
        <Select size={size} style={{ width: 132 }} label="Каунт" testId="live-long" value={count} onChange={setCount} options={COUNTS} />
        <Select size={size} style={{ width: 200 }} label="Фон" testId="live-off" value={ground} onChange={setGround} options={GROUND} />
      </div>
    </>
  );
}
