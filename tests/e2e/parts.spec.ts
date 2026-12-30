// The redesign's parts on /dev/parts (redesign-build-plan.md 3.3): a picture of each, and how each behaves. The pictures
// are of this computer and not in git, as in looks.spec: after a part is approved,
// `pnpm exec playwright test tests/e2e/parts.spec.ts --project=desktop --update-snapshots`.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { LOOKS } from "../../src/core/looks";
import { finger } from "./finger";
import { settled, choose, expectChosen } from "./helpers";
import { openPart, openParts, PARTS_SHOWN, shown, TOUCH } from "./parts";

// painted whole, as in looks.spec: a rounded corner repainted alone comes out a shade off
test.use({ launchOptions: { args: ["--disable-partial-raster"] } });

const pictures = (device: "laptop" | "touch") => {
  for (const look of ["937-light", "550-dark"] as const)
    for (const name of PARTS_SHOWN)
      test(`${name}, ${device}, ${look}`, async ({ page }) => {
        await page.clock.setFixedTime("2026-12-26T12:00:00"); // the calendar rings today
        const part = await openPart(page, name, look);
        // Chrome draws an edge a shade of 255 lighter or darker from run to run (1 to 4 pixels seen); a real change is far more
        await expect(part).toHaveScreenshot(`${name}-${device}-${look}.png`, { animations: "disabled", maxDiffPixels: 8, threshold: 0 });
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
  test("has every part there is, one at a time, in each of the ten looks, and remembers none", async ({ page }) => {
    await openParts(page);
    await expect(page.getByTestId("parts")).toHaveAttribute("data-ready", "");
    const links = page.getByTestId("parts-contents").getByRole("link");
    expect((await links.allTextContents()).sort()).toEqual(PARTS_SHOWN);
    // each opens at once in its place, and nothing of the others is drawn
    for (const name of PARTS_SHOWN) {
      await links.filter({ hasText: new RegExp(`^${name}$`) }).click();
      await expect(page.getByTestId(`part-${name}`)).toBeVisible();
      await expect(page.getByTestId(`play-${name}`)).toBeVisible();
      await expect(page.locator('[data-testid^="part-"]')).toHaveCount(1);
    }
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

  test("touch is a phone's window, in the same look", async ({ page }) => {
    await openParts(page, { look: "550-dark", part: "Button" });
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

test.describe("contents and playgrounds", () => {
  const link = (page: Page, name: string) => page.getByTestId("parts-contents").getByRole("link", { name, exact: true });

  test("a contents link opens its part from its top and marks it; the address keeps it", async ({ page }) => {
    await openParts(page, { part: "Button" });
    await expect(page.getByTestId("parts")).toHaveAttribute("data-ready", "");
    await page.evaluate(() => window.scrollTo(0, 400));
    await link(page, "Meter").click();
    await expect(page.getByTestId("play-Meter")).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(link(page, "Meter")).toHaveAttribute("aria-current", "true");
    await page.reload();
    await expect(page.getByTestId("part-Meter")).toBeVisible();
  });

  test("the search finds by a part or a group; / goes to it, Enter opens the first, the arrows the next", async ({ page }) => {
    await openParts(page, { part: "Button" });
    await expect(page.getByTestId("parts")).toHaveAttribute("data-ready", "");
    await page.keyboard.press("/");
    await expect(page.getByTestId("parts-search")).toBeFocused();
    await page.keyboard.type("sync and");
    await expect(page.getByTestId("parts-contents").getByRole("link")).toHaveText(["DeviceRow", "SyncBadge", "SyncPanel"]);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("part-DeviceRow")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByTestId("part-SyncBadge")).toBeVisible();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByTestId("part-DeviceRow")).toBeVisible();
  });

  test("on touch another part and another look come without loading the frame again", async ({ page }) => {
    await openParts(page, { part: "Button", touch: "1" });
    const phone = page.frameLocator('[data-testid="parts-touch"]');
    await expect(phone.getByTestId("play-Button")).toBeVisible();
    await phone.locator("html").evaluate((el) => { el.dataset.same = "1"; });
    await link(page, "Meter").click();
    await expect(phone.getByTestId("play-Meter")).toBeVisible();
    await page.getByTestId("parts-shade").getByRole("radio", { name: "dark" }).click();
    await expect(phone.locator("html")).toHaveAttribute("data-theme", "937-dark");
    await expect(phone.locator("html")).toHaveAttribute("data-same", "1");
  });

  test("on a narrow window the list of parts stands for the contents", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await openParts(page, { part: "Button" });
    await choose(page.getByTestId("parts-one"), "Meter");
    await expect(page.getByTestId("part-Meter")).toBeVisible();
    await expect(page.getByTestId("parts-contents")).toBeHidden();
  });

  test("a knob changes the real part, and the real part its knob", async ({ page }) => {
    await openParts(page, { part: "Button" });
    const button = page.getByTestId("play-Button");
    await button.getByTestId("knob-label").getByRole("textbox").fill("Нова назва");
    await button.getByTestId("knob-disabled").getByRole("switch").click();
    await expect(button.getByRole("button", { name: "Нова назва" })).toBeDisabled();
    await link(page, "Stepper").click();
    const stepper = page.getByTestId("play-Stepper");
    await stepper.getByRole("button", { name: "Більше" }).click();
    await expect(stepper.getByTestId("knob-value").locator("input")).toHaveValue("2.5");
  });

  test("every press is answered, a link says where it leads and stays; what can't be pressed says so", async ({ page }) => {
    const answer = page.getByTestId("parts-answer"), onlyShows = page.getByText("It only shows something");
    await openParts(page, { part: "Button" });
    const press = page.getByTestId("play-Button").getByRole("button", { name: "Зберегти" });
    await press.click();
    await expect(answer).toHaveText("Pressed: Зберегти");
    await press.click();
    await expect(answer).toHaveText("Pressed: Зберегти × 2");
    await expect(onlyShows).toBeHidden();
    await link(page, "LinkRow").click();
    await page.getByTestId("play-LinkRow").getByRole("link").first().click();
    await expect(answer).toContainText("Leads to /");
    await expect(page).toHaveURL(/part=LinkRow/);
    await link(page, "Tag").click();
    await expect(onlyShows).toBeVisible();
  });

  test("bare has no contents and no playground; play=1 brings the playground", async ({ page }) => {
    await openPart(page, "Button");
    await expect(page.getByTestId("parts-contents")).toHaveCount(0);
    await expect(page.getByTestId("play-Button")).toHaveCount(0);
    await openParts(page, { part: "Button", bare: "1", play: "1" });
    await expect(page.getByTestId("play-Button")).toBeVisible();
    await expect(page.getByTestId("parts-contents")).toHaveCount(0);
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
    // the part's own: `next dev` has a sign of its own on the page
    await expect(page.getByTestId("part-Swatch").getByRole("img")).toHaveCount(2);
    await expect(page.getByRole("img", { name: "Колір невідомий" })).toBeVisible();
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("a row's tile is 42", async ({ page }) => expect((await sizes(page)).slice(3)).toEqual([[42, 42], [42, 42]]));
  });
});

test.describe("TextField", () => {
  const kinds = [["Text", "textbox"], ["Search", "searchbox"], ["Number", "spinbutton"], ["Select", "combobox"], ["Day", "button"], ["Several lines", "textbox"]] as const;
  /** The frame: the control itself, or what stands round it with a sign. */
  const frame = (part: Locator, row: string, state = "Normal") => shown(part, row, state).locator('[class*="frame"]');
  const line = (l: Locator) => l.evaluate((el) => getComputedStyle(el).boxShadow);

  test("seven fields have one frame, 34 high, and a name", async ({ page }) => {
    const part = await openPart(page, "TextField");
    for (const [row, role] of kinds) {
      if (row !== "Several lines") expect((await sized(frame(part, row)))[1], row).toBe(34);
      await expect(shown(part, row, "Normal").getByRole(role).first(), row).toHaveAccessibleName(/.+/);
      expect(await line(frame(part, row, "Focus")), row).toBe(await line(frame(part, "Text", "Focus")));
      if (row !== "Search") expect(await line(frame(part, row, "Error")), row).toBe(await line(frame(part, "Text", "Error")));
    }
    await expect(shown(part, "Text", "Error").getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
    expect((await sized(frame(part, "Small")))[1]).toBe(30);
  });

  test("the search box: ✕ and Esc clear it and the typing goes on", async ({ page }) => {
    const box = shown(await openPart(page, "TextField"), "Search", "Normal");
    const input = box.getByRole("searchbox", { name: "Пошук муліне" });
    await box.getByRole("button", { name: "Очистити поле" }).click();
    await expect(input).toHaveValue("");
    await expect(input).toBeFocused();
    await expect(box.getByRole("button")).toHaveCount(0);
    await input.fill("321");
    await input.press("Escape");
    await expect(input).toHaveValue("");
  });

  test("a press on the sign of a list or on the unit goes to the field", async ({ page }) => {
    const part = await openPart(page, "TextField");
    const select = shown(part, "Select", "Normal");
    const at = (await frame(part, "Select").boundingBox())!;
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.tagName, [at.x + at.width - 14, at.y + at.height / 2])).toBe("BUTTON");
    await choose(select.getByRole("combobox"), "colour");
    await expectChosen(select.getByRole("combobox"), "colour");
    await shown(part, "Number", "Normal").getByText("ct").click();
    await expect(shown(part, "Number", "Normal").getByRole("spinbutton")).toBeFocused();
  });

  test("several lines grow with the text", async ({ page }) => {
    const area = shown(await openPart(page, "TextField"), "Several lines", "Normal").getByRole("textbox");
    const before = (await sized(area))[1]!;
    await area.fill("рядок\n".repeat(8));
    expect((await sized(area))[1]).toBeGreaterThan(before);
    expect(await area.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("48 high, with text of 16 px so the phone doesn't zoom in", async ({ page }) => {
      const part = await openPart(page, "TextField");
      for (const [row, role] of kinds) {
        if (row !== "Several lines") expect((await sized(frame(part, row)))[1], row).toBe(48);
        expect(await shown(part, row, "Normal").getByRole(role).first().evaluate((el) => getComputedStyle(el).fontSize), row).toBe("16px");
      }
    });
  });
});

test.describe("Field", () => {
  const field = (part: Locator, name: string) => part.locator(`[data-state="${name}"]`);

  test("its control has the label's name and its hint or error", async ({ page }) => {
    const part = await openPart(page, "Field");
    const hinted = field(part, "With a hint").getByRole("spinbutton", { name: "Каунт" });
    await expect(hinted).toHaveAccessibleDescription("Стібків на дюйм");
    const wrong = field(part, "Error").getByRole("textbox", { name: "Назва проєкту" });
    await expect(wrong).toHaveAccessibleDescription("Введіть назву.");
    await expect(wrong).toHaveAttribute("aria-invalid", "true");
    await expect(field(part, "Error").getByRole("alert")).toHaveText("Введіть назву.");
    await expect(field(part, "Must be filled").getByRole("textbox")).toHaveAttribute("aria-required", "true");
    const two = field(part, "Two in one").getByRole("group", { name: "Розмір" });
    await expect(two.getByRole("spinbutton", { name: "Висота" })).toHaveValue("80");
  });

  test("a press on the label goes to the control", async ({ page }) => {
    const part = await openPart(page, "Field");
    await field(part, "With a hint").getByText("Каунт").click();
    await expect(field(part, "With a hint").getByRole("spinbutton")).toBeFocused();
  });

  test("the error stands where the hint was", async ({ page }) => {
    const part = await openPart(page, "Field");
    const height = async (n: string) => (await sized(field(part, n).locator("> div > div").first()))[1];
    expect(await height("Error")).toBe(await height("With a hint"));
  });
});

test.describe("Stepper", () => {
  const one = (part: Locator, row = "Laptop", state = "Normal") => shown(part, row, state).getByRole("group", { name: "Скільки купити" });
  const n = (part: Locator, row?: string) => one(part, row).getByRole("textbox", { name: "Скільки купити" });

  test("− and + change it by its step, and − stops at none", async ({ page }) => {
    const part = await openPart(page, "Stepper");
    expect([(await sized(one(part)))[1], (await sized(one(part, "Small")))[1]]).toEqual([34, 30]);
    await one(part).getByRole("button", { name: "Більше" }).click();
    await expect(n(part)).toHaveValue("2,5");
    const less = one(part).getByRole("button", { name: "Менше" });
    for (let i = 0; i < 5; i++) await less.click();
    await expect(n(part)).toHaveValue("0");
    await expect(less).toBeDisabled();
    await expect(one(part, "At none").getByRole("button", { name: "Менше" })).toBeDisabled();
  });

  test("the number is typed: Enter keeps it, Escape drops it, an emptied one is none", async ({ page }) => {
    const part = await openPart(page, "Stepper");
    const plus = one(part).getByRole("button", { name: "Більше" });
    const at = (await plus.boundingBox())!.x;
    const all = () => n(part).evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart! === el.value.length);
    await n(part).click();
    await expect.poll(all).toBe(true);
    await page.keyboard.type("1250,5");
    await n(part).press("Enter");
    await expect(n(part)).toHaveValue(/^1\s250,5$/);
    expect((await plus.boundingBox())!.x).toBe(at);
    await n(part).fill("7");
    await n(part).press("Escape");
    await n(part).blur();
    await expect(n(part)).toHaveValue(/^1\s250,5$/);
    await n(part).click();
    await expect.poll(all).toBe(true);
    await page.keyboard.press("Backspace");
    await n(part).blur();
    await expect(n(part)).toHaveValue("0");
  });

  test("a setting: 148 wide with its unit; an emptied one has its default back", async ({ page }) => {
    const part = await openPart(page, "Stepper");
    expect((await sized(one(part, "A setting")))[0]).toBe(148);
    await n(part, "A setting").fill("8");
    await n(part, "A setting").press("Enter");
    await expect(n(part, "A setting")).toHaveValue("8");
    await n(part, "A setting").fill("");
    await n(part, "A setting").press("Enter");
    await expect(n(part, "A setting")).toHaveValue("5");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 48 high, 52 in a sheet, and − + as high", async ({ page }) => {
      const part = await openPart(page, "Stepper");
      expect([(await sized(one(part, "Touch")))[1], (await sized(one(part, "Phone sheet")))[1]]).toEqual([48, 52]);
      expect(await sized(one(part, "Touch").getByRole("button", { name: "Більше" }))).toEqual([48, 48]);
    });
  });
});

test.describe("Calendar", () => {
  const day = (part: Locator, iso: string) => part.getByTestId("calendar-live").locator(`[data-day="${iso}"]`);

  test("days are 34 high; after the last one they are off; the month's height never changes", async ({ page }) => {
    const part = await openPart(page, "Calendar");
    const month = part.getByTestId("calendar-live");
    expect((await sized(day(part, "2026-10-14")))[1]).toBe(34);
    await expect(day(part, "2026-10-14")).toHaveAttribute("aria-pressed", "true");
    await expect(day(part, "2026-10-24")).toBeDisabled();
    await expect(month.getByRole("button", { name: "Наступний місяць" })).toBeDisabled();
    const before = await sized(month);
    await month.getByRole("button", { name: "Попередній місяць" }).click();
    await expect(day(part, "2026-09-01")).toBeVisible();
    expect(await sized(month)).toEqual(before);
  });

  test("the arrows go by days and weeks, over the month's edge too; Enter picks", async ({ page }) => {
    const part = await openPart(page, "Calendar");
    await day(part, "2026-10-14").focus();
    await page.keyboard.press("ArrowRight");
    await expect(day(part, "2026-10-15")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(day(part, "2026-09-24")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(day(part, "2026-09-24")).toHaveAttribute("aria-pressed", "true");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("days are 48 high", async ({ page }) => expect((await sized(day(await openPart(page, "Calendar"), "2026-10-14")))[1]).toBe(48));
  });
});

test("KeyIcon: every kind has its own picture", async ({ page }) => {
  const part = await openPart(page, "KeyIcon");
  const pictures = await part.locator("canvas").evaluateAll((all) => all.map((c) => (c as HTMLCanvasElement).toDataURL()));
  expect(pictures).toHaveLength(13);
  expect(new Set(pictures).size).toBe(13);
});

test.describe("Check", () => {
  const line = (part: Locator, row: string, state = "Normal") => shown(part, row, state).locator("label");

  test("a press anywhere on the line, or Space, turns it; each kind is said", async ({ page }) => {
    const part = await openPart(page, "Check");
    expect((await sized(line(part, "Checkbox")))[1]).toBe(30);
    const box = shown(part, "Checkbox", "Normal").getByRole("checkbox", { name: "Лише мої" });
    const at = (await shown(part, "Checkbox", "Normal").getByText("Лише мої").boundingBox())!;
    await page.mouse.click(at.x + at.width - 4, at.y + 4);
    await expect(box).toBeChecked();
    await box.press("Space");
    await expect(box).not.toBeChecked();
    await expect(shown(part, "Switch on", "Normal").getByRole("switch", { name: "Вільні" })).toBeChecked();
    await expect(shown(part, "Checkbox", "Error").getByRole("checkbox")).toHaveAttribute("aria-invalid", "true");
    await expect(shown(part, "Checked", "Disabled").getByRole("checkbox")).toBeDisabled();
  });

  test("tiles are one choice: the arrows go between them, the second line is read", async ({ page }) => {
    const tiles = (await openPart(page, "Check")).getByRole("radiogroup", { name: "Як додати" });
    await tiles.getByRole("radio").first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(tiles.getByRole("radio", { name: /Замінити муліне.*Запаси стануть/ })).toBeChecked();
    await expect(tiles.getByRole("radio").first()).not.toBeChecked();
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("the line is 48 high", async ({ page }) => expect((await sized(line(await openPart(page, "Check"), "Switch")))[1]).toBe(48));
  });
});

test.describe("Tabs", () => {
  const group = (part: Locator, name: string) => part.locator(`[data-state="${name}"]`);

  test("a button on the line of a page's tabs is beside them, not one of them", async ({ page }) => {
    const tabs = (await openPart(page, "Tabs")).getByTestId("live-beside");
    await expect(tabs.getByRole("tab")).toHaveCount(3);
    await expect(tabs.getByRole("button", { name: "Додати" })).toHaveCount(0);
    const line = tabs.locator("xpath=.."), button = line.getByRole("button", { name: "Додати" });
    const [a, b] = [(await line.boundingBox())!, (await button.boundingBox())!];
    expect(Math.round(a.x + a.width)).toBe(Math.round(b.x + b.width));
  });

  test("a choice: one Tab stop, the arrows choose; the tint is under the chosen one", async ({ page }) => {
    const views = group(await openPart(page, "Tabs"), "Views").getByRole("radiogroup", { name: "Вигляд" });
    expect((await sized(views))[1]).toBe(34);
    await views.getByRole("radio", { name: "Галерея" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(views.getByRole("radio", { name: "Запаси" })).toBeFocused();
    await expect(views.getByRole("radio", { name: "Запаси" })).toBeChecked();
    await expect(views.locator('[tabindex="0"]')).toHaveCount(1);
    const tint = (n: string) => views.getByRole("radio", { name: n }).evaluate((el) => getComputedStyle(el, "::after").opacity);
    await expect.poll(() => tint("Запаси")).toBe("1");
    await expect.poll(() => tint("Галерея")).toBe("0");
  });

  test("one that can't be chosen is reached and says why; disabled ones wait", async ({ page }) => {
    const part = await openPart(page, "Tabs");
    const locked = group(part, "One can't be chosen, and why").getByRole("radio", { name: "Запаси" });
    await expect(locked).toHaveAttribute("title", "Немає запасів");
    await locked.click({ force: true });
    await expect(locked).not.toBeChecked();
    await expect(group(part, "Disabled, until the list comes").getByRole("radio").first()).toBeDisabled();
  });

  test("in a block of settings a switch has no line and the page's colour, by itself (redesign 4b, M1)", async ({ page }) => {
    const look = (l: Locator) => l.evaluate((e) => [getComputedStyle(e).boxShadow.includes("inset"), getComputedStyle(e).backgroundColor]);
    const part = await openPart(page, "Tabs");
    const asked = await look(group(part, "On soft ground").getByRole("radiogroup"));
    expect(asked[0]).toBe(false);
    expect(await look(group(part, "In a block of settings").getByRole("radiogroup"))).toEqual(asked);
    expect((await look(group(part, "Views").getByRole("radiogroup")))[0]).toBe(true);
  });

  test("the tabs of a page are tabs; links say where one is", async ({ page }) => {
    const part = await openPart(page, "Tabs");
    const pages = group(part, "Tabs of a page").getByRole("tablist");
    await pages.getByRole("tab", { name: "Щоденник" }).click();
    await expect(pages.getByRole("tab", { name: "Щоденник" })).toHaveAttribute("aria-selected", "true");
    await expect(group(part, "Links").getByRole("link", { name: "Рік" })).toHaveAttribute("aria-current", "page");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("48 high, and nothing leaves the screen", async ({ page }) => {
      const views = group(await openPart(page, "Tabs"), "Views").getByRole("radiogroup");
      expect((await sized(views))[1]).toBe(48);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  });
});

test("Choices: while one runs all wait; one that isn't there yet says why", async ({ page }) => {
  const part = await openPart(page, "Choices");
  const reading = part.locator('[data-state^="Reading"]').getByRole("group", { name: "Новий проєкт" });
  await expect(reading).toHaveAttribute("aria-busy", "true");
  for (const b of await reading.getByRole("button").all()) await expect(b).toBeDisabled();
  await expect(reading.getByRole("button", { name: /З файлу дизайну/ })).toHaveAttribute("aria-busy", "true");
  await expect(part.getByRole("button", { name: /З моїх дизайнів.*Ще немає дизайнів/ })).toBeDisabled();
});

test("SourcePick: from the kit or from the stash, the same words everywhere", async ({ page }) => {
  const part = await openPart(page, "SourcePick");
  const from = part.locator('[data-state="Floss"]').getByRole("radiogroup", { name: "Звідки: Муліне" });
  await expect(from.getByRole("radio")).toHaveText(["З набору", "Із запасів"]);
  await from.getByRole("radio", { name: "Із запасів" }).click();
  await expect(from.getByRole("radio", { name: "Із запасів" })).toBeChecked();
  await expect(part.locator('[data-state="A base of its own"]').getByRole("radio")).toHaveText(["З набору", "Окремо"]);
});

test("Choice: several with a note have a line between them, none over the first", async ({ page }) => {
  const rows = (await openPart(page, "Choice")).locator('[data-state="Several: no line over the first"] [class*="noted"]');
  const line = (i: number) => rows.nth(i).evaluate((e) => getComputedStyle(e, "::before").content);
  await expect(rows).toHaveCount(2);
  expect(await line(0)).toBe("none");
  expect(await line(1)).not.toBe("none");
});

test("Choice: the label names what is right of it, and the right edges line up", async ({ page }) => {
  const rows = (await openPart(page, "Choice")).locator('[data-state="The label left, its options right"]');
  const parts = [rows.getByRole("radiogroup", { name: "Хрестики" }), rows.getByRole("combobox", { name: "Розмір клітинки" }), rows.locator("span", { has: page.getByRole("spinbutton", { name: /Товщина/ }) }).last()];
  const ends = await Promise.all(parts.map(async (p) => { const b = (await p.boundingBox())!; return Math.round(b.x + b.width); }));
  expect(new Set(ends).size, String(ends)).toBe(1);
});

test("Spinner: 18 in a control, 32 for a long wait, which it says", async ({ page }) => {
  const part = await openPart(page, "Spinner");
  // measured unturned: a turning ring's box is wider than itself
  const size = (el: Locator) => el.evaluate((e: HTMLElement) => e.offsetWidth);
  const long = part.locator('[data-state="A long wait"]').getByRole("status");
  expect([await size(part.locator('[data-state="In a button"] span[aria-hidden]')), await size(long)]).toEqual([18, 32]);
  await expect(long).toHaveAccessibleName("Завантаження…");
});

test.describe("Icon", () => {
  const sizes = async (page: Page) => {
    const part = await openPart(page, "Icon");
    return Promise.all(["16, in text", "18, in controls", "22, navigation"].map(async (n) => (await sized(part.locator(`[data-state="${n}"] svg`)))[0]));
  };
  test("has three sizes, and says nothing to a screen reader", async ({ page }) => {
    expect(await sizes(page)).toEqual([16, 18, 22]);
    // the part's own: `next dev` has a sign of its own on the page
    await expect(page.getByTestId("part-Icon").locator("svg:not([aria-hidden=true])")).toHaveCount(0);
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("is 20 in a control", async ({ page }) => expect(await sizes(page)).toEqual([16, 20, 22]));
  });
});

// ——— 3.5a: what opens over the page ———

const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

test.describe("Tooltip", () => {
  test("comes in half a second over a control, a greyed one too, its key apart; the name keeps the key", async ({ page }) => {
    const part = await openPart(page, "Tooltip");
    const tip = page.getByTestId("tooltip"), pencil = part.getByRole("button", { name: "Малювати (P)" });
    await pencil.hover();
    await page.waitForTimeout(250);
    await expect(tip).toHaveCount(0);
    await expect(tip).toBeVisible({ timeout: 900 });
    expect(await tip.evaluate((el) => [el.firstChild!.textContent, el.querySelector("kbd")!.textContent])).toEqual(["Малювати", "P"]);
    await settled(tip);
    const under = (await pencil.boundingBox())!, at = (await tip.boundingBox())!;
    expect(Math.round(at.y - under.y - under.height)).toBe(6);
    const off = (await part.getByRole("button", { name: "Повернути (⌘Z)" }).boundingBox())!;
    await page.mouse.move(off.x + 10, off.y + 10);
    await expect(tip).toContainText("⌘Z");
    await page.mouse.move(0, 0);
    await expect(tip).toHaveCount(0);
    // put back for the browser and a screen reader
    await expect(pencil).toHaveAttribute("title", "Малювати (P)");
  });

  test("passed over one after another, none comes; among the editor's signs it comes sooner (redesign 4b, G2)", async ({ page }) => {
    const part = await openPart(page, "Tooltip"), tip = page.getByTestId("tooltip");
    /** How long after the pointer comes, by the page's own clock. */
    const after = (name: string) => part.getByRole("button", { name }).evaluate((el) => new Promise<number>((done) => {
      const from = performance.now(), seen = new MutationObserver(() => {
        if (!document.querySelector('[data-testid="tooltip"]')) return;
        seen.disconnect();
        done(performance.now() - from);
      });
      seen.observe(document.body, { childList: true, subtree: true });
      el.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    }));
    const page500 = await after("Експорт");
    expect(page500).toBeGreaterThanOrEqual(480);
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
    const editor350 = await after("Гумка (E)");
    expect(editor350).toBeGreaterThanOrEqual(330);
    expect(editor350).toBeLessThan(480);
  });

  test("comes with the keyboard, not after a press; Escape hides it", async ({ page }) => {
    const part = await openPart(page, "Tooltip");
    const tip = page.getByTestId("tooltip");
    await part.getByRole("button", { name: "Експорт" }).click();
    await page.mouse.move(0, 0);
    await expect(tip).toHaveCount(0);
    await page.keyboard.press("Shift+Tab");
    await expect(part.getByRole("button", { name: "Малювати (P)" })).toBeFocused();
    await expect(tip).toContainText("Малювати");
    await page.keyboard.press("Escape");
    await expect(tip).toHaveCount(0);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("never on touch", async ({ page }) => {
      const part = await openPart(page, "Tooltip");
      await part.getByRole("button", { name: "Малювати (P)" }).tap();
      await page.waitForTimeout(300);
      await expect(page.getByTestId("tooltip")).toHaveCount(0);
    });
  });
});

test.describe("HelpLink", () => {
  test("opens its question beside the page; 8 px from the name", async ({ page }) => {
    const part = await openPart(page, "HelpLink");
    const link = shown(part, "Laptop", "Normal").getByRole("link", { name: /./ });
    expect(await sized(link)).toEqual([20, 20]);
    await expect(link).toHaveAttribute("href", /help.*queue/);
    await expect(link).toHaveAttribute("target", "_blank");
    const name = part.getByRole("heading", { name: /Проєкти/ });
    const gap = await name.evaluate((h) => {
      const r = document.createRange();
      r.selectNodeContents(h.firstChild!);
      return h.querySelector("a")!.getBoundingClientRect().left + 3 - r.getBoundingClientRect().right;
    });
    expect(Math.round(gap)).toBe(8);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a phone has none", async ({ page }) => expect(await (await openPart(page, "HelpLink")).getByRole("link").count()).toBe(0));
  });
});

test.describe("Popover", () => {
  test("the focus goes in and comes back; Escape and a press outside close it", async ({ page }) => {
    const part = await openPart(page, "Popover");
    const button = part.getByRole("button", { name: "Скільки", exact: true }), pop = page.getByTestId("live-pop");
    await button.click();
    await expect(pop).toBeVisible();
    await expect(pop).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(pop.getByRole("button", { name: "Менше" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(pop).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await settled(pop);
    const under = (await button.boundingBox())!, at = (await pop.boundingBox())!;
    expect(Math.abs(at.x - under.x)).toBeLessThan(1);
    expect(Math.round(at.y - under.y - under.height)).toBe(4);
    await page.mouse.click(5, 5);
    await expect(pop).toHaveCount(0);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a phone opens it as a sheet with its name", async ({ page }) => {
      const part = await openPart(page, "Popover");
      await part.getByRole("button", { name: "Скільки", exact: true }).tap();
      const sheet = page.getByRole("dialog", { name: "Скільки купити" });
      await expect(sheet.getByRole("heading", { name: "Скільки купити" })).toBeVisible();
      await sheet.getByRole("button", { name: "Закрити" }).tap();
      await expect(sheet).toHaveCount(0);
    });
  });
});

test.describe("Menu", () => {
  test("the keyboard: ↓ opens it on the first, the arrows go round, Enter chooses, the focus comes back", async ({ page }) => {
    const part = await openPart(page, "Menu");
    const button = part.getByTestId("live-menu"), menu = page.getByRole("menu").last();
    await button.focus();
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitemradio", { name: "За номером" })).toBeFocused();
    await expect.poll(async () => (await sized(menu.getByRole("menuitemradio").first()))[1]).toBe(34); // once it has opened
    await page.keyboard.press("ArrowUp");
    await expect(menu.getByRole("menuitemradio", { name: "За кольором" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(button).toBeFocused();
    await button.click();
    await expect(page.getByRole("menuitemradio", { name: "За кольором" }).last()).toHaveAttribute("aria-checked", "true");
    // opened by the mouse the arrows work too
    await page.keyboard.press("ArrowDown");
    expect(await focused(page)).toBe("За номером");
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("a submenu: → opens it, ← goes back, an item in it is done", async ({ page }) => {
    const part = await openPart(page, "Menu");
    await part.getByTestId("live-deep").focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    expect(await focused(page)).toBe("Кольори й символи");
    await page.keyboard.press("ArrowLeft");
    expect(await focused(page)).toBe("Картинки");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(part.getByTestId("menu-said")).toHaveText("Із запасів");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a phone opens a sheet, 48 high rows, what is behind an item under its name; back closes it", async ({ page }) => {
      const part = await openPart(page, "Menu");
      await part.getByTestId("live-deep").tap();
      const sheet = page.getByRole("dialog", { name: "Дизайн" });
      await expect(sheet.getByRole("menuitem")).toHaveCount(4);
      expect((await sized(sheet.getByRole("menuitem", { name: "Лише символи" })))[1]).toBe(48);
      await page.goBack();
      await expect(sheet).toHaveCount(0);
      await part.getByTestId("live-deep").tap();
      await sheet.getByRole("menuitem", { name: /Із запасів/ }).tap();
      await expect(part.getByTestId("menu-said")).toHaveText("Із запасів");
      await expect(sheet).toHaveCount(0);
    });
  });
});

test.describe("MoreMenu", () => {
  test("in a row it comes with the pointer and the keyboard, and a right-click on the row opens it", async ({ page }) => {
    const part = await openPart(page, "MoreMenu");
    const more = part.getByTestId("more-row"), seen = () => more.evaluate((el) => getComputedStyle(el).opacity);
    await expect(more).toHaveAccessibleName("Ще для «Sampler 2»");
    expect([await seen(), await sized(more)]).toEqual(["0", [30, 30]]);
    await more.focus();
    await expect.poll(seen).toBe("1");
    await part.getByText("Sampler 2", { exact: false }).last().click({ button: "right", position: { x: 5, y: 15 } });
    await page.getByRole("menuitem", { name: "Вище в черзі" }).click();
    await expect(part.getByTestId("more-said")).toHaveText("Вище в черзі");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("always there, 48; its sheet has the thing's name and what is good to know", async ({ page }) => {
      const part = await openPart(page, "MoreMenu");
      const more = part.getByTestId("more-row");
      expect([await more.evaluate((el) => getComputedStyle(el).opacity), await sized(more)]).toEqual(["1", [48, 48]]);
      await more.tap();
      await expect(page.getByRole("dialog", { name: "Sampler 2" })).toContainText("12 м, 2 мотки");
    });
  });
});

test.describe("Dialog", () => {
  test("the focus goes in, Tab stays in, and it comes back to the button", async ({ page }) => {
    const part = await openPart(page, "Dialog");
    const open = part.getByRole("button", { name: "Відкрити" }), dialog = page.getByTestId("live-dialog");
    await open.click();
    await expect(dialog).toBeFocused();
    await settled(dialog);
    expect((await sized(dialog))[0]).toBe(520);
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Зберегти" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Закрити" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
  });

  test("Escape closes only the top one: the menu, then the dialog", async ({ page }) => {
    const part = await openPart(page, "Dialog");
    await part.getByRole("button", { name: "Відкрити" }).click();
    const dialog = page.getByTestId("live-dialog"), menu = page.getByRole("menuitem", { name: "За назвою" });
    await dialog.getByTestId("dialog-menu").click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("an answer that takes time: all of it waits; failed, it stays with the focus on the answer", async ({ page }) => {
    const part = await openPart(page, "Dialog");
    await part.getByRole("button", { name: "Відкрити" }).click();
    const dialog = page.getByTestId("live-dialog"), save = dialog.getByRole("button", { name: "Зберегти" });
    await save.click();
    await expect(save).toHaveAttribute("aria-busy", "true");
    for (const b of ["Закрити", "Скасувати"]) await expect(dialog.getByRole("button", { name: b })).toBeDisabled();
    await expect(dialog.getByRole("textbox")).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await expect(save).toBeEnabled();
    await expect(save).toBeFocused();
    await save.click();
    await expect(dialog).toHaveCount(0);
  });

  test("widths, a line over a wide one's answers, no ✕ where an answer is needed", async ({ page }) => {
    const part = await openPart(page, "Dialog");
    const width = async (title: string) => (await sized(part.locator(`[role=dialog][aria-label="${title}"]`)))[0];
    expect([await width("Видалити «Sampler 5»?"), await width("Замість DMC 321")]).toEqual([400, 820]);
    await expect(part.locator('[aria-label="У іншій вкладці відкрита нова версія"] button')).toHaveCount(1);
  });
});

test.describe("Sheet", () => {
  test.use(TOUCH);
  test("from the bottom, as wide as the screen; answers of 48; ✕ in place of Cancel, but not where something is deleted", async ({ page }) => {
    const part = await openPart(page, "Sheet");
    const before = await page.evaluate(() => history.length);
    await part.getByRole("button", { name: "Відкрити" }).tap();
    const sheet = page.getByTestId("live-sheet");
    await expect.poll(async () => { const b = (await sheet.boundingBox())!; return [b.x, Math.round(b.width), Math.round(b.y + b.height)]; }).toEqual([0, 412, 915]);
    expect((await sized(sheet.getByRole("button", { name: "Зберегти" })))[1]).toBe(48);
    await expect(sheet.getByRole("button", { name: "Скасувати" })).toHaveCount(0);
    await expect(part.locator('[aria-label="Видалити «Sampler 5»?"] button', { hasText: "Скасувати" })).toHaveCount(1);
    await sheet.getByRole("button", { name: "Закрити" }).tap();
    await expect(sheet).toHaveCount(0);
    expect(await page.evaluate(() => (history.state as { overlay?: number } | null)?.overlay ?? null)).toBeNull();
    expect(before).toBeGreaterThan(0);
  });

  test("Android back closes it and stays on the page", async ({ page }) => {
    const part = await openPart(page, "Sheet");
    await part.getByRole("button", { name: "Відкрити" }).tap();
    await expect(page.getByTestId("live-sheet")).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId("live-sheet")).toHaveCount(0);
    await expect(part).toBeVisible();
  });
});

test.describe("Toast", () => {
  const toast = (page: Page) => page.getByTestId("page-toast");

  test("44 high, with ✕; Undo takes it back; it goes by itself after 6 seconds", async ({ page }) => {
    await page.clock.install();
    const part = await openPart(page, "Toast");
    const add = part.getByRole("button", { name: "Додати моток" });
    await add.click();
    await page.clock.runFor(500);
    expect((await sized(toast(page)))[1]).toBe(44);
    await expect(toast(page)).toHaveRole("status");
    await toast(page).getByRole("button", { name: "Повернути" }).click();
    await expect(part.getByTestId("toast-n")).toHaveText("4");
    await add.click();
    await page.clock.runFor(5000);
    await expect(toast(page)).toHaveCount(1);
    await page.clock.runFor(1500);
    await expect(toast(page)).toHaveCount(0);
  });

  test("a failure is said at once and stays, also under the next message, until ✕", async ({ page }) => {
    await page.clock.install();
    const part = await openPart(page, "Toast");
    await part.getByRole("button", { name: "Зберегти без мережі" }).click();
    const bad = toast(page).filter({ hasText: "Не вдалося зберегти" });
    await expect(bad).toHaveRole("alert");
    await page.clock.runFor(20_000);
    await part.getByRole("button", { name: "Додати моток" }).click();
    await expect(toast(page)).toHaveCount(2);
    await bad.getByRole("button", { name: "Закрити" }).click();
    await page.clock.runFor(500);
    await expect(toast(page)).toHaveCount(1);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("as wide as the page, its buttons 48; a failure's button is under the words", async ({ page }) => {
      const part = await openPart(page, "Toast");
      await part.getByRole("button", { name: "Зберегти без мережі" }).tap();
      const again = toast(page).getByRole("button", { name: "Спробувати ще раз" });
      await expect.poll(async () => (await sized(toast(page)))[0]).toBe(380);
      expect((await sized(again))[1]).toBe(48);
      expect((await again.boundingBox())!.y).toBeGreaterThan((await toast(page).getByText("Не вдалося зберегти").boundingBox())!.y + 20);
    });
  });
});

/** A sample of a board without states. */
const sample = (part: Locator, name: string) => part.locator(`[data-state="${name}"]`);
const colourOf = (el: Locator, what: "color" | "backgroundColor") => el.evaluate((e, w) => getComputedStyle(e)[w], what);

test.describe("Spinner", () => {
  test("a kept place has its size at once, is empty for a second, then says it is coming", async ({ page }) => {
    const place = (await openPart(page, "Spinner")).getByTestId("kept-place");
    expect(await sized(place)).toEqual([240, 160]);
    await expect(place.getByRole("status")).toHaveAccessibleName("Завантаження…");
    const delay = await place.evaluate((el) => Math.max(...[el, ...el.querySelectorAll("*")].map((e) => parseFloat(getComputedStyle(e).animationDelay))));
    expect(delay).toBe(1);
  });
});

test.describe("Placeholder", () => {
  test("a page's has a large stork, a panel's a small one, never a plain sign; an error is said at once; its button is under the words", async ({ page }) => {
    const part = await openPart(page, "Placeholder");
    const full = sample(part, "Couldn’t load");
    await expect(full.locator("[data-bird=failed][data-size=md]")).toBeVisible();
    await expect(full.getByRole("alert")).toContainText("Не вдалося завантажити");
    await expect(full.getByRole("heading", { level: 2 })).toHaveText("Не вдалося завантажити");
    const small = sample(part, "Inside a panel");
    await expect(small.locator("[data-bird=choose][data-size=sm]")).toBeVisible();
    await expect(small.locator("svg")).toHaveCount(1);
    await expect(sample(part, "Nothing found on a page").locator("[data-bird=noMatch][data-size=md]")).toBeVisible();
    await expect(sample(part, "Inside a list, nothing found").locator("[data-bird=noMatch][data-size=sm]")).toBeVisible();
    await expect(sample(part, "Can’t be reached").locator("[data-bird=offline][data-size=md]")).toBeVisible();
    await expect(sample(part, "Inside a panel, can’t be reached").locator("[data-bird=offline][data-size=sm]")).toBeVisible();
    await expect(sample(part, "Trying again").getByRole("button")).toBeDisabled();
  });
});

test.describe("Preview", () => {
  test("every one keeps its place; with no photo the place itself adds one", async ({ page }) => {
    const part = await openPart(page, "Preview");
    for (const name of ["Picture", "Loading", "None: cloth"]) expect(await sized(sample(part, name).locator("> div > *"))).toEqual([150, 150]);
    await expect(sample(part, "No photo yet: the place adds one").getByRole("button", { name: "Додати фото…" })).toBeEnabled();
    // grown: a tall one is whole in its place, not cut at the bottom (redesign 4b, B4)
    expect(await sized(sample(part, "A small tall one, grown to its place").locator("img"))).toEqual([150, 150]);
  });
});

test.describe("Card", () => {
  test("no frame and no shadow; a block has a ground of its own and its fields the page's colour", async ({ page }) => {
    const part = await openPart(page, "Card");
    const card = sample(part, "On a page").locator("section"), block = sample(part, "A block of settings").locator("section").first();
    await expect(card.getByRole("heading", { level: 3 })).toHaveText("Проєкти");
    expect(await card.evaluate((e) => [getComputedStyle(e).borderTopWidth, getComputedStyle(e).boxShadow])).toEqual(["0px", "none"]);
    expect(await colourOf(card, "backgroundColor")).toBe("rgba(0, 0, 0, 0)");
    expect(await colourOf(block, "backgroundColor")).not.toBe("rgba(0, 0, 0, 0)");
    expect(await block.evaluate((e) => getComputedStyle(e.querySelector("input")!.closest("[class*=frame]") ?? e.querySelector("input")!).backgroundColor)).toBe(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue("--bg").trim()).then((bg) => page.evaluate((c) => {
      const el = document.body.appendChild(document.createElement("i"));
      el.style.color = c;
      const rgb = getComputedStyle(el).color;
      el.remove();
      return rgb;
    }, bg)));
  });
});

test.describe("Card, a section of a page", () => {
  test("its name is an h2 of the section size; the sign of one that deletes is red", async ({ page }) => {
    const part = await openPart(page, "Card"), plain = sample(part, "A section of a page"), deletes = sample(part, "A section that deletes");
    const name = plain.getByRole("heading", { level: 2, name: "План" });
    expect(await name.evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).fontWeight])).toEqual(["22px", "650"]);
    expect(await colourOf(plain.locator("header svg"), "color")).toBe("rgb(70, 103, 16)");
    expect(await colourOf(deletes.locator("header svg"), "color")).toBe("rgb(179, 38, 30)");
  });
});

test.describe("a button on a soft ground", () => {
  test("is a tone darker than on the page, in a block, a notice and a material's stash; the main one keeps the accent", async ({ page }) => {
    const card = await openPart(page, "Card"), block = sample(card, "A block with buttons");
    const plain = await colourOf(sample(card, "On a page").getByRole("button"), "backgroundColor");
    const dark = await colourOf(block.getByRole("button", { name: "Додати" }), "backgroundColor");
    expect(dark).not.toBe(plain);
    expect(await colourOf(block.getByRole("button", { name: "Прибрати" }), "backgroundColor")).toBe(dark);
    expect(await colourOf(block.getByRole("button", { name: "Зберегти" }), "backgroundColor")).not.toBe(dark);
    const notice = await openPart(page, "Notice");
    expect(await colourOf(sample(notice, "It didn’t work: try again").getByRole("button"), "backgroundColor")).toBe(dark);
    const panel = await openPart(page, "MaterialPanel");
    expect(await colourOf(panel.getByTestId("live-panel").getByRole("button", { name: "Додати до списку" }), "backgroundColor")).toBe(dark);
  });
});

test.describe("Disclosure", () => {
  test("a line 34 high opens what is under it, by the mouse and the keys; closed, nothing in it is reached", async ({ page }) => {
    const part = await openPart(page, "Disclosure");
    const line = part.getByTestId("live-fold-toggle"), words = part.getByTestId("live-fold").getByText("Anchor 9046");
    expect((await sized(line))[1]).toBe(34);
    await expect(line).toHaveAttribute("aria-expanded", "false");
    expect(await words.evaluate((el) => !!el.closest("[inert]"))).toBe(true);
    await line.click();
    await expect(line).toHaveAttribute("aria-expanded", "true");
    await expect(words).toBeVisible();
    await line.press("Enter");
    await expect(line).toHaveAttribute("aria-expanded", "false");
    expect((await sized(sample(part, "Touch").getByRole("button")))[1]).toBe(48);
  });
});

test.describe("Notice", () => {
  test("56 high with its button; said to screen readers, a refusal at once; small it has no ground", async ({ page }) => {
    const part = await openPart(page, "Notice");
    const notice = sample(part, "On a page, with its button").getByRole("status");
    expect((await sized(notice))[1]).toBeGreaterThanOrEqual(56);
    await expect(notice.getByRole("button")).toHaveText("Перенести до облікового запису");
    await expect(sample(part, "While it works").getByRole("button")).toHaveAttribute("aria-busy", "true");
    await expect(sample(part, "It didn’t work: try again").getByRole("alert")).toBeVisible();
    expect(await colourOf(sample(part, "In a panel or a dialog").getByRole("status"), "backgroundColor")).toBe("rgba(0, 0, 0, 0)");
  });
});

test.describe("Meter", () => {
  const bar = (part: Locator, name: string) => sample(part, name).getByRole("meter");

  test("4, 6 and 12 high; its value and its words are said", async ({ page }) => {
    const part = await openPart(page, "Meter");
    for (const [name, high] of [["Thin, in a row", 4], ["Stock", 6], ["A project’s own bar, 12 px", 12]] as const) expect((await sized(bar(part, name)))[1]).toBe(high);
    await expect(bar(part, "Stock")).toHaveAttribute("aria-valuenow", "62");
    await expect(bar(part, "Stock")).toHaveAccessibleName("Скільки є");
    await expect(bar(part, "A project’s own bar, 12 px")).toHaveAttribute("aria-valuetext", "Готово 3 з 8; В дорозі: 1; Бракує: 4");
    await expect(bar(part, "Checked: some of it isn’t fine")).toHaveAttribute("aria-valuenow", "27");
    await expect(sample(part, "Storage, over 75 %").locator("[data-level]")).toHaveAttribute("data-level", "high");
    await expect(sample(part, "Storage, full").locator("[data-level]")).toHaveAttribute("data-level", "full");
  });

  test("each part says what it means when pointed at, all of them with the keyboard", async ({ page }) => {
    const part = await openPart(page, "Meter");
    const box = (await bar(part, "A project’s own bar, 12 px").boundingBox())!, tip = page.getByTestId("tooltip");
    await page.mouse.move(box.x + box.width * 0.9, box.y + 6);
    await expect(tip).toHaveText("Бракує: 4");
    await page.mouse.move(box.x + box.width * 0.1, box.y + 6);
    await expect(tip).toHaveText("Готово 3 з 8");
    await page.mouse.move(0, 0);
    await page.keyboard.press("Tab");
    await expect(bar(part, "A project’s own bar, 12 px")).toBeFocused();
    await expect(tip).toHaveText("Готово 3 з 8; В дорозі: 1; Бракує: 4");
  });
});

test.describe("StockMeter", () => {
  test("the whole bar is the need: no need, no bar; its words where nothing can be pointed at", async ({ page }) => {
    const part = await openPart(page, "StockMeter");
    await expect(part.getByTestId("stock-some").getByRole("meter")).toHaveAttribute("aria-valuemax", "60");
    await expect(sample(part, "No project needs it: no bar").getByRole("meter")).toHaveCount(0);
    await expect(sample(part, "With its words")).toContainText("Треба 12 м");
    expect((await sized(sample(part, "In a row on touch").getByRole("meter")))[0]).toBe(56);
  });
});

test.describe("MatchMeter", () => {
  test("18 by 18 whatever it says, in words for screen readers and as a hint", async ({ page }) => {
    const part = await openPart(page, "MatchMeter");
    for (const name of ["By the chart", "Very close", "Close", "Rough"]) expect(await sized(sample(part, name).getByRole("img"))).toEqual([18, 18]);
    const close = sample(part, "Close").getByRole("img", { name: "Близький" });
    await close.hover();
    await expect(page.getByTestId("tooltip")).toHaveText("Близький");
  });
});

test.describe("SourceChip", () => {
  test("30 high, 48 on touch; its menu changes where it is from", async ({ page }) => {
    const part = await openPart(page, "SourceChip");
    const chip = shown(part, "Laptop", "Normal").getByRole("button");
    expect((await sized(chip))[1]).toBe(30);
    expect((await sized(shown(part, "Touch", "Normal").getByRole("button")))[1]).toBe(48);
    await expect(shown(part, "Laptop", "Disabled").getByRole("button")).toBeDisabled();
    await chip.click();
    await expect(page.getByRole("menuitemradio", { name: "зі скрині" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("menuitemradio", { name: "купити" }).click();
    await expect(chip).toHaveText("купити");
  });
});

test.describe("Tree", () => {
  test("↑ ↓ Home End move over the rows that can be pressed; Enter chooses, its series slide open", async ({ page }) => {
    const tree = (await openPart(page, "Tree")).getByTestId("live-tree");
    const row = (name: string) => tree.getByRole("button", { name: new RegExp(`^${name}`) });
    expect((await sized(row("Anchor")))[1]).toBe(32);
    await expect(row("DMC")).toHaveAttribute("aria-current", "true");
    await row("Madeira").focus();
    await page.keyboard.press("ArrowDown"); // Avrora is off
    await expect(row("Моя пряжа")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(row("Усі бренди")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(row("Mouliné")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(row("Mouliné")).toHaveAttribute("aria-current", "true");
    await expect(row("DMC")).toHaveAttribute("aria-expanded", "true");
    await row("Anchor").click();
    await expect(row("DMC")).toHaveAttribute("aria-expanded", "false");
  });

  test("from a brand to its series and back nothing moves: neither the rows, nor the numbers, also where the chosen one has a ⋯", async ({ page }) => {
    await openParts(page, { part: "Tree", bare: "1", play: "1" });
    for (const tree of [page.getByTestId("live-tree"), page.getByTestId("play-Tree").locator("nav")]) {
      const row = (name: string) => tree.getByRole("button", { name: new RegExp(`^${name}`) });
      /** Each row's top, where its word begins and where its number ends, from the tree's corner. */
      const places = () => tree.evaluate((nav) => {
        const o = nav.getBoundingClientRect();
        return [...nav.querySelectorAll("button[data-tree-row]")].filter((b) => !b.closest("[inert]")).map((b) => {
          const word = b.querySelector("span")!.getBoundingClientRect(), n = b.querySelector("small")!.getBoundingClientRect();
          return [b.textContent, ...[word.top - o.top, word.left - o.left, n.top - o.top, n.right - o.left].map(Math.round)];
        });
      });
      await expect(row("DMC")).toHaveAttribute("aria-current", "true");
      const before = await places();
      for (const name of ["Étoile", "Mouliné", "DMC"]) {
        await row(name).click();
        await expect(row(name)).toHaveAttribute("aria-current", "true");
        expect(await places(), name).toEqual(before);
        await settled(tree);
        expect(await places(), name).toEqual(before);
      }
    }
  });

  test("the ⋯ is on the chosen row only", async ({ page }) => {
    const tree = (await openPart(page, "Tree")).getByTestId("live-tree"), more = tree.getByRole("button", { name: "Ще для «Моя пряжа»" });
    await expect(more).toHaveCount(0);
    await tree.getByRole("button", { name: /^Моя пряжа/ }).click();
    await more.click();
    await expect(page.getByRole("menuitem", { name: "Видалити" })).toBeVisible();
  });
});

test.describe("InlineText", () => {
  test("a click edits it where it stands: Enter keeps, Esc puts it back, nothing around it moves", async ({ page }) => {
    const part = await openPart(page, "InlineText");
    const text = part.getByTestId("live-name"), field = part.getByTestId("live-name-input"), next = sample(part, "Nothing yet");
    const at = async () => (await next.boundingBox())!.y, before = await at();
    await text.click();
    await expect(field).toBeFocused();
    expect(await at()).toBe(before);
    await field.fill("Горобці");
    await field.press("Escape");
    await expect(text).toContainText("Лелеки над озером");
    await text.click();
    await field.fill("Горобці");
    await field.press("Enter");
    await expect(text).toContainText("Горобці");
    await expect(sample(part, "Only to read").getByRole("button")).toHaveCount(0);
  });

  test("a manufacturer is picked from the list, or added", async ({ page }) => {
    const part = await openPart(page, "InlineText");
    await part.getByTestId("live-maker").click();
    await part.getByTestId("live-maker-input").fill("dim");
    await page.getByRole("option", { name: "Dimensions" }).click();
    await expect(part.getByTestId("live-maker")).toContainText("Dimensions");
  });
});

test.describe("InlineName", () => {
  test("a button, then the field in its place: Enter keeps the name, Esc and nothing typed give it up", async ({ page }) => {
    const part = await openPart(page, "InlineName");
    const button = part.getByTestId("live-set"), field = part.getByRole("textbox", { name: "Назва набору" });
    await button.click();
    await expect(field).toBeFocused();
    await field.fill("Для ялинки");
    await field.press("Escape");
    await expect(part.getByTestId("live-kept")).toHaveText("—");
    await button.click();
    await field.press("Enter");
    await expect(part.getByTestId("live-kept")).toHaveText("—");
    await button.click();
    await field.fill("Для ялинки");
    await field.press("Enter");
    await expect(part.getByTestId("live-kept")).toHaveText("Для ялинки");
    await expect(button).toBeVisible();
  });
});

test.describe("BrandField", () => {
  test("typing leaves what fits and offers the new one; arrows, Enter; Esc closes only the list", async ({ page }) => {
    const part = await openPart(page, "BrandField");
    const field = part.getByTestId("live-brand"), options = page.locator("[data-pick-list] [role=option]").filter({ visible: true });
    const mine = page.getByRole("listbox", { name: "Бренд" }).last().getByRole("option");
    await field.click();
    await expect(field).toHaveAttribute("aria-expanded", "true");
    await field.fill("an");
    await expect(mine).toHaveText(["Anchor", "Додати бренд «an»"]);
    expect(await options.count()).toBeGreaterThan(2);
    await field.press("Escape");
    await expect(field).toHaveAttribute("aria-expanded", "false");
    await expect(field).toHaveValue("an");
    await field.press("ArrowDown");
    await field.press("ArrowDown");
    await field.press("Enter");
    await expect(field).not.toHaveValue("an");
  });
});

test.describe("PickList", () => {
  test("the rows' buttons can be there without the pointer", async ({ page }) => {
    const part = await openPart(page, "PickList");
    for (const name of ["Прибрати Anchor", "Прибрати Madeira"]) await expect(part.getByRole("button", { name }).locator("..")).toHaveCSS("opacity", "1");
  });
  test("a search of its own, ↓ into the rows, Enter picks; nothing found is said", async ({ page }) => {
    const part = await openPart(page, "PickList");
    const list = part.getByTestId("live-pick"), search = part.getByTestId("live-pick-search");
    expect((await sized(list.getByRole("option").first()))[1]).toBeGreaterThanOrEqual(34);
    await expect(list.getByRole("option", { name: /310/ })).toHaveAttribute("aria-selected", "true");
    await search.fill("r");
    await search.press("ArrowDown");
    await expect(list.getByRole("option").first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(list.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
    await search.fill("9999");
    await expect(sample(part, "Open, one chosen")).toContainText("Нічого не знайдено");
  });

  test("in a dialog 48 high, two lines 52, in a sheet 56 and 64; the closeness and the amount stand in columns", async ({ page }) => {
    const part = await openPart(page, "PickList");
    const row = (name: string) => sample(part, name).getByRole("option");
    expect((await sized(row("Inside a dialog: how close, how much").first()))[1]).toBe(48);
    expect((await sized(row("Inside a dialog: fabrics").first()))[1]).toBeGreaterThanOrEqual(52);
    expect((await sized(row("In a sheet: how close, how much").first()))[1]).toBeGreaterThanOrEqual(64);
    const meters = await row("Inside a dialog: how close, how much").getByRole("img").evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().x))).size);
    expect(meters).toBe(1);
    // the key form's: 48 high too, the names start in one line whatever the code
    expect((await sized(row("In the key form: codes in a column").first()))[1]).toBe(48);
    const names = await row("In the key form: codes in a column").locator("b + span").evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().x))).size);
    expect(names).toBe(1);
  });
});

test.describe("BottomNav", () => {
  test("four links, the current one said; a plain press asks the page, one for a new tab is the browser's", async ({ page, context }) => {
    const part = await openPart(page, "BottomNav");
    const nav = part.getByTestId("live-nav"), at = (name: string) => nav.getByRole("link", { name });
    await expect(nav).toHaveAccessibleName("Розділи");
    await expect(nav.getByRole("link")).toHaveText(["Проєкти", "Запаси", "Статистика", "Я"]);
    expect((await sized(nav))[1]).toBe(64);
    await expect(at("Проєкти")).toHaveAttribute("aria-current", "page");
    const address = page.url();
    await at("Статистика").click();
    await expect(at("Статистика")).toHaveAttribute("aria-current", "page");
    await expect(at("Проєкти")).not.toHaveAttribute("aria-current");
    expect(page.url()).toBe(address);
    const [tab] = await Promise.all([context.waitForEvent("page"), at("Запаси").click({ modifiers: ["ControlOrMeta"] })]);
    await tab.close();
    await expect(at("Статистика")).toHaveAttribute("aria-current", "page");
  });

  test("on a phone the name is under its sign, on a tablet beside it, all of them within 600", async ({ page }) => {
    const part = await openPart(page, "BottomNav");
    const way = (state: string) => part.locator(`[data-state="${state}"] a`).nth(1).evaluate((a) => {
      const [sign, word] = [a.children[0]!.getBoundingClientRect(), a.children[1]!.getBoundingClientRect()];
      return word.top >= sign.bottom ? "under" : word.left >= sign.right ? "beside" : "over";
    });
    expect([await way("Phone"), await way("Tablet")]).toEqual(["under", "beside"]);
    const wide = await part.locator('[data-state="Tablet"] nav').evaluate((n) => n.lastElementChild!.getBoundingClientRect().right - n.firstElementChild!.getBoundingClientRect().left);
    expect(wide).toBeLessThanOrEqual(680);
  });
});

test.describe("TopBar", () => {
  test("56 high; the page's name is its heading; only a long one above another is cut", async ({ page }) => {
    const part = await openPart(page, "TopBar");
    for (const id of ["top-main", "top-plain", "top-views", "top-pushed", "top-long"]) expect((await sized(part.getByTestId(id)))[1], id).toBe(56);
    await expect(part.getByTestId("top-main").getByRole("heading", { level: 1 })).toHaveText("Проєкти");
    const cut = (id: string) => part.getByTestId(id).locator("h1").evaluate((h) => h.scrollWidth > h.clientWidth);
    expect([await cut("top-main"), await cut("top-pushed"), await cut("top-long")]).toEqual([false, false, true]);
    await expect(part.getByTestId("top-long").getByRole("button")).toHaveCount(2);
  });

  test("the name that changes the view: it opens them, the current one marked, and then says which it is", async ({ page }) => {
    const part = await openPart(page, "TopBar");
    const bar = part.getByTestId("top-views"), name = bar.locator("h1 button");
    await expect(name).toHaveAccessibleName("Запаси: Що показати");
    await name.click();
    await expect(page.getByRole("menuitemradio", { checked: true })).toHaveText("Запаси");
    await page.getByRole("menuitemradio", { name: "Галерея" }).click();
    await expect(bar.locator("h1")).toHaveText("Галерея");
    await expect(name).toBeFocused();
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("the views are a sheet", async ({ page }) => {
      const part = await openPart(page, "TopBar");
      await part.getByTestId("top-views").locator("h1 button").tap();
      await expect(page.getByRole("dialog", { name: "Що показати" })).toBeVisible();
    });

    test("read down, both bars go out of the way; a little up they are back; nothing moves in the page", async ({ page }) => {
      const part = await openPart(page, "TopBar");
      const [top, bottom, scroller] = [part.getByTestId("live-top"), part.getByTestId("live-bottom"), part.getByTestId("live-scroller")];
      const to = (y: number) => scroller.evaluate((el, y) => el.scrollTo(0, y), y);
      const height = await scroller.evaluate((el) => el.scrollHeight);
      await to(200);
      await expect(top).toBeHidden();
      await expect(bottom).toBeHidden();
      await to(188);
      await expect(top).toBeVisible();
      await expect(bottom).toBeVisible();
      expect(await scroller.evaluate((el) => el.scrollHeight)).toBe(height);
    });

    test("pulled down at the top it syncs, once; a little, or not at the top, it doesn't", async ({ page }) => {
      const part = await openPart(page, "TopBar");
      const pull = part.getByTestId("live-pull"), times = part.getByTestId("live-pulled"), hand = await finger(page), ring = pull.getByLabel("Синхронізація…");
      await part.getByTestId("live-page").scrollIntoViewIfNeeded();
      const box = (await part.getByTestId("live-page").boundingBox())!;
      const down = async (by: number) => {
        await hand.down(box.x + 200, box.y + 120);
        await hand.by(0, by);
        await hand.up();
      };
      await down(50);
      await expect(pull).not.toHaveAttribute("data-pulled");
      await expect(times).toHaveText("0");
      await down(160);
      await expect(ring).toBeVisible();
      await expect(times).toHaveText("1");
      await expect(pull).not.toHaveAttribute("data-pulled");
      await expect(ring).toHaveCount(0);
      await part.getByTestId("live-scroller").evaluate((el) => el.scrollTo(0, 300));
      await down(160);
      await page.waitForTimeout(300);
      await expect(times).toHaveText("1");
    });
  });
});

test.describe("a finger", () => {
  test.use(TOUCH);
  const row = (part: Locator, n: 1 | 2) => part.getByTestId(`swipe-${n}`);
  const under = (r: Locator, act: string) => r.locator(`[data-act="${act}"]`);

  test("a row pulled left has its actions under it, one row at a time; a tap elsewhere shuts it", async ({ page }) => {
    const part = await openPart(page, "MoreMenu"), hand = await finger(page), said = part.getByTestId("more-said");
    await row(part, 1).scrollIntoViewIfNeeded();
    await expect(under(row(part, 1), "pause")).toBeHidden();
    await hand.pull(row(part, 1), -180, 0);
    await expect(row(part, 1).locator("[data-act]:visible")).toHaveText(["Пауза", "Завершити", "Ще"]);
    // a finished one can't be paused: only what its ⋯ has
    await hand.pull(row(part, 2), -120, 0);
    await expect(row(part, 2).locator("[data-act]:visible")).toHaveText(["Ще"]);
    await expect(row(part, 1)).not.toHaveAttribute("data-side");
    // a tap on the open row only shuts it
    await row(part, 2).getByRole("link").tap();
    await expect(row(part, 2)).not.toHaveAttribute("data-side");
    await expect(said).toHaveText("");
    await hand.pull(row(part, 1), -180, 0);
    await under(row(part, 1), "pause").tap();
    await expect(said).toHaveText("На паузу");
    await expect(row(part, 1)).not.toHaveAttribute("data-side");
    await row(part, 1).getByRole("link").tap();
    await expect(said).toHaveText("відкрито");
  });

  test("pulled right: a little shows its action, all the way does it; each is in the ⋯ too", async ({ page }) => {
    const part = await openPart(page, "MoreMenu"), hand = await finger(page), said = part.getByTestId("more-said");
    await row(part, 1).scrollIntoViewIfNeeded();
    await hand.pull(row(part, 1), 20, 0);
    await expect(row(part, 1)).not.toHaveAttribute("data-side");
    await hand.pull(row(part, 1), 85, 0);
    await expect(under(row(part, 1), "focus")).toBeVisible();
    await expect(said).toHaveText("");
    await hand.pull(row(part, 1), -80, 0);
    await expect(row(part, 1)).not.toHaveAttribute("data-side");
    await hand.pull(row(part, 1), 220, 0);
    await expect(said).toHaveText("Додати у фокус");
    await expect(row(part, 1)).not.toHaveAttribute("data-side");
    await part.getByTestId("swipe-1-more").tap();
    for (const name of ["Додати у фокус", "На паузу", "Завершити"]) await expect(page.getByRole("menuitem", { name })).toBeVisible();
  });

  test("held, a row opens its menu, not its link; the page still scrolls under a finger on it", async ({ page }) => {
    const part = await openPart(page, "MoreMenu"), hand = await finger(page);
    await row(part, 1).scrollIntoViewIfNeeded();
    await hand.hold(row(part, 1).getByRole("link"));
    const sheet = page.getByRole("dialog", { name: "Лелеки над озером" });
    await expect(sheet).toBeVisible();
    await expect(part.getByTestId("more-said")).toHaveText("");
    await sheet.getByRole("menuitem", { name: "На паузу" }).tap();
    await expect(part.getByTestId("more-said")).toHaveText("На паузу");
    await page.evaluate(() => {
      document.body.style.paddingBottom = "1500px";
      window.scrollTo(0, 0);
    });
    await hand.pull(row(part, 1), 0, -200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(80);
    await expect(sheet).toHaveCount(0);
  });

  test("the next tab is a swipe away; the tabs do the same, and the page is as high as the one shown", async ({ page }) => {
    const part = await openPart(page, "Tabs"), hand = await finger(page), panes = part.getByTestId("live-panes");
    await panes.scrollIntoViewIfNeeded();
    const pane = (name: string) => panes.getByRole("tabpanel", { name }), tab = (name: string) => panes.getByRole("tab", { name });
    const tall = (await sized(panes))[1]!;
    await expect(pane("Матеріали")).toBeVisible();
    await hand.pull(pane("Матеріали"), -260, 0);
    await expect(tab("Щоденник")).toHaveAttribute("aria-selected", "true");
    await expect(pane("Щоденник")).toContainText("Щоденник 3");
    await expect.poll(async () => tall - (await sized(panes))[1]!).toBe(96);
    await tab("Матеріали").tap();
    await expect.poll(() => pane("Матеріали").evaluate((p) => Math.round(p.getBoundingClientRect().left - p.parentElement!.getBoundingClientRect().left))).toBe(0);
    await expect.poll(async () => (await sized(panes))[1]).toBe(tall);
    await expect(tab("Матеріали")).toHaveAttribute("aria-selected", "true");
  });

  test("a sheet pulled down by its top closes; a little, it goes back; what is in it doesn't pull it", async ({ page }) => {
    const part = await openPart(page, "Sheet"), hand = await finger(page), sheet = page.getByTestId("live-sheet");
    const open = part.getByRole("button", { name: "Відкрити" });
    await open.tap();
    const top = async () => Math.round((await sheet.boundingBox())!.y);
    await expect.poll(async () => { const b = (await sheet.boundingBox())!; return Math.round(b.y + b.height); }).toBe(915);
    const at = await top(), head = sheet.locator("header");
    await hand.pull(head, 0, 40);
    await expect.poll(top).toBe(at);
    await hand.pull(sheet.getByText("Назва"), 0, 160);
    await expect.poll(top).toBe(at);
    await hand.pull(head, 0, 200);
    await expect(sheet).toHaveCount(0);
    expect(await page.evaluate(() => (history.state as { overlay?: number } | null)?.overlay ?? null)).toBeNull();
    await expect(open).toBeFocused();
  });

  test("+ held goes on by itself; a tap is one step; at the least − stops", async ({ page }) => {
    const part = await openPart(page, "Stepper"), hand = await finger(page);
    const one = shown(part, "Touch", "Normal"), value = async () => Number((await one.getByRole("textbox").inputValue()).replace(",", "."));
    const less = one.getByRole("button", { name: "Менше" }), more = one.getByRole("button", { name: "Більше" });
    await more.tap();
    await expect.poll(value).toBe(2.5);
    await hand.hold(more, 1000);
    const held = await value();
    expect(held).toBeGreaterThanOrEqual(4);
    await page.waitForTimeout(300);
    expect(await value()).toBe(held); // let go, it is over, and its click adds nothing
    await hand.hold(less, 2600);
    expect(await value()).toBe(0);
    await expect(less).toBeDisabled();
  });
});


test.describe("StatusSelect", () => {
  test("34 high; opens every status with the current one marked; the arrows and Enter choose", async ({ page }) => {
    const part = await openPart(page, "StatusSelect"), field = part.getByTestId("live-active");
    expect((await sized(field))[1]).toBe(34);
    await expect(field).toHaveAccessibleName("Статус: Вишиваю");
    await field.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu.getByRole("menuitemradio")).toHaveCount(7);
    await expect(menu.getByTestId("status-active")).toHaveAttribute("aria-checked", "true");
    await expect(menu.getByTestId("status-active")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(menu).toHaveCount(0);
    await expect(field).toHaveAccessibleName("Статус: На паузі");
    await expect(field).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(field).toHaveAccessibleName("Статус: На паузі");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("48 high, and a sheet with its name", async ({ page }) => {
      const part = await openPart(page, "StatusSelect"), field = part.getByTestId("live-wish");
      expect((await sized(field))[1]).toBe(48);
      await field.tap();
      await expect(page.getByRole("dialog").getByRole("heading", { name: "Статус" })).toBeVisible();
      await page.getByTestId("status-done").tap();
      await expect(field).toHaveAccessibleName("Статус: Завершено");
    });
  });
});

test.describe("Zoom", () => {
  test("− and + by steps, off at the ends; the last one goes back to the whole; the editor's hints have the keys", async ({ page }) => {
    const part = await openPart(page, "Zoom"), percent = part.getByTestId("live-zoom"), group = part.getByRole("group", { name: "Масштаб" }).filter({ has: page.getByTestId("live-zoom") });
    const less = group.getByRole("button", { name: "Зменшити" }), more = group.getByRole("button", { name: "Збільшити" });
    await less.click();
    await expect(percent).toHaveText("25%");
    await expect(less).toBeDisabled();
    for (let i = 0; i < 4; i++) await more.click();
    await expect(percent).toHaveText("400%");
    await expect(more).toBeDisabled();
    await group.getByRole("button").last().click();
    await expect(percent).toHaveText("100%");
    await expect(part.getByRole("button", { name: /\(0\)$/ })).toHaveCount(1);
  });
});

test.describe("Facts", () => {
  test("each name has its value for a screen reader; a name is changed where it stands", async ({ page }) => {
    const part = await openPart(page, "Facts");
    await expect(part.getByRole("term").filter({ hasText: "Почато" })).toBeVisible();
    await expect(part.getByRole("definition").filter({ hasText: "22 жовтня 2026" })).toBeVisible();
    await expect(part.getByRole("button", { name: /184/ })).toHaveCount(2);
  });
});

test.describe("LinkRow", () => {
  test("the whole row is a link or a button, said with what is there now", async ({ page }) => {
    const part = await openPart(page, "LinkRow");
    await expect(part.getByTestId("link-help")).toHaveAttribute("href", "/uk/help");
    await expect(part.getByTestId("link-sync")).toHaveAccessibleName(/Синхронізація.*Синхронізовано, 14:20/);
    const rows = await part.getByTestId("link-sync").evaluate((b) => [b.tagName, Math.round(b.getBoundingClientRect().height)]);
    expect(rows[0]).toBe("BUTTON");
    expect(rows[1]).toBeGreaterThanOrEqual(48);
  });
});

test.describe("Group", () => {
  test("its name folds the rows, by the mouse and the keys; closed, it says what is missing and its tools are gone", async ({ page }) => {
    const part = await openPart(page, "Group"), floss = part.getByTestId("live-floss"), name = floss.getByRole("button", { name: /Муліне/ });
    await expect(name).toHaveAttribute("aria-expanded", "true");
    await expect(floss.getByRole("button", { name: "Змінити кольори…" })).toBeVisible();
    await name.focus();
    await page.keyboard.press("Enter");
    await expect(name).toHaveAttribute("aria-expanded", "false");
    await expect(name).toContainText("бракує 2");
    await expect(floss.getByRole("button", { name: "Змінити кольори…" })).toHaveCount(0);
    await expect(floss.getByText("Зимова сова")).not.toBeInViewport({ ratio: 0.5 });
    await name.click();
    await expect(floss.getByText("Зимова сова")).toBeVisible();
    await expect(floss.getByRole("heading", { level: 2 })).toContainText("Муліне");
  });
});

test.describe("Graph", () => {
  test("what is pointed at says its number, the rest goes pale; the same numbers are in a table", async ({ page }) => {
    const part = await openPart(page, "Graph"), weeks = part.getByTestId("live-weeks"), box = (await weeks.locator("svg").boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.62, box.y + box.height * 0.6);
    await expect(weeks.getByText("3100")).toBeVisible();
    await expect.poll(() => weeks.locator("svg path").first().evaluate((p) => getComputedStyle(p).opacity)).toBe("0.45");
    await page.mouse.move(5, 5);
    await expect.poll(() => weeks.locator("svg path").first().evaluate((p) => getComputedStyle(p).opacity)).toBe("1");
    const table = weeks.getByRole("table", { name: "Хрестиків за тиждень" });
    await expect(table.getByRole("row")).toHaveCount(7);
    await expect(table.getByRole("row", { name: /7 груд\..*3.100/ })).toHaveCount(1);
    await expect(part.getByTestId("live-days").getByText("увесь дизайн, 4 100", { exact: false }).first()).toBeVisible();
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a tap says the number, the same tap puts it away", async ({ page }) => {
      const part = await openPart(page, "Graph"), weeks = part.getByTestId("live-weeks"), svg = weeks.locator("svg");
      const at = { x: 200, y: 120 }, said = weeks.locator("b");
      await svg.tap({ position: at });
      await expect(said).toBeVisible();
      await svg.tap({ position: at });
      await expect(said).toHaveCount(0);
    });
  });
});

test("Figures: a number of seven digits stays on its tint in a side panel", async ({ page }) => {
  const first = (await openPart(page, "Figures")).getByTestId("long-number").getByRole("listitem").first();
  const [tint, number] = await Promise.all([first.boundingBox(), first.locator("b").evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; })]);
  expect(number).toBeLessThanOrEqual(tint!.x + tint!.width - 8);
});

test.describe("PeriodGraph", () => {
  const bar = (live: Locator, key: string) => live.locator(`[data-bar="${key}"]`);
  const opacity = (l: Locator) => l.evaluate((el) => getComputedStyle(el).opacity);

  test("a project pointed at in its tile stands on the line in every bar, the whole pale behind it; its numbers; back when the mouse leaves", async ({ page }) => {
    const part = await openPart(page, "PeriodGraph"), live = part.getByTestId("live-period"), day = bar(live, "d7");
    const part_ = day.locator('[data-series="tit"]'), line = (await day.boundingBox())!, foot = async () => { const b = (await part_.boundingBox())!; return Math.round(line.y + line.height - b.y - b.height) + 0; };
    await expect(day).toContainText("260");
    expect(await foot()).toBeGreaterThan(50);
    await live.getByTestId("tile-tit").hover();
    await expect(day).toContainText("100");
    await expect.poll(foot).toBe(0);
    await expect.poll(() => opacity(day.locator('[data-series="hut"]'))).toBe("0");
    await expect.poll(() => opacity(day.locator("i").first())).toBe("1");
    await expect(live.getByTestId("tile-tit")).toHaveAttribute("data-pointed", "ring");
    await expect(live.getByTestId("tile-fox")).toHaveAttribute("data-pointed", "pale");
    // from one to another: nothing goes back between them
    await live.getByTestId("tile-fox").hover();
    await expect(live.getByTestId("tile-fox")).toHaveAttribute("data-pointed", "ring");
    await page.mouse.move(2, 2);
    await expect(day).toContainText("260");
    await expect.poll(foot).toBeGreaterThan(50);
    await expect(live.getByTestId("tile-tit")).not.toHaveAttribute("data-pointed");
  });

  test("a bar pointed at says what was stitched beside it, the others go pale, its projects stay", async ({ page }) => {
    const part = await openPart(page, "PeriodGraph"), live = part.getByTestId("live-period"), said = live.getByTestId("period-graph-bubble");
    await bar(live, "d16").hover();
    await expect(said).toContainText("16 листопада, пн: 160");
    await expect(said.locator("div")).toHaveText(["Зимова хатинка: 60", "Волове очко: 60", "Лисиця: 40"]);
    await expect.poll(() => opacity(bar(live, "d7").locator('[data-series="tit"]'))).toBe("0.35");
    await expect(live.getByTestId("tile-owl")).toHaveAttribute("data-pointed", "pale");
    await expect(live.getByTestId("tile-fox")).not.toHaveAttribute("data-pointed");
    // the first half says it at the right of the bar, the second at the left; never over it
    const at = async (key: string) => { await bar(live, key).hover(); await expect(said).toBeVisible(); return [(await said.boundingBox())!, (await bar(live, key).boundingBox())!] as const; };
    const [s4, b4] = await at("d4"), [s28, b28] = await at("d28");
    expect(s4.x).toBeGreaterThan(b4.x + b4.width / 2);
    expect(s28.x + s28.width).toBeLessThan(b28.x + b28.width / 2);
    // a day without anything
    await bar(live, "d12").hover();
    await expect(said).toHaveCount(0);
  });

  test("by keyboard: one stop, the arrows go from bar to bar, a tile is the next; the same is said", async ({ page }) => {
    const part = await openPart(page, "PeriodGraph"), live = part.getByTestId("live-period"), said = live.getByTestId("period-graph-bubble");
    await bar(live, "d3").focus();
    await page.keyboard.press("ArrowRight");
    await expect(bar(live, "d4")).toBeFocused();
    await expect(said).toContainText("4 листопада, ср: 80");
    await page.keyboard.press("End");
    await expect(said).toContainText("29 листопада");
    await page.keyboard.press("Tab");
    await expect(live.getByTestId("tile-hut").getByRole("link")).toBeFocused();
    await expect(live.getByTestId("tile-hut")).toHaveAttribute("data-pointed", "ring");
    await expect(bar(live, "d3")).toHaveAttribute("data-in", "true");
    await page.keyboard.press("Shift+Tab");
    await expect(bar(live, "d29")).toBeFocused();
  });

  test("a table has the same numbers; weekends have a band; the finished one its sign", async ({ page }) => {
    const part = await openPart(page, "PeriodGraph"), live = part.getByTestId("live-period"), table = live.getByRole("table", { name: "Хрестиків за день" });
    await expect(table.getByRole("row")).toHaveCount(31);
    const row = (day: string) => table.getByRole("row").filter({ has: page.getByRole("rowheader", { name: day, exact: true }) }).getByRole("cell");
    await expect(row("7 листопада, сб")).toHaveText(["160", "100", "0", "0", "0", "260", "—"]);
    await expect(row("28 листопада, сб")).toHaveText(["60", "0", "0", "0", "0", "60", "Зимова хатинка"]);
    await expect(bar(live, "d28").locator("svg")).toHaveCount(1);
    await expect(bar(live, "d6")).not.toContainText("пт");
    await expect(bar(live, "d7")).toContainText("сб");
  });

  test("however many years, nothing scrolls sideways; in a narrow place fewer days are named", async ({ page }) => {
    const part = await openPart(page, "PeriodGraph");
    for (const name of ["All time, twelve years", "Narrower, fewer days named", "Narrow, the numbers only of what is pointed at"])
      // the last bar's name may go a little past it, into the card's padding (20)
      expect(await part.locator(`[data-state="${name}"] > div`).evaluate((el) => el.scrollWidth - el.clientWidth), name).toBeLessThan(20);
    await expect(part.locator('[data-state="Narrower, fewer days named"] [data-label]')).toHaveText(["1нд", "7сб", "14сб", "21сб", "28сб"].map((x) => new RegExp(x)));
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a tap says what was stitched and doesn't lead away, the same tap puts it away", async ({ page }) => {
      const part = await openPart(page, "PeriodGraph"), live = part.getByTestId("live-period"), said = live.getByTestId("period-graph-bubble"), url = page.url();
      await bar(live, "d16").tap();
      await expect(said).toContainText("160");
      await bar(live, "d16").tap();
      await expect(said).toHaveCount(0);
      expect(page.url()).toBe(url);
    });
  });
});

test.describe("SyncBadge and SyncPanel", () => {
  test("a sign 34 wide while all is well, still pressed while it syncs; a word when something needs a look", async ({ page }) => {
    const part = await openPart(page, "SyncBadge");
    const well = part.locator('[data-state="Synced"]').getByRole("button"), busy = part.locator('[data-state="Syncing"]').getByRole("button");
    expect(await sized(well)).toEqual([34, 34]);
    expect(await sized(busy)).toEqual([34, 34]);
    await expect(busy).toHaveAccessibleName("Синхронізація…");
    await busy.click();
    await expect(page.getByRole("dialog", { name: "Синхронізація" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(busy).toBeFocused();
    await expect(part.locator('[data-state="Offline"]').getByRole("button")).toHaveAccessibleName("Офлайн, очікує 3");
    await expect(part.locator('[data-state="Signed out"]').getByRole("button")).toBeDisabled();
  });

  test("each problem has its two answers as buttons, and its details to copy; offline, this device can't be reset", async ({ page }) => {
    const part = await openPart(page, "SyncPanel"), rows = part.getByTestId("sync-problems").getByRole("listitem");
    await expect(rows).toHaveCount(4);
    for (let i = 0; i < 4; i++) await expect(rows.nth(i).getByRole("button")).toHaveCount(3);
    await expect(rows.first().getByRole("button").first()).toHaveText("Лишити з цього, 14:20");
    await expect(rows.first().getByRole("button").nth(1)).toHaveText("Узяти з Android, 13:52");
    await expect(part.locator('[data-state="Offline, changes wait"]').getByTestId("sync-reset")).toBeDisabled();
    await expect(part.locator('[data-state="All is well"]').getByTestId("sync-reset")).toBeEnabled();
    await expect(part.locator('[data-state="All is well"]').getByTestId("other-devices")).toContainText("iPad, Safariсинхронізовано 3 дні тому, чекають 2");
  });
});

test.describe("DeviceRow", () => {
  test("56 high, its sign in a round of 40", async ({ page }) => {
    const row = (await openPart(page, "DeviceRow")).getByTestId("live-phone");
    expect((await sized(row))[1]).toBe(56);
    expect(await sized(row.locator("[aria-hidden]").first())).toEqual([40, 40]);
  });
});

test.describe("PageBar", () => {
  test("the role and its ⇅ are one button: the word presses too, and only the name leads home (redesign 4b, B5)", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const bar = (await openPart(page, "PageBar")).getByTestId("live-bar"), flip = bar.getByTestId("mode-switch"), url = page.url();
    const word = (await bar.getByTestId("mode-stitch").boundingBox())!, box = (await flip.boundingBox())!, name = (await bar.locator("header a").first().boundingBox())!;
    // the button holds the word and goes on from the name, "пташечка-вишивальниця"
    expect(word.x).toBeGreaterThanOrEqual(box.x);
    expect(word.x + word.width).toBeLessThan(box.x + box.width);
    expect(Math.abs(word.x - (name.x + name.width))).toBeLessThanOrEqual(1);
    await page.mouse.click(word.x + word.width / 2, word.y + word.height / 2);
    await expect(bar.getByRole("link", { name: "Дизайни" })).toBeVisible();
    expect(page.url()).toBe(url);
    // the other word, shorter, begins at the same place and is whole
    const other = await bar.getByTestId("mode-design").evaluate((e) => {
      const r = document.createRange();
      r.selectNodeContents(e);
      const at = r.getBoundingClientRect(), roll = e.closest("button")!.querySelector("span span")!.getBoundingClientRect();
      return [Math.round(at.left - roll.left), Math.round(at.right - roll.right)];
    });
    expect(other[0]).toBe(0);
    expect(other[1]).toBeLessThanOrEqual(0);
    // the name is hidden: the sign alone
    await page.setViewportSize({ width: 1000, height: 900 });
    await expect(bar.getByTestId("mode-design")).toBeHidden();
    expect(await sized(flip)).toEqual([34, 34]);
  });

  test("56 high, no line; the page is said; ⇅ rolls the role over and the pages change with it", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const bar = (await openPart(page, "PageBar")).getByTestId("live-bar"), header = bar.locator("header");
    expect((await sized(header))[1]).toBe(56);
    await expect(bar.getByRole("heading", { level: 1, name: "Проєкти" })).toHaveCount(1);
    await expect(bar.getByRole("link", { name: "Проєкти" })).toHaveAttribute("aria-current", "page");
    const flip = bar.getByTestId("mode-switch");
    await expect(flip).toHaveAccessibleName("Перемкнутися: дизайнерка");
    expect((await sized(flip))[1]).toBe(34);
    await flip.click();
    await expect(bar.getByRole("link", { name: "Дизайни" })).toBeVisible();
    await expect(flip).toHaveAccessibleName("Перемкнутися: вишивальниця");
    await expect(flip).toBeFocused();
  });
});

test.describe("ThemePick", () => {
  test("light and dark, and five colours; each keeps the other, by the mouse and the arrows; the page's own isn't touched here", async ({ page }) => {
    const pick = (await openPart(page, "ThemePick")).getByTestId("live-light");
    const shade = pick.getByRole("radiogroup", { name: "Світла чи темна" }), colour = pick.getByRole("radiogroup", { name: "Колір теми" });
    await expect(colour.getByRole("radio")).toHaveCount(5);
    await colour.getByRole("radio", { name: "3350, рожевий" }).click();
    await expect(pick).toHaveAttribute("data-look", "3350-light");
    await shade.getByRole("radio", { name: "Темна (310)" }).click();
    await expect(pick).toHaveAttribute("data-look", "3350-dark");
    await colour.getByRole("radio", { checked: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(pick).toHaveAttribute("data-look", "900-dark");
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("the rounds are 48", async ({ page }) => {
      const pick = (await openPart(page, "ThemePick")).getByTestId("live-light");
      expect(await sized(pick.locator("[data-colour-id] i").first())).toEqual([48, 48]);
    });
  });
});

test.describe("AppMenu", () => {
  test("☰ is 372 wide: help, language and theme in it, the links; Esc gives the button back", async ({ page }) => {
    const button = (await openPart(page, "AppMenu")).getByTestId("pages-menu").getByRole("button");
    await button.click();
    const menu = page.getByRole("menu").filter({ has: page.getByTestId("glory") });
    await expect.poll(async () => (await sized(menu))[0]).toBe(372); // it has grown in
    await expect(menu.getByRole("menuitem", { name: "Довідка" })).toBeVisible();
    await expect(menu.getByTestId("language").getByRole("radio", { name: "Українська" })).toHaveAttribute("aria-checked", "true");
    await expect(menu.getByRole("menuitem", { name: /Вихідний код.*AGPL-3\.0/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(button).toBeFocused();
  });

  test("the account's says who it is; the pages are in it only in the editor", async ({ page }) => {
    const part = await openPart(page, "AppMenu");
    await expect(part.locator('[data-state="The account"]')).toContainText("oksana@example.com");
    await expect(part.locator('[data-state="The account"] [role=menuitem]')).toHaveCount(2);
    expect(await part.locator('[data-state="The account in the editor: the pages are here"] [role=menuitem]').count()).toBeGreaterThan(4);
  });
});

test.describe("SidePanel", () => {
  test("276 for a list, 312 to 372 for a thing, 328 on the right; a line only between two plain parts", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "SidePanel");
    expect((await sized(part.getByTestId("live-slim")))[0]).toBe(276);
    expect((await sized(part.getByTestId("live-left")))[0]).toBe(372);
    expect((await sized(part.getByTestId("live-right")))[0]).toBe(328);
    await expect(part.getByRole("complementary", { name: "Проєкт" })).toHaveCount(1);
    const line = (panel: string, n: number) => part.getByTestId(panel).locator(":scope > div").nth(n).evaluate((e) => getComputedStyle(e, "::before").content !== "none");
    expect([await line("live-right", 0), await line("live-right", 1)]).toEqual([false, true]);
    expect([await line("live-left", 1), await line("live-left", 2), await line("live-left", 3)]).toEqual([false, false, false]);
    await page.setViewportSize({ width: 1200, height: 900 });
    expect((await sized(part.getByTestId("live-left")))[0]).toBe(312);
    // under 920 the one that stacks is as wide as its place and has no edge
    await page.setViewportSize({ width: 900, height: 900 });
    const stacked = part.getByTestId("live-left");
    expect(await stacked.evaluate((e) => [e.clientWidth === e.parentElement!.clientWidth, getComputedStyle(e).boxShadow])).toEqual([true, "none"]);
  });

  test("one grid in every panel: 12 on top, 20 between parts, 16 at the bottom; a chosen row ends 10 from the line", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "SidePanel");
    const room = (panel: string) => part.getByTestId(panel).locator(":scope > div").evaluateAll((all) => all.map((e) => [getComputedStyle(e).paddingTop, getComputedStyle(e).paddingBottom]));
    expect(await room("live-few")).toEqual([["12px", "20px"], ["20px", "16px"]]);
    expect(await room("live-right")).toEqual([["12px", "20px"], ["20px", "16px"]]);
    const fromLine = (at: Locator) => at.evaluate((e) => Math.round(e.closest("aside")!.getBoundingClientRect().right - e.getBoundingClientRect().right));
    expect(await fromLine(part.getByTestId("live-slim").locator("[aria-current=true]"))).toBe(10);
    const names = (await openPart(page, "GroupNav")).getByTestId("live-statuses");
    expect(await names.evaluate((e) => [getComputedStyle(e).paddingTop, getComputedStyle(e).paddingBottom])).toEqual(["12px", "16px"]);
  });
});

test.describe("ListHead", () => {
  test("its controls are 34 high and there while the list loads; nothing moves when it comes", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "ListHead"), head = (name: string) => part.locator(`[data-state="${name}"]`);
    const high = async (name: string) => (await sized(head(name).locator("[data-list-head]")))[1];
    expect(await high("Beside something else")).toBe(34);
    expect(await high("While the list loads")).toBe(await high("The list is the page"));
    const x = (name: string) => head(name).getByRole("button", { name: "Проєкт", exact: true }).evaluate((b) => Math.round(b.getBoundingClientRect().left - b.closest("[data-list-head]")!.getBoundingClientRect().left));
    expect(await x("While the list loads")).toBe(await x("The list is the page"));
    await expect(head("Beside something else").getByRole("heading", { level: 2, name: "Проєкти" })).toBeVisible();
    // Floss, beads, fabrics, stitches: the list is the page
    expect(await head("The list is the page").getByRole("heading", { level: 1, name: "DMC" }).evaluate((e) => getComputedStyle(e).fontSize)).toBe("34px");
  });

  test("two rows: the page's name, the views and the button, under them the search and the order; no wider window or narrower one folds them", async ({ page }) => {
    for (const width of [1500, 760]) {
      await page.setViewportSize({ width, height: 900 });
      const part = await openPart(page, "ListHead"), head = (name: string) => part.locator(`[data-state="${name}"]`).locator("[data-list-head]");
      await expect(head("Two rows, while the list loads").getByRole("searchbox")).toBeDisabled();
      const two = head("Two rows, on Projects and My designs"), box = async (at: Locator) => (await at.boundingBox())!;
      const name = await box(two.getByRole("heading", { level: 1 })), search = await box(two.getByRole("searchbox")), views = await box(two.getByTestId("live-view-list")), add = await box(two.getByRole("button", { name: "Проєкт", exact: true }));
      expect(search.y).toBeGreaterThan(name.y + name.height);
      expect(views.y + views.height).toBeLessThan(search.y);
      expect(add.y + add.height).toBeLessThan(search.y);
      const order = await box(two.getByRole("combobox"));
      expect(Math.round(order.x + order.width)).toBe(Math.round(add.x + add.width));
      expect((await sized(two))[1]).toBe((await sized(head("Two rows, while the list loads")))[1]);
    }
  });

  test("on touch the filters are one button of 48, which says what is chosen", async ({ page }) => {
    const part = await openPart(page, "ListHead");
    expect(await sized(part.getByTestId("live-filters"))).toEqual([48, 48]);
    await expect(part.getByTestId("live-filtered")).toHaveAccessibleName("Фільтри й вигляд: DMC");
  });
});

test.describe("ProjectLine", () => {
  test("what is missing comes first, dark and bold; cut, only the quiet part loses its end", async ({ page }) => {
    const part = await openPart(page, "ProjectLine"), line = part.getByTestId("line");
    await expect(line).toHaveText("бракує 4VDV, ≈ 1 день");
    const weight = (at: Locator) => at.evaluate((e) => getComputedStyle(e).fontWeight);
    expect(await weight(line.getByText("бракує 4"))).toBe("600");
    expect(await weight(line.getByText("VDV"))).toBe("400");
    const cut = part.getByTestId("line-cut");
    expect((await sized(cut))[1]).toBe(20);
    expect(await cut.getByText("бракує 124").evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
  });
});

test.describe("ListRow", () => {
  test("dragged, it stays in its place, pale, without its ground", async ({ page }) => {
    const row = (await openPart(page, "ListRow")).getByTestId("held");
    await row.hover();
    await expect(row.locator(":scope > div")).toHaveCSS("opacity", "0.42");
    await expect.poll(() => row.locator(":scope > div").evaluate((e) => getComputedStyle(e, "::before").opacity)).toBe("0");
  });

  const board = (part: Locator, name: string) => part.locator(`[data-state="${name}"]`);

  test("76 high; all of it is the link, ⋯ stays its own button; Tab goes name, ⋯", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "ListRow"), row = part.getByTestId("row"), name = row.getByRole("link", { name: "Відкрити «Лелеки над озером»" });
    expect((await sized(row))[1]).toBe(76);
    await name.focus();
    await page.keyboard.press("Tab");
    await expect(row.getByRole("button", { name: "Дії з «Лелеки над озером»" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Вище в черзі" })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(await row.evaluate((e) => { const b = e.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + 6)?.tagName; })).toBe("A");
    await expect(row.getByRole("meter", { name: "Вишито" })).toHaveAttribute("aria-valuenow", "95");
  });

  test("wide, its facts stand in columns, each in the same place in every row; an empty one keeps its place", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const rows = (await openPart(page, "ListRow")).getByTestId("wide").locator(":scope > div");
    const x = (n: number, text: string) => rows.nth(n).getByText(text, { exact: true }).last().evaluate((e) => Math.round(e.getBoundingClientRect().left));
    expect((await sized(rows.first()))[1]).toBe(88);
    expect(await x(0, "8 %")).toBe(await x(1, "0 %"));
    await expect(rows.first().getByText("≈ 24 дні").last()).toBeVisible();
    await expect(rows.nth(1).getByRole("meter")).toHaveCount(0);
  });

  test("a long name takes a second line, nothing sticks out", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const long = board(await openPart(page, "ListRow"), "Hover: the grip appears");
    expect(await long.evaluate((e) => [...e.querySelectorAll("*")].every((x) => x.getBoundingClientRect().right <= e.getBoundingClientRect().right + 1))).toBe(true);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("⋯ is 48 and always there", async ({ page }) => {
      const row = (await openPart(page, "ListRow")).getByTestId("touch-row").first();
      expect(await sized(row.getByRole("button"))).toEqual([48, 48]);
    });
  });
});

test.describe("Tile", () => {
  test("a square picture; one thing to press, named; chosen with Space", async ({ page }) => {
    const part = await openPart(page, "Tile"), tile = part.getByTestId("tile");
    await expect(tile.getByRole("link")).toHaveCount(1);
    await expect(tile.getByRole("link", { name: "Відкрити «Лелеки над озером»" })).toBeVisible();
    const picture = await sized(tile.locator("img").locator(".."));
    expect(picture).toEqual([176, 176]);
    const owl = part.getByTestId("pick-owl").getByRole("button", { name: "Зимова сова" });
    await expect(owl).toHaveAttribute("aria-pressed", "false");
    await owl.focus();
    await page.keyboard.press("Space");
    await expect(owl).toHaveAttribute("aria-pressed", "true");
    await part.getByTestId("tile-more").getByRole("button", { name: "Дії з дизайном" }).click();
    await expect(page.getByRole("menuitem", { name: "Відкрити" })).toBeVisible();
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("the last of an odd number takes the row: its words and percent beside the picture", async ({ page }) => {
      const odd = (await openPart(page, "Tile")).getByTestId("odd"), box = async (l: Locator) => (await l.boundingBox())!;
      const tile = await box(odd.locator(":scope > *")), picture = await box(odd.locator("img").locator("..")), name = await box(odd.getByText("Зимова сова"));
      expect(Math.round(tile.width)).toBe(Math.round((await box(odd)).width));
      expect(name.x).toBeGreaterThan(picture.x + picture.width);
      await expect(odd.getByText("8 %")).toBeVisible();
      expect(Math.abs(picture.height - picture.width)).toBeLessThan(1);
    });
  });
});

test.describe("TopCard", () => {
  test("208 wide with a picture of 76, the name in two lines; its button takes the width, ⋯ beside it; read-only: ⋯ alone", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "TopCard"), card = (name: string) => part.locator(`[data-state="${name}"]`).getByRole("article");
    const first = card("Laptop, in the panel"), second = card("The second and the third");
    expect((await sized(first))[0]).toBe(208);
    expect(await sized(first.locator("img").first())).toEqual([76, 76]);
    const log = first.getByRole("button", { name: "Додати сьогоднішні хрестики" });
    await expect(log).toContainText("Додати хрестики");
    expect(await sized(log)).toEqual([182, 34]);
    // a name as long as it likes: two lines, the whole of it in the hint
    const name = second.getByRole("heading", { level: 3 });
    expect((await sized(name))[1]).toBeLessThanOrEqual(38);
    await expect(second.getByRole("link")).toHaveAttribute("title", /човен і очерет/);
    // no ★ on it
    await expect(first.getByRole("button", { name: "У фокусі" })).toHaveCount(0);
    const still = card("Read-only");
    await expect(still.getByRole("button")).toHaveCount(1);
    const ground = (at: Locator) => at.evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(await ground(log)).not.toBe(await ground(second.getByRole("button", { name: "Додати сьогоднішні хрестики" })));
    await expect(card("My designs, in the panel")).toContainText("змінено вчора");
  });
});

test.describe("GroupNav", () => {
  test("a name is 72 high and 44 in a low window; the chosen one is said; ↑ ↓ Home End go between them", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "GroupNav"), nav = part.getByTestId("live-statuses"), names = nav.getByRole("button");
    await expect(names).toHaveCount(7);
    expect(await sized(names.first())).toEqual([230, 72]);
    expect((await sized(part.getByTestId("live-low").getByRole("button").first()))[1]).toBe(44);
    await expect(nav.locator("[aria-current]")).toHaveText(/Вишиваю/);
    await names.nth(1).click();
    await expect(nav.locator("[aria-current]")).toHaveText(/На паузі/);
    await page.keyboard.press("ArrowDown");
    await expect(names.nth(2)).toBeFocused();
    await page.keyboard.press("End");
    await expect(names.last()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(names.first()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(names.last()).toBeFocused();
  });

  test("something is dragged: only the name it would go to is tinted; no name moves", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "GroupNav"), at = (name: string) => part.locator(`[data-state="${name}"]`).getByRole("button");
    const tint = (b: Locator) => b.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e, "::after").opacity]);
    const boxes = (all: Locator) => all.evaluateAll((l) => l.map((e) => { const b = e.getBoundingClientRect(), t = e.parentElement!.getBoundingClientRect(); return [b.left - t.left, b.top - t.top, b.width, b.height]; }));
    expect(await boxes(at("A project is dragged onto one"))).toEqual(await boxes(at("Statuses")));
    const [ground] = await tint(at("A project is dragged onto one").nth(5)), [none, chosen] = await tint(at("A project is dragged onto one").nth(0));
    expect(ground).not.toBe(none);
    expect(chosen).toBe("0");
  });

  test("a long list of designers scrolls by itself and keeps the chosen one in view; a long name is cut, whole in its hint", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "GroupNav"), many = part.getByTestId("live-designers"), names = many.getByRole("button");
    expect((await sized(names.first()))[1]).toBe(40);
    const long = names.filter({ hasText: "Heaven and Earth" });
    await expect(long).toHaveAttribute("title", /Heaven and Earth Designs/);
    expect(await long.locator("span").first().evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await part.getByTestId("live-last").click();
    await expect(many.locator("[aria-current]")).toHaveText(/Чарівна Мить/);
    expect(await names.last().evaluate((e) => { const b = e.getBoundingClientRect(), p = e.closest("aside")!.getBoundingClientRect(); return b.bottom <= p.bottom && b.top >= p.top; })).toBe(true);
    // in a narrower window, a strip: still in view
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(page.getByTestId("live-designers").locator("[aria-current]")).toContainText("Чарівна Мить");
    await expect.poll(() => page.getByTestId("live-designers").evaluate((nav) => { const a = nav.querySelector("[aria-current]")!.getBoundingClientRect(), b = nav.getBoundingClientRect(); return a.left >= b.left && a.right <= b.right; })).toBe(true);
  });

  test("under 920 a strip: the statuses four in a row, 44 high, without their lines; the designers in one row that scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 900 });
    const part = await openPart(page, "GroupNav"), names = part.getByTestId("live-statuses").getByRole("button");
    const boxes = await names.evaluateAll((l) => l.map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.height)]; }));
    expect(new Set(boxes.map((b) => b[1]))).toEqual(new Set([44]));
    expect(boxes.filter((b) => b[0] === boxes[0]![0])).toHaveLength(4);
    await expect(names.first().getByText("першими отримують матеріали")).toBeHidden();
    const row = await part.getByTestId("live-designers").evaluate((e) => [new Set([...e.querySelectorAll("button")].map((b) => b.getBoundingClientRect().top)).size, e.scrollWidth > e.clientWidth]);
    expect(row).toEqual([1, true]);
  });
});

