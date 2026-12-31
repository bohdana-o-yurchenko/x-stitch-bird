import { expect, test, type Page } from "@playwright/test";
import { settled, choose, expectChosen } from "./helpers";
import { account, AIDA, project, floss, openColour } from "./demoAccount";
import { seed } from "./account";

// The materials' cards, lists and buying as they are (docs/refactor-plan.md 5.1): Ordering, a fabric to buy, the panels of
// a colour, a fabric and a stitch, and the filters together.

const toast = (page: Page) => page.getByTestId("page-toast");

test("Ordering: a colour to buy is Ordered — it's On its way — and Received into the stash", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await page.getByTestId("view-shopping").click();
  const todo = page.getByTestId("order-todo").getByTestId("order-row");
  const way = page.getByTestId("order-way").getByTestId("order-row");
  await expect(todo).toHaveCount(2);
  await expect(way).toHaveCount(0);
  const black = page.getByTestId("order-todo").locator('[data-ref="dmc:310"]');
  await expect(black.getByTestId("to-buy-n")).toHaveValue("3");
  await black.getByTestId("order").click();
  await expect(toast(page)).toContainText("310");
  await expect(way).toHaveCount(1);
  await expect(todo).toHaveCount(1);
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ ordered: { skeins: 3 } });
  await way.getByTestId("received").click();
  await expect(way).toHaveCount(0);
  await expect(toast(page)).toContainText("in the stash");
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
});

test("Ordering: Copy list puts what's to order on the clipboard, and says so", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await page.getByTestId("view-shopping").click();
  await expect(page.getByTestId("order-todo").getByTestId("order-row")).toHaveCount(2);
  await page.getByTestId("copy-list").click();
  await expect(toast(page)).toContainText("copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("310 ×3, 321 ×2");
});

test("Ordering: a code pressed is copied with its brand, a fabric's with its article (redesign L19)", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await page.getByTestId("view-shopping").click();
  await page.getByTestId("order-todo").locator('[data-ref="dmc:310"]').getByTestId("copy-code").click();
  await expect(toast(page)).toContainText("DMC 310 copied");
  expect(await clipboard()).toBe("DMC 310");
  await page.goto("/en/fabrics");
  await page.getByTestId("thread-list").locator("[data-colour]").first().click();
  await page.getByTestId("stash-section").getByTestId("fabric-list").click();
  await page.getByTestId("view-shopping").click();
  const code = page.getByTestId("order-todo").getByTestId("order-row").getByTestId("copy-code");
  const name = (await code.textContent())!;
  await code.click();
  await expect(toast(page)).toContainText(`${name} copied`);
  expect(await clipboard()).toBe(name);
  expect(name).toMatch(/\d+ ct \S+/);
});

test("a fabric to buy: a cut size picked, put on the list, then ordered and received", async ({ page, context }) => {
  const { server } = await account(context);
  await page.goto("/en/fabrics");
  await page.getByTestId("thread-list").locator("[data-colour]").first().click();
  const section = page.getByTestId("stash-section");
  const size = section.getByTestId("piece-size");
  await choose(size, "50x70");
  await section.getByTestId("fabric-list").click();
  await expect(toast(page)).toContainText("50 × 70 cm");
  await expect.poll(() => [...server.items("want").values()]).toMatchObject([{ what: "fabric", w: 50, h: 70 }]);
  await page.getByTestId("view-shopping").click();
  const todo = page.getByTestId("order-todo").getByTestId("order-row");
  await expect(todo).toHaveCount(1);
  await expectChosen(todo.getByTestId("piece-size"), "50x70");
  await choose(todo.getByTestId("piece-size"), "35x50");
  await todo.getByTestId("order").click();
  const way = page.getByTestId("order-way").getByTestId("order-row");
  await expect(way).toHaveCount(1);
  await expect.poll(() => [...server.items("stash").values()]).toMatchObject([{ what: "fabric", w: 35, h: 50, ordered: true }]);
  await way.getByTestId("received").click();
  await expect(way).toHaveCount(0);
  await expect.poll(() => [...server.items("stash").values()].map((i) => !!(i as unknown as { ordered?: boolean }).ordered)).toEqual([false]);
});

