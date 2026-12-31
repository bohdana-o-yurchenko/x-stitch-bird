"use client";

import { boldNumbers, Facts, type Fact } from "../../common/Facts";
import { InlineOpen, InlineText } from "../../common/InlineText";
import { Button } from "../../kit";
import { SampleBoard } from "../StateBoard";

const go = () => {};
const price = (v: string) => <InlineOpen title="Ціни…" onClick={go}>{v}</InlineOpen>;
const READ: Fact[] = [
  { icon: "grid", label: "Дизайн", value: "не в пташечці" },
  { icon: "stitch", label: "Обсяг", value: boldNumbers("6 кольорів, 4 100 стібків") },
  { icon: "clock", label: "Займе", value: <><b>≈ 11 днів</b> по 400 на день (поки що прикидка)</> },
  { icon: "cal", label: "Почато", value: <b>22 жовтня 2026</b> },
];
const CHANGED: Fact[] = [
  { icon: "hoop", label: "Назва", value: <InlineText canEdit value="Лелеки над озером" label="Назва" onSave={async () => {}} /> },
  { icon: "cart", label: "Купити", value: price("≈ 184 ₴"), note: "1 без ціни" },
];

export function FactsExample() {
  return (
    <SampleBoard items={[
      { name: "Only read", width: 320, draw: <Facts rows={READ} /> },
      { name: "Changed in place, or in a dialog", width: 320, draw: <Facts rows={CHANGED} /> },
      { name: "What it costs", width: 320, draw: <Facts sum rows={[{ ...CHANGED[1]! }, { icon: "spool", label: "Усі матеріали", value: price("≈ 642 ₴") }]} /> },
      { name: "No prices yet", width: 320, draw: <Facts sum rows={[{ icon: "cart", label: "Купити", value: <Button size="sm">Вказати ціни</Button> }, { icon: "spool", label: "Усі матеріали", value: "—" }]} /> },
    ]} />
  );
}
