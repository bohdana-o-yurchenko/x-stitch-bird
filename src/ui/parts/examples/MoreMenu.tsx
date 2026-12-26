"use client";

import { useState } from "react";
import { MoreMenu, type MenuItem } from "../../kit";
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

export function MoreMenuExample() {
  const [said, setSaid] = useState("");
  const items = project.map((i) => (typeof i === "object" && "label" in i ? { ...i, onClick: () => setSaid(i.label) } : i));
  return (
    <>
      <StateBoard states={["Normal", "Hover", "Focus", "Pressed"]} rows={[{ name: "⋯", draw: () => <MoreMenu label="Ще для «Sampler 2»" of="Sampler 2" items={project} /> }]} />
      <SampleBoard items={[
        { name: "In a row: comes with the pointer, a right-click opens it too", width: 320, draw: (
          <div data-row style={{ position: "relative", padding: "12px 56px 12px 0" }}>Sampler 2 <output data-testid="more-said">{said}</output><MoreMenu row label="Ще для «Sampler 2»" of="Sampler 2" items={items} testId="more-row" top={<span>12 м, 2 мотки</span>} /></div>
        ) },
      ]} />
    </>
  );
}
