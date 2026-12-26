import { expect, test } from "@playwright/test";
import { openEditor, pretendSignedIn, menuAction } from "./helpers";

// Signing in and out, the account in the pages' bar, what a new version says, and the installed app's manifest.

test.beforeEach(async ({ page }) => openEditor(page));

test("signing in by email: back from fetching the code in another tab, the dialog still waits for it", async ({ page }) => {
  await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await page.getByTestId("sign-in-submit").click();
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
  // back on the tab: the session is checked again (slowly here), and nothing of the dialog is lost meanwhile
  let checked!: () => void;
  const check = new Promise<void>((done) => (checked = done));
  await page.route("**/api/auth/get-session*", async (r) => {
    checked();
    await new Promise((done) => setTimeout(done, 1500));
    await r.fulfill({ json: null });
  });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await check;
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
  await expect(page.getByTestId("sign-in-dialog")).toContainText("me@example.com");
  await page.waitForTimeout(1600);
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
});

test("the old shopping address leads to Floss", async ({ page }) => {
  for (const locale of ["en", "uk"]) {
    await page.goto(`/${locale}/projects/buy`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/threads$`));
  }
});

test("the main pages share one bar: from tab to tab it stays put, only the page under it changes", async ({ page }) => {
  // signed in, as far as the pages can tell (the account itself isn't asked)
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 86_400_000).toISOString();
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "e2e", token: "t", expiresAt: later, createdAt: now, updatedAt: now }, user: { id: "e2e", email: "e2e@example.com", name: "", emailVerified: true, createdAt: now, updatedAt: now } } }));
  await page.goto("/en/stitches");
  const bar = page.getByTestId("pages-bar");
  await expect(bar.getByRole("link", { name: "Floss", exact: true })).toBeVisible();
  await bar.evaluate((el) => ((el as unknown as { kept: boolean }).kept = true));
  for (const [tab, path] of [["Floss", "/threads"], ["Beads", "/beads"], ["App check", "/check"], ["Designs", "/patterns"], ["Stitches", "/stitches"]]) {
    await bar.getByRole("link", { name: tab, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(bar.getByRole("link", { name: tab, exact: true })).toHaveAttribute("aria-current", "page");
    // the same bar, not a new one
    expect(await bar.evaluate((el) => (el as unknown as { kept?: boolean }).kept)).toBe(true);
  }
});

for (const signedIn of [false, true]) {
  test(`while the session is checked (signed ${signedIn ? "in" : "out"} last time), nothing in the bars moves when it's known`, async ({ page }) => {
    const now = new Date().toISOString();
    const later = new Date(Date.now() + 86_400_000).toISOString();
    const session = signedIn ? { session: { id: "s", userId: "e2e", token: "t", expiresAt: later, createdAt: now, updatedAt: now }, user: { id: "e2e", email: "e2e@example.com", name: "", emailVerified: true, createdAt: now, updatedAt: now } } : null;
    // what this browser remembers from last time; the answer itself slow to come
    await page.addInitScript((on) => (on ? localStorage.setItem("xbird.signedIn", "1") : localStorage.removeItem("xbird.signedIn")), signedIn);
    await page.route("**/api/auth/get-session*", async (r) => {
      await new Promise((done) => setTimeout(done, 2500));
      await r.fulfill({ json: session });
    });
    const skeleton = page.getByTestId("account-skeleton");
    // the placeholder holds the very room the account's button then takes: nothing beside it moves
    const settles = async (url: string) => {
      await page.goto(url);
      await expect(skeleton).toBeVisible();
      const held = (await skeleton.boundingBox())!;
      const menu = page.getByTestId("pages-menu");
      const menuAt = (await menu.count()) ? await menu.boundingBox() : null;
      await expect(skeleton).toHaveCount(0, { timeout: 10_000 });
      const button = page.getByTestId(signedIn ? "account" : "sign-in");
      await expect(button).toBeVisible();
      const came = (await button.boundingBox())!;
      for (const k of ["x", "y", "width", "height"] as const) expect(Math.abs(came[k] - held[k]), `${url} ${k}`).toBeLessThan(0.5);
      if (menuAt) expect(await menu.boundingBox()).toEqual(menuAt);
    };
    await settles("/en/stitches");
    await settles("/en/editor");
  });
}

test("signed out the logo leads to the landing page; My patterns, Floss, Beads, Projects and Account ask to sign in, at their own address (SPEC §15.53, §15.85)", async ({ page }) => {
  await expect(page.getByTestId("to-home")).toHaveAttribute("href", "/en");
  for (const path of ["patterns", "threads", "beads", "projects", "account"]) {
    await page.goto(`/en/${path}`);
    await expect(page.getByTestId("sign-in-first")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/en/${path}$`));
  }
  await page.getByTestId("sign-in-first").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
});

test("signed in, the account menu leads to My patterns, Floss, Beads and Account", async ({ page }) => {
  await pretendSignedIn(page);
  await page.getByRole("button", { name: /e2e@example\.com/ }).click();
  for (const name of ["Designs", "Floss", "Beads", "Fabrics", "Stitches", "App check", "Account"]) await expect(page.getByRole("menuitem", { name, exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Floss", exact: true }).click();
  // (only pretended signed in here: the page itself knows better, and asks to sign in)
  await page.waitForURL(/\/en\/threads$/);
});

test("“What’s new” opens once after an update, never for a brand-new user", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("xbird.seenVersion", "0.9.0"));
  await page.reload();
  const dialog = page.getByRole("dialog", { name: "What’s new in пташечка" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Version 1.0.0");
  await dialog.getByRole("button", { name: "Got it" }).click();
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await openEditor(page, "en", { firstVisit: true });
  await expect(page.getByTestId("guide")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press("Escape");
  await menuAction(page, "app", "What’s new");
  await expect(dialog).toBeVisible();
});

test("the installed app: each language's manifest opens in that language, with its icons; the page names it (SPEC §15.50)", async ({ page }) => {
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/en/manifest.webmanifest");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f4efe6");
  for (const locale of ["en", "uk"]) {
    const res = await page.request.get(`/${locale}/manifest.webmanifest`);
    expect(res.headers()["content-type"]).toContain("application/manifest+json");
    const m = (await res.json()) as { id: string; name: string; start_url: string; icons: { src: string }[] };
    expect([m.id, m.name, m.start_url]).toEqual(["/", "пташечка", `/${locale}/start`]);
    for (const icon of m.icons) expect((await page.request.get(icon.src)).headers()["content-type"]).toBe("image/png");
  }
});
