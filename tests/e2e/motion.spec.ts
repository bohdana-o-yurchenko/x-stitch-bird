import { expect, test, type Page } from "@playwright/test";
import { fileAction, openEditor } from "./helpers";
import { openPart, openParts } from "./parts";

/*
 * The motion set in the running app (DESIGN.md, Motion; the set's own rules: src/ui/motion.test.ts): the ground first, then what
 * is in it; it goes back to what opened it; the page is free at the press; at rest nothing has a transform; with less motion
 * asked for things only fade.
 */

/** What a script started: on what, for how long, from and to where. */
interface Ran { role: string | null; still: boolean; delay: number; ms: number; from: Keyframe; to: Keyframe }
declare global {
  interface Window {
    __ran: Ran[];
  }
}
/** Before the page opens. */
async function watch(page: Page) {
  await page.addInitScript(() => {
    window.__ran = [];
    const real = Element.prototype.animate;
    Element.prototype.animate = function (frames, o) {
      const a = real.call(this, frames, o), t = a.effect!.getComputedTiming(), all = (a.effect as KeyframeEffect).getKeyframes();
      // a still picture has lost its role: its own menu lines tell what it is
      window.__ran.push({ role: this.getAttribute("role"), still: this.hasAttribute("data-still"), delay: t.delay!, ms: Math.round(Number(t.duration)), from: all[0] as Keyframe, to: all[all.length - 1] as Keyframe });
      return a;
    };
  });
}
const ran = (page: Page) => page.evaluate(() => window.__ran);
const forget = (page: Page) => page.evaluate(() => void (window.__ran = []));
/** Nothing moves any more, no picture is left. */
async function atRest(page: Page) {
  await expect(page.locator("[data-still]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity && a.playState === "running").length)).toBe(0);
}

test("a menu grows from its button, its lines after it; it goes back faster, its lines first", async ({ page }) => {
  await watch(page);
  await openEditor(page);
  await forget(page);
  await page.getByRole("button", { name: "Design ▾" }).click();
  const menu = page.getByRole("menu").first();
  await expect(menu).toBeVisible();
  const came = await ran(page), ground = came.find((r) => r.role === "menu" && r.from.transform)!;
  expect(ground).toMatchObject({ ms: 230, delay: 0, from: { opacity: "0", transform: "scale(0.86, 0.46)" } });
  const lines = came.filter((r) => r.role === "menuitem" && r.from.opacity === "0");
  expect(lines.length).toBeGreaterThan(3);
  expect(Math.min(...lines.map((r) => r.delay))).toBeGreaterThan(0);
  // (in development React draws everything twice)
  const order = [...new Set(lines.map((r) => r.delay))];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  await atRest(page);
  expect(await menu.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
  await forget(page);
  await page.keyboard.press("Escape");
  // gone for whoever uses it, at the press; only a picture leaves
  expect(await page.getByRole("menu").count()).toBe(0);
  const left = (await ran(page)).filter((r) => r.still);
  expect(left.find((r) => r.to.transform)).toMatchObject({ ms: 150, to: { transform: "scale(0.86, 0.46)" } });
  await atRest(page);
});

test("a menu's line can be pressed while it still comes", async ({ page }) => {
  await openEditor(page);
  // all in one go, before a frame is drawn
  await page.getByRole("button", { name: "Design ▾" }).evaluate((el: HTMLElement) => el.click());
  await page.getByRole("menuitem", { name: "Download work file (.xbird)" }).evaluate((el: HTMLElement) => el.click());
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a dialog rests without a transform, takes the focus at once, and is gone at Esc", async ({ page }) => {
  await watch(page);
  await openEditor(page);
  await fileAction(page, "Download work file (.xbird)");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await atRest(page);
  expect(await dialog.evaluate((el) => [getComputedStyle(el).transform, el.getAnimations().length])).toEqual(["none", 0]);
  await page.keyboard.press("Escape");
  expect(await page.getByRole("dialog").count()).toBe(0);
  await atRest(page);
});

test("a dialog flies out of its button and back into it", async ({ page }) => {
  await watch(page);
  const part = await openPart(page, "Dialog"), button = part.getByRole("button", { name: "Відкрити" }).first();
  await atRest(page);
  await forget(page);
  await button.click();
  const dialog = page.getByRole("dialog").last();
  await expect(dialog).toBeVisible();
  const came = (await ran(page)).filter((r) => r.role === "dialog");
  expect(came.map((r) => r.ms)).toContain(380);
  expect(came.some((r) => /translateX/.test(String(r.from.transform)))).toBe(true);
  await atRest(page);
  await forget(page);
  await page.keyboard.press("Escape");
  await atRest(page);
  const left = (await ran(page)).filter((r) => /translateX/.test(String(r.to.transform)));
  expect(left.map((r) => r.ms)).toContain(263);
  await expect(button).toBeFocused();
});

test("a number rolls: only the digits that change, and at rest it is read as one word", async ({ page }) => {
  await watch(page);
  await openParts(page, { part: "Group", bare: "1", play: "1" });
  const row = page.getByTestId("knob-count"), group = page.getByTestId("play-Group");
  await row.locator("input").fill("19");
  await row.locator("input").press("Enter");
  await expect(group).toContainText("Вишиваю 19");
  // what changes while something is typed is simply there
  await page.waitForTimeout(450);
  await forget(page);
  await row.getByRole("button", { name: "count +" }).click();
  await expect(group).toContainText("Вишиваю 20");
  // both digits: a reel each, up
  const reels = (await ran(page)).filter((r) => /translateY/.test(String(r.to.transform)) && r.ms === 494);
  expect(reels).toHaveLength(2);
  await atRest(page);
  await row.getByRole("button", { name: "count +" }).click();
  await expect(group).toContainText("Вишиваю 21");
  await atRest(page);
  await expect(group.getByRole("button", { name: /Вишиваю 21/ })).toBeVisible();
});

test("less motion asked for: the same things only fade, 80 ms in and 60 out", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await watch(page);
  await openEditor(page);
  await forget(page);
  await page.getByRole("button", { name: "Design ▾" }).click();
  await expect(page.getByRole("menu").first()).toBeVisible();
  await page.getByRole("menuitem", { name: "Download work file (.xbird)" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await atRest(page);
  const all = await ran(page);
  expect([...new Set(all.map((r) => r.ms))].sort()).toEqual([60, 80]);
  expect(all.filter((r) => [r.from, r.to].some((f) => f.transform && f.transform !== "none"))).toEqual([]);
});
