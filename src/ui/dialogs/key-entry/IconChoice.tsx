"use client";

import s from "./keyEntry.module.css";
import { Tabs } from "../../kit";

/** A row of icon buttons (entry type, stitch) with the chosen one's name beside them. */
export function IconChoice<T extends string>({ label, options, value, onPick, testId }: { label?: string; options: { id: T; name: string; icon: React.ReactNode }[]; value: T; onPick: (id: T) => void; testId?: string }) {
  const cur = options.find((o) => o.id === value);
  return (
    <div className={s.choiceRow}>
      {label && <span className={s.label}>{label}</span>}
      <Tabs size="sm" label={label} testId={testId} value={value} onChange={onPick} options={options.map((o) => ({ value: o.id, title: o.name, picture: o.icon }))} />
      <span className={s.choiceName}>{cur?.name}</span>
    </div>
  );
}
