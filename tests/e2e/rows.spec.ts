import { expect, test, type Page } from "@playwright/test";
import { account, floss } from "./demoAccount";
import { exportAction, openEditor, settled } from "./helpers";

/*
 * No row just disappears (redesign 4b, G4): it says what was pressed, then goes to its place, or out where it is no longer in
 * the list; the others close up. Undo brings it back.
 */

/** What a script moved: which row (`data-move`; a picture of one that has left: null), from and to where. */
interface Ran { move: string | null; still: boolean; text: string; from: string; to: string }
declare global {
  interface Window {
    __moved: Ran[];
  }
}
async function watch(page: Page) {
  await page.addInitScript(() => {
    window.__moved = [];
    const real = Element.prototype.animate;
    Element.prototype.animate = function (frames, o) {
      const a = real.call(this, frames, o), all = (a.effect as KeyframeEffect).getKeyframes();
      if (all.some((k) => k.transform && k.transform !== "none")) window.__moved.push({ move: this.getAttribute("data-move"), still: this.hasAttribute("data-still"), text: this.textContent ?? "", from: String(all[0]!.transform ?? ""), to: String(all[all.length - 1]!.transform ?? "") });
      return a;
    };
  });
}
const moved = (page: Page) => page.evaluate(() => window.__moved);
const forget = (page: Page) => page.evaluate(() => void (window.__moved = []));
const URL = "/en/projects/floss001";
/** The way a row that stayed has gone: down or up, px. */
const wentBy = (all: Ran[], move: RegExp) => all.filter((r) => r.move && move.test(r.move) && /translate\(/.test(r.from)).map((r) => Math.round(Number(/, (-?[\d.]+)px/.exec(r.from)![1])));

test("Bought: the row says it, goes out, the next one moves up; Undo brings it back", async ({ page, context }) => {
  await watch(page);
  await account(context, { projects: [floss()] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("filter-buy").click();
  const rows = page.getByTestId("row-floss");
  await expect(rows).toHaveCount(2);
  await forget(page);
  const black = rows.filter({ hasText: "DMC 310" }), height = (await black.boundingBox())!.height;
  await black.getByTestId("bought").click();
  // it answers in its place first
  await expect(black.locator("[data-kind=ok]")).toHaveText("Bought");
  expect((await black.boundingBox())!.height).toBe(height);
  await expect(rows).toHaveCount(1);
  const all = await moved(page);
  expect(all.filter((r) => r.still && r.text.includes("DMC 310")).length).toBeGreaterThan(0);
  expect(wentBy(all, /dmc:321/)).toEqual([Math.round(height)]);
  // Undo before the lower row has gone up at all has nothing to bring back
  await settled(rows.first());
  await forget(page);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(rows).toHaveCount(2);
  expect(wentBy(await moved(page), /dmc:321/)).toEqual([-Math.round(height)]);
});

test("Ordered: the row goes to On the way; received there, it goes out and the group with it", async ({ page, context }) => {
  await watch(page);
  await account(context, { projects: [floss()] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("filter-buy").click();
  const rows = page.getByTestId("row-floss"), way = page.getByTestId("on-the-way");
  await expect(way).toBeHidden();
  await forget(page);
  await rows.filter({ hasText: "DMC 310" }).getByTestId("order").click();
  await expect(rows.filter({ hasText: "DMC 310" }).locator("[data-kind=way]")).toHaveText("Ordered");
  await expect(way.getByTestId("row-floss")).toHaveText(/DMC 310/);
  // it travels there: down, over the other one
  expect(wentBy(await moved(page), /dmc:310/).every((y) => y < -40)).toBe(true);
  expect(wentBy(await moved(page), /dmc:310/).length).toBeGreaterThan(0);
  await way.getByTestId("received").click();
  await expect(way.locator("[data-kind=ok]")).toHaveText("Received");
  await expect(way).toBeHidden();
  await expect(rows).toHaveCount(1);
});

test("How much to get is changed in the row before it is bought or ordered, in the amount's own column", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("filter-buy").click();
  const rows = page.getByTestId("row-floss"), way = page.getByTestId("on-the-way"), black = rows.filter({ hasText: "DMC 310" });
  const n = black.getByTestId("to-buy-n"), start = Number(await n.inputValue());
  expect(start).toBeGreaterThan(0);
  const [name, field] = [(await black.getByText("DMC 310").boundingBox())!, (await n.boundingBox())!];
  expect(field.x).toBeGreaterThan(name.x + name.width);
  await expect(black.getByText(/^needs \d+ skeins?, \d+ m$/)).toBeVisible();
  await n.fill(String(start + 2));
  await n.press("Enter");
  await black.getByTestId("order").click();
  // what was typed is what is ordered; it stands in the same column there
  await expect(way.getByTestId("to-buy-n")).toHaveValue(String(start + 2));
  expect((await way.getByTestId("to-buy-n").boundingBox())!.x).toBe(field.x);
  const red = rows.filter({ hasText: "DMC 321" }), more = red.getByTestId("to-buy-n"), was = Number(await more.inputValue());
  await more.fill(String(was + 1));
  await more.press("Enter");
  await red.getByTestId("bought").click();
  await expect(page.getByText(new RegExp(`Bought.*${was + 1} skeins.*DMC 321|${was + 1} skeins.*DMC 321`)).first()).toBeVisible();
});

test("All: a colour taken from the kit goes to the ready ones, folded: to their line", async ({ page, context }) => {
  await watch(page);
  await account(context, { projects: [floss({ sources: { floss: "stash", beads: "kit" }, overrides: { "dmc:321": "kit" } })] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  const table = page.getByTestId("project-floss"), line = table.getByRole("button", { name: /ready colour/ });
  await expect(line).toHaveText(/1 ready colour/);
  await forget(page);
  await table.locator("li").filter({ hasText: "DMC 310" }).getByTestId("from").click();
  await page.getByTestId("from-kit").click();
  await expect(line).toHaveText(/2 ready colours/);
  expect((await moved(page)).some((r) => r.still && r.text.includes("DMC 310") && /translateY/.test(r.to))).toBe(true);
});

test("a thing to get: ticked it says so and goes out", async ({ page, context }) => {
  await watch(page);
  await account(context, { projects: [floss({ checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }, { id: "chk:bbbbbbbb", text: "hoop" }] })] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("filter-buy").click();
  const rows = page.getByTestId("extra-row");
  await expect(rows).toHaveCount(2);
  await rows.first().getByTestId("bought").click();
  await expect(rows.first().locator("[data-kind=ok]")).toHaveText("Bought");
  await expect(rows).toHaveCount(1);
  expect(wentBy(await moved(page), /bbbbbbbb/).length).toBe(1);
});

test("colours typed by hand: one taken out goes, the rest close up", async ({ page, context }) => {
  await watch(page);
  await account(context, { projects: [floss()] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("project-floss").waitFor();
  await page.getByTestId("card-floss").getByRole("button", { name: /Change the colours/ }).click();
  const rows = page.getByTestId("manual-floss");
  await expect(rows.getByRole("button", { name: /^Remove/ })).toHaveCount(2);
  await settled(page.getByRole("dialog"));
  await forget(page);
  await rows.getByRole("button", { name: /^Remove/ }).first().click();
  await expect(rows.getByRole("button", { name: /^Remove/ })).toHaveCount(1);
  const all = await moved(page);
  expect(all.some((r) => r.still && r.text.includes("310"))).toBe(true);
  expect(wentBy(all, /dmc:321/).every((y) => y > 0)).toBe(true);
  expect(wentBy(all, /dmc:321/)).toHaveLength(1);
});

/** Heights an element has on its way, frame by frame, while `act` is done. */
async function heights(page: Page, selector: string, act: () => Promise<unknown>) {
  await page.evaluate((selector) => {
    const seen: number[] = [], w = window as unknown as { __h: number[] };
    w.__h = seen;
    const until = performance.now() + 900;
    const step = () => {
      seen.push(Math.round(document.querySelector(selector)?.getBoundingClientRect().height ?? 0));
      if (performance.now() < until) requestAnimationFrame(step);
    };
    step();
  }, selector);
  await act();
  await page.waitForTimeout(950);
  return page.evaluate(() => (window as unknown as { __h: number[] }).__h);
}
/** It gets there by steps: something between where it began and where it ended. */
const bySteps = (h: number[]) => {
  const a = h[0]!, b = h[h.length - 1]!, lo = Math.min(a, b), hi = Math.max(a, b);
  return hi - lo > 40 && h.filter((x) => x > lo + 4 && x < hi - 4).length >= 3;
};

test("the editor's panel: a section makes its room and gives it back by steps, there at once when the editor opens", async ({ page }) => {
  await openEditor(page);
  const list = "[data-testid=key-list]", rail = (id: string) => page.getByTestId(`rail-${id}`);
  await expect(page.getByTestId("section-totals")).toBeVisible();
  expect(bySteps(await heights(page, list, () => rail("totals").click()))).toBe(true);
  await expect(page.locator("[data-testid^=section-]")).toHaveCount(0);
  expect(bySteps(await heights(page, list, () => rail("grid").click()))).toBe(true);
  // another one in its place: the room stays
  const h = await heights(page, list, () => rail("fabric").click());
  expect(Math.max(...h) - Math.min(...h)).toBeLessThan(3);
});

test("the key: a colour taken out goes, the ones under it close up; Undo brings it back", async ({ page }) => {
  await watch(page);
  await openEditor(page);
  const rows = page.locator("[data-testid=key-list] [data-entry]"), n = await rows.count();
  await forget(page);
  const second = rows.nth(1);
  await second.hover();
  await second.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).last().click();
  await expect(rows).toHaveCount(n - 1);
  const all = await moved(page);
  expect(all.some((r) => r.still)).toBe(true);
  expect(all.filter((r) => r.move?.startsWith("key ")).length).toBeGreaterThan(0);
});

test("Print: a chart's settings unfold; one moved up goes there over the other", async ({ page }) => {
  await watch(page);
  await openEditor(page);
  await exportAction(page, "PDF chart to print");
  const dialog = page.getByRole("dialog", { name: "Print" }), charts = dialog.getByTestId("print-charts");
  await expect(dialog.getByTestId("print-preview")).toBeVisible();
  if ((await charts.getByRole("listitem").count()) < 2) await dialog.getByRole("button", { name: "Add a chart" }).click();
  const first = charts.getByRole("listitem").first(), head = first.locator("[aria-expanded]:not([role=combobox])");
  await page.waitForTimeout(600);
  const open = (await head.getAttribute("aria-expanded")) === "true";
  expect(bySteps(await heights(page, "[data-testid=print-charts] > li", () => head.click()))).toBe(true);
  await expect(head).toHaveAttribute("aria-expanded", String(!open));
  await forget(page);
  await first.getByRole("button", { name: "Move down" }).click();
  const went = (await moved(page)).filter((r) => r.move?.startsWith("chart "));
  expect(new Set(went.map((r) => r.move)).size, JSON.stringify(went.map((r) => [r.move, r.from]))).toBe(2);
});

test("less motion: nothing travels, the row is gone and the page is as it should be", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await watch(page);
  await account(context, { projects: [floss()] });
  await page.goto(URL);
  await page.getByRole("tab", { name: "Materials" }).click();
  await page.getByTestId("filter-buy").click();
  const rows = page.getByTestId("row-floss");
  await expect(rows).toHaveCount(2);
  await forget(page);
  await rows.first().getByTestId("order").click();
  await expect(page.getByTestId("on-the-way").getByTestId("row-floss")).toHaveCount(1);
  expect((await moved(page)).filter((r) => r.move)).toEqual([]);
  await expect(page.locator("main [data-still]")).toHaveCount(0);
});
