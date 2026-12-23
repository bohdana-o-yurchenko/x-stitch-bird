"use client";

import s from "./keyEntry.module.css";
import { ButtonGroup, GroupItem } from "../../kit";

/** A row of icon buttons (entry type, stitch) with the chosen one's name beside them. */
export function IconChoice<T extends string>({ label, options, value, onPick, testId }: { label?: string; options: { id: T; name: string; icon: React.ReactNode }[]; value: T; onPick: (id: T) => void; testId?: string }) {
  const cur = options.find((o) => o.id === value);
  return (
    <div className={s.choiceRow}>
      {label && <span className={s.label}>{label}</span>}
      <ButtonGroup look="icon" label={label} testId={testId}>
        {options.map((o) => (
          <GroupItem key={o.id} aria-label={o.name} title={o.name} on={o.id === value} onClick={() => onPick(o.id)}>{o.icon}</GroupItem>
        ))}
      </ButtonGroup>
      <span className={s.choiceName}>{cur?.name}</span>
    </div>
  );
}
