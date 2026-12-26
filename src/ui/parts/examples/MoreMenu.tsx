"use client";

import { useState } from "react";
import { MoreMenu, SwipeRow, type MenuItem } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard, StateBoard } from "../StateBoard";

const go = () => {};
const project: MenuItem[] = [
  { label: "У фокус", icon: "star", onClick: go },
  { label: "Вище в черзі", icon: "up", onClick: go },
  { label: "Нижче в черзі", icon: "lower", onClick: go },
  "-",
  { label: "Прогрес з файлу…", icon: "clock", onClick: go },
  { label: "Змінити фото…", icon: "image", onClick: go },
  "-",
  { label: "Видалити…", icon: "trash", danger: true, onClick: go },
];

const pulled: MenuItem[] = [
  { id: "focus", label: "Додати у фокус", icon: "star", onClick: go },
  { id: "pause", label: "На паузу", icon: "pause", onClick: go },
  { id: "finish", label: "Завершити", icon: "done", onClick: go },
  { label: "Вище в черзі", icon: "up", onClick: go },
  "-",
  { label: "Видалити…", icon: "trash", danger: true, onClick: go },
];

/** On touch the same items are also under the row, and held it opens them. */
function Row({ name, items, onOpen, testId }: { name: string; items: MenuItem[]; onOpen: () => void; testId: string }) {
  return (
    <SwipeRow of={name} items={items} start={{ id: "focus", label: "У фокус" }} end={[{ id: "pause", label: "Пауза" }, { id: "finish", label: "Завершити" }]} more="Ще" testId={testId}>
      <div data-row style={{ position: "relative", display: "flex", alignItems: "center", height: 80, padding: "0 56px 0 8px" }}>
        <a href="#MoreMenu" onClick={(e) => { e.preventDefault(); onOpen(); }}>{name}</a>
        <MoreMenu row label={`Ще для «${name}»`} of={name} items={items} testId={`${testId}-more`} />
      </div>
    </SwipeRow>
  );
}

export function MoreMenuExample() {
  const [said, setSaid] = useState("");
  const touch = useFormFactor() !== "laptop";
  const tell = (all: MenuItem[]) => all.map((i) => (typeof i === "object" && "label" in i ? { ...i, onClick: () => setSaid(i.label) } : i));
  const items = tell(project);
  return (
    <>
      <StateBoard states={["Normal", "Hover", "Focus", "Pressed"]} rows={[{ name: "⋯", draw: () => <MoreMenu label="Ще для «Sampler 2»" of="Sampler 2" items={project} /> }]} />
      <SampleBoard items={[
        { name: "In a row: comes with the pointer, a right-click opens it too", width: 320, draw: (
          <div data-row style={{ position: "relative", padding: "12px 56px 12px 0" }}>Sampler 2 <output data-testid="more-said">{said}</output><MoreMenu row label="Ще для «Sampler 2»" of="Sampler 2" items={items} testId="more-row" top={<span>12 м, 2 мотки</span>} /></div>
        ) },
        ...(touch ? [{ name: "Rows pulled left and right, or held", width: 380, draw: (
          <div>
            <Row name="Лелеки над озером" items={tell(pulled)} onOpen={() => setSaid("відкрито")} testId="swipe-1" />
            <Row name="Зимова сова (завершено)" items={tell(pulled.filter((i) => typeof i !== "object" || !("id" in i) || i.id === "focus"))} onOpen={() => setSaid("відкрито")} testId="swipe-2" />
          </div>
        ) }] : []),
      ]} />
    </>
  );
}
