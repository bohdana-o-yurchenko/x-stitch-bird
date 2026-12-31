import type { ReactNode, Ref } from "react";
import { cx } from "./cx";
import s from "./tooltip.module.css";

const KEY = /^(?:(?:Ctrl|Alt|Shift|Cmd)\+|[⌘⇧⌥⌃])*(?:[A-Z[\]\\/.,;=+−-]|F\d{1,2}|Esc|Space|Enter|Tab|Delete)$/;

/** A hint's words and its key: "Pencil (P)" → "Pencil", P. The name keeps the key: a screen reader says it too. */
export function splitKey(title: string): { text: string; keys: string[] } {
  for (const m of title.matchAll(/\s*\(([^()\s]+)\)/g))
    if (KEY.test(m[1]!)) return { text: (title.slice(0, m.index) + title.slice(m.index + m[0].length)).trim(), keys: [m[1]!] };
  return { text: title, keys: [] };
}

/** The dark bubble with a control's name or a short explanation, its key on a ground of its own. Shown by common/Tooltips. */
export function Tooltip({ children, keys = [], ref, className, testId }: { children: ReactNode; keys?: readonly string[]; ref?: Ref<HTMLSpanElement>; className?: string; testId?: string }) {
  return (
    <span ref={ref} className={cx(s.tip, className)} role="tooltip" data-testid={testId}>
      {children}
      {keys.map((k) => <kbd key={k}>{k}</kbd>)}
    </span>
  );
}
