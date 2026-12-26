import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page } from "@playwright/test";
import type { Look } from "../../src/core/looks";

/** The parts shown on /dev/parts: a file each (src/ui/parts.test.ts keeps the two the same). */
export const PARTS_SHOWN = readdirSync(join(__dirname, "../../src/ui/parts/examples")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(".tsx", "")).sort();

/** /dev/parts at an address of its own (`part=Button&look=550-dark`), with its states held. */
export async function openParts(page: Page, query: Record<string, string> = {}) {
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await page.goto(`/uk/dev/parts?${new URLSearchParams(query)}`);
}

/** One part in one look, alone on the page; what is seen of it on touch is asked by the window (`TOUCH`). */
export async function openPart(page: Page, name: string, look: Look = "937-light"): Promise<Locator> {
  await openParts(page, { part: name, look, bare: "1" });
  await expect(page.getByTestId("parts")).toHaveAttribute("data-ready", "");
  // the held states have eased in; a spinner never ends
  await page.evaluate(() => Promise.all([document.fonts.ready, ...document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)]));
  return page.getByTestId(`part-${name}`);
}

/** One thing of a board, by its row and its state. */
export const shown = (part: Locator, row: string, state: string) => part.locator(`[data-state="${row} · ${state}"]`);

/** A phone's window, for `test.use` in a describe. */
export const TOUCH = { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