test.describe("ListPage", () => {
  const boxOf = (at: Locator) => at.evaluate((e) => { const b = e.getBoundingClientRect(), f = e.closest("[data-live-page]")!.getBoundingClientRect(); return { x: Math.round(b.left - f.left), y: Math.round(b.top - f.top), w: Math.round(b.width), h: Math.round(b.height) }; });
  test("the panels stand, the list alone scrolls under its head, as wide as it", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    const part = await openPart(page, "ListPage"), roll = part.locator("[data-list-scroller]"), head = part.locator("[data-list-head]");
    const before = [await boxOf(head), await boxOf(part.getByRole("complementary").first()), await boxOf(part.getByRole("complementary").last())];
    expect(before[1]!.w).toBe(276);
    expect(before[2]!.w).toBe(276);
    expect(before[2]!.y).toBe(before[1]!.y);
    await roll.evaluate((e) => (e.scrollTop = 200));
    expect(await roll.evaluate((e) => e.scrollTop)).toBe(200);
    expect([await boxOf(head), await boxOf(part.getByRole("complementary").first()), await boxOf(part.getByRole("complementary").last())]).toEqual(before);
    const inner = await boxOf(part.getByTestId("live-rows"));
    expect([inner.x, inner.w]).toEqual([before[0]!.x, before[0]!.w]);
  });

  test("under 1240 the right one lies in a row over the list, without a ground; under 920 the names stay at the top and all of it scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    const part = await openPart(page, "ListPage"), left = part.getByRole("complementary").first(), right = part.getByRole("complementary").last(), head = part.locator("[data-list-head]");
    const [l, r, h] = [await boxOf(left), await boxOf(right), await boxOf(head)];
    expect(r.x).toBe(l.w);
    expect(h.y).toBeGreaterThanOrEqual(r.y + r.h);
    expect(await right.evaluate((e) => [getComputedStyle(e).boxShadow, getComputedStyle(e).backgroundColor])).toEqual(["none", "rgba(0, 0, 0, 0)"]);
    // the three buttons in one line, however long a name
    const y = await right.getByRole("button", { name: "Додати сьогоднішні хрестики" }).evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().bottom)));
    expect(new Set(y).size).toBe(1);
    await page.setViewportSize({ width: 880, height: 900 });
    const page_ = part.locator("[data-page-scroller]");
    expect(await part.locator("[data-list-scroller]").evaluate((e) => getComputedStyle(e).overflowY)).toBe("visible");
    await page_.evaluate((e) => (e.scrollTop = 400));
    expect(await page_.evaluate((e) => e.scrollTop)).toBe(400);
    expect(await left.evaluate((e) => Math.round(e.getBoundingClientRect().top - e.closest("[data-page-scroller]")!.getBoundingClientRect().top))).toBe(0);
  });
});

