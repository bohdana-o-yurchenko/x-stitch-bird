"use client";

import { Field, NumberField, Select, TextField } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};

/** The board Field-states, and what forms also say: a must, "optional", one label over two fields. */
export function FieldExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return (
    <SampleBoard items={[
      { name: "With a hint", width: 256, draw: <Field label="Каунт" hint="Стібків на дюйм"><NumberField size={size} value={28} onChange={none} /></Field> },
      { name: "Focus", width: 256, draw: <Posed as={["focus"]} on="input"><Field label="Назва проєкту"><TextField size={size} value="Лелеки над озером" onChange={none} /></Field></Posed> },
      { name: "Error", width: 256, draw: <Field label="Назва проєкту" error="Введіть назву."><TextField size={size} placeholder="Назва" value="" onChange={none} /></Field> },
      { name: "Disabled", width: 256, draw: <Field label="Тканина" hint="Спершу оберіть бренд"><Select size={size} disabled value="a" onChange={none} options={[{ value: "a", label: "Zweigart Linda" }]} /></Field> },
      { name: "Must be filled", width: 256, draw: <Field label="Бренд" required><TextField size={size} value="DMC" onChange={none} /></Field> },
      { name: "Optional", width: 256, draw: <Field label="Назва кольору" optional="необов’язково"><TextField size={size} value="" onChange={none} /></Field> },
      { name: "Two in one", width: 256, draw: (
        <Field label="Розмір" group hint="Від 10 до 1000">
          <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <NumberField size={size} label="Ширина" value={120} onChange={none} />
            <NumberField size={size} label="Висота" value={80} onChange={none} />
          </span>
        </Field>
      ) },
    ]} />
  );
}
