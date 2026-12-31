import type { Locator, Page } from "@playwright/test";

/** A finger, as the phone gives it: the browser scrolls, takes it away and clicks by itself. */
export async function finger(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  let at = { x: 0, y: 0 };
  const hand = {
    async down(x: number, y: number) {
      at = { x, y };
      await send("touchStart", x, y);
    },
    /** By this much, in steps of a frame; slowly, so that it isn't a throw. */
    async by(dx: number, dy: number, { steps = 12, ms = 25 } = {}) {
      const from = at;
      for (let i = 1; i <= steps; i++) {
        at = { x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps };
        await send("touchMove", at.x, at.y);
        await page.waitForTimeout(ms);
      }
    },
    up: () => send("touchEnd"),
    /** Pulled from the middle of a thing, held a moment, let go: only how far it went counts. */
    async pull(el: Locator, dx: number, dy: number) {
      const b = (await el.boundingBox())!;
      await hand.down(b.x + b.width / 2 - Math.sign(dx) * Math.min(b.width / 3, Math.abs(dx) / 2), b.y + b.height / 2);
      await hand.by(dx, dy);
      await page.waitForTimeout(150);
      await hand.by(0, 0, { steps: 1 });
      await hand.up();
    },
    /** Held in place. */
    async hold(el: Locator, ms = 700) {
      const b = (await el.boundingBox())!;
      await hand.down(b.x + b.width / 2, b.y + b.height / 2);
      await page.waitForTimeout(ms);
      await hand.up();
    },
  };
  return hand;
}
