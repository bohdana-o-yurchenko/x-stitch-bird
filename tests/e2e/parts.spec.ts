// The redesign's parts on /dev/parts (redesign-build-plan.md 3.3): a picture of each, and how each behaves. The pictures
// are of this computer and not in git, as in looks.spec: after a part is approved,
// `pnpm exec playwright test tests/e2e/parts.spec.ts --project=desktop --update-snapshots`.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { LOOKS } from "../../src/core/looks";
import { openPart, openParts, PARTS_SHOWN, shown, TOUCH } from "./parts";

// painted whole, as in looks.spec: a rounded corner repainted alone comes out a shade off
test.use({ launchOptions: { args: ["--disable-partial-raster"] } });

const pictures = (device: "laptop" | "touch") => {
  for (const look of ["937-light", "550-dark"] as const)
    for (const name of PARTS_SHOWN)
      test(`${name}, ${device}, ${look}`, async ({ page }) => {
        const part = await openPart(page, name, look);
        await expect(part).toHaveScreenshot(`${name}-${device}-${look}.png`, { animations: "disabled", maxDiffPixels: 0, threshold: 0 });
      });
};

test.describe("pictures", () => {
  pictures("laptop");
  test.describe("touch", () => {
    test.use(TOUCH);
    pictures("touch");
  });
});

test.describe("the page of parts", () => {
  test("shows every part there is, in each of the ten looks, and remembers none", async ({ page }) => {
    await openParts(page);
    for (const name of PARTS_SHOWN) await expect(page.getByTestId(`part-${name}`)).toBeVisible();
    const grounds = new Set<string>();
    for (const look of LOOKS) {
      const [colour, shade] = look.split("-") as [string, string];
      await page.getByTestId("parts-shade").getByRole("radio", { name: shade }).click();
      await page.getByTestId("parts-colour").getByRole("radio", { name: colour, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.dataset.theme ?? "937-light")).toBe(look);
      grounds.add(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
    }
    expect(grounds.size).toBe(LOOKS.length);
    expect(await page.evaluate(() => localStorage.getItem("xbird.look"))).toBeNull();
    // the address keeps what is shown
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", LOOKS.at(-1)!);
  });

  test("touch is a phone's window, in the same look, and one part can be alone", async ({ page }) => {
    await openParts(page, { look: "550-dark" });
    await page.getByTestId("parts-one").selectOption("Button");
    await page.getByTestId("parts-device").getByRole("radio", { name: "touch" }).click();
    const phone = page.frameLocator('[data-testid="parts-touch"]');
    await expect(phone.getByTestId("part-Button")).toBeVisible();
    await expect(phone.locator("html")).toHaveAttribute("data-form", "phone");
    await expect(phone.locator("html")).toHaveAttribute("data-theme", "550-dark");
    await expect(phone.getByTestId("parts-shade")).toHaveCount(0);
  });

  test("a posed state looks as the real one", async ({ page }) => {
    const part = await openPart(page, "Button");
    const normal = shown(part, "Default", "Normal").getByRole("button"), posed = (state: string) => shown(part, "Default", state).getByRole("button");
    const ground = (state = normal) => state.evaluate((el) => getComputedStyle(el).backgroundColor);
    const ring = (state = normal) => state.evaluate((el) => getComputedStyle(el).outlineStyle);
    const [still, hovered, focused] = [await ground(), await ground(posed("Hover")), await ring(posed("Focus"))];
    expect(hovered).not.toBe(still);
    await normal.hover();
    await expect.poll(() => ground()).toBe(hovered);
    await page.mouse.move(0, 0);
    await expect.poll(() => ground()).toBe(still);
    await page.keyboard.press("Tab");
    await expect(normal).toBeFocused();
    expect(await ring()).toBe(focused);
  });
});

/** Its width and height, whole pixels. */
const sized = async (el: Locator) => el.evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });

test.describe("Icon", () => {
  const sizes = async (page: Page) => {
    const part = await openPart(page, "Icon");
    return Promise.all(["16, in text", "18, in controls", "22, navigation"].map(async (n) => (await sized(part.locator(`[data-state="${n}"] svg`)))[0]));
  };
  test("has three sizes, and says nothing to a screen reader", async ({ page }) => {
    expect(await sizes(page)).toEqual([16, 18, 22]);
    await expect(page.locator("svg:not([aria-hidden=true])")).toHaveCount(0);
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 20 in a control", async ({ page }) => expect(await sizes(page)).toEqual([16, 20, 22]));
  });
});
