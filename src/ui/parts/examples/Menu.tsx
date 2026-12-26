"use client";

import { useState } from "react";
import { Menu, type MenuItem } from "../../kit";
import { Frame, SampleBoard } from "../StateBoard";

const go = () => {};
const POSE = [["hover", "[role=menuitem]:nth-of-type(1)"], ["focus", "[role=menuitem]:nth-of-type(2)"]] as const;
const items: MenuItem[] = [
  { label: "Перейменувати", icon: "edit", onClick: go },
  { label: "Дублювати", icon: "duplicate", onClick: go },
  { label: "Завершено", icon: "done", disabled: true, onClick: go },
  "-",
  { label: "Видалити…", icon: "trash", danger: true, onClick: go },
];
const deep: MenuItem[] = [
  { heading: "Експорт", id: "export" },
  { label: "PDF для друку", hint: "Символи, ключ і сітка на аркушах", onClick: go },
  { id: "png", label: "Картинки", items: [{ label: "Кольори й символи", onClick: go }, { label: "Лише символи", onClick: go }] },
  { label: "Із запасів", aside: "12 м", onClick: go },
];

/** One that opens: arrows, Esc, a submenu, what was picked. */
function Live() {
  const [by, setBy] = useState("За номером"), [said, setSaid] = useState("");
  return (
    <>
      <Menu label="Порядок" testId="live-menu" items={["За номером", "За назвою", "За кольором"].map((label) => ({ label, checked: by === label, onClick: () => setBy(label) }))} />{" "}
      <Menu label="Дизайн" testId="live-deep" items={deep.map((i) => (typeof i === "object" && "label" in i && !i.items ? { ...i, onClick: () => setSaid(i.label) } : i))} />{" "}
      <output data-testid="menu-said">{said}</output>
    </>
  );
}

export function MenuExample() {
  const held = (list: MenuItem[]) => <Menu label="…" of="Sampler 2" items={list} reveal={[]} />;
  return (
    <SampleBoard items={[
      { name: "Hovered, focused, disabled, danger", width: 300, draw: <Frame height={400} pose={POSE}>{held(items)}</Frame> },
      { name: "One of several", width: 300, draw: <Frame height={400}>{held(["За номером", "За назвою", "За кольором"].map((label, i) => ({ label, checked: !i, onClick: go })))}</Frame> },
      { name: "A name over a few, a second line, more behind one", width: 300, draw: <Frame height={400}>{held(deep)}</Frame> },
      { name: "Open them", draw: <Live /> },
    ]} />
  );
}
