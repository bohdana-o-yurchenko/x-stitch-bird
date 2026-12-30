import { expect, test, type Page } from "@playwright/test";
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

test("an empty status shows its name only while dragging; dropped there, a project takes it", async ({ page, context }) => {
  await account(context, { projects: [project("act00001", { name: "Owl" }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  const wish = page.getByTestId("queue").getByRole("heading", { name: /^Want to stitch/ });
  await expect(row(page, "Wren")).toBeVisible();
  await expect(wish).toBeHidden();
  const from = (await row(page, "Wren").boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 4 });
  await expect(wish).toBeVisible();
  // come to their places
  await expect(page.getByTestId("queue")).toHaveAttribute("data-names", "hold");
  const to = (await wish.boundingBox())!;
  await page.mouse.move(to.x + 30, to.y + to.height / 2, { steps: 8 });
  await page.mouse.move(to.x + 34, to.y + to.height / 2, { steps: 2 });
  await page.mouse.up();
  await expect(page.getByText("“Wren”: Want to stitch")).toBeVisible();
  await expect(page.getByTestId("group-wish").getByRole("link", { name: "Open “Wren”" })).toBeVisible();
  await expect(page.getByTestId("queue").getByRole("heading", { name: /^Planned/ })).toBeHidden();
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

test("dragging: every status' name and the line under it take what is dragged, none lies over another (redesign 4b, B2)", async ({ page, context }) => {
  // enough of them for the names to come to the window's edges
  const some = (n: number, status: string) => Array.from({ length: n }, (_, i) => project(`${status.slice(0, 4)}${String(i).padStart(4, "0")}`, { name: `${status} ${i}`, status }));
  await account(context, { projects: [...some(4, "active"), ...some(9, "planned"), ...some(6, "wish")] });
  await page.goto("/en/projects");
  await expect(row(page, "active 1")).toBeVisible();
  const from = (await row(page, "active 1").boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 4 });
  await expect(page.getByTestId("queue")).toHaveAttribute("data-names", "hold");
  const heads = await page.getByTestId("queue").locator("[data-group]").evaluateAll((groups) => groups.map((g) => {
    const head = g.querySelector("h2")!.parentElement!, words = [...head.children].filter((e) => e.textContent).map((e) => e.getBoundingClientRect()), b = head.getBoundingClientRect();
    return { status: (g as HTMLElement).dataset.testid!, top: b.top, bottom: b.bottom, lines: words.map((w) => ({ x: w.left + Math.min(40, w.width / 2), y: w.top + w.height / 2 })) };
  }));
  heads.forEach((h, i) => i && expect(h.top, `${h.status} under ${heads[i - 1]!.status}`).toBeGreaterThanOrEqual(heads[i - 1]!.bottom));
  const lit = () => page.getByTestId("queue").locator("[data-group]").evaluateAll((groups) => groups.filter((g) => getComputedStyle(g.querySelector("h2")!.parentElement!, "::before").opacity > "0.9").map((g) => (g as HTMLElement).dataset.testid));
  for (const h of heads) for (const at of h.lines) {
    await page.mouse.move(at.x - 3, at.y);
    await page.mouse.move(at.x, at.y);
    // its own status isn't a new place
    await expect.poll(lit, { message: `${h.status} at ${Math.round(at.y)}` }).toEqual(h.status === "group-active" ? [] : [h.status]);
  }
  await page.mouse.up();
});

/** Enough of them for the list to scroll. */
const many = (n: number, status: string) => Array.from({ length: n }, (_, i) => project(`${status.slice(0, 4)}${String(i).padStart(4, "0")}`, { name: `${status} ${i}`, status }));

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