test("a colour's panel: amounts, a note, the designs and projects it's in; More stays open after a reload", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await openColour(page);
  const panel = page.getByTestId("colour-panel");
  const stash = panel.getByTestId("stash-section");
  await stash.getByTestId("add-skein").click();
  await expect(stash.getByTestId("stash-amount")).toContainText("1");
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 1 });
  await stash.getByTestId("stash-note-input").fill("blue box");
  await stash.getByTestId("stash-note-input").press("ControlOrMeta+Enter");
  await expect.poll(() => server.items("note").get("note:dmc:310")).toMatchObject({ text: "blue box" });
  await expect(panel.getByTestId("colour-projects")).toContainText("Storks");
  await expect(panel.getByTestId("colour-more-toggle")).toHaveAttribute("aria-expanded", "false");
  await panel.getByTestId("colour-more-toggle").click();
  await expect(panel.getByTestId("colour-other-brands")).toBeVisible();
  await page.reload();
  await expect(panel.getByTestId("colour-more-toggle")).toHaveAttribute("aria-expanded", "true");
  await expect(panel.getByTestId("stash-note-input")).toHaveValue("blue box");
});

test("a colour's panel, designing: the designs that use it, each a way into the editor", async ({ page, context }) => {
  await account(context, { mode: "design", stash: [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 0 }] });
  await page.goto("/en/threads");
  await openColour(page);
  // the stash is the stitcher's: nothing of it here (redesign 4b, T6)
  await expect(page.getByTestId("colour-panel")).not.toContainText("In my stash");
  const uses = page.getByTestId("colour-panel").getByTestId("colour-patterns");
  await expect(uses.locator("li")).toContainText("Bird");
  await expect(uses.locator("li a")).toHaveAttribute("href", /\?open=bird/);
  await page.getByTestId("thread-search").fill("01");
  await page.getByTestId("thread-list").locator('[data-colour="dmc:01"]').click();
  await expect(uses).toContainText("Not in any of my designs yet.");
});

test("on a narrow window the colour's panel is a sheet: closed with ✕ or Escape", async ({ page, context }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await account(context);
  await page.goto("/en/threads");
  await expect(page.getByTestId("colour-panel")).toHaveCount(0);
  await openColour(page);
  await page.getByTestId("colour-panel").getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByTestId("colour-panel")).toHaveCount(0);
  await openColour(page);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("colour-panel")).toHaveCount(0);
});

test("a fabric's panel: pieces, a note, the designs set to it; More stays open after a reload", async ({ page, context }) => {
  const { server } = await account(context, { mode: "design" });
  await page.goto("/en/fabrics");
  await page.getByTestId("in-patterns").locator("input").check();
  await page.getByTestId("thread-list").locator(`[data-colour="${AIDA}"]`).click();
  const panel = page.getByTestId("fabric-panel");
  await expect(panel.getByTestId("fabric-patterns").locator("li")).toContainText("Bird");
  await expect(panel.getByTestId("fabric-more-toggle")).toHaveAttribute("aria-expanded", "false");
  await panel.getByTestId("fabric-more-toggle").click();
  await expect(panel.getByTestId("fabric-look")).toBeVisible();
  await page.reload();
  await page.getByTestId("thread-list").locator(`[data-colour="${AIDA}"]`).click();
  await expect(panel.getByTestId("fabric-more-toggle")).toHaveAttribute("aria-expanded", "true");
  expect(server.items("stash").size).toBe(0);
});

