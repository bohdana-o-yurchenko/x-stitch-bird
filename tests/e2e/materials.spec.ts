// The materials' cards, lists and buying as they are (docs/refactor-plan.md 5.1): Ordering, a fabric to buy, the panels of
// a colour, a fabric and a stitch, the filters together, the projects' groups, and a design linked to a project.
import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { createPattern } from "../../src/core/pattern/createPattern";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

type Rec = { id: string } & Record<string, unknown>;

/** The demo design, with a Smyrna stitch in its key. */
function bird() {
  const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);
  pattern.key.push({ t: "special", src: "dmc:321", n: 2, sym: "line:solid", special: "smyrna2" });
  pattern.specialsOn = ["smyrna2"];
  return { ...serializePattern(pattern), id: "bird", name: "Bird", fabricRef: { id: AIDA, name: "DMC Aida 14 ct · White" } };
}

const AIDA = "fabric:dmc-aida-14/White";
const th = (code: string, name: string, hex: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres });
const project = (id: string, o: Record<string, unknown> = {}): Rec => ({ id: `project:${id}`, name: "Storks", status: "active", sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" }, created: 1, ...o });
const floss = (o: Record<string, unknown> = {}) => project("floss001", { needs: { threads: [th("310", "Black", "#000000", 20), th("321", "Red", "#C72B3B", 12)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, ...o });

/** The account: a design, its projects and stash, stitching unless said otherwise. */
async function account(context: BrowserContext, o: { projects?: Rec[]; stash?: Rec[]; mode?: "stitch" | "design" } = {}) {
  const server = new SyncServer();
  server.savePattern(bird());
  seed(server, "project", o.projects ?? []);
  seed(server, "stash", o.stash ?? []);
  await context.addInitScript((m) => localStorage.setItem("xbird.mode", m), o.mode ?? "stitch");
  const a = await signedInAccount(context, { server });
  await patternRoutes(context, server);
  return { ...a, server };
}

const toast = (page: Page) => page.getByTestId("page-toast");

async function openColour(page: Page, code = "310") {
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill(code);
  await page.getByTestId("thread-list").locator(`[data-colour="dmc:${code}"]`).click();
  await expect(page.getByTestId("colour-panel").getByRole("heading", { name: `DMC ${code}` })).toBeVisible();
}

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

test("a project's table: Bought puts the colour in the stash, Ordered puts it on its way", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  const row = (code: string) => page.getByTestId("row-floss").filter({ hasText: `DMC ${code}` });
  await row("310").getByTestId("bought").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await row("321").getByTestId("order").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ ordered: { skeins: 2 } });
  await row("321").getByTestId("received").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 2 });
});

test("a fabric to buy: a cut size picked, put on the list, then ordered and received", async ({ page, context }) => {
  const { server } = await account(context);
  await page.goto("/en/fabrics");
  await page.getByTestId("thread-list").locator("[data-colour]").first().click();
  const section = page.getByTestId("stash-section");
  const size = section.getByTestId("piece-size");
  await size.selectOption("50x70");
  await section.getByTestId("fabric-list").click();
  await expect(toast(page)).toContainText("50 × 70 cm");
  await expect.poll(() => [...server.items("want").values()]).toMatchObject([{ what: "fabric", w: 50, h: 70 }]);
  await page.getByTestId("view-shopping").click();
  const todo = page.getByTestId("order-todo").getByTestId("order-row");
  await expect(todo).toHaveCount(1);
  await expect(todo.getByTestId("piece-size")).toHaveValue("50x70");
  await todo.getByTestId("piece-size").selectOption("35x50");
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
  await account(context, { mode: "design" });
  await page.goto("/en/threads");
  await openColour(page);
  const uses = page.getByTestId("colour-panel").getByTestId("colour-patterns");
  await expect(uses.locator("li")).toContainText("Bird");
  await expect(uses.locator("li a")).toHaveAttribute("href", /\?open=bird/);
  await page.getByTestId("thread-search").fill("01");
  await page.getByTestId("thread-list").locator('[data-colour="dmc:01"]').click();
  await expect(uses).toContainText("Not in any of my designs yet.");
});

