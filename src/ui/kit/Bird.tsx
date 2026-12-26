import { BIRDS, type BirdKind } from "./birds";
import { cx } from "./cx";
import s from "./bird.module.css";

export type { BirdKind };

/** Every cross of one colour, as one path. */
const crosses = (rows: readonly string[], of: string) =>
  rows.flatMap((row, y) => [...row].map((c, x) => (c === of ? `M${x}.19 ${y}.19l.62 .62m0 -.62l-.62 .62` : ""))).join("");

/** The app's stork on a page that has nothing to show, sewn in crosses (./birds). `size`: the width of a standing one. It says nothing by itself. */
export function Bird({ kind = "twig", size = 168, className }: { kind?: BirdKind; size?: number; className?: string }) {
  const rows = BIRDS[kind], n = rows.length;
  const height = Math.round((size * n) / 36);
  return (
    <svg className={cx(s.bird, className)} viewBox={`0 0 ${n * 1.2} ${n}`} width={Math.round(height * 1.2)} height={height} aria-hidden="true" data-bird={kind}>
      {(["w", "e", "k", "r"] as const).map((c) => <path key={c} className={s[c]} d={crosses(rows, c) || undefined} />)}
    </svg>
  );
}