test("a fabric's panel, stitching: a piece added and taken out with Undo, its note, the projects it's on", async ({ page, context }) => {
  const { server } = await account(context, { projects: [project("fab00001", { fabric: { from: "stash", ref: AIDA, name: "DMC Aida 14 ct · White" }, needs: { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30, ref: AIDA }, manual: true } })] });
  await page.goto("/en/fabrics");
  await page.getByTestId("fabric-search").fill("White");
  await page.getByTestId("thread-list").locator(`[data-colour="${AIDA}"]`).click();
  const panel = page.getByTestId("fabric-panel");
  const stash = panel.getByTestId("stash-section");
  await expect(panel.getByTestId("colour-projects")).toContainText("Storks");
  await stash.getByTestId("add-50x70").click();
  await expect(stash.getByTestId("stash-piece")).toHaveCount(1);
  await expect.poll(() => server.items("stash").size).toBe(1);
  await stash.getByTestId("stash-piece").getByRole("button").click();
  await expect(stash.getByTestId("stash-piece")).toHaveCount(0);
  await toast(page).getByRole("button", { name: /Undo/ }).click();
  await expect(stash.getByTestId("stash-piece")).toHaveCount(1);
  await stash.getByTestId("stash-note-input").fill("top shelf");
  await stash.getByTestId("stash-note-input").press("ControlOrMeta+Enter");
  await expect.poll(() => [...server.items("note").values()]).toMatchObject([{ what: "fabric", text: "top shelf" }]);
});

test("a stitch's panel: its steps, Play sews them again, the designs that use it", async ({ page, context }) => {
  await account(context, { mode: "design" });
  await page.goto("/en/stitches");
  await page.locator('[data-testid="stitch-card"][data-special="smyrna2"]').click();
  const panel = page.getByTestId("stitch-view");
  const n = await panel.getByTestId("stitch-steps").locator("li").count();
  expect(n).toBeGreaterThan(1);
  const drawn = () => panel.locator("svg").first().locator("line").count();
  const all = await drawn();
  await panel.getByTestId("stitch-play").click();
  await expect.poll(drawn).toBeLessThan(all);
  await expect.poll(drawn, { timeout: 15_000 }).toBe(all);
  await expect(panel.getByTestId("stitch-patterns").locator("li")).toContainText("Bird");
  await page.locator('[data-testid="stitch-card"]:not([data-special="smyrna2"])').first().click();
  await expect(panel.getByTestId("stitch-patterns")).toContainText(/Not in any|No /);
});

test("filters together: a family, a stash filter and a series — and Clear filters takes them off", async ({ page, context }) => {
  await account(context, { stash: [{ id: "stash:dmc:C310", what: "thread", ref: "dmc:C310", skeins: 2, metres: 0 }, { id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 1, metres: 0 }] });
  await page.goto("/en/threads");
  const list = page.getByTestId("thread-list").locator("[data-colour]");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("in-stash").click();
  await expect(list).toHaveCount(2);
  await page.getByTestId("bead-series").getByRole("button", { name: /Étoile/ }).click();
  await expect(list).toHaveCount(1);
  await page.locator("[data-family=red]").click();
  await expect(page.getByTestId("list-empty")).toBeVisible();
  await page.getByTestId("list-empty").getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("heading", { name: "DMC", exact: true })).toBeVisible();
  await expect(page.locator("[data-family=red]")).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => list.count()).toBeGreaterThan(2);
});

test("fabrics' filters together: a maker, a stash filter and a family — and Clear filters", async ({ page, context }) => {
  await account(context, { stash: [{ id: "stash:fabric1", what: "fabric", ref: AIDA, w: 35, h: 50 }] });
  await page.goto("/en/fabrics");
  const list = page.getByTestId("thread-list").locator("[data-colour]");
  await page.getByTestId("in-stash").click();
  await expect(list).toHaveCount(1);
  await page.getByTestId("fabric-makers").getByRole("button", { name: /^DMC\b/ }).click();
  await expect(list).toHaveCount(1);
  await page.getByTestId("fabric-filters").getByRole("button", { name: /^Red/ }).click();
  await expect(page.getByTestId("list-empty")).toBeVisible();
  await page.getByTestId("list-empty").getByRole("button", { name: "Clear filters" }).click();
  await expect.poll(() => list.count()).toBeGreaterThan(1);
});

