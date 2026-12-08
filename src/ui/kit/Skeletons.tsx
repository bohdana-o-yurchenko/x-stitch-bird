import { cx } from "./cx";
import { Skeleton } from "./Spinner";
import s from "./skeletons.module.css";

/*
 * Skeleton shapes (B65): the places of what is coming, at its size — a grid of tiles, rows of a list, a table, a card.
 * They hold the page's shape while it loads, so nothing moves when the content comes.
 */

/** A grid of picture tiles (My designs, Projects, the pickers): `min` is the grid's column width. */
export function TileGridSkeleton({ count = 8, min = 176, className }: { count?: number; min?: number; className?: string }) {
  return (
    <div className={cx(s.grid, className)} style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={s.tile}>
          <Skeleton className={s.picture} radius={12} />
          <Skeleton shape="line" width="70%" />
          <Skeleton shape="line" width="40%" />
        </div>
      ))}
    </div>
  );
}

/** Rows of a list: an optional square (a swatch, a thumbnail) and one or two lines. */
export function RowsSkeleton({ rows = 6, thumb, lines = 2, height = 48, className }: { rows?: number; thumb?: number; lines?: 1 | 2; height?: number; className?: string }) {
  return (
    <div className={cx(s.rows, className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.row} style={{ height }}>
          {thumb && <Skeleton width={thumb} height={thumb} />}
          <div className={s.lines}>
            <Skeleton shape="line" width={`${55 + ((i * 17) % 30)}%`} />
            {lines === 2 && <Skeleton shape="line" width="35%" />}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A table's rows: the colour column, then number columns. */
export function TableSkeleton({ rows = 6, cols = 3, rowHeight = 32, className }: { rows?: number; cols?: number; rowHeight?: number; className?: string }) {
  return (
    <div className={cx(s.table, className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.tableRow} style={{ height: rowHeight, gridTemplateColumns: `2fr repeat(${cols - 1}, 1fr)` }}>
          <Skeleton shape="line" width="70%" />
          {Array.from({ length: cols - 1 }, (_, j) => <Skeleton key={j} shape="line" width="50%" className={s.num} />)}
        </div>
      ))}
    </div>
  );
}

/** A card's place: `height` of the card that will come. */
export function CardSkeleton({ height = 160, className }: { height?: number; className?: string }) {
  return <Skeleton className={cx(s.card, className)} height={height} radius={12} />;
}
