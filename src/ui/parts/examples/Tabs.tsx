"use client";

import { useState, type ComponentProps } from "react";
import { Button, Card, Icon, SwipePanes, Tabs, tabsClass } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import type { Pose } from "../poses";
import { Posed, SampleBoard } from "../StateBoard";

const VIEWS = [{ value: "gallery", label: "Галерея" }, { value: "stash", label: "Запаси" }, { value: "order", label: "Замовлення" }];
const PAGES = [{ value: "materials", label: "Матеріали" }, { value: "diary", label: "Щоденник" }, { value: "files", label: "Файли" }];

function Live({ options = VIEWS, pose = [], ...look }: Partial<ComponentProps<typeof Tabs<string>>> & { pose?: readonly Pose[] }) {
  const [value, setValue] = useState(options[0]!.value);
  return <Posed as={pose} on="button:nth-child(2)"><Tabs label="Вигляд" {...look} options={options} value={value} onChange={setValue} /></Posed>;
}

/** On touch the next pane is also a swipe away. */
function Panes() {
  const [value, setValue] = useState("materials");
  const lines = { materials: 6, diary: 3, files: 1 } as Record<string, number>;
  return <SwipePanes label="Проєкт" value={value} onChange={setValue} testId="live-panes" panes={PAGES.map((p) => ({ ...p, testId: `pane-${p.value}`, content: <div style={{ paddingTop: 12 }}>{Array.from({ length: lines[p.value]! }, (_, i) => <p key={i} style={{ height: 32, margin: 0 }}>{p.label} {i + 1}</p>)}</div> }))} />;
}

/** The board Tabs-states: a choice in its states, small, on a soft ground, with signs; the tabs of a page; a row of links. */
export function TabsExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return (
    <SampleBoard items={[
      { name: "Views", draw: <Live size={size} /> },
      { name: "Hovered", draw: <Live size={size} pose={["hover"]} /> },
      { name: "Focus", draw: <Live size={size} pose={["focus"]} /> },
      { name: "Pressed", draw: <Live size={size} pose={["press"]} /> },
      { name: "Disabled, until the list comes", draw: <Live size={size} disabled /> },
      { name: "One can't be chosen, and why", draw: <Live size={size} options={[VIEWS[0]!, { ...VIEWS[1]!, locked: "Немає запасів" }, VIEWS[2]!]} /> },
      { name: "Small, in a side panel", draw: <Live size="sm" /> },
      { name: "With signs", draw: <Live size={size} options={[{ value: "p", label: "Книжкова", icon: "portrait" }, { value: "l", label: "Альбомна", icon: "landscape" }]} /> },
      { name: "On soft ground", draw: <div style={{ padding: "8px 16px", borderRadius: 14, background: "var(--fill)" }}><Live size={size} soft /></div> },
      { name: "In a block of settings", draw: <Card block><Live size={size} /></Card> },
      { name: "Tabs of a page", width: 380, draw: <Live look="page" size={size} options={PAGES} /> },
      { name: "Tabs of a page, with buttons on their line", width: 560, draw: <Live look="page" size={size} options={PAGES} testId="live-beside" beside={<Button size={size} icon="plus" style={{ marginLeft: "auto" }}>Додати</Button>} /> },
      { name: "Tabs of a page and what is under them", width: 380, draw: <Panes /> },
      { name: "Links", draw: <nav className={tabsClass({ size })} aria-label="Рік чи місяць"><a href="#Tabs" aria-current="page">Рік</a><a href="#Tabs">Місяць <Icon name="right" size="sm" /></a></nav> },
    ]} />
  );
}
