// Mobile (docs/mobile-plan.md): the device class, and what a phone or tablet has. Runs on its own screens (touch).
import { expect, test } from "@playwright/test";
import { MOBILE_SCREENS } from "../../src/core/nav/formFactor";
import { signedInAccount } from "./account";

const PHONE = { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.625 };
const TABLET = { viewport: { width: 800, height: 1280 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const LAPTOP = { viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false };

const formOf = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.dataset.form);

// until the phone screens are released: a phone shows "mobile is coming", a tablet is a laptop
test.describe("a phone, before the mobile release", () => {
  test.use(PHONE);
  test.skip(MOBILE_SCREENS, "the phone screens are released");
  test("the app and the help say 'mobile is coming'; the landing, privacy and support open as they are", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
    await signedInAccount(context);
    for (const path of ["/en/projects", "/en/editor", "/en/help", "/en/help/projects"]) {
      await page.goto(path);
      expect(await formOf(page)).toBe("phone");
      await expect(page.getByTestId("mobile-soon")).toBeVisible();
      await expect(page.getByTestId("mobile-soon")).toContainText("Mobile is coming!");
    }
    // nothing of the editor was drawn
    await page.goto("/en/editor");
    await expect(page.getByTestId("mobile-soon")).toBeVisible();
    await expect(page.locator("[data-entry]")).toHaveCount(0);
    for (const path of ["/en/privacy", "/en/support"]) {
      await page.goto(path);
      await expect(page.getByTestId("mobile-soon")).toBeHidden();
    }
    await page.goto("/en/privacy");
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  test("the landing page is itself on a phone", async ({ page }) => {
    await page.goto("/en");
    await expect(page.getByTestId("landing")).toBeVisible();
    await expect(page.getByTestId("mobile-soon")).toHaveCount(0);
  });
});

test.describe("a tablet, before the mobile release", () => {
  test.use(TABLET);
  test.skip(MOBILE_SCREENS, "the tablet screens are released");
  test("is a laptop: the pages as on a laptop, no placeholder", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
    await signedInAccount(context);
    await page.goto("/en/projects");
    expect(await formOf(page)).toBe("laptop");
    await expect(page.getByTestId("projects-page")).toBeVisible();
    await expect(page.getByTestId("mobile-soon")).toBeHidden();
  });
});

for (const [name, device] of (MOBILE_SCREENS ? [["phone", PHONE], ["tablet", TABLET]] : []) as [string, typeof PHONE][]) {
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
    await expect(page.getByTestId("mobile-soon")).toBeHidden();
    await page.waitForFunction(() => window.__xbird?.state.ready === true);
  });

  test("crossing the line swaps the tree: a laptop window made narrow becomes the phone layout and back", async ({ page, context }) => {
    await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
    await signedInAccount(context);
    await page.goto("/en/patterns");
    const phone = page.getByTestId(MOBILE_SCREENS ? "on-laptop" : "mobile-soon");
    await expect(phone).toBeHidden();
    await page.setViewportSize({ width: 500, height: 800 });
    await expect(phone).toBeVisible();
    expect(await formOf(page)).toBe("phone");
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(phone).toBeHidden();
  });
});