test("on a narrow window the colour's panel is a sheet: closed with ✕ or Escape", async ({ page, context }) => {
  await page.setViewportSize({ width: 900, height: 900 });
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
  await stash.getByRole("button", { name: "50×70", exact: false }).first().click();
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

test("Projects grouped by status, by manufacturer and by readiness", async ({ page, context }) => {
  await account(context, {
    projects: [
      project("group001", { name: "Owl", maker: "Panna", status: "active", needs: { threads: [th("310", "Black", "#000000", 2)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" } }),
      project("group002", { name: "Wren", maker: "Lanarte", status: "planned", needs: { threads: [th("321", "Red", "#C72B3B", 12)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } }),
      project("group003", { name: "Tit", maker: "Panna", status: "planned" }),
    ],
  });
  await page.goto("/en/projects");
  await page.getByTestId("projects-view-gallery").click();
  const groupBy = page.getByTestId("projects-group-by");
  const group = (key: string) => page.getByTestId(`group-${key}`);
  await expect(group("active")).toContainText("Owl");
  await expect(group("planned")).toContainText("Wren");
  await expect(group("planned")).toContainText("Tit");
  await expect(page.getByTestId("status-rail")).toBeVisible();
  await groupBy.selectOption("maker");
  await expect(page.getByTestId("queue").locator('[data-testid^="group-"]')).toHaveCount(2);
  await expect(page.getByTestId("status-rail")).toHaveCount(0);
  await expect(page.getByTestId("queue").locator('[data-testid^="group-"]').filter({ hasText: "Lanarte" })).toContainText("Wren");
  await groupBy.selectOption("readiness");
  await expect(group("all")).toContainText("Owl");
  await expect(group("missing")).toContainText("Wren");
  await expect(group("unknown")).toContainText("Tit");
  await page.reload();
  await expect(groupBy).toHaveValue("readiness");
  await groupBy.selectOption("status");
  await expect(group("active")).toContainText("Owl");
});

test("a design linked to a project: picked when it's made, and linked to one made by hand", async ({ page, context }) => {
  const server = (await account(context, { projects: [project("hand0001", { name: "By hand" })] })).server;
  server.savePattern({ ...serializePattern(createPattern(40, 30, "Wren")), id: "wren", name: "Wren" });
  const projects = () => [...server.items("project").values()] as unknown as { id: string; name: string; patternId?: string }[];
  await page.goto("/en/projects/hand0001");
  await page.getByTitle("More for “By hand”").click();
  await page.getByRole("menuitem", { name: "Link a pattern…" }).click();
  const link = page.getByRole("dialog");
  await expect(link.getByTestId("pick-pattern")).toHaveCount(2);
  await expect(link.getByRole("button", { name: "Link", exact: true })).toBeDisabled();
  await link.getByRole("button", { name: "Wren", exact: true }).first().click();
  await link.getByRole("button", { name: "Link", exact: true }).click();
  await expect(link).toHaveCount(0);
  await expect.poll(() => projects().find((p) => p.id === "project:hand0001")?.patternId).toBe("wren");

  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-from-pattern").click();
  const pick = page.getByTestId("pick-patterns");
  await expect(pick.getByTestId("pick-pattern")).toHaveCount(2);
  await pick.getByRole("button", { name: "Bird", exact: true }).first().dblclick();
  await expect(page.getByTestId("new-project-name")).toHaveAttribute("placeholder", "Bird");
  await page.getByRole("dialog").getByRole("button", { name: /^Create/ }).click();
  await expect.poll(() => projects().find((p) => p.patternId === "bird")?.name).toBe("Bird");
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

test("while the session's answer is awaited, the pages show the account of the person here last time (8.8)", async ({ page, context }) => {
  await account(context, { projects: [floss()], mode: "design" });
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").filter({ hasText: "Bird" })).toBeVisible();

  // from now on the answer waits until let go
  let answer!: () => void;
  const awaited = new Promise<void>((done) => (answer = done));
  await context.route("**/api/auth/get-session*", async (r) => {
    await awaited;
    await r.fallback();
  });
  const pending = () => expect(page.getByTestId("account-skeleton")).toBeVisible();
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").filter({ hasText: "Bird" })).toBeVisible();
  await pending();
  await page.goto("/en/projects");
  await expect(page.getByText("Storks", { exact: true }).first()).toBeVisible();
  await pending();
  // Floss lists its colours once the answer is there (one's own among them): the account's designs are known then too
  await page.goto("/en/threads");
  await expect(page.getByTestId("thread-search")).toBeVisible();
  await pending();
  answer();
  await expect(page.getByTestId("account-skeleton")).toHaveCount(0);
  await openColour(page);
  await expect(page.getByTestId("colour-patterns")).toContainText("Bird");
});
