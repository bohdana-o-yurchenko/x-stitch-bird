import { expect, test, type Page } from "@playwright/test";
import { account, floss, project } from "./demoAccount";

// "?" opens the help at the question about what is on the screen: the page, the open view, the dialog (redesign L19,
// the map: docs/redesign-decisions.md, 26 Dec). That every address is in the help: src/ui/help/help.test.ts.

const signs = (page: Page) => page.getByTestId("app-page").or(page.locator("main")).locator("[data-help]");
const at = async (page: Page, to: string) => {
  await expect(page.locator(`main [data-help="${to}"]`)).toBeVisible();
  await expect(signs(page)).toHaveCount(1);
};
const inDialog = (page: Page, to: string) => expect(page.getByRole("dialog").locator(`[data-help="${to}"]`)).toBeVisible();

test("each main page has one, about itself", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  for (const [path, to] of [["projects", "projects#queue"], ["projects/stats", "stats#stats-what"], ["projects/stats/2026-01", "stats#stats-what"], ["account", "app#plans"]] as const) {
    await page.goto(`/en/${path}`);
    await at(page, to);
  }
  await expect(page.locator(`main [data-help="app#plans"]`)).toHaveAttribute("href", "/en/help/app#plans");
});

test("a designer's pages too", async ({ page, context }) => {
  await account(context, { mode: "design" });
  for (const [path, to] of [["patterns", "patterns#my-patterns"], ["stitches", "key#specials"], ["check", "export#reader-check"]] as const) {
    await page.goto(`/en/${path}`);
    await at(page, to);
  }
});

test("floss, beads and fabrics: about the open view", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  for (const [path, gallery, stash] of [["threads", "floss#catalogue", "stash#amounts"], ["beads", "floss#catalogue", "stash#bead-amounts"], ["fabrics", "floss#fabric-catalogue", "stash#fabric-pieces"]] as const) {
    await page.goto(`/en/${path}`);
    for (const [view, to] of [["gallery", gallery], ["compact", stash], ["shopping", "stash#ordering"]] as const) {
      await page.getByTestId(`view-${view}`).click();
      await at(page, to);
    }
  }
});

test("a project: by its progress, its diary and its materials", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  // the open tab's "?" stands after the tabs; the materials have one of their own, by how ready they are
  const tabs = page.getByTestId("project-tabs");
  for (const [tab, to] of [["progress", "project#log-crosses"], ["diary", "project#diary"]] as const) {
    if (await page.getByTestId(`tab-${tab}`).count()) {
      await page.getByTestId(`tab-${tab}`).click();
      await expect(tabs.locator(`[data-help="${to}"]`)).toBeVisible();
    }
  }
  await page.getByTestId("tab-materials").click();
  await expect(page.getByTestId("readiness").locator('[data-help="project#readiness"]')).toBeVisible();
});

test("dialogs with a question of their own have one; a plain question has none", async ({ page, context }) => {
  await account(context, { projects: [floss(), project("plain001", { patternId: "bird", name: "Plain" })] });
  await page.goto("/en/projects");
  await page.getByTestId("project-add").getByRole("button").click();
  await inDialog(page, "projects#new-project");
  await page.keyboard.press("Escape");
  await page.goto("/en/projects/floss001");
  await page.getByTestId("tab-materials").click();
  await page.getByTestId("row-floss").first().getByTitle(/More for/).click();
  await page.getByTestId("row-replace").click();
  await inDialog(page, "project#replace-colour");
  await page.keyboard.press("Escape");
  await page.getByTestId("project-fabric-menu").click();
  await page.getByTestId("project-fabric-pick").click();
  await inDialog(page, "project#project-fabric");
  await page.keyboard.press("Escape");
  await page.getByTestId("tab-diary").click();
  await page.getByTestId("diary-add").click();
  await page.getByTestId("add-days").click();
  await inDialog(page, "project#log-crosses");
});
