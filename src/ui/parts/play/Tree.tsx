"use client";

import { Tree, type TreeNode } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

const BRANDS = ["DMC", "Anchor", "Madeira", "Моя пряжа"];
const SERIES = ["Mouliné Spécial", "Étoile", "Light Effects"];

export const TreePlay = definePlay({
  height: 360,
  knobs: {
    label: text("Бренди"),
    current: text("DMC"),
    counts: flag(true),
    series: flag(true),
    more: flag(true),
    note: flag(),
    drop: flag(),
    menu: flag(),
    headings: flag(),
    disabledRow: flag(),
    filters: flag(),
    waiting: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    width: width(220),
  },
  draw: ({ label, current, counts, series, more, note, drop, headings, disabledRow, filters, ...v }, set) => {
    const node = (key: string, n: number): TreeNode => ({ key, label: key, count: counts ? n : undefined, current: current === key, onSelect: () => set({ current: key }) });
    const brands: TreeNode[] = BRANDS.map((b, i) => ({
      ...node(b, [641, 460, 335, 12][i]!),
      disabled: disabledRow && i === 2,
      note: note && i === 0 ? "у ключі" : undefined,
      drop: drop && i > 0 ? { label: `Прибрати ${b}`, onClick: () => {} } : undefined,
      ...(series && i === 0 ? { open: current === b || SERIES.includes(current), branchesLabel: "Серії", branches: SERIES.map((x, k) => node(x, [500, 35, 36][k]!)) } : {}),
      more: more ? { label: `Ще для «${b}»`, of: b, items: [{ label: "Перейменувати", icon: "edit", onClick: () => {} }] } : undefined,
    }));
    return <Tree {...v} label={label} nodes={headings ? [{ key: "h", head: "Заводські" }, ...brands.slice(0, 3), { key: "o", head: "Мої" }, brands[3]!] : brands} filters={filters ? <span>фільтри</span> : undefined} />;
  },
});
