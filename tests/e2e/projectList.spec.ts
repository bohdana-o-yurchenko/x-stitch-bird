import { expect, test, type Locator, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { account, project, th } from "./demoAccount";
import { choose, expectChosen } from "./helpers";

// The projects' list: its groups, and a design linked to a project.

test("Projects grouped by status, by manufacturer and by readiness", async ({ page, context }) => {
  await account(context, {
    projects: [
      project("group001", { name: "Owl", maker: "VDV", status: "active", needs: { threads: [th("310", "Black", "#000000", 2)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" } }),
      project("group002", { name: "Wren", maker: "Lanarte", status: "planned", needs: { threads: [th("321", "Red", "#C72B3B", 12)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } }),
      project("group003", { name: "Tit", maker: "VDV", status: "planned" }),
    ],
  });
  await page.goto("/en/projects");
  await page.getByTestId("projects-view-gallery").click();
  const groupBy = page.getByTestId("projects-group-by");
  const group = (key: string) => page.getByTestId(`group-${key}`);
  await expect(group("active")).toContainText("Owl");
  // by status a tile has no manufacturer (redesign 4b, T7)
  await expect(group("active")).not.toContainText("VDV");
  await expect(group("planned")).toContainText("Wren");
  await expect(group("planned")).toContainText("Tit");
  // no row of statuses over the list, no card about the queue (redesign A1): the groups' names are on the side
  await expect(page.getByTestId("status-rail")).toHaveCount(0);
  await expect(page.getByTestId("queue-intro")).toHaveCount(0);
  await choose(groupBy, "maker");
  await expect(page.getByTestId("queue").locator('[data-testid^="group-"]')).toHaveCount(2);
  await expect(page.getByTestId("queue").locator('[data-testid^="group-"]').filter({ hasText: "Lanarte" })).toContainText("Wren");
  await choose(groupBy, "readiness");
  await expect(group("all")).toContainText("Owl");
  await expect(group("missing")).toContainText("Wren");
  await expect(group("unknown")).toContainText("Tit");
  await page.reload();
  await expectChosen(groupBy, "readiness");
  await choose(groupBy, "status");
  await expect(group("active")).toContainText("Owl");
});

test("a design linked to a project: picked when it's made, and linked to one made by hand", async ({ page, context }) => {
  const server = (await account(context, { projects: [project("hand0001", { name: "By hand" })] })).server;
  server.savePattern({ ...serializePattern(createPattern(40, 30, "Wren")), id: "wren", name: "Wren" });
  const projects = () => [...server.items("project").values()] as unknown as { id: string; name: string; patternId?: string }[];
  await page.goto("/en/projects/hand0001");
  await page.getByTitle("More for “By hand”").click();
  await page.getByRole("menuitem", { name: "Link a design…" }).click();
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

test("linking a design: searched, those in the stash first, how much of each is there — as in New project", async ({ page, context }) => {
  const stash = [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 0 }];
  const server = (await account(context, { projects: [project("hand0001", { name: "By hand" })], stash })).server;
  // the latest, with none of its colours in the stash
  server.savePattern({ ...serializePattern(createPattern(40, 30, "Wren")), id: "wren", name: "Wren" });
  await page.goto("/en/projects/hand0001");
  await page.getByTitle("More for “By hand”").click();
  await page.getByRole("menuitem", { name: "Link a design…" }).click();
  const link = page.getByRole("dialog"), tiles = link.getByTestId("pick-pattern");
  await expect(tiles).toHaveCount(2);
  await expect(tiles.filter({ hasText: "Bird" }).getByTestId("coverage")).toBeVisible();
  await link.getByTestId("pick-from-stash").click();
  await expect(tiles.first()).toContainText("Bird");
  await link.getByRole("searchbox").fill("wre");
  await expect(tiles).toHaveCount(1);
  await expect(tiles).toContainText("Wren");
  await link.getByRole("searchbox").fill("heron");
  await expect(tiles).toHaveCount(0);
  await expect(link).toContainText("Nothing matches");
});

const row = (page: Page, name: string) => page.getByTestId("queue").getByRole("link", { name: `Open “${name}”` });
const heading = (page: Page, name: RegExp) => page.getByTestId("queue").getByRole("button", { name });

test("every group folds by its heading and is left that way; Finished is closed at first", async ({ page, context }) => {
  await account(context, { projects: [project("done0001", { name: "Owl", status: "done", finished: 5 }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  await expect(row(page, "Wren")).toBeVisible();
  await expect(row(page, "Owl")).toBeHidden();
  await expect(heading(page, /^Finished/)).toHaveAttribute("aria-expanded", "false");
  await heading(page, /^Finished/).click();
  await heading(page, /^Planned/).click();
  await expect(row(page, "Owl")).toBeVisible();
  await expect(row(page, "Wren")).toBeHidden();
  await page.reload();
  await expect(row(page, "Owl")).toBeVisible();
  await expect(row(page, "Wren")).toBeHidden();
  await heading(page, /^Finished/).click();
  await page.reload();
  await expect(row(page, "Owl")).toBeHidden();
});

test("a search opens the closed groups; cleared, they are closed again. Nothing found: Reset filters", async ({ page, context }) => {
  await account(context, { projects: [project("done0001", { name: "Owl", status: "done", finished: 5 }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  await expect(row(page, "Wren")).toBeVisible();
  const search = page.getByTestId("projects-search");
  await search.fill("owl");
  await expect(row(page, "Owl")).toBeVisible();
  await search.fill("");
  await expect(row(page, "Owl")).toBeHidden();
  await search.fill("heron");
  await expect(page.getByTestId("projects-none")).toContainText("Nothing matches");
  await page.getByTestId("projects-none").getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toHaveValue("");
  await expect(row(page, "Wren")).toBeVisible();
});

test("★ is in ⋯ too: a fourth asks which of the three leaves", async ({ page, context }) => {
  const names = ["Owl", "Wren", "Tit", "Lark"];
  await account(context, { projects: names.map((name, i) => project(`act0000${i}`, { name, starred: i < 3 })) });
  await page.goto("/en/projects");
  const more = (name: string) => page.getByTestId("queue").getByRole("button", { name: `More for “${name}”` });
  await more("Owl").click();
  await expect(page.getByRole("menuitem", { name: "Take out of focus" })).toBeVisible();
  await page.keyboard.press("Escape");
  await more("Lark").click();
  await page.getByRole("menuitem", { name: "Put in focus" }).click();
  const full = page.getByRole("dialog", { name: "3 in focus already" });
  await expect(full.getByTestId("focus-replace")).toHaveCount(3);
  await full.getByTestId("focus-replace").first().click();
  await expect(full).toHaveCount(0);
  await expect(page.getByText("in focus instead of")).toBeVisible();
  await expect(page.getByTestId("focus")).toContainText("Lark");
});

/** Enough of them for the list to scroll. */
const many = (n: number, status: string) => Array.from({ length: n }, (_, i) => project(`${status.slice(0, 4)}${String(i).padStart(4, "0")}`, { name: `${status} ${i}`, status, created: i + 1 }));

/** The statuses, in the panel at the left. */
const status = (page: Page, key: string) => page.getByTestId("status-nav").locator(`[data-key="${key}"]`);
const chosen = (page: Page) => page.getByTestId("status-nav").locator("[aria-current]");
/** Takes a project in the hand, and holds it. */
async function take(page: Page, name: string) {
  const from = (await row(page, name).boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 4 });
}
async function over(page: Page, at: { x: number; y: number }) {
  await page.mouse.move(at.x - 4, at.y, { steps: 6 });
  await page.mouse.move(at.x, at.y, { steps: 2 });
  // Safari says "over" only once it has entered; a hand never stands so still
  await page.mouse.move(at.x + 1, at.y);
}
const middle = async (l: Locator) => { const b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const tinted = (page: Page) => page.getByTestId("status-nav").getByRole("button").evaluateAll((all) => all.filter((e) => !/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)).map((e) => (e as HTMLElement).dataset.key));

test("the statuses stand at the left with how many each has; a drop on one with no projects gives it one", async ({ page, context }) => {
  await account(context, { projects: [project("act00001", { name: "Owl" }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  await expect(row(page, "Wren")).toBeVisible();
  await expect(page.getByTestId("status-nav").getByRole("button")).toHaveCount(7);
  await expect(status(page, "active")).toContainText("1");
  await expect(status(page, "wish")).toContainText("0");
  // a status with nothing in it isn't in the list
  await expect(page.getByTestId("group-wish")).toHaveCount(0);
  await take(page, "Wren");
  await over(page, await middle(status(page, "wish")));
  await expect.poll(() => tinted(page)).toEqual(["wish"]);
  await page.mouse.up();
  await expect(page.getByText("“Wren”: Want to stitch")).toBeVisible();
  await expect(page.getByTestId("group-wish").getByRole("link", { name: "Open “Wren”" })).toBeVisible();
  await expect(page.getByTestId("group-planned")).toHaveCount(0);
  await expect(status(page, "wish")).toContainText("1");
  await expect.poll(() => tinted(page)).toEqual([]);
});

test("dragging: no name moves, each takes what is dragged but its own; the rows of a group take it too", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await account(context, { projects: [...many(2, "active"), ...many(2, "planned"), ...many(2, "wish")] });
  await page.goto("/en/projects");
  await expect(row(page, "active 1")).toBeVisible();
  const places = () => page.getByTestId("status-nav").getByRole("button").evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }));
  const before = await places();
  await take(page, "active 1");
  for (const key of ["paused", "planned", "gathered", "kitting", "wish", "done", "active"]) {
    await over(page, await middle(status(page, key)));
    // its own status isn't a new place
    await expect.poll(() => tinted(page), { message: key }).toEqual(key === "active" ? [] : [key]);
  }
  expect(await places()).toEqual(before);
  await over(page, await middle(row(page, "planned 1")));
  await expect.poll(() => tinted(page)).toEqual(["planned"]);
  await page.mouse.up();
  await expect(page.getByTestId("group-planned")).toContainText("active 1");
});

test("dragged between two rows of its group, a project takes that place in the queue; below the last, the last", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await account(context, { projects: many(4, "active") });
  await page.goto("/en/projects");
  const order = () => page.getByTestId("group-active").getByRole("link").evaluateAll((all) => all.map((e) => e.textContent));
  await expect.poll(order).toEqual(["active 0", "active 1", "active 2", "active 3"]);
  const item = (name: string) => page.getByTestId("queue").getByTestId("project-item").filter({ hasText: name });
  await take(page, "active 0");
  const third = (await item("active 2").boundingBox())!;
  await over(page, { x: third.x + 300, y: third.y + 10 });
  await page.mouse.up();
  await expect.poll(order).toEqual(["active 1", "active 0", "active 2", "active 3"]);
  await page.waitForTimeout(700);
  await take(page, "active 1");
  const last = (await item("active 3").boundingBox())!;
  await over(page, { x: last.x + 300, y: last.y + last.height - 8 });
  await page.mouse.up();
  await expect.poll(order).toEqual(["active 0", "active 2", "active 3", "active 1"]);
});

/** The switches of the statuses and the tree, by manufacturer or readiness. */
const filter = (page: Page, key: string) => page.getByTestId(`status-${key}`);
const tree = (page: Page) => page.getByTestId("project-tree").getByRole("button");
const owls = () => [project("act00001", { name: "Owl", maker: "VDV" }), project("plan0001", { name: "Tit", maker: "VDV", status: "planned" }), project("act00002", { name: "Wren", maker: "Lanarte" }), project("done0001", { name: "Lark", status: "done", finished: 5 })];

test("by manufacturer the panel narrows: one manufacturer and one status work together, each counted within the other", async ({ page, context }) => {
  await account(context, { projects: owls() });
  await page.goto("/en/projects");
  await choose(page.getByTestId("projects-group-by"), "maker");
  await expect(page.getByTestId("status-nav")).toHaveCount(0);
  await expect(tree(page)).toHaveText([/^All manufacturers\s*4$/, /^Lanarte\s*1$/, /^VDV\s*2$/, /^No manufacturer\s*1$/]);
  await tree(page).nth(2).click();
  await expect(page.getByRole("heading", { level: 1, name: "VDV", exact: true })).toBeVisible();
  await expect(tree(page).nth(2)).toHaveAttribute("aria-current", "true");
  await expect(row(page, "Wren")).toHaveCount(0);
  // its name is the page's: no group's name over the rows
  await expect(page.getByTestId("queue").getByRole("heading")).toHaveCount(0);
  await expect(filter(page, "active")).toContainText("1");
  await expect(filter(page, "paused").getByRole("switch")).toBeDisabled();
  await filter(page, "active").click();
  await expect(row(page, "Tit")).toHaveCount(0);
  await expect(row(page, "Owl")).toBeVisible();
  await expect(tree(page)).toHaveText([/^All manufacturers\s*2$/, /^Lanarte\s*1$/, /^VDV\s*1$/, /^No manufacturer\s*0$/]);
  // one status at a time
  await filter(page, "planned").click();
  await expect(filter(page, "active").getByRole("switch")).not.toBeChecked();
  await expect(row(page, "Tit")).toBeVisible();
  await expect(row(page, "Owl")).toHaveCount(0);
  // nothing has both: both are cleared
  await tree(page).nth(1).click();
  await expect(page.getByTestId("projects-none")).toBeVisible();
  await page.getByTestId("projects-none").getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "All projects" })).toBeVisible();
  await expect(row(page, "Owl")).toBeVisible();
  await expect(row(page, "Wren")).toBeVisible();
});

test("another order keeps the status and drops the manufacturer; by status again: nothing is narrowed, the list goes to that status", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await account(context, { projects: [...many(6, "active"), ...many(9, "planned"), ...many(9, "wish")] });
  await page.goto("/en/projects");
  const by = page.getByTestId("projects-group-by");
  await choose(by, "maker");
  await tree(page).nth(1).click();
  await filter(page, "wish").click();
  await choose(by, "readiness");
  await expect(filter(page, "wish").getByRole("switch")).toBeChecked();
  await expect(tree(page).first()).toHaveAttribute("aria-current", "true");
  await expect(tree(page).first()).toHaveText(/^All projects\s*9$/);
  await choose(by, "status");
  await expect(chosen(page)).toHaveAttribute("data-key", "wish");
  await expect(row(page, "wish 0")).toBeInViewport();
  await expect(page.getByTestId("group-active")).toHaveCount(1);
});

test("in another order a project isn't dragged", async ({ page, context }) => {
  await account(context, { projects: owls() });
  await page.goto("/en/projects");
  await expect(page.getByTestId("queue").locator("[draggable=true]")).toHaveCount(3);
  await choose(page.getByTestId("projects-group-by"), "maker");
  await expect(row(page, "Owl")).toBeVisible();
  await expect(page.getByTestId("queue").locator("[draggable=true]")).toHaveCount(0);
});

test("many manufacturers: their tree scrolls by itself, the statuses stay", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 640 });
  await account(context, { projects: Array.from({ length: 24 }, (_, i) => project(`act${String(i).padStart(5, "0")}`, { name: `Bird ${i}`, maker: `Maker ${String(i).padStart(2, "0")}` })) });
  await page.goto("/en/projects");
  await choose(page.getByTestId("projects-group-by"), "maker");
  await expect(tree(page)).toHaveCount(25);
  const at = await filter(page, "active").boundingBox();
  await tree(page).last().scrollIntoViewIfNeeded();
  await expect(tree(page).last()).toBeInViewport();
  await expect(tree(page).first()).not.toBeInViewport();
  expect(await filter(page, "active").boundingBox()).toEqual(at);
});

test("under 920 the filters are behind a button, which says what is chosen; by status there is none", async ({ page, context }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await account(context, { projects: owls() });
  await page.goto("/en/projects");
  const button = page.getByTestId("materials-filters");
  await expect(page.getByTestId("status-nav")).toBeVisible();
  await expect(button).toHaveCount(0);
  await choose(page.getByTestId("projects-group-by"), "maker");
  await expect(page.getByTestId("project-tree")).toBeHidden();
  await expect(button).toHaveText("All manufacturers");
  await button.click();
  await page.getByRole("dialog").getByRole("button", { name: /^VDV/ }).click();
  await page.getByRole("dialog").getByTestId("status-active").click();
  await page.keyboard.press("Escape");
  await expect(button).toHaveText("VDV, Stitching");
  await expect(row(page, "Tit")).toHaveCount(0);
  await expect(row(page, "Owl")).toBeVisible();
});

test("a status is pressed: its group opens and comes to the top, tinted at once", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await account(context, { projects: [...many(6, "active"), ...many(9, "planned"), ...many(9, "wish"), project("done0001", { name: "Owl", status: "done", finished: 5 })] });
  await page.goto("/en/projects");
  await expect(chosen(page)).toHaveAttribute("data-key", "active");
  /** How far its place under the top of the list, 16, is: whole pixels, as each browser rounds them. */
  const off = (key: string) => page.getByTestId(`group-${key}`).evaluate((e) => Math.abs(e.getBoundingClientRect().top - document.querySelector("[data-list-scroller]")!.getBoundingClientRect().top - 16));
  await status(page, "planned").click();
  await expect(chosen(page)).toHaveAttribute("data-key", "planned");
  await expect.poll(() => off("planned")).toBeLessThanOrEqual(1);
  await expect(chosen(page)).toHaveAttribute("data-key", "planned");
  // folded: opened
  await expect(row(page, "Owl")).toBeHidden();
  await status(page, "done").click();
  await expect(row(page, "Owl")).toBeInViewport();
  await expect(chosen(page)).toHaveAttribute("data-key", "done");
  // nothing there: nothing happens
  await status(page, "paused").click();
  await expect(chosen(page)).toHaveAttribute("data-key", "done");
});

for (const width of [1440, 1100, 800])
  test(`the status being read is tinted as the list scrolls, at ${width}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 800 });
    await account(context, { projects: [...many(6, "active"), ...many(9, "planned"), ...many(9, "wish")] });
    await page.goto("/en/projects");
    await expect(chosen(page)).toHaveAttribute("data-key", "active");
    await page.mouse.move(width / 2, 600);
    for (const key of ["planned", "wish"]) {
      for (let i = 0; i < 40 && (await chosen(page).getAttribute("data-key")) !== key; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(60); }
      await expect(chosen(page)).toHaveAttribute("data-key", key);
      // it is the one at the top
      await expect(page.getByTestId(`group-${key}`)).toBeInViewport();
    }
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(40); }
    await expect(chosen(page)).toHaveAttribute("data-key", "active");
  });

test("the statuses count every project, whatever is searched; nothing found: they and the three stay, none is chosen", async ({ page, context }) => {
  await account(context, { projects: [project("act00001", { name: "Owl", starred: true }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  await expect(row(page, "Wren")).toBeVisible();
  await page.getByTestId("projects-search").fill("wren");
  await expect(row(page, "Owl")).toHaveCount(0);
  await expect(status(page, "active")).toContainText("1");
  await expect(chosen(page)).toHaveAttribute("data-key", "planned");
  await page.getByTestId("projects-search").fill("heron");
  await expect(page.getByTestId("projects-none")).toBeVisible();
  await expect(chosen(page)).toHaveCount(0);
  await expect(status(page, "planned")).toContainText("1");
  await expect(page.getByTestId("focus")).toContainText("Owl");
});

test("the three in focus stand at the right and don't move as the list scrolls; ★ is only in ⋯", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await account(context, { projects: [...many(8, "active"), ...many(9, "planned")] });
  await page.goto("/en/projects");
  const cards = page.getByTestId("focus").getByTestId("focus-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.first().getByTestId("star")).toHaveCount(0);
  const y = async () => (await cards.first().boundingBox())!.y, before = await y(), head = page.locator("[data-list-head]"), at = await head.boundingBox();
  await page.locator("[data-list-scroller]").evaluate((e) => (e.scrollTop = 500));
  await expect(row(page, "active 0")).not.toBeInViewport();
  expect(await y()).toBe(before);
  expect(await head.boundingBox()).toEqual(at);
});

test("none is being stitched: the place of the three says what will stand there", async ({ page, context }) => {
  await account(context, { projects: [project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  await expect(page.getByTestId("focus")).toContainText("up to three");
  await expect(page.getByTestId("focus-card")).toHaveCount(0);
});

for (const width of [1440, 800])
  test(`dragged to its edge, the list scrolls, at ${width}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 800 });
    await account(context, { projects: [...many(4, "active"), ...many(12, "planned"), ...many(6, "wish")] });
    await page.goto("/en/projects");
    await expect(row(page, "active 1")).toBeVisible();
    await take(page, "active 1");
    const box = (await page.locator("[data-list-scroller]").boundingBox())!;
    await over(page, { x: box.x + box.width / 2, y: 790 });
    // held there: a mouse that stands still says nothing in a test
    for (let i = 0; i < 40 && !(await page.getByTestId("group-wish").evaluate((e) => e.getBoundingClientRect().top < 700)); i++) await page.mouse.move(box.x + box.width / 2 + (i % 2), 790);
    await expect.poll(() => page.getByTestId("group-wish").evaluate((e) => e.getBoundingClientRect().top < 760)).toBe(true);
    await over(page, await middle(row(page, "wish 0")));
    await page.mouse.up();
    await expect(page.getByTestId("group-wish")).toContainText("active 1");
  });

test("a row says what is on its way, the day it was finished, and that no manufacturer is known", async ({ page, context }) => {
  const stash = [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 0, metres: 0, ordered: { skeins: 3 } }];
  await account(context, {
    stash,
    projects: [
      project("plan0001", { name: "Wren", status: "planned", needs: { threads: [th("310", "Black", "#000000", 2)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, fabric: { from: "kit" } }),
      project("done0001", { name: "Owl", status: "done", maker: "VDV", finished: Date.UTC(2026, 10, 2, 12) }),
    ],
  });
  await page.goto("/en/projects");
  const planned = page.getByTestId("group-planned");
  await expect(planned).toContainText("1 on its way");
  await expect(planned).toContainText("No manufacturer");
  await heading(page, /^Finished/).click();
  await expect(page.getByTestId("group-done")).toContainText(/2 November 2026|November 2, 2026/);
});

for (const width of [1440, 800])
  test(`back from a project the list is where it was, at ${width} (B40)`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 800 });
    await account(context, { projects: [...many(4, "active"), ...many(16, "planned")] });
    await page.goto("/en/projects");
    const far = row(page, "planned 12");
    await far.scrollIntoViewIfNeeded();
    const y = async () => Math.round((await far.boundingBox())!.y);
    await expect.poll(async () => { const a = await y(); await page.waitForTimeout(120); return a === (await y()); }).toBe(true);
    const at = await y();
    await far.click();
    await expect(page).toHaveURL(/plan0012/);
    await expect(page.getByTestId("project-view")).toBeVisible();
    await page.goBack();
    await expect(far).toBeInViewport();
    await expect.poll(y).toBe(at);
  });
