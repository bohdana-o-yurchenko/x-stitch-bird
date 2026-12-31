"use client";

import { useState, type ComponentProps } from "react";
import { Check } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard, StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Pressed", "Disabled", "Error"] as const;
type State = (typeof STATES)[number];
type Look = Omit<ComponentProps<typeof Check>, "checked" | "onChange">;

/** One that really turns on and off. */
function Live({ start = false, ...look }: Look & { start?: boolean }) {
  const [on, setOn] = useState(start);
  return <Check {...look} checked={on} onChange={setOn} />;
}
const row = (name: string, start: boolean, look: Look, wrong = false): StateRow<State> => ({
  name,
  // the keyboard is on the input, a hand on the whole line
  on: (state) => (state === "Focus" ? "input" : "label"),
  draw: (state) => (state === "Error" && !wrong ? null : <div><Live {...look} start={start} disabled={state === "Disabled"} error={state === "Error"} /></div>),
});

export function CheckExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  const [from, setFrom] = useState("add");
  return (
    <>
      <StateBoard
        states={STATES}
        rows={[
          row("Checkbox", false, { size, children: "Лише мої" }, true),
          row("Checked", true, { size, children: "Лише мої" }),
          row("Radio", false, { size, kind: "radio", children: "У наборі" }),
          row("Chosen", true, { size, kind: "radio", children: "У наборі" }),
          row("Switch", false, { size, kind: "switch", children: "Вільні" }),
          row("Switch on", true, { size, kind: "switch", children: "Вільні" }),
        ]}
      />
      <SampleBoard items={[
        { name: "With a second line", width: 260, draw: <Live size={size} hint="Кожен аркуш із власним ключем">Ключ на кожній сторінці</Live> },
        { name: "Off, and why", width: 260, draw: <Live size={size} disabled hint="У дизайні немає інструкцій">Інструкції</Live> },
        { name: "With a count", width: 260, draw: <Live size={size} kind="switch" count={12} start>Лише мої</Live> },
        { name: "Tiles", width: 300, draw: (
          <div role="radiogroup" aria-label="Як додати" style={{ display: "grid", gap: 8 }}>
            <Check size={size} kind="radio" tile name="parts-from" checked={from === "add"} onChange={() => setFrom("add")} hint="Кількість із файлу додається до ваших запасів.">Додати до того, що є</Check>
            <Check size={size} kind="radio" tile name="parts-from" checked={from === "replace"} onChange={() => setFrom("replace")} hint="Запаси стануть такими, як у файлі.">Замінити муліне</Check>
          </div>
        ) },
      ]} />
    </>
  );
}