test.describe("FocusRow", () => {
  test.use(TOUCH);
  test("three fit a phone: 92 high; the needle is 48, the rest opens the project", async ({ page }) => {
    const row = (await openPart(page, "FocusRow")).getByTestId("focus");
    expect((await sized(row))[1]).toBe(92);
    expect(await sized(row.getByTestId("focus-log"))).toEqual([48, 48]);
    await expect(row.getByTestId("focus-log")).toHaveAccessibleName("Додати сьогоднішні хрестики");
    await expect(row.getByRole("link")).toHaveCount(1);
  });
});

test.describe("UsesList", () => {
  test("rows of 72 that open it, under a title; a status is said in words", async ({ page }) => {
    const part = await openPart(page, "UsesList"), projects = part.locator('[data-state="Projects, one hovered"]');
    await expect(projects.getByRole("heading", { level: 3, name: "У моїх проєктах" })).toBeVisible();
    const link = projects.getByRole("link", { name: /Лелеки над озером.*Вишиваю, відкладено 20 м/ });
    expect((await sized(link))[1]).toBe(72);
    await expect(part.locator('[data-state="Designs"]').getByRole("link")).toHaveAttribute("href", /open=p1/);
    await expect(part.locator('[data-state="None"]')).toContainText("Поки немає в жодному моєму проєкті.");
  });
});

