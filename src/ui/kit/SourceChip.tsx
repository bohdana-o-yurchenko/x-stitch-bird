import { cx } from "./cx";
import { Menu, type MenuItem } from "./Menu";
import s from "./source.module.css";

export type SourceTone = "kit" | "stash" | "buy";

/** Where something comes from, as a chip with a menu: plain (kit), tinted (stash), dashed (to buy). No `items`: just the chip. */
export function SourceChip({ tone, label, items, title, testId }: { tone: SourceTone; label: string; items?: MenuItem[]; title?: string; testId?: string }) {
  const look = cx(s.chip, s[tone]);
  if (!items?.length) return <span className={look} title={title} data-testid={testId}>{label}</span>;
  return <Menu className={look} title={title} items={items} testId={testId} label={<>{label}<span className={s.caret} aria-hidden>▾</span></>} />;
}
