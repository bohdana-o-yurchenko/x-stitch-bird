/* The app's stork on a picture with little to show yet (SPEC §15.76). */

import type { ShareLook } from "./types";

/** Draws it sewn in crosses, as `kit/Bird` does: `h` high, in the middle of a width. */
export function stork(g: CanvasRenderingContext2D, { rows, colours }: ShareLook["stork"], x: number, y: number, width: number, h: number) {
  // the sewing's own proportions: as wide as 1.2 of its height, the bird a little to the left in it
  const cell = h / rows.length, left = x + (width - h * 1.2) / 2;
  g.save();
  g.translate(left, y);
  g.scale(cell, cell);
  g.lineWidth = 0.34;
  g.lineCap = "round";
  for (const [letter, colour] of Object.entries(colours)) {
    const path = new Path2D();
    rows.forEach((row, cy) => [...row].forEach((c, cx) => {
      if (c !== letter) return;
      path.moveTo(cx + 0.19, cy + 0.19);
      path.lineTo(cx + 0.81, cy + 0.81);
      path.moveTo(cx + 0.81, cy + 0.19);
      path.lineTo(cx + 0.19, cy + 0.81);
    }));
    g.strokeStyle = colour;
    g.stroke(path);
  }
  g.restore();
}