test.describe("LogToday", () => {
  const board = (part: Locator, name: string) => part.locator(`[data-state="${name}"]`);

  test("+ adds to the amount, only Add or Enter saves", async ({ page }) => {
    const log = board(await openPart(page, "LogToday"), "In a panel or a sheet: the title says it"), amount = log.getByRole("spinbutton", { name: "Додати сьогоднішні хрестики" }), add = log.getByRole("button", { name: "Додати", exact: true });
    await expect(add).toBeDisabled();
    await log.getByRole("button", { name: "+100" }).click();
    await log.getByRole("button", { name: "+10", exact: true }).click();
    await expect(amount).toHaveValue("110");
    await expect(log.getByTestId("log-said")).toBeHidden();
    await add.click();
    await expect(log.getByTestId("log-said")).toHaveText("+110");
    await expect(amount).toHaveValue("");
    await amount.fill("5");
    await amount.press("Enter");
    await expect(log.getByTestId("log-said")).toHaveText("+5");
  });

  test("by percent it says what that comes to; not more than before can't be added; no percent when the size isn't known", async ({ page }) => {
    const part = await openPart(page, "LogToday"), log = board(part, "By percent: what it comes to");
    await expect(log.getByRole("status")).toHaveText("Це +36 хрестиків сьогодні.");
    await log.getByRole("spinbutton").fill("90");
    await expect(log.getByRole("status")).toHaveText("Це не більше, ніж уже записано.");
    await expect(log.getByRole("button", { name: "Додати", exact: true })).toBeDisabled();
    await log.getByRole("radio", { name: "хрест." }).click();
    await expect(log.getByRole("spinbutton")).toHaveValue("");
    await expect(board(part, "Its size isn't known: no percent").getByRole("radio")).toHaveCount(0);
    await expect(board(part, "Saving").getByRole("button", { name: "Додати", exact: true })).toBeDisabled();
    expect((await sized(board(part, "Laptop, on the project's page: one line").locator("form")))[1]).toBe(34);
  });
});