test("on a narrow window a stitch's panel is a sheet too: closed with ✕ or Escape", async ({ page, context }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await account(context, { mode: "design" });
  await page.goto("/en/stitches");
  const panel = page.getByTestId("stitch-view");
  const card = page.locator('[data-testid="stitch-card"][data-special="smyrna2"]');
  await expect(card).toBeVisible();
  await expect(panel).toHaveCount(0);
  await card.click();
  await panel.getByRole("button", { name: "Close", exact: true }).click();
  await expect(panel).toHaveCount(0);
  await card.click();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
});

// Redesign C1 (S3-floss-web): the page's shape and the colour's panel

test("Floss: brands stand at the window's left side, the chosen colour at its right; Go to is with the search", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await account(context);
  await page.goto("/en/threads");
  const side = page.locator("aside", { has: page.getByTestId("thread-brands") });
  await expect.poll(async () => (await side.boundingBox())?.x).toBe(0);
  await openColour(page);
  const box = (await page.getByTestId("colour-panel").boundingBox())!;
  expect(box.x + box.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));
  await page.getByTestId("view-compact").click();
  await expect(page.getByTestId("thread-filters").getByTestId("go-to")).toBeVisible();
});

test("Floss under 1240: the chosen colour's panel lies over the list, ✕ closes it", async ({ page, context }) => {
  await page.setViewportSize({ width: 1150, height: 900 });
  await account(context);
  await page.goto("/en/threads");
  await openColour(page);
  await expect(page.getByTestId("panel-empty")).toHaveCount(0);
  await page.getByTestId("colour-panel").getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByTestId("colour-panel")).toHaveCount(0);
});

test("Floss under 920: the filters and brands stand behind the list's filter button", async ({ page, context }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await account(context);
  await page.goto("/en/threads");
  const filters = page.getByTestId("materials-filters");
  await expect(filters).toBeVisible();
  await expect(page.getByTestId("thread-brands")).toBeHidden();
  await filters.click();
  await page.getByRole("dialog").getByRole("button", { name: /^DMC\b/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "DMC", exact: true })).toBeVisible();
  await expect(filters).toContainText("DMC");
});

test("a colour's panel, stitching: − and + of a skein and metres, the need as a bar, ordered and received", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await openColour(page);
  const stash = page.getByTestId("colour-panel").getByTestId("stash-section");
  // − in the order of +
  const order = (sign: string) => stash.locator(`[data-testid^="${sign}-"]`).evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")!.split("-")[1]));
  expect(await order("take")).toEqual(["skein", "metre", "half"]);
  expect((await order("add")).slice(0, 3)).toEqual(["skein", "metre", "half"]);
  for (const id of ["take-skein", "take-metre", "take-half"]) await expect(stash.getByTestId(id)).toBeDisabled();
  await stash.getByTestId("add-skein").click();
  await expect(stash.getByTestId("take-skein")).toBeEnabled();
  // of the 20 m needed, a skein is here: the bar's empty part says what lacks
  await expect(stash.getByRole("meter")).toBeVisible();
  await expect(stash.getByRole("meter")).toHaveAttribute("aria-valuetext", /missing 12 m/);
  await stash.getByTestId("ordered-one").click();
  await expect(stash.getByTestId("buy-actions")).toContainText("1 skein on its way");
  await expect(stash.getByTestId("ordered-one")).toContainText("Already ordered 1 skein more");
  await stash.getByTestId("received").click();
  await expect(stash.getByTestId("stash-amount")).toHaveText("2 skeins");
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 2 });
  // a colour no project needs: no bar
  await page.getByTestId("thread-search").fill("01");
  await page.getByTestId("thread-list").locator('[data-colour="dmc:01"]').click();
  await expect(stash.getByTestId("stash-amount")).toHaveText("none yet");
  await expect(stash.getByRole("meter")).toHaveCount(0);
});

