/*
 * A picture to share (SPEC §15.76), drawn on a canvas. A year's and a month's: a paper card with a faint aida weave and a
 * running-stitch frame; the title at the top, the bird and the app's name (and the day it was made) at the bottom, and
 * between them the chosen parts, stacked and spaced evenly (a part that doesn't fit is left out, so a square never
 * crowds). A project's has a layout of its own (project.ts).
 */

import { bird } from "./bird";
import { drawMonth } from "./month";
import { drawProject } from "./project";
import { createSheet, drawPaper, type Sheet } from "./sheet";
import { SIZES, type Pic, type ShareColours, type ShareDrawData, type ShareFonts, type ShareParts, type ShareSize, type ShareTexts } from "./types";
import { drawYear } from "./year";

/** The bird and the app's name at the foot, the day it was made and the address beside them. */
function drawBrand({ g, P, story, W, M, footH, footY, tx, parts, font }: Sheet) {
  bird(g, M, footY, footH);
  g.font = font(story ? 38 : 32, { serif: true });
  g.fillStyle = P.ink;
  g.fillText(tx.brand, M + footH + 18, footY + footH * 0.66);
  g.textAlign = "right";
  if (parts.date) {
    // the day it was made, over the address
    g.font = font(story ? 26 : 22, { weight: 600 });
    g.fillStyle = P.ink;
    g.fillText(tx.date, W - M, footY + footH * 0.42);
    g.font = font(story ? 24 : 20);
    g.fillStyle = P.muted;
    g.fillText(tx.footer, W - M, footY + footH * 0.42 + (story ? 34 : 28));
  } else {
    g.font = font(story ? 26 : 22);
    g.fillStyle = P.muted;
    g.fillText(tx.footer, W - M, footY + footH * 0.66);
  }
  g.textAlign = "left";
}

/**
 * Draws the picture; returns the parts that were asked for but left out for want of room. `elapsed`: how far into its
 * fill a project's picture is (ms; whole without).
 */
export function drawShare(c: HTMLCanvasElement, size: ShareSize, d: ShareDrawData, parts: ShareParts, pictures: Pic[], tx: ShareTexts, locale: string, look: { colours: ShareColours; fonts: ShareFonts }, elapsed = Infinity): string[] {
  const [W, H] = SIZES[size];
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const P = look.colours;
  if (d.kind === "project") return drawProject(g, look, size, d, parts, pictures, tx, locale, elapsed);
  drawPaper(g, P, W, H);
  const sheet = createSheet({ g, P, f: look.fonts, story: size === "story", locale, W, H, tx, parts, pictures });
  if (d.kind === "year") drawYear(sheet, d);
  else drawMonth(sheet, d);
  drawBrand(sheet);
  return sheet.dropped;
}
