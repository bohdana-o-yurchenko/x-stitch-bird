/** Kept clear at the window's edges, and between a hint and its element. */
const EDGE = 8, GAP = 6;
/** Under the pointer itself, past its arrow. */
const ARROW = 18;

type Box = Pick<DOMRect, "left" | "top" | "bottom" | "width">;

/**
 * Where a hint `w` × `h` stands: under its element, over it where there is no room below; with no room on either side (the
 * handle as tall as the window) by the pointer. Always inside the window.
 */
export function hintPlace(a: Box, w: number, h: number, win: { w: number; h: number }, pointer?: { x: number; y: number } | null) {
  const inside = (v: number, size: number, max: number) => Math.max(EDGE, Math.min(max - size - EDGE, v));
  const below = a.bottom + GAP, above = a.top - GAP - h, fits = (top: number) => top >= EDGE && top + h <= win.h - EDGE;
  const byPointer = !fits(below) && !fits(above) && !!pointer;
  return {
    left: inside((byPointer ? pointer.x : a.left + a.width / 2) - w / 2, w, win.w),
    top: inside(byPointer ? (pointer.y + ARROW + h <= win.h - EDGE ? pointer.y + ARROW : pointer.y - GAP - h) : fits(below) || !fits(above) ? below : above, h, win.h),
  };
}
