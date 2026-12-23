/** A floating window's place and size on the screen. */
export interface WindowPlace {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The smallest a floating window gets. */
export const WINDOW_MIN = { w: 240, h: 170 };

/** Keeps a window reachable after moves, resizes and browser-window resizes (SPEC §11.2). */
export const place = (r: WindowPlace, screen: { w: number; h: number }): WindowPlace => {
  const w = Math.max(WINDOW_MIN.w, Math.min(r.w, screen.w - 8)), h = Math.max(WINDOW_MIN.h, Math.min(r.h, screen.h - 8));
  return { w, h, x: Math.max(-w + 80, Math.min(screen.w - 80, r.x)), y: Math.max(0, Math.min(screen.h - 36, r.y)) };
};
