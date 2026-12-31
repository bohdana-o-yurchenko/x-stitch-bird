/*
 * Where a held amount is slid to (AmountKnob, StockRow on the canvas): the pointer's place → more or less, the column, how
 * many. Sideways is what, farther is how many. Plain sums, tested in slideAim.test.ts.
 */

/** px: a column, the sign before the first one, the line of first steps, the gap between it and the button. */
export const COLUMN = 68, SIGN = 28, LINE = 48, GAP = 6;
const PAD = 4;
/** A further step: this high, by the window's edge down to `LOW`; then there are fewer. */
const HIGH = 30, LOW = 22;
/** From the button's middle: nearer is no choice. */
const NEAR = 20;
/** Off to the side by this much is a change of mind. */
const OFF = 44;
/** Kept free at the window's edge. */
const MARGIN = 8;

export type Side = "up" | "down";

/** What stays while it is held: the columns' left edge, the button's middle (`centre`: sideways) and height, the window. */
export interface SlideBox {
  left: number;
  centre: number;
  middle: number;
  high: number;
  width: number;
  height: number;
}

/** What is slid to. `rows`: how many of the column there is room for (the first step too), each `high` px. */
export interface Aim {
  side: Side;
  column: number;
  at: number;
  /** Off to the side: nothing is chosen. */
  off: boolean;
  rows: number;
  high: number;
}

export const slideWidth = (columns: number) => SIGN + 2 * PAD + columns * COLUMN;

/** From the columns' left edge to the button's middle, where the window leaves them room. */
export const overButton = (columns: number) => PAD + SIGN + (Math.min(1, columns - 1) + 0.5) * COLUMN;

/** The columns of a button: the second one stands over it, all of them in the window. */
export function slideBox(button: { left: number; top: number; width: number; height: number }, columns: number, view: { width: number; height: number }): SlideBox {
  const centre = button.left + button.width / 2, left = centre - overButton(columns);
  return { centre, left: Math.max(MARGIN, Math.min(view.width - slideWidth(columns) - MARGIN, left)), middle: button.top + button.height / 2, high: button.height, ...view };
}

/** From the button's middle to the far side of the line of first steps. */
const lineEnd = (box: SlideBox) => box.high / 2 + GAP + LINE;

/** From the button's middle to the near side of the line; at the window's edge the line stays inside, over the button. */
export const lineStart = (box: SlideBox, side: Side) => Math.min(box.high / 2 + GAP, (side === "up" ? box.middle : box.height - box.middle) - LINE - PAD);

/**
 * The pointer at `x`, `y`; `was`: what it was at. Null: back on the button. `depth`: how many counts a column has on a side.
 * Past the first step the column holds, however far it drifts, until it is off to the side.
 */
export function aimAt(x: number, y: number, box: SlideBox, was: Aim | null, columns: number, depth: (side: Side, column: number) => number): Aim | null {
  const dy = y - box.middle, far = Math.abs(dy), end = lineEnd(box);
  if (far <= NEAR) return null;
  const side: Side = dy < 0 ? "up" : "down", past = far > end, first = box.left + PAD + SIGN;
  const over = Math.max(0, Math.min(columns - 1, Math.floor((x - first) / COLUMN))), column = past && was?.side === side ? was.column : over;
  const further = Math.max(0, depth(side, column) - 1), room = (side === "up" ? box.middle : box.height - box.middle) - end - PAD - MARGIN;
  const high = Math.max(LOW, Math.min(HIGH, room / Math.max(1, further))), rows = 1 + Math.max(0, Math.min(further, Math.floor(room / high + 0.01)));
  const at = past ? Math.min(rows - 1, 1 + Math.floor((far - end) / high)) : 0;
  const from = past ? first + column * COLUMN : box.left + PAD, to = past ? from + COLUMN : first + columns * COLUMN;
  // at the window's right edge there may be less than 44 px to go off to
  const off = x < from - OFF || x > to + Math.max(16, Math.min(OFF, box.width - to - 10));
  return { side, column, at, off, rows, high };
}

export const sameAim = (a: Aim | null, b: Aim | null) => a === b || (!!a && !!b && a.side === b.side && a.column === b.column && a.at === b.at && a.off === b.off && a.rows === b.rows && a.high === b.high);
