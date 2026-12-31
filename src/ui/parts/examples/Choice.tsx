"use client";

import { useState } from "react";
import { Choice, NumberField, Select, Tabs } from "../../kit";
import { SourcePick } from "../../common/SourcePick";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard } from "../StateBoard";

const BASES = ["Тканина", "Пластик", "Дерево"].map((x) => ({ value: x, label: x }));

/** The board Choice-states: a setting in a line; the one with its label above is Field. */
export function ChoiceExample() {
  const touch = useFormFactor() !== "laptop", size = touch ? "lg" : "md";
  const [look, setLook] = useState("Кольори"), [cell, setCell] = useState("auto"), [mm, setMm] = useState("1.2"), [base, setBase] = useState("Тканина"), [from, setFrom] = useState<"kit" | "stash">("stash");
  return (
    <SampleBoard items={[
      { name: "The label left, its options right", width: touch ? 360 : 440, draw: (
        <>
          <Choice label="Хрестики" group size={size}><Tabs size={touch ? "lg" : "sm"} value={look} onChange={setLook} options={["Ч/б", "Контраст", "Кольори"].map((x) => ({ value: x, label: x }))} /></Choice>
          <Choice label="Розмір клітинки" size={size}><Select size={size} value={cell} onChange={setCell} options={[{ value: "auto", label: "Авто" }, { value: "2", label: "2 мм" }]} /></Choice>
          <Choice label="Товщина" size={size}><NumberField size={size} unit="мм" value={mm} onChange={setMm} /></Choice>
        </>
      ) },
      { name: "Starts a section", width: 370, draw: <Choice label="Основа" group head size={size}><Tabs size={size} value={base} onChange={setBase} options={BASES} /></Choice> },
      { name: "Not available", width: 370, draw: <Choice label="Основа" group size={size}><Tabs size={size} disabled value={base} onChange={setBase} options={BASES} /></Choice> },
      { name: "Where a material comes from", width: touch ? 370 : 410, draw: <Choice label="Муліне" note="6 кольорів" group size={size}><SourcePick what="Муліне" size={size} value={from} onChange={setFrom} testId="parts-from" /></Choice> },
      { name: "Several: no line over the first", width: touch ? 370 : 410, draw: (
        <>
          <Choice first label="Тканина" note="Усе з набору." group size={size}><SourcePick what="Тканина" size={size} value={from} onChange={setFrom} testId="parts-from-first" /></Choice>
          <Choice label="Бісер" note="Усе з набору." group size={size}><SourcePick what="Бісер" size={size} value={from} onChange={setFrom} testId="parts-from-next" /></Choice>
        </>
      ) },
    ]} />
  );
}
