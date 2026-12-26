import { expect, test, type Page } from "@playwright/test";
import { fileAction, openEditor } from "./helpers";

/*
 * The motion set in the running app (DESIGN.md, Motion; the set's own rules: src/ui/motion.test.ts): a menu and a dialog
 * come and go by it, at rest nothing has a transform, and with less motion asked for they only fade.
 */

/** Every kit animation as it starts: its name, time, and what it is on; `from`: the corner it grows from, in %. */
type Started = { name: string; ms: number; role: string | null; from: [number, number] };
declare global {
  interface Window {
    __started?: Started[];
  }
}
async function watch(page: Page) {
  await page.evaluate(() => {
    window.__started = [];
    document.addEventListener("animationstart", (e) => {
      const el = e.target as HTMLElement, c = getComputedStyle(el);
      const [x, y] = c.transformOrigin.split(" ").map(parseFloat) as [number, number];
      window.__started!.push({
        name: e.animationName.split("_").pop()!,
        ms: Math.round(parseFloat(c.animationDuration) * 1000),
        role: el.getAttribute("role"),
        from: [Math.round((x / el.offsetWidth) * 100), Math.round((y / el.offsetHeight) * 100)],
      });
    }, true);
  });
}
const started = (page: Page, name: string) => page.evaluate((n) => window.__started!.filter((a) => a.name === n), name);

test("a menu grows from the corner by its button and leaves faster, the same way", async ({ page }) => {
  await openEditor(page);
  await watch(page);
  await page.getByRole("button", { name: "Design ▾" }).click();
  const menu = page.getByRole("menu").first();
  await expect(menu).toBeVisible();
  await expect.poll(() => started(page, "popIn")).toEqual([{ name: "popIn", ms: 200, role: "menu", from: [0, 0] }]);
  await page.keyboard.press("Escape");
  await expect.poll(() => started(page, "popOut")).toEqual([{ name: "popOut", ms: 160, role: "menu", from: [0, 0] }]);
  await expect(menu).toHaveCount(0);
});

test("a dialog rises, rests without a transform, and is gone at the press: only its picture leaves", async ({ page }) => {
  await openEditor(page);
  await watch(page);
  await fileAction(page, "Download work file (.xbird)");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect.poll(() => started(page, "riseIn")).toMatchObject([{ ms: 320, role: "dialog" }]);
  // the animation ended and holds nothing
  await expect.poll(() => dialog.evaluate((el) => [getComputedStyle(el).transform, el.getAnimations().length])).toEqual(["none", 0]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => started(page, "riseOut")).toMatchObject([{ ms: 160 }]);
});

test("less motion asked for: the same things only fade, 80 ms in and 60 out", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openEditor(page);
  const ways = await page.evaluate(() => ["--pop-from", "--rise-by", "--slide-by", "--edge-by"].map((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()));
  expect(ways.map(parseFloat)).toEqual([1, 0, 0, 0]);
  await watch(page);
  await page.getByRole("button", { name: "Design ▾" }).click();
  await expect.poll(() => started(page, "popIn")).toMatchObject([{ ms: 80 }]);
  await page.getByRole("menuitem", { name: "Download work file (.xbird)" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect.poll(() => started(page, "popOut")).toMatchObject([{ ms: 60 }]);
  await expect.poll(() => started(page, "riseIn")).toMatchObject([{ ms: 80 }]);
  await page.keyboard.press("Escape");
  await expect.poll(() => started(page, "riseOut")).toMatchObject([{ ms: 60 }]);
});
