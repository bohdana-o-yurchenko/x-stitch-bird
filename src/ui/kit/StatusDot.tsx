import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./dot.module.css";

export type DotKind = "ok" | "way" | "miss" | "free" | "listed";
const GLYPH: Record<DotKind, string> = { ok: "✓", way: "→", miss: "!", free: "–", listed: "+" };

/** The status dot: ✓ in hand, → on its way, ! short, – free, + listed by hand; `children` (a count) in place of the glyph. With a `label` it's named. */
export function StatusDot({ kind, label, children, className, testId }: { kind: DotKind; label?: string; children?: ReactNode; className?: string; testId?: string }) {
  return (
    <span className={cx(s.dot, s[kind], className)} data-kind={kind} data-testid={testId} title={label} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children ?? GLYPH[kind]}
    </span>
  );
}
