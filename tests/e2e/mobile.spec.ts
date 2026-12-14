// Mobile (docs/mobile-plan.md): the device class, and what a phone or tablet has. Runs on its own screens (touch).
import { expect, test } from "@playwright/test";
import { signedInAccount } from "./account";

const PHONE = { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.625 };
const TABLET = { viewport: { width: 800, height: 1280 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const LAPTOP = { viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false };

const formOf = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.dataset.form);

for (const [name, device] of [["phone", PHONE], ["tablet", TABLET]] as const) {
  test.describe(`${name}: what it doesn't have (2.2)`, () => {
    test.use(device);
    test("the page says its class before any script; the editor and Patterns say 'Open this on a laptop', with the way to Projects", async ({ page, context }) => {
      await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
      await signedInAccount(context);
      await page.goto("/en/patterns");
      expect(await formOf(page)).toBe(name);
      await expect(page.getByTestId("on-laptop")).toBeVisible();
      await expect(page.getByTestId("on-laptop")).toContainText("Open this on a laptop");
      await page.goto("/en/editor");
      await expect(page.getByTestId("on-laptop")).toBeVisible();
      // nothing of the editor was drawn
      await expect(page.locator("[data-entry]")).toHaveCount(0);
      await page.getByTestId("on-laptop").getByRole("link", { name: "Go to Projects" }).click();
      await expect(page).toHaveURL(/\/en\/projects$/);
    });
  });
}

test.describe("a laptop (2.2)", () => {
  test.use(LAPTOP);
  test("is a laptop: the editor opens as before", async ({ page }) => {
    await page.goto("/en/editor");
    expect(await formOf(page)).toBe("laptop");
    await expect(page.getByTestId("on-laptop")).toHaveCount(0);
    await page.waitForFunction(() => window.__xbird?.state.ready === true);
  });

  test("crossing the line swaps the tree: a laptop window made narrow becomes the phone layout and back", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
    await signedInAccount(context);
    await page.goto("/en/patterns");
    await expect(page.getByTestId("on-laptop")).toHaveCount(0);
    await page.setViewportSize({ width: 500, height: 800 });
    await expect(page.getByTestId("on-laptop")).toBeVisible();
    expect(await formOf(page)).toBe("phone");
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByTestId("on-laptop")).toHaveCount(0);
  });
});
