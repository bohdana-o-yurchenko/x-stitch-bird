import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { account, floss, openColour, project } from "./demoAccount";
import { openEditor } from "./helpers";

// Places with nothing to show, or that couldn't be read (docs/EMPTY-STATES.md): each says so, with its stork.

const PICTURES = process.env.EMPTY_PICTURES;
/** EMPTY_PICTURES=<folder> keeps a picture of each. */
const shot = async (page: Page, name: string) => { if (PICTURES) await page.screenshot({ path: `${PICTURES}/${name}.png`, animations: "disabled" }); };
const stork = (page: Page, kind: string, size: "sm" | "md") => page.locator(`[data-bird=${kind}][data-size=${size}]`);

/** While the mark is in this tab, `where` throws; the mark goes with the first load after. */
const breaks = (context: BrowserContext, where: "lowerCase" | "style") => context.addInitScript((w) => {
  if (sessionStorage.getItem("mended")) return;
  const no = () => { throw new Error("broken by the test"); };
  if (w === "style") window.getComputedStyle = no;
  else String.prototype.toLocaleLowerCase = no;
}, where);
const mend = (page: Page) => page.evaluate(() => sessionStorage.setItem("mended", "1"));

test("the side panel: no stitches, nothing to buy; a check that finds nothing", async ({ page }) => {
  await openEditor(page);
  await page.getByTestId("rail-checks").click();
  await page.getByTestId("checks-panel").getByRole("checkbox").first().check();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  // the section has slid open
  await page.getByTestId("checks-panel").evaluate((el) => { const up: Animation[] = []; for (let e: Element | null = el; e; e = e.parentElement) up.push(...e.getAnimations()); return Promise.all(up.map((x) => x.finished)); }).catch(() => {});
  await page.getByTestId("checks-run").click();
  await expect(page.getByTestId("checks-results")).toContainText("All good");
  await expect(stork(page, "done", "sm")).toBeInViewport({ ratio: 1 });
  await shot(page, "A1");
  await page.getByTestId("rail-totals").click();
  await expect(page.getByTestId("to-buy-none")).toContainText("There are no stitches in the design yet.");
  await shot(page, "A3");
});

test("projects, none being stitched: the ducklings in the panel", async ({ page, context }) => {
  await account(context, { projects: [floss({ status: "planned" })] });
  await page.goto("/en/projects");
  await expect(page.getByTestId("focus-empty")).toContainText("Choose what you are stitching");
  await expect(stork(page, "choose", "sm")).toBeVisible();
  await shot(page, "A9");
});

test("stats: no crosses but a project — the small nest in the graph's place, the finished under it", async ({ page, context }) => {
  await account(context, { projects: [project("done0001", { name: "Owl", status: "done", started: Date.parse("2026-03-01"), finished: Date.parse("2026-03-10") })] });
  await page.goto("/en/projects/stats/2026-03");
  await expect(page.getByTestId("stats-none")).toContainText("No crosses logged this month");
  await expect(stork(page, "empty", "sm")).toBeVisible();
  await expect(page.getByTestId("stats-finished")).toContainText("Owl");
  await shot(page, "A8-small");
  await page.goto("/en/projects/stats/2025-03");
  await expect(stork(page, "empty", "md")).toBeVisible();
  await expect(page.getByTestId("stats-finished")).toHaveCount(0);
  await shot(page, "A8-large");
});

test("a design without references says so in its dialog", async ({ page, context }) => {
  await account(context, { mode: "design" });
  await page.goto("/en/patterns");
  await page.getByRole("main").getByRole("button", { name: /^More/ }).first().click();
  await page.getByRole("menuitem", { name: "References…" }).click();
  await expect(page.getByTestId("photos-none")).toContainText("This design has no references");
  await expect(stork(page, "empty", "sm")).toBeVisible();
  await shot(page, "A5");
});

test("the designs can't be read: the card says so in a line, the filter with the candle; Try again reads them", async ({ page, context }) => {
  await account(context, { mode: "design" });
  let down = true;
  await context.route("**/api/patterns", (r) => (down ? r.fulfill({ status: 500, json: {} }) : r.fallback()));
  await page.goto("/en/threads");
  await openColour(page);
  const uses = page.getByTestId("colour-patterns");
  await expect(uses.getByRole("alert")).toContainText("Your designs couldn’t be read.");
  await expect(uses).not.toContainText("Not in any");
  await expect(uses.locator("[data-bird]")).toHaveCount(0);
  await shot(page, "D1");
  await page.getByTestId("in-patterns").click();
  await expect(stork(page, "offline", "md")).toBeVisible();
  await expect(page.getByTestId("list-empty")).toHaveCount(0);
  down = false;
  await page.getByTestId("thread-scroll").getByTestId("retry").click();
  await expect(stork(page, "offline", "md")).toHaveCount(0);
  await expect(uses).not.toContainText("couldn’t be read");
});

test("the picture to share can't be made: the needle on its stage, nothing to save; Try again makes it", async ({ page, context }) => {
  await account(context, { projects: [floss({ status: "done", started: Date.parse("2026-03-01"), finished: Date.parse("2026-03-10") })] });
  await page.goto("/en/projects/stats/2026-03");
  await expect(page.getByTestId("share-month")).toBeEnabled();
  await page.evaluate(() => Object.defineProperty(document.fonts, "ready", { configurable: true, get: () => Promise.reject(new Error("no fonts")) }));
  await page.getByTestId("share-month").click();
  const dialog = page.getByTestId("share-dialog"), save = page.getByRole("button", { name: "Save image" });
  await expect(page.getByTestId("share-failed")).toContainText("The picture couldn’t be made");
  await expect(stork(page, "failed", "sm")).toBeVisible();
  await expect(save).toBeDisabled();
  await shot(page, "B4");
  await page.evaluate(() => Object.defineProperty(document.fonts, "ready", { configurable: true, get: () => Promise.resolve(document.fonts) }));
  await dialog.getByTestId("retry").click();
  await expect(dialog.locator("canvas")).toBeVisible();
  await expect(save).toBeEnabled();
});

test("a page that breaks: the large needle under the bar; Try again loads it anew", async ({ page, context }) => {
  await account(context, { mode: "design" });
  await breaks(context, "lowerCase");
  await page.goto("/en/threads");
  await expect(page.getByTestId("crash")).toContainText("Something broke");
  await expect(stork(page, "failed", "md")).toBeVisible();
  await expect(page.getByTestId("crash").getByRole("link", { name: "write to us" })).toHaveAttribute("href", /^mailto:/);
  await expect(page.getByTestId("pages-bar")).toBeVisible();
  await shot(page, "E1");
  await mend(page);
  await page.getByTestId("crash-again").click();
  await expect(page.getByTestId("thread-list")).toBeVisible();
  await expect(page.getByTestId("crash")).toHaveCount(0);
});

test("the layout itself breaks: a document of its own, in the page's language", async ({ page, context }) => {
  await breaks(context, "style");
  await page.goto("/uk/support");
  await expect(page.getByTestId("crash")).toContainText("Щось зламалося");
  await expect(stork(page, "failed", "md")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "uk");
  await shot(page, "E1-global");
  await mend(page);
  await page.getByTestId("crash-again").click();
  await expect(page.getByTestId("crash")).toHaveCount(0);
});
