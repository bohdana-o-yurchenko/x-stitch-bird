import { BIRD_LETTERS, BIRDS, birdPath, birdSize, type LargeBird, type SmallBird } from "./birds";
import { cx } from "./cx";
import s from "./bird.module.css";

export type { LargeBird, SmallBird };

/** A kind with the size it is drawn in: `gift` has no small one, `noMatch` no large one. */
export type BirdArt = { size?: "md"; kind: LargeBird } | { size: "sm"; kind: SmallBird };

/** A cross in px: the two with a coarser drawing have larger ones, so that every bird is about as big. */
const CROSS = { md: 3.7, sm: 4 };
const COARSE: Partial<Record<LargeBird | SmallBird, number>> = { mail: 4.66, gift: 4.66 };

/**
 * The app's stork where there is nothing to show, sewn in crosses (./birds). md, a page: the bird and one thing · sm, a panel, a
 * dialog, a list: that thing alone. `cross`: another size of a cross, in px. It says nothing by itself.
 */
export function Bird({ kind, size = "md", cross, className }: BirdArt & { cross?: number; className?: string }) {
  const rows = (BIRDS[size] as Record<string, readonly string[]>)[kind]!;
  const { across, down } = birdSize(rows), px = cross ?? COARSE[kind] ?? CROSS[size];
  return (
    <svg className={cx(s.bird, className)} viewBox={`0 0 ${across} ${down}`} width={Math.round(across * px)} height={Math.round(down * px)} aria-hidden="true" data-bird={kind} data-size={size}>
      {BIRD_LETTERS.map((c) => {
        const d = birdPath(rows, c);
        return d && <path key={c} className={s[c]} d={d} />;
      })}
    </svg>
  );
}
