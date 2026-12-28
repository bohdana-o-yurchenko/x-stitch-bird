/*
 * A picture to share (SPEC §15.76), drawn on a canvas: a plain ground, the title, the chosen parts one under another (a part
 * that doesn't fit is left out, so a square never crowds), the app's name and the day at the foot. It fills once.
 */

import { drawMonth, monthEnd } from "./month";
import { drawProject, PROJECT_END } from "./project";
import { createSheet } from "./sheet";
import { SIZES, type Pic, type ShareDrawData, type ShareLook, type ShareParts, type ShareSize, type ShareTexts } from "./types";
import { drawYear, yearEnd } from "./year";

/** When the picture is whole, ms after its fill began. */
export const fillEnd = (d: ShareDrawData): number => (d.kind === "project" ? PROJECT_END : d.kind === "year" ? yearEnd(d) : monthEnd(d));

/**
 * Draws the picture; returns the parts that were asked for but left out for want of room. `elapsed`: how far into its
 * fill it is (ms; whole without).
 */
export function drawShare(c: HTMLCanvasElement, size: ShareSize, d: ShareDrawData, parts: ShareParts, pictures: Pic[], tx: ShareTexts, look: ShareLook, elapsed = Infinity): string[] {
  [c.width, c.height] = SIZES[size];
  const sheet = createSheet({ g: c.getContext("2d")!, look, size, tx, parts, pictures, elapsed });
  if (d.kind === "project") drawProject(sheet, d);
  else if (d.kind === "year") drawYear(sheet, d);
  else drawMonth(sheet, d);
  sheet.g.setTransform(1, 0, 0, 1, 0, 0);
  return sheet.dropped;
}