test.describe("what a material is, and what is to be got", () => {
  test("StateCell, NoteSign: a sign with its words; a note is said and shown when pointed at", async ({ page }) => {
    const states = await openPart(page, "StateCell");
    await expect(sample(states, "Missing").locator("[data-kind=miss]")).toHaveText("бракує 12 м");
    const note = (await openPart(page, "NoteSign")).getByTestId("live-note");
    await expect(note).toHaveAccessibleName(/у синій коробці на верхній полиці/);
    await note.hover();
    await expect(page.getByTestId("tooltip")).toHaveText("у синій коробці на верхній полиці");
  });

  test("ColourCell: its code copies itself, and says so", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const cell = (await openPart(page, "ColourCell")).getByTestId("live-copy");
    await cell.getByRole("button", { name: "DMC 321" }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("DMC 321");
  });

  test("OrderButton, BuyButtons: an answer, named with its thing; while one is saved the other waits", async ({ page }) => {
    const order = await openPart(page, "OrderButton");
    await expect(order.getByTestId("live-order")).toHaveAccessibleName(/^DMC 321.*замовлено/);
    expect((await sized(order.getByTestId("live-order")))[1]).toBe(34);
    expect((await sized(order.getByTestId("live-lg")))[1]).toBe(48);
    await expect(order.getByTestId("live-busy")).toBeDisabled();
    const buy = await openPart(page, "BuyButtons");
    await expect(buy.getByTestId("live-ordered")).toHaveAccessibleName(/DMC 321.*замовлено/);
    await expect(buy.getByTestId("live-bought")).toHaveAccessibleName(/DMC 321.*куплено/);
    await expect(buy.getByTestId("live-busy")).toHaveAttribute("aria-busy", "true");
    await expect(buy.getByTestId("live-waits")).toBeDisabled();
  });

  test("AmountRow: the amount and the bin have names; − and + change what is left", async ({ page }) => {
    const part = await openPart(page, "AmountRow"), row = part.getByTestId("live-amount");
    await row.getByRole("spinbutton", { name: "Скільки DMC 321" }).fill("5");
    await expect(row.getByRole("button", { name: "Прибрати DMC 321" })).toBeVisible();
    await part.getByRole("button", { name: "Більше" }).click();
    await expect(part.getByTestId("live-left")).toContainText("4");
  });

  test("ReadinessStrip: said in words; Buy can't be chosen when nothing is to buy", async ({ page }) => {
    const part = await openPart(page, "ReadinessStrip");
    await expect(sample(part, "The bar")).toContainText("Готово 9 з 12");
    await expect(sample(part, "Everything is there: nothing to buy").getByTestId("filter-buy")).toBeDisabled();
    const buy = sample(part, "Both").getByTestId("filter-buy");
    await buy.click();
    await expect(buy).toHaveAttribute("aria-checked", "true");
  });

  test("ColourTable: rows of 60, ⋯ on the row pointed at; read, nothing in it changes; the ready ones open", async ({ page }) => {
    const part = await openPart(page, "ColourTable"), rows = part.getByTestId("live-table").getByRole("listitem");
    expect((await sized(rows.nth(1)))[1]).toBe(60);
    const dots = rows.nth(1).getByRole("button", { name: "Ще для DMC 321" });
    await expect(dots).toHaveCSS("opacity", "0");
    await rows.nth(1).hover();
    await expect(dots).toHaveCSS("opacity", "1");
    await expect(rows.nth(2)).toContainText("замість DMC 413, повернути");
    await expect(part.getByText("Купити відріз", { exact: true })).toBeVisible();
    await expect(part.getByRole("combobox", { name: "Відріз для замовлення" })).toBeVisible();
    const read = part.getByTestId("live-read");
    await expect(read.getByRole("button", { name: /Ще для|запасів|набору/ })).toHaveCount(0);
    const folded = part.getByTestId("live-folded");
    await expect(folded.getByRole("button", { name: "3 готові кольори" })).toHaveAttribute("aria-expanded", "false");
    await folded.getByRole("button", { name: "3 готові кольори" }).click();
    await expect(folded.getByText("DMC 3799")).toBeVisible();
  });

  test("GetRow: both answers to buy, one when it is on its way, none when only read", async ({ page }) => {
    const part = await openPart(page, "GetRow");
    await expect(part.getByTestId("live-get").getByRole("button", { name: /замовлено|куплено/ })).toHaveCount(2);
    await expect(part.getByTestId("live-way").getByRole("button", { name: /отримано/ })).toHaveCount(1);
    // just bought: said where the buttons were; the row keeps its colours and its amount
    const bought = part.getByTestId("live-bought"), ink = (t: string) => bought.getByText(t, { exact: true }).evaluate((e) => getComputedStyle(e).color);
    await expect(bought.getByRole("status")).toHaveText("Куплено");
    await expect(bought.getByTestId("to-buy-n")).toHaveValue("2");
    expect(await ink("DMC 321")).toBe(await part.getByTestId("live-get").getByText("DMC 321", { exact: true }).evaluate((e) => getComputedStyle(e).color));
    await expect(part.getByTestId("live-read").getByRole("button", { name: /замовлено|куплено|Ще для/ })).toHaveCount(0);
    await expect(part.getByTestId("live-all")).toContainText("бракує");
    const order = part.getByTestId("live-order-row");
    await order.getByRole("button", { name: "Більше" }).click();
    await expect(order.getByTestId("live-many")).toContainText("3");
  });
  test("GetRow in a narrow list: the buttons go under the words, nothing is wider than the row", async ({ page }) => {
    const part = await openPart(page, "GetRow");
    for (const [id, words] of [["live-narrow", "White"], ["live-order-narrow", "Red"]] as const) {
      const row = part.getByTestId(id);
      const [at, press] = [(await row.getByText(words, { exact: true }).boundingBox())!, (await row.getByRole("button", { name: /замовлено/ }).boundingBox())!];
      expect(press.y).toBeGreaterThanOrEqual(at.y + at.height);
      expect(await row.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("HuePicker", () => {
  test("one hue at a time; pressed again it clears, and says so", async ({ page }) => {
    const part = await openPart(page, "HuePicker"), hues = part.getByTestId("live-hue"), teal = hues.getByRole("button", { name: "Бірюзові" }), red = hues.getByRole("button", { name: "Червоні" });
    expect(await sized(teal)).toEqual([22, 22]);
    await teal.click();
    await expect(teal).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(0, 0);
    await expect(teal).toHaveAttribute("title", "Прибрати: Бірюзові");
    await red.click();
    await expect(teal).toHaveAttribute("aria-pressed", "false");
    await red.press("Enter");
    await expect(hues.locator('[aria-pressed="true"]')).toHaveCount(0);
    await expect(part.getByTestId("live-off").getByRole("button").first()).toBeDisabled();
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("44 each, five in a row", async ({ page }) => {
      const hues = (await openPart(page, "HuePicker")).getByTestId("live-hue-lg").getByRole("button");
      expect(await sized(hues.first())).toEqual([44, 44]);
      const [a, b] = [(await hues.nth(4).boundingBox())!, (await hues.nth(5).boundingBox())!];
      expect(b.y).toBeGreaterThan(a.y + 44);
    });
  });
});

test.describe("QuickFilters", () => {
  test("a named group of switches with counts; an empty one can't be turned on, only off", async ({ page }) => {
    const part = await openPart(page, "QuickFilters"), one = part.getByTestId("live-one");
    await expect(one).toHaveRole("group");
    await expect(one).toHaveAccessibleName("Запаси");
    await one.getByRole("switch", { name: /В дорозі/ }).check({ force: true });
    await expect(one.getByRole("switch", { name: /Купити/ })).not.toBeChecked();
    await expect(one.getByRole("switch", { name: /Закінчились/ })).toBeDisabled();
    // how many is bold where there is something
    expect(await one.getByText("8", { exact: true }).evaluate((e) => getComputedStyle(e).fontWeight)).toBe("600");
    expect(await one.getByText("0", { exact: true }).evaluate((e) => getComputedStyle(e).fontWeight)).not.toBe("600");
    await expect(part.getByTestId("live-wait").getByRole("switch").first()).toBeDisabled();
    const zero = part.getByTestId("live-zero").getByRole("switch", { name: /дизайнах/ });
    await zero.uncheck({ force: true });
    await expect(zero).toBeDisabled();
    const chip = part.getByTestId("live-chips").getByRole("button", { name: "Купити" });
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    expect((await sized(chip))[1]).toBe(48);
  });
});

test.describe("MaterialTile", () => {
  test("a press chooses it; its state has a name; a long name is cut in two lines", async ({ page }) => {
    const part = await openPart(page, "MaterialTile"), tile = part.getByTestId("live-tile");
    await expect(tile.getByRole("img", { name: "Бракує 12 м" })).toBeVisible();
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    const [, high] = await sized(sample(part, "A stitch, one’s own").locator("b"));
    expect(high).toBeLessThan(42);
  });
  test.describe("touch", () => {
    test.use(TOUCH);
    test("a colour shows its number alone, its name is still said", async ({ page }) => {
      const tile = (await openPart(page, "MaterialTile")).getByTestId("live-tile");
      await expect(tile).not.toContainText("Red");
      await expect(tile).toHaveAccessibleName("321, Red");
    });
  });
});

test.describe("OwnStock", () => {
  test("− and + in two groups; − is off at none; pieces have a bin of their own", async ({ page }) => {
    const part = await openPart(page, "OwnStock"), stock = part.getByTestId("live-stock"), amount = stock.getByTestId("stash-amount");
    await stock.getByRole("group", { name: "Мої запаси: додати" }).getByRole("button", { name: "Додати 1 м" }).click();
    await expect(amount).toHaveText("1 моток + 1 м");
    await stock.getByTestId("take-metre").click();
    await stock.getByTestId("take-skein").click();
    await expect(amount).toHaveText("поки немає");
    await expect(stock.getByTestId("take-half")).toBeDisabled();
    const pieces = part.getByTestId("live-pieces");
    await expect(pieces.getByRole("button", { name: /^Прибрати відріз/ })).toHaveCount(2);
    await pieces.getByRole("button", { name: "Інший розмір…" }).click();
    await expect(pieces.getByRole("spinbutton", { name: "ширина" })).toBeFocused();
    await expect(pieces.getByRole("button", { name: "Додати", exact: true })).toBeDisabled();
    await pieces.getByRole("spinbutton", { name: "ширина" }).fill("40");
    await pieces.getByRole("spinbutton", { name: "висота" }).fill("60");
    await pieces.getByRole("spinbutton", { name: "висота" }).press("Enter");
    await expect(pieces.getByRole("spinbutton")).toHaveCount(0);
  });
});

test.describe("MaterialPanel", () => {
  test("a named panel with a heading that copies itself, ⋯, and what is folded", async ({ page }) => {
    const part = await openPart(page, "MaterialPanel"), panel = part.getByTestId("live-panel");
    await expect(panel).toHaveRole("complementary");
    await expect(panel).toHaveAccessibleName("DMC 310");
    await expect(panel.getByRole("heading", { level: 2, name: "DMC 310" }).getByRole("button")).toHaveAttribute("title", "Скопіювати DMC 310");
    await panel.getByTestId("panel-more").click();
    await expect(page.getByRole("menuitem", { name: "Видалити…" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel.getByTestId("live-more-toggle")).toHaveAttribute("aria-expanded", "false");
    await expect(part.getByTestId("live-stitch").getByRole("heading", { level: 2 }).getByRole("button")).toHaveCount(0);
  });
});

test.describe("KeyRow", () => {
  test("a button with its number key; its actions take the count's place and nothing moves", async ({ page }) => {
    const part = await openPart(page, "KeyRow"), row = part.getByTestId("live-key"), pick = row.getByRole("button").first(), words = row.getByTestId("key-entry-text");
    await expect(pick).toHaveAttribute("aria-keyshortcuts", "1");
    await expect(pick).toHaveAccessibleName(/DMC 321.*Red.*2 нитки.*1 240 стібків/);
    expect((await sized(pick))[1]).toBe(56);
    const before = await sized(words);
    await expect(row.getByTestId("key-entry-actions")).toBeHidden();
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(row.getByTestId("key-entry-actions")).toBeVisible();
    expect(await sized(words)).toEqual(before);
    await page.mouse.move(0, 0);
    await expect(row.getByTestId("key-entry-actions")).toBeHidden();
    await expect(part.getByTestId("live-options").getByRole("option", { selected: true })).toContainText("DMC 321");
    await expect(part.getByTestId("live-options").getByRole("button")).toHaveCount(0);
  });
});

test.describe("StockRow", () => {
  const start = async (page: Page) => (await openPart(page, "StockRow")).getByTestId("live-row");
  const amount = (row: Locator) => row.getByTestId("amount");

  test("pressed one more; arrows a skein and a metre; a digit types it, Escape drops it", async ({ page }) => {
    const row = await start(page);
    expect(await sized(amount(row))).toEqual([118, 36]);
    expect((await sized(row))[1]).toBe(58);
    await amount(row).click();
    await expect(amount(row)).toHaveText("4\u00a0мотки");
    await amount(row).press("ArrowDown");
    await amount(row).press("ArrowRight");
    await expect(amount(row)).toHaveAccessibleName("310: 3\u00a0мотки + 1\u00a0м");
    await amount(row).press("Enter");
    await expect(amount(row)).toContainText("4\u00a0мотки");
    const typed = row.getByRole("textbox", { name: "310: скільки в запасах" });
    await amount(row).press("2");
    await expect(typed).toHaveValue("2");
    await page.keyboard.type(" + 3м");
    await page.keyboard.press("Enter");
    await expect(amount(row)).toHaveText("2\u00a0мотки+ 3\u00a0м");
    await expect(amount(row)).toBeFocused();
    await amount(row).press("9");
    await page.keyboard.press("Escape");
    await expect(amount(row)).toHaveText("2\u00a0мотки+ 3\u00a0м");
    await amount(row).press("9");
    await page.keyboard.type("x");
    await page.keyboard.press("Enter");
    await expect(row.getByRole("alert")).toHaveText("Спробуйте 2, ½ або 3м");
    await expect(amount(row)).toHaveText("2\u00a0мотки+ 3\u00a0м");
  });

  test("pressed and slid: up is so many skeins, down the metres, “…” types, back on the button changes nothing", async ({ page }) => {
    const row = await start(page), knob = amount(row), cell = (text: string, lane = 0) => page.getByTestId("amount-lanes").locator("[data-cell]").filter({ hasText: new RegExp(`^${text}$`) }).nth(lane);
    const hold = async () => {
      const b = (await knob.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      return b;
    };
    const to = async (el: Locator) => {
      const b = (await el.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    };
    await hold();
    await to(cell("5"));
    await expect(knob).toHaveText("5\u00a0мотків");
    await page.mouse.up();
    await expect(knob).toHaveText("5\u00a0мотків");
    await hold();
    await to(cell("½"));
    await page.mouse.up();
    await expect(knob).toHaveText("5\u00a0мотків+ 0,5\u00a0м");
    const b = await hold();
    await to(cell("2"));
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(knob).toHaveText("5\u00a0мотків+ 0,5\u00a0м");
    await hold();
    await to(cell("…"));
    await page.mouse.up();
    await expect(row.getByRole("textbox")).toHaveValue("5 + 0,5м");
  });

  test("a long name keeps the row's height; a fabric shows two pieces and how many more", async ({ page }) => {
    const part = await openPart(page, "StockRow");
    expect((await sized(part.getByTestId("live-long")))[1]).toBe(58);
    const fabric = part.getByTestId("live-fabric");
    await expect(fabric.getByTestId("piece-chip")).toHaveCount(2);
    await expect(fabric).toContainText("+1");
    await fabric.getByTestId("add-piece").click();
    await expect(page.getByRole("menuitem", { name: "Інший розмір…" })).toBeVisible();
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a tap opens the buttons over the bottom bar, the list stays; again, ✕ or Escape shut them", async ({ page }) => {
      const row = await start(page), knob = amount(row), sheet = page.getByTestId("amount-sheet");
      expect(await sized(knob)).toEqual([112, 44]);
      await knob.tap();
      await expect(sheet).toBeVisible();
      await expect(knob).toHaveAttribute("aria-expanded", "true");
      await expect(knob).toHaveText("3\u00a0мотки");
      await sheet.getByTestId("add-skein").tap();
      await expect(knob).toHaveText("4\u00a0мотки");
      await knob.tap();
      await expect(sheet).toHaveCount(0);
      await knob.tap();
      await sheet.getByRole("button", { name: "Закрити" }).tap();
      await expect(sheet).toHaveCount(0);
      await knob.tap();
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
    });
    test("held a moment and slid it takes the number; swiped at once it scrolls the page", async ({ page }) => {
      const row = await start(page), knob = amount(row), hand = await finger(page), b = (await knob.boundingBox())!;
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
      await hand.down(x, y);
      await page.waitForTimeout(250);
      await hand.by(0, 50);
      await expect(knob).not.toHaveText("3\u00a0мотки");
      await hand.up();
      await expect(knob).toContainText(/3\u00a0мотки\+ \d/);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const now = await knob.textContent();
      await hand.down(x, y);
      await hand.by(0, -60, { steps: 6, ms: 16 });
      await hand.up();
      await expect(knob).toHaveText(now!);
      await expect(page.getByTestId("amount-sheet")).toHaveCount(0);
    });
  });
});

test.describe("ToolBar", () => {
  test("the chosen tool’s options stand in one place of one width, so nothing beside them moves", async ({ page }) => {
    const part = await openPart(page, "ToolBar");
    const bar = (name: string) => sample(part, name).getByRole("toolbar");
    await expect(bar("Drawing").getByRole("button", { name: /^Пензель/ })).toHaveCount(5);
    await expect(bar("Parts of a cross").getByRole("button", { name: /^Пензель/ })).toHaveCount(0);
    await expect(bar("A special stitch: turn it").getByTestId("special-turn")).toContainText("90°");
    const wide = (await sized(bar("Drawing")))[0];
    for (const name of ["Parts of a cross", "A special stitch: turn it", "A tool without a brush"]) expect((await sized(bar(name)))[0], name).toBe(wide);
  });
  test("while another window draws, only what changes nothing stays on", async ({ page }) => {
    const part = await openPart(page, "ToolBar");
    const bar = sample(part, "Another window draws").getByRole("toolbar");
    for (const name of [/^Переміщення/, /^Взяти елемент/, /^Виділення/, /^Чарівна паличка/]) await expect(bar.getByRole("button", { name })).toBeEnabled();
    await expect(bar.getByRole("button", { name: /^Малювати/ })).toBeDisabled();
  });
});

test.describe("Shortcuts", () => {
  test("the button opens the keys in their groups and Escape closes them", async ({ page }) => {
    const part = await openPart(page, "Shortcuts");
    const button = part.getByTestId("shortcuts-button");
    await button.click();
    const panel = page.getByTestId("shortcuts");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByRole("heading", { level: 4 })).toHaveText(["Tools", "View & file"]);
    await expect(panel.locator("kbd")).toHaveText(["P", "B", "I", "hold ⌥", "+", "-", "0"]);
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  });
});

test.describe("SymbolPick", () => {
  test("a pressed symbol stays in its place; one taken from All… comes first and the pop-up closes", async ({ page }) => {
    const part = await openPart(page, "SymbolPick");
    const row = part.locator('[data-state="Symbols, one taken"]').getByTestId("symbol-quick").locator("[data-sym]");
    await expect(row).toHaveCount(3);
    const second = await row.nth(1).getAttribute("data-sym");
    await row.nth(1).click();
    await expect(row.nth(1)).toHaveAttribute("data-sym", second!);
    await expect(row.nth(1)).toHaveAttribute("aria-pressed", "true");
    await part.locator('[data-state="Symbols, one taken"]').getByTestId("symbol-button").click();
    const pop = page.locator("[data-symbol-pop]");
    await pop.locator("[data-sym='sym:hexagon']").click();
    await expect(pop).toHaveCount(0);
    await expect(row.first()).toHaveAttribute("data-sym", "sym:hexagon");
  });
});

test.describe("KeyForm", () => {
  test("the lines of a blend, and a repeated entry is said over its buttons", async ({ page }) => {
    const part = await openPart(page, "KeyForm");
    const cross = part.locator('[data-state="A cross stitch"]');
    await expect(cross.getByTestId("colour-line")).toHaveCount(1);
    await cross.getByRole("button", { name: "Суміш" }).click();
    await expect(cross.getByTestId("colour-line")).toHaveCount(2);
    await expect(cross.getByTestId("key-preview")).toContainText("DMC 310 + 321");
    await expect(part.locator('[data-state="Already in the key"]').getByRole("button", { name: "Все одно додати" })).toBeVisible();
  });
});

test.describe("Select", () => {
  const field = (part: Locator) => part.getByTestId("live-select");
  const list = (page: Page) => page.getByRole("listbox");
  const active = async (page: Page) => page.locator(`[id="${await field(page.locator("body")).getAttribute("aria-activedescendant")}"]`);

  test("the list is ours: under the field, as wide at least, the chosen one tinted with ✓; a press on it or outside closes", async ({ page }) => {
    const part = await openPart(page, "Select"), select = field(part);
    await expect(select).toHaveAccessibleName("Порядок");
    await select.click();
    await expect(select).toHaveAttribute("aria-expanded", "true");
    await settled(list(page));
    const [f, l] = [(await select.boundingBox())!, (await list(page).boundingBox())!];
    expect(l.y - (f.y + f.height)).toBeCloseTo(4, 0);
    expect(l.width).toBeGreaterThanOrEqual(f.width - 1);
    const chosen = page.getByRole("option", { selected: true });
    await expect(chosen).toHaveText("За номером");
    await expect(chosen.locator("svg")).toBeVisible();
    expect(await chosen.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    await page.getByRole("option", { name: "За кольором" }).click();
    await expect(list(page)).toHaveCount(0);
    await expect(select).toHaveText("За кольором");
    await expect(select).toBeFocused();
    await select.click();
    await page.mouse.click(5, 5);
    await expect(list(page)).toHaveCount(0);
    await expect(select).toHaveText("За кольором");
  });

  test("the keyboard, as the browser's own: closed it changes in place, open it moves and Enter takes, Esc leaves it", async ({ page }) => {
    const part = await openPart(page, "Select"), select = field(part);
    await select.focus();
    await page.keyboard.press("ArrowDown");
    await expect(select).toHaveText("За назвою");
    await page.keyboard.press("End");
    await expect(select).toHaveText("Від світлих до темних");
    await page.keyboard.press("Home");
    await expect(select).toHaveText("За номером");
    // the first letters
    // (Playwright pastes what is not on its own keyboard: the event itself)
    const letter = (key: string) => select.dispatchEvent("keydown", { key });
    await letter("з");
    await letter("а");
    await page.keyboard.press("Space");
    await letter("к");
    await expect(select).toHaveText("За кольором");
    await expect(list(page)).toHaveCount(0);
    await page.waitForTimeout(700);
    await page.keyboard.press("Enter");
    await expect(list(page)).toBeVisible();
    await expect(await active(page)).toHaveText("За кольором");
    await page.keyboard.press("ArrowUp");
    await expect(await active(page)).toHaveText("За назвою");
    await expect(select).toHaveText("За кольором");
    await page.keyboard.press("Escape");
    await expect(list(page)).toHaveCount(0);
    await expect(select).toHaveText("За кольором");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Home");
    await page.keyboard.press("Enter");
    await expect(select).toHaveText("За номером");
    await expect(list(page)).toHaveCount(0);
    // the space bar opens it and takes one, and letting it go does not open it again
    await page.keyboard.press("Space");
    await expect(list(page)).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await expect(select).toHaveText("За назвою");
    await expect(list(page)).toHaveCount(0);
    // Tab takes it and goes on
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await page.keyboard.press("Tab");
    await expect(select).toHaveText("Від світлих до темних");
    await expect(select).not.toBeFocused();
  });

  test("a long list shows nine and a half rows, opened at the chosen one; one that can't be chosen is passed over", async ({ page }) => {
    const part = await openPart(page, "Select"), long = part.getByTestId("live-long");
    await long.scrollIntoViewIfNeeded();
    await long.click();
    await settled(list(page));
    expect((await sized(list(page)))[1]).toBeLessThanOrEqual(330);
    expect(await list(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    await expect(page.getByRole("option", { selected: true })).toBeInViewport();
    await page.keyboard.press("Escape");
    const off = part.getByTestId("live-off");
    await off.focus();
    await page.keyboard.press("End");
    await expect(off).toHaveText("Залишити найсвітліший колір невишитим");
    await off.click();
    await expect(page.getByRole("option", { name: "Прибрати фон" })).toBeDisabled();
    await page.getByRole("option", { name: "Прибрати фон" }).click({ force: true });
    await expect(list(page)).toBeVisible();
  });

  test("the field keeps its width whatever is chosen", async ({ page }) => {
    const select = field(await openPart(page, "Select"));
    const width = (await sized(select))[0];
    await select.press("End");
    expect((await sized(select))[0]).toBe(width);
  });

  test.describe("touch", () => {
    test.use(TOUCH);
    test("a sheet with the field's name, rows of 48", async ({ page }) => {
      const select = field(await openPart(page, "Select"));
      await select.tap();
      const sheet = page.getByRole("dialog", { name: "Порядок" });
      await expect(sheet.getByRole("option", { selected: true })).toHaveText("За номером");
      expect((await sized(sheet.getByRole("option").first()))[1]).toBe(48);
      await sheet.getByRole("option", { name: "За назвою" }).tap();
      await expect(sheet).toHaveCount(0);
      await expect(select).toHaveText("За назвою");
    });
  });
});
