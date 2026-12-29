"use client";

import { useState } from "react";
import { Tree, type TreeNode } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";
import type { Pose } from "../poses";

const BRANDS: [string, number, [string, number][]?, boolean?][] = [["DMC", 641, [["Mouliné Spécial", 500], ["Étoile", 35], ["Light Effects", 36]]], ["Anchor", 460], ["Madeira", 335], ["Avrora", 0], ["Моя пряжа", 3, [["Ринок", 3]], true]];

function Brands({ start = "DMC", few, testId }: { start?: string; few?: boolean; testId?: string }) {
  const [at, setAt] = useState(start);
  const nodes: TreeNode[] = BRANDS.filter(([, n]) => !few || n > 0).map(([b, n, series = [], own]) => {
    const inside = series.some(([x]) => x === at);
    return {
      key: b, label: b, count: n, current: at === b, disabled: b === "Avrora", onSelect: () => setAt(b), open: at === b || inside, branchesLabel: "Серії",
      branches: series.map(([x, c]) => ({ key: x, label: x, count: c, current: at === x, onSelect: () => setAt(x) })),
      more: own ? { label: `Ще для «${b}»`, of: b, items: [{ label: "Перейменувати", icon: "edit", onClick: () => {} }, { label: "Видалити", icon: "trash", danger: true, onClick: () => {} }] } : undefined,
    };
  });
  nodes.unshift({ key: "all", label: "Усі бренди", count: 1439, current: at === "all", onSelect: () => setAt("all") });
  return <Tree label="Бренди" nodes={nodes} testId={testId} />;
}
const posed = (as: Pose[]) => <Posed as={as} on="nav > div:nth-of-type(3) button"><Brands /></Posed>;
const line = (label: string, current = false): TreeNode => ({ key: label, label, current, onSelect: () => {} });

const inMenu = (at: string): TreeNode[] => [
  { key: "Mill Hill", label: "Mill Hill", note: "у ключі", count: 802, current: at === "Mill Hill", onSelect: () => {}, branches: [], open: false },
  { key: "Preciosa", label: "Preciosa", count: 619, current: at === "Preciosa", onSelect: () => {}, open: true, branches: ["Crystal - Copper Lined", "Transparent - Silver Lined and Rainbow"].map((x) => ({ ...line(x, at === x), count: 6 })), drop: { label: "Прибрати Preciosa", onClick: () => {} } },
];

export function TreeExample() {
  return (
    <SampleBoard items={[
      { name: "A brand chosen, its series open", width: 208, draw: <Brands testId="live-tree" /> },
      { name: "Hover", width: 208, draw: posed(["hover"]) },
      { name: "Focus", width: 208, draw: posed(["focus"]) },
      { name: "Pressed", width: 208, draw: posed(["hover", "press"]) },
      { name: "A series chosen: its brand stays bold", width: 208, draw: <Brands start="Étoile" /> },
      { name: "All brands", width: 208, draw: <Brands start="all" /> },
      { name: "A filter on: brands with none are left out", width: 208, draw: <Brands few /> },
      { name: "One’s own brand, its ⋯", width: 208, draw: <Brands start="Моя пряжа" /> },
      { name: "Loading", width: 208, draw: <Tree label="Бренди" nodes={[]} waiting /> },
      { name: "Headings, no counts", width: 208, draw: <Tree label="Довідка" nodes={[line("Початок", true), { key: "h", head: "Схема" }, line("Малювання"), line("Ключ")]} /> },
      { name: "In a pop-up: a word, ✕, a long name whole", width: 292, draw: <Tree menu label="Бренди" nodes={inMenu("Transparent - Silver Lined and Rainbow")} /> },
      { name: "Touch", width: 208, draw: <Tree size="lg" label="Довідка" nodes={[line("Початок", true), line("Малювання")]} /> },
    ]} />
  );
}
