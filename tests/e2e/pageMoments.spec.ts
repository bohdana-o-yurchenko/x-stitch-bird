import { expect, test, type Page } from "@playwright/test";
import { account, floss, project } from "./demoAccount";
import { choose, openEditor } from "./helpers";

// What comes by itself on the main pages (SPEC §15.109): What's new after an update, then the projects' guide.

const news = (page: Page) => page.getByTestId("whats-new");
const guide = (page: Page) => page.getByTestId("guide");
/** An update since the last visit; set once, so a reload doesn't bring it back. */
const updated = () => {
  if (!localStorage.getItem("xbird.seenVersion")) localStorage.setItem("xbird.seenVersion", "0.9.0");
};

test("What's new opens once on whatever page is open first, signed in", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await context.addInitScript(updated);
  await page.goto("/en/threads");
  await expect(news(page)).toContainText("Version 1.0.0");
  await page.getByTestId("whats-new-ok").click();
  await expect(news(page)).toHaveCount(0);
  await page.goto("/en/projects");
  await expect(page.getByTestId("project-item").first()).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(news(page)).toHaveCount(0);
});

test("What's new stays away signed out, and for someone new", async ({ page, context }) => {
  await context.addInitScript(updated);
  await context.route("**/api/**", (r) => r.fulfill({ json: null }));
  await page.goto("/en/help");
  await expect(page.getByTestId("pages-menu")).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(news(page)).toHaveCount(0);
});

test("someone new gets the projects' guide, not What's new; it goes step by step, once", async ({ page, context }) => {
  await account(context, { projects: [floss(), project("two00001", { name: "Wren", status: "planned" })], firstVisit: true });
  await page.goto("/en/projects");
  await expect(guide(page)).toBeVisible();
  await expect(news(page)).toHaveCount(0);
  const titles = ["Your stitching in one place", "1. A new project", "2. Statuses", "3. Find and arrange", "4. In focus", "5. Inside a project", "6. Your materials", "7. Your stats", "All set!"];
  // what each step points at
  const rings = [0, 1, 1, 3, 1, 0, 3, 1, 0];
  for (const [i, title] of titles.entries()) {
    await expect(guide(page).getByRole("heading")).toHaveText(title);
    await expect(guide(page).locator(":scope > div[class*=ring]")).toHaveCount(rings[i]!);
    const card = (await guide(page).locator(":scope > div[class*=card]").boundingBox())!, size = page.viewportSize()!;
    expect(card.x >= 0 && card.y >= 0 && card.x + card.width <= size.width && card.y + card.height <= size.height).toBe(true);
    await page.getByTestId("guide-next").click();
  }
  await expect(guide(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("project-item").first()).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(guide(page)).toHaveCount(0);
});

test("after an update the guide waits for What's new to close", async ({ page, context }) => {
  await account(context, { projects: [floss()], firstVisit: true });
  await context.addInitScript(updated);
  await page.goto("/en/projects");
  await expect(news(page)).toBeVisible();
  await expect(guide(page)).toHaveCount(0);
  await page.getByTestId("whats-new-ok").click();
  await expect(guide(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(guide(page)).toHaveCount(0);
});

test("the guide with no projects yet, and again from ☰ on another page", async ({ page, context }) => {
  await account(context, { firstVisit: true });
  await page.goto("/en/projects");
  await expect(guide(page)).toBeVisible();
  await page.getByTestId("guide-next").click();
  await expect(guide(page).locator(":scope > div[class*=ring]")).toHaveCount(1);
  await page.getByTestId("guide-skip").click();
  await expect(guide(page)).toHaveCount(0);
  await page.goto("/en/threads");
  await page.getByTestId("pages-menu").getByRole("button").click();
  await page.getByTestId("menu-projects-guide").click();
  await expect(page).toHaveURL(/\/en\/projects$/);
  await expect(guide(page)).toBeVisible();
  await page.getByTestId("guide-skip").click();
  // on the list itself
  await page.getByTestId("pages-menu").getByRole("button").click();
  await page.getByTestId("menu-projects-guide").click();
  await expect(guide(page)).toBeVisible();
});

test("the editor still shows What's new signed out", async ({ page }) => {
  await openEditor(page);
  await page.evaluate(() => localStorage.setItem("xbird.seenVersion", "0.9.0"));
  await page.reload();
  await expect(news(page)).toBeVisible();
});

test("presses on the projects' side are counted by the control's id, and sent as the page is left", async ({ page, context }) => {
  await account(context, { projects: [floss({ maker: "VDV" })] });
  const sent: string[] = [];
  await context.exposeFunction("sentUsage", (body: string) => void sent.push(body));
  await context.addInitScript(() => {
    navigator.sendBeacon = (url, body) => {
      if (String(url).endsWith("/api/stats")) void (body as Blob).text().then((window as unknown as { sentUsage: (b: string) => void }).sentUsage);
      return true;
    };
  });
  await page.goto("/en/projects");
  await page.getByTestId("projects-view-gallery").click();
  await page.getByTestId("projects-view-list").click();
  await page.getByTestId("projects-view-gallery").click();
  await choose(page.getByTestId("projects-group-by"), "maker");
  await page.getByTestId("fold-maker-toggle").click();
  // a dialog's buttons too
  await page.getByTestId("project-add-button").click();
  await page.getByTestId("new-project-close").click();
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await expect.poll(() => sent.length).toBe(1);
  const rows = Object.fromEntries((JSON.parse(sent[0]!) as { r: [string, number, number, number][] }).r.map(([f, signed, clicks]) => [f, [signed, clicks]]));
  expect(rows).toMatchObject({
    "projects.press:projects-view-gallery": [1, 2], "projects.press:projects-view-list": [1, 1], "projects.press:fold-maker-toggle": [1, 1],
    "projects.press:project-add-button": [1, 1], "projects.press:new-project-close": [1, 1],
  });
  expect(sent[0]).not.toContain("VDV");
});