for (const mode of ["stitch", "design"] as const) test(`Floss, ${mode}: one's own brand is renamed and deleted from the page's ⋯`, async ({ page, context }) => {
  const { server } = await account(context, { mode });
  seed(server, "floss", [{ id: "custom:home1", kind: "thread", brand: "Homemade", code: "7", name: "7", hex: "#5E3A6B" }]);
  await page.goto("/en/threads");
  const brands = page.getByTestId("thread-brands");
  await brands.getByRole("button", { name: /^Homemade\b/ }).click();
  await expect(brands.getByTestId("brand-more")).toHaveCount(0);
  await page.locator("[data-list-head]").getByTestId(mode === "stitch" ? "stash-file" : "brand-more").click();
  await expect(page.getByRole("menuitem", { name: "Delete Homemade" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Rename Homemade" }).click();
  await page.getByRole("dialog").getByRole("combobox").fill("Market");
  await page.keyboard.press("Tab");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Market", exact: true })).toBeVisible();
  await expect.poll(() => [...server.items("floss").values()]).toMatchObject([{ brand: "Market" }]);
});

test("Floss at 1440: the brand is the page's name, the list 40 px from both panels; a chosen colour's panel as on the board", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await account(context, { projects: [floss()], stash: [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 0 }] });
  await page.goto("/en/beads");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await page.goto("/en/threads");
  await openColour(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("DMC");
  const box = async (l: ReturnType<Page["locator"]>) => (await l.boundingBox())!;
  const side = await box(page.locator("aside", { has: page.getByTestId("thread-brands") }));
  const chosen = await box(page.locator("main > aside").last());
  const head = await box(page.locator("[data-list-head]"));
  const bar = await box(page.locator("header").first());
  expect(Math.round(head.x - (side.x + side.width))).toBe(40);
  expect(Math.round(chosen.x - (head.x + head.width))).toBe(40);
  expect(Math.abs(head.y + head.height / 2 - (bar.y + bar.height) - 35)).toBeLessThanOrEqual(1);
  const panel = page.getByTestId("colour-panel");
  await expect(panel).toContainText("whites, greys & blacks");
  // all 20 m the project needs are set aside: said once
  const use = panel.getByTestId("colour-projects").locator("li");
  await expect(use).toContainText("set aside 20 m");
  expect((await use.innerText()).match(/20 m/g)).toHaveLength(1);
  const stash = panel.getByTestId("stash-section");
  await settled(panel);
  const rows = await box(stash.getByTestId("add-skein")), buy = await box(stash.getByTestId("buy-actions")), note = await box(stash.getByTestId("stash-note-input"));
  expect(Math.round(buy.y - (rows.y + rows.height))).toBe(16);
  expect(Math.round(note.y - (buy.y + buy.height))).toBe(16);
});

test("a side panel's line runs along its top too, not cut by the page's edge (redesign 4b, G6)", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await openColour(page);
  const lines = async (panel: ReturnType<Page["locator"]>) => {
    const b = (await panel.boundingBox())!;
    const shot = await page.screenshot({ clip: { x: Math.round(b.x + b.width / 2), y: Math.round(b.y), width: 1, height: 9 } });
    return page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas"), g = c.getContext("2d")!, k = img.height / 9;
      [c.width, c.height] = [img.width, img.height];
      g.drawImage(img, 0, 0);
      const at = (y: number) => [...g.getImageData(0, Math.floor(y * k), 1, 1).data].slice(0, 3).join();
      return at(0) !== at(8);
    }, `data:image/png;base64,${shot.toString("base64")}`);
  };
  expect(await lines(page.locator("aside", { has: page.getByTestId("thread-brands") })), "on the left").toBe(true);
  expect(await lines(page.locator("main > aside").last()), "on the right").toBe(true);
});
