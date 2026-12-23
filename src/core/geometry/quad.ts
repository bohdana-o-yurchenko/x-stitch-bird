import type { Point } from "../pattern/types";
import type { Quad } from "../underlay/underlay";

/*
 * The four corners marked on a photo, and where the photo sits on the screen while they're dragged (SPEC §15.15).
 */

/** Corners in order and not crossing: the quad is convex with a consistent turn direction. */
export function isConvex(q: Quad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i]!, b = q[(i + 1) % 4]!, c = q[(i + 2) % 4]!;
    const z = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(z) < 1e-9) return false;
    if (sign && Math.sign(z) !== sign) return false;
    sign = Math.sign(z);
  }
  return true;
}

/** A photo drawn in an area: its scale and where its top-left corner is, in screen pixels. */
export interface Fit {
  k: number;
  ox: number;
  oy: number;
}

type Size = { w: number; h: number };

/** The photo fitted into the area, `pad` px free on every side so corners can sit on the photo's edge. */
export function fitIn(area: Size, photo: Size | null, pad: number): Fit {
  if (!photo) return { k: 1, ox: 0, oy: 0 };
  const k = area.w ? Math.min((area.w - 2 * pad) / photo.w, (area.h - 2 * pad) / photo.h) : 1;
  return { k, ox: (area.w - photo.w * k) / 2, oy: (area.h - photo.h * k) / 2 };
}

export const toScreen = (fit: Fit, p: Point): Point => ({ x: fit.ox + p.x * fit.k, y: fit.oy + p.y * fit.k });
export const toPhoto = (fit: Fit, x: number, y: number): Point => ({ x: (x - fit.ox) / fit.k, y: (y - fit.oy) / fit.k });
