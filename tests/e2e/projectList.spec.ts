import { expect, test } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { account, project, th } from "./demoAccount";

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

test("the finished ones, folded at first: shown, they stay shown after a reload — and folded again, folded", async ({ page, context }) => {
  await account(context, { projects: [project("done0001", { name: "Owl", status: "done", finished: 5 }), project("plan0001", { name: "Wren", status: "planned" })] });
  await page.goto("/en/projects");
  const done = page.getByTestId("group-done");
  await expect(done).toBeVisible();
  await expect(done).not.toContainText("Owl");
  await done.getByRole("button", { name: "Show", exact: true }).click();
  await expect(done).toContainText("Owl");
  await page.reload();
  await expect(done).toContainText("Owl");
  await done.getByRole("button", { name: "Hide", exact: true }).click();
  await page.reload();
  await expect(done).toBeVisible();
  await expect(done).not.toContainText("Owl");
});
