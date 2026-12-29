"use client";

import { useState } from "react";
import { QuickFilters } from "../../common/QuickFilters";
import { choice, definePlay, flag, number, optionalIcon, some, text, width } from "./play";

const NAMES: [string, number][] = [["У запасах", 8], ["Купити", 1], ["В дорозі", 1], ["Відкладені", 1], ["Вільні", 7], ["Закінчились", 0]];
interface Shown { title: string; icon: Parameters<typeof QuickFilters>[0]["icon"]; label: string; look: "switches" | "chips"; size: "md" | "lg"; items: number; single: boolean; waiting: boolean }

function Filters({ title, icon, label, items, single, waiting, ...v }: Shown) {
  const [on, setOn] = useState<number[]>([]);
  return (
    <QuickFilters {...v} title={title || undefined} icon={icon} label={label || undefined}
      items={NAMES.slice(0, items).map(([name, count], i) => ({ id: `pg-f-${i}`, label: name, count: waiting ? "…" : count, on: on.includes(i), set: (to: boolean) => setOn(to ? (single ? [i] : [...on, i]) : on.filter((x) => x !== i)) }))} />
  );
}

export const QuickFiltersPlay = definePlay({
  height: 320,
  knobs: {
    title: text("Запаси"),
    icon: optionalIcon("spool"),
    label: text(),
    look: choice<"switches" | "chips">({ switches: 1, chips: 1 }, "switches"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    items: number(6, { min: 1, max: 6 }),
    single: flag(),
    waiting: flag(),
    width: width(220),
  },
  draw: ({ icon, ...v }) => <Filters {...v} icon={some(icon)} />,
});
