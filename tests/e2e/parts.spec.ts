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
    const normal = shown(part, "Primary", "Normal").getByRole("button"), posed = (state: string) => shown(part, "Primary", state).getByRole("button");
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

test.describe("Button", () => {
  const button = (part: Locator, row: string, state = "Normal") => shown(part, row, state).getByRole("button");

  test("is 34 high, 30 small; busy it keeps its width, waits and keeps its name", async ({ page }) => {
    const part = await openPart(page, "Button");
    expect((await sized(button(part, "Primary")))[1]).toBe(34);
    expect((await sized(button(part, "Small")))[1]).toBe(30);
    const busy = button(part, "Primary", "Busy");
    expect(await sized(busy)).toEqual(await sized(button(part, "Primary")));
    await expect(busy).toBeDisabled();
    await expect(busy).toHaveAttribute("aria-busy", "true");
    await expect(busy).toHaveAccessibleName("Зберегти");
    await expect(button(part, "Primary", "Disabled")).toBeDisabled();
  });

  test("a ring of the accent 2 px away for the keyboard, none for the mouse", async ({ page }) => {
    const part = await openPart(page, "Button");
    const b = button(part, "Primary");
    const ring = () => b.evaluate((el) => { const c = getComputedStyle(el); return `${c.outlineStyle} ${c.outlineWidth} ${c.outlineOffset}`; });
    await b.click();
    expect(await ring()).toMatch(/^none/);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(b).toBeFocused();
    expect(await ring()).toBe("solid 2px 2px");
  });

  test("an answer says it is the one given", async ({ page }) => {
    const part = await openPart(page, "Button");
    await expect(button(part, "Good, chosen")).toHaveAttribute("aria-pressed", "true");
    await expect(button(part, "Good")).toHaveAttribute("aria-pressed", "false");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 48 high, 16 px words; a smaller one is pressed within 48 too", async ({ page }) => {
      const part = await openPart(page, "Button");
      expect((await sized(button(part, "Primary")))[1]).toBe(48);
      expect(await button(part, "Primary").evaluate((el) => getComputedStyle(el).fontSize)).toBe("16px");
      const small = button(part, "Small");
      await small.scrollIntoViewIfNeeded();
      const box = (await small.boundingBox())!;
      expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest("button")?.textContent, [box.x + box.width / 2, box.y - 8])).toBe("Зберегти");
    });
  });
});

test.describe("IconButton", () => {
  const button = (part: Locator, row: string, state = "Normal") => shown(part, row, state).getByRole("button");

  test("is a square of 34 or 30 with a name; on and busy are said", async ({ page }) => {
    const part = await openPart(page, "IconButton");
    expect([await sized(button(part, "Icon")), await sized(button(part, "Small"))]).toEqual([[34, 34], [30, 30]]);
    await expect(button(part, "Icon")).toHaveAccessibleName("Ще");
    await expect(button(part, "On")).toHaveAttribute("aria-pressed", "true");
    await expect(button(part, "Icon", "Busy")).toHaveAttribute("aria-busy", "true");
    await expect(button(part, "Icon", "Busy")).toBeDisabled();
    await expect(button(part, "Icon", "Busy")).toHaveAccessibleName("Ще");
  });

  test("in a row only its sign turns dark, on its own it gets a ground", async ({ page }) => {
    const part = await openPart(page, "IconButton");
    const look = (b: Locator) => b.evaluate((el) => { const c = getComputedStyle(el); return { ground: c.backgroundColor, sign: c.color }; });
    const inRow = part.locator('[data-state^="In a row"]').getByRole("button", { name: "Ще" });
    const before = await look(inRow);
    await inRow.hover();
    await expect.poll(async () => (await look(inRow)).sign).not.toBe(before.sign);
    expect((await look(inRow)).ground).toBe(before.ground);
    expect((await look(button(part, "Icon", "Hover"))).ground).not.toBe((await look(button(part, "Icon"))).ground);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 48", async ({ page }) => expect(await sized(button(await openPart(page, "IconButton"), "Icon"))).toEqual([48, 48]));
  });
});

test.describe("Chip", () => {
  const chip = (part: Locator, row: string) => shown(part, row, "Normal").getByRole("button");

  test("says whether it is on; the one that adds is a plain button", async ({ page }) => {
    const part = await openPart(page, "Chip");
    expect((await sized(chip(part, "Off")))[1]).toBe(30);
    await expect(chip(part, "Off")).toHaveAttribute("aria-pressed", "false");
    await expect(chip(part, "On")).toHaveAttribute("aria-pressed", "true");
    await expect(chip(part, "Add")).not.toHaveAttribute("aria-pressed");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 48 high", async ({ page }) => expect((await sized(chip(await openPart(page, "Chip"), "On")))[1]).toBe(48));
  });
});

test("Tag: one height, nothing to press, no shape", async ({ page }) => {
  const part = await openPart(page, "Tag");
  const tags = part.locator("[data-state] > div > span");
  expect(new Set(await tags.evaluateAll((all) => all.map((el) => (el as HTMLElement).offsetHeight)))).toEqual(new Set([22]));
  expect(await tags.first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  await expect(part.getByRole("button")).toHaveCount(0);
});

test.describe("Swatch", () => {
  const sizes = async (page: Page) => {
    const part = await openPart(page, "Swatch");
    return Promise.all(["Small, 18", "30: lists", "Large, 44", "A row", "A row, bead"].map((n) => sized(part.locator(`[data-state="${n}"] > div > span`))));
  };
  test("has three sizes and a row's tile; it is said only when it has a name", async ({ page }) => {
    expect(await sizes(page)).toEqual([[18, 18], [30, 30], [44, 44], [40, 32], [32, 32]]);
    await expect(page.getByRole("img")).toHaveCount(2);
    await expect(page.getByRole("img", { name: "Колір невідомий" })).toBeVisible();
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("a row's tile is 42", async ({ page }) => expect((await sizes(page)).slice(3)).toEqual([[42, 42], [42, 42]]));
  });
});

test("Spinner: 18 in a control, 32 for a long wait, which it says", async ({ page }) => {
  const part = await openPart(page, "Spinner");
  // measured unturned: a turning ring's box is wider than itself
  const size = (el: Locator) => el.evaluate((e: HTMLElement) => e.offsetWidth);
  expect([await size(part.locator('[data-state="In a button"] span[aria-hidden]')), await size(part.getByRole("status"))]).toEqual([18, 32]);
  await expect(part.getByRole("status")).toHaveAccessibleName("Завантаження…");
});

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
