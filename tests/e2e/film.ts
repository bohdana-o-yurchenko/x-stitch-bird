import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Page } from "@playwright/test";

/*
 * Filmstrips of a motion: every animation is held, and set by hand to the same moment, so each picture is that very moment
 * however slow the machine is. A script's animations and the stylesheets' alike.
 */

declare global {
  interface Window {
    __film: { on: boolean; now: number; born: Map<Animation, number>; sweep(): void; at(t: number): Promise<void> };
  }
}

/** Before the page is opened. */
export async function filmed(page: Page) {
  await page.addInitScript(() => {
    const born = new Map<Animation, number>(), real = Element.prototype.animate;
    const hold = (a: Animation) => {
      if (born.has(a)) return;
      a.pause();
      born.set(a, window.__film.now);
    };
    window.__film = {
      on: false, now: 0, born,
      sweep: () => document.getAnimations().forEach(hold),
      at: async (t) => {
        const f = window.__film;
        f.sweep();
        f.now = t;
        for (const [a, from] of born) {
          if (a.playState === "finished" || a.playState === "idle" || !a.effect) continue;
          const end = Number(a.effect.getComputedTiming().endTime), to = t - from;
          if (to >= end) a.finish();
          else a.currentTime = to;
        }
        // what comes after one that has ended
        await new Promise((r) => setTimeout(r, 0));
        f.sweep();
      },
    };
    Element.prototype.animate = function (...args) {
      const a = real.apply(this, args);
      if (window.__film.on) hold(a);
      return a;
    };
  });
}

/** Does `act`, then a picture at each of `times` (ms), side by side in one sheet at `path`. */
export async function film(page: Page, path: string, act: () => Promise<unknown>, times: readonly number[], clip: { x: number; y: number; width: number; height: number }, columns = 4) {
  await page.evaluate(() => {
    window.__film.born.clear();
    Object.assign(window.__film, { on: true, now: 0 });
  });
  await act();
  const shots: string[] = [];
  for (const t of times) {
    await page.evaluate((t) => window.__film.at(t), t);
    shots.push((await page.screenshot({ clip })).toString("base64"));
  }
  await page.evaluate(() => {
    window.__film.on = false;
    for (const a of window.__film.born.keys()) if (a.playState === "paused" && a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
  });
  mkdirSync(dirname(path), { recursive: true });
  const sheet = await page.context().newPage();
  await sheet.setViewportSize({ width: columns * (clip.width + 8) + 8, height: 200 });
  await sheet.setContent(`<body style="margin:8px;background:#888;display:grid;grid-template-columns:repeat(${columns},${clip.width}px);gap:8px;font:14px sans-serif">${shots.map((b, i) => `<div>${times[i]} ms<img src="data:image/png;base64,${b}" style="display:block;width:${clip.width}px"></div>`).join("")}</body>`);
  await sheet.screenshot({ path, fullPage: true });
  await sheet.close();
  await page.bringToFront();
}
