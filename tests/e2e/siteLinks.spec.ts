import { expect, test } from "@playwright/test";
import { openEditor } from "./helpers";

// The ways between the editor, the landing page and support.

test.beforeEach(async ({ page }) => openEditor(page));

test("☰ ▸ Something went wrong? — where to write, what helps, the terms of use (SPEC §15.49)", async ({ page, context }) => {
  await page.getByRole("button", { name: /^(More|Ще)$/ }).click();
  const tab = context.waitForEvent("page");
  await page.getByRole("menuitem", { name: /^Something went wrong\?/ }).click();
  const support = await tab;
  await expect(support.getByTestId("support")).toContainText("ptashechka.app@gmail.com");
  await expect(support.getByTestId("support")).toContainText("Many charts are protected by copyright");
  await expect(support.getByTestId("support-mail")).toHaveAttribute("href", /^mailto:ptashechka\.app@gmail\.com\?subject=/);
});

test("the landing page leads into the editor; old editor links and signed-in visitors go straight there (SPEC §15.53)", async ({ page, context }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("From paper to fabric");
  // seven parts and the last words
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(8);
  // no reader app named but Pattern Keeper; the check of one's app is a link in the part about files
  await expect(page.getByTestId("landing")).not.toContainText(/Хрестики|Ruta/);
  await page.getByTestId("landing-check").click();
  await expect(page).toHaveURL(/\/en\/check(\?file=oxs)?$/);
  await page.goto("/en");
  await page.getByRole("link", { name: "Українська" }).click();
  await expect(page).toHaveURL(/\/uk$/);
  await page.getByTestId("landing-open").click();
  await expect(page).toHaveURL(/\/uk\/editor$/);
  await expect(page.getByTestId("chart")).toBeVisible();
  // a link from before the editor moved
  await page.goto("/en?new=1");
  await expect(page).toHaveURL(/\/en\/editor(\?new=1)?$/);
  // signed in: no landing
  // (over http the cookie has no __Secure- prefix; the proxy matches either)
  await context.addCookies([{ name: "neon-auth.session_token", value: "x", domain: "localhost", path: "/" }]);
  await page.goto("/en");
  await expect(page).toHaveURL(/\/en\/editor$/);
});

test("the landing: Start a project asks to sign in, in the words of a project", async ({ page }) => {
  await page.goto("/en");
  await page.getByTestId("landing-start").click();
  await expect(page).toHaveURL(/\/en\/start\?sign-in=1&for=project$/);
  await expect(page.getByRole("dialog")).toContainText("Projects, your stash and the diary");
});

for (const motion of ["no-preference", "reduce"] as const)
  test(`the landing's paper is pulled back by ← → and by hand; its pictures come as it scrolls (motion: ${motion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    const knob = page.getByRole("slider", { name: "How much is still on paper" }), at = async () => Number(await knob.getAttribute("aria-valuenow"));
    await expect.poll(at).toBe(56);
    await knob.press("ArrowRight");
    expect(await at()).toBeGreaterThan(56);
    const b = (await knob.boundingBox())!;
    await page.mouse.move(b.x + 24, b.y + 24);
    await page.mouse.down();
    await page.mouse.move(b.x - 150, b.y + 24, { steps: 4 });
    await page.mouse.up();
    await expect.poll(at).toBeLessThan(50);
    // the editor, of its own parts, is there with its text
    await page.getByRole("heading", { name: "The editor, right in the browser" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("img", { name: /^The editor: the stork/ })).toBeVisible();
    await expect(page.getByRole("img", { name: /^The editor: the stork/ })).toContainText("2,975 full crosses");
  });

test("help finds nothing: write to us; the privacy policy has contents that lead to a section", async ({ page }) => {
  await page.goto("/en/help");
  await page.getByTestId("help-search").fill("qqqq");
  await expect(page.getByRole("link", { name: "Write to us" })).toHaveAttribute("href", /^mailto:ptashechka\.app@gmail\.com\?subject=/);
  await page.goto("/en/privacy");
  await page.getByRole("link", { name: "Your rights" }).click();
  await expect(page).toHaveURL(/#part-9$/);
  await expect(page.getByRole("heading", { name: "Your rights" })).toBeInViewport();
});
