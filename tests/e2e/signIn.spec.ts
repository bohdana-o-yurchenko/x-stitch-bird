import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { openEditor, pretendSignedIn, menuAction, settled } from "./helpers";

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
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f6f9ec");
  for (const locale of ["en", "uk"]) {
    const res = await page.request.get(`/${locale}/manifest.webmanifest`);
    expect(res.headers()["content-type"]).toContain("application/manifest+json");
    const m = (await res.json()) as { id: string; name: string; start_url: string; icons: { src: string }[] };
    expect([m.id, m.name, m.start_url]).toEqual(["/", "пташечка", `/${locale}/start`]);
    for (const icon of m.icons) expect((await page.request.get(icon.src)).headers()["content-type"]).toBe("image/png");
  }
});

/** Signed out until the emailed code is in; then the session and the access are of someone with these roles. */
async function willSignIn(context: BrowserContext, roles: { design: string; stitch: string }) {
  const session = { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "me@example.com", name: "", emailVerified: true } };
  let signedIn = false;
  await signedInAccount(context);
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: signedIn ? session : null }));
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: false, roles } }));
  await context.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  await context.route("**/api/auth/sign-in/email-otp", (r) => {
    signedIn = true;
    return r.fulfill({ json: { token: "t", user: session.user } });
  });
}
async function byEmail(page: Page) {
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await page.getByTestId("sign-in-submit").click();
  await page.getByTestId("sign-in-code").fill("123456");
}
const designer = { design: "use", stitch: "none" }, stitcher = { design: "none", stitch: "use" };

for (const [who, roles, path, to] of [
  ["a designer on a project", designer, "/projects/abc", "/patterns"],
  ["a stitcher on My designs", stitcher, "/patterns", "/projects"],
  ["a stitcher on Projects", stitcher, "/projects?new=project", "/projects"],
  ["a stitcher on Floss", stitcher, "/threads", "/threads"],
] as const)
  test(`signing in: ${who} goes to ${to} (redesign L18)`, async ({ page, context }) => {
    await willSignIn(context, roles);
    await page.goto(`/en${path}`);
    await page.getByTestId("sign-in-first").getByRole("button", { name: "Sign in" }).click();
    await byEmail(page);
    await expect(page).toHaveURL(new RegExp(`/en${to}(\\?.*)?$`), { timeout: 10_000 });
    await expect(page.getByTestId("account")).toBeVisible();
    await expect(page.getByTestId("sign-in-dialog")).toHaveCount(0);
    await expect(page.getByTestId("not-for-you")).toHaveCount(0);
  });

test("signing in in the editor: a designer stays with the design, a stitcher goes to Projects (redesign L18)", async ({ page, context, browser }) => {
  await willSignIn(context, designer);
  await openEditor(page);
  await page.getByTestId("sign-in").click();
  await byEmail(page);
  await expect(page.getByTestId("account")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page).toHaveURL(/\/en\/editor$/);
  const other = await browser.newContext();
  await willSignIn(other, stitcher);
  const theirs = await other.newPage();
  await openEditor(theirs);
  await theirs.getByTestId("sign-in").click();
  await byEmail(theirs);
  await expect(theirs).toHaveURL(/\/en\/projects$/, { timeout: 10_000 });
  await other.close();
});

test("a page of a role, opened by someone signed in without it, still says why at its own address", async ({ page, context }) => {
  await signedInAccount(context, { stitch: false });
  await page.goto("/en/projects");
  await expect(page.getByTestId("not-for-you")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

test("App check is in the designer's bar and menu, not in the stitcher's; its address opens for both (redesign L18)", async ({ page, context }) => {
  await signedInAccount(context);
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: false, roles: stitcher } }));
  await page.goto("/en/check");
  await expect(page.getByTestId("tab-projects")).toBeVisible();
  await expect(page.getByTestId("tab-check")).toHaveCount(0);
  await expect(page.getByTestId("not-for-you")).toHaveCount(0);
  await page.getByTestId("account").getByRole("button").click();
  // (the pages are in the bar: the menu has only the account's own)
  await expect(page.getByRole("menuitem", { name: "Account", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "App check", exact: true })).toHaveCount(0);
});

test("a page of a role you don't have: the stork with the key on a ribbon, the way home and, under it, writing to us (redesign D1)", async ({ page, context }) => {
  await signedInAccount(context, { stitch: false });
  await page.goto("/en/projects");
  const notice = page.getByTestId("not-for-you");
  await expect(notice.locator("[data-bird]")).toHaveAttribute("data-bird", "signIn");
  const home = (await notice.getByRole("link", { name: "To the main page" }).boundingBox())!;
  const write = (await notice.getByRole("link", { name: "Write to us" }).boundingBox())!;
  expect(write.y).toBeGreaterThanOrEqual(home.y + home.height);
});

test("deleting the account asks for the email; then the whole page says it's gone and leads to the main page (redesign D1)", async ({ page, context }) => {
  await signedInAccount(context);
  await context.route("**/api/account", (r) => r.fulfill({ json: {} }));
  await page.goto("/en/account");
  await page.getByTestId("account-delete").click();
  await page.getByTestId("account-delete-email").fill("e2e@example.com");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const gone = page.getByTestId("account-deleted");
  await expect(gone.getByRole("heading", { level: 1, name: "Your account and everything in it are deleted" })).toBeVisible();
  await expect(gone.getByRole("link", { name: "To the main page" })).toHaveAttribute("href", "/en");
  await expect(page.getByTestId("account-panel")).toHaveCount(0);
});

// ——— the sign-in dialog and the account's messages as redrawn (redesign D2, canvas S5-signin-web-parts) ———

const signInDialog = (page: Page) => page.getByTestId("sign-in-dialog");
/** An answer held back until let go. */
function held() {
  let go!: () => void;
  const wait = new Promise<void>((done) => (go = done));
  return { wait, go };
}

test("sign in: the stork over its words, both ways in as big buttons; the email's waits for an email (redesign D2)", async ({ page }) => {
  await page.getByTestId("sign-in").click();
  const dialog = signInDialog(page);
  await expect(dialog.locator("[data-bird=gift]")).toBeVisible();
  await settled(dialog);
  for (const id of ["sign-in-google", "sign-in-email", "sign-in-submit"]) expect((await page.getByTestId(id).boundingBox())!.height).toBe(48);
  await expect(page.getByTestId("sign-in-submit")).toBeDisabled();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await expect(page.getByTestId("sign-in-submit")).toBeEnabled();
});

test("a press beside the sign-in dialog doesn't close it, at the email or at the code; ✕ and Esc do", async ({ page }) => {
  await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  const dialog = signInDialog(page);
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await settled(dialog);
  await page.mouse.click(20, 500);
  await expect(page.getByTestId("sign-in-email")).toHaveValue("me@example.com");
  await expect(page.getByTestId("sign-in-email")).toBeFocused();
  await page.getByTestId("sign-in-submit").click();
  await page.getByTestId("sign-in-code").fill("123");
  await page.mouse.click(20, 500);
  await expect(page.getByTestId("sign-in-code")).toHaveValue("123");
  await page.getByTestId("sign-in-dialog-close").click();
  await expect(dialog).toHaveCount(0);
  await page.getByTestId("sign-in").click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("while the code is sent, Google and the email are off and the button keeps its name, busy (redesign D2)", async ({ page }) => {
  const answer = held();
  await page.route("**/api/auth/email-otp/send-verification-otp", async (r) => {
    await answer.wait;
    await r.fulfill({ status: 400, json: {} });
  });
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@exmple");
  await page.getByTestId("sign-in-submit").click();
  await expect(signInDialog(page).getByRole("button", { name: "Continue with email" })).toHaveAttribute("aria-busy", "true");
  await expect(page.getByTestId("sign-in-google")).toBeDisabled();
  await expect(page.getByTestId("sign-in-email")).toBeDisabled();
  answer.go();
  // not sent: said under the field, which is marked and has the focus again
  await expect(signInDialog(page).getByRole("alert")).toContainText("Couldn’t send the code");
  await expect(page.getByTestId("sign-in-email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("sign-in-email")).toBeFocused();
});

test("the code is one field drawn as six boxes; a wrong one empties them and says so under them (redesign D2)", async ({ page }) => {
  await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  const answer = held();
  await page.route("**/api/auth/sign-in/email-otp", async (r) => {
    await answer.wait;
    await r.fulfill({ status: 400, json: {} });
  });
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await page.getByTestId("sign-in-submit").click();
  const boxes = page.getByTestId("sign-in-code-boxes").locator("span");
  await expect(boxes).toHaveCount(6);
  await expect(signInDialog(page).getByRole("button", { name: /New code in \d+ s/ })).toBeDisabled();
  await page.getByTestId("sign-in-code").fill("418");
  await expect(boxes).toHaveText(["4", "1", "8", "", "", ""]);
  // the sixth signs in by itself; meanwhile nothing else is pressed
  await page.getByTestId("sign-in-code").fill("418203");
  await expect(page.getByTestId("sign-in-code-submit")).toHaveAttribute("aria-busy", "true");
  await expect(signInDialog(page).getByRole("button", { name: "Use another email" })).toBeDisabled();
  await expect(boxes).toHaveText(["4", "1", "8", "2", "0", "3"]);
  answer.go();
  await expect(signInDialog(page).getByRole("alert")).toContainText("That code didn’t work");
  await expect(boxes).toHaveText(["", "", "", "", "", ""]);
  await expect(page.getByTestId("sign-in-code")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("sign-in-code")).toBeFocused();
});

test("Google that didn't work is said under the email, which isn't marked wrong (redesign D2)", async ({ page }) => {
  await page.route("**/api/auth/sign-in/social", (r) => r.fulfill({ status: 500, json: {} }));
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-google").click();
  await expect(signInDialog(page).getByRole("alert")).toContainText("Couldn’t sign in with Google.");
  await expect(page.getByTestId("sign-in-email")).not.toHaveAttribute("aria-invalid", "true");
});

test("on a tablet the sign-in speaks of projects, never of designs (redesign D2)", async ({ page }) => {
  await page.getByTestId("sign-in").click();
  await expect(signInDialog(page)).toContainText("Your designs are kept in your account");
  // as the page's own script sets it on a tablet (core/nav/formFactor)
  await page.evaluate(() => (document.documentElement.dataset.form = "tablet"));
  await expect(signInDialog(page)).toContainText("Projects, your stash and the diary are kept in your account");
  await expect(signInDialog(page)).not.toContainText("design");
});

test("an account not deleted: said under the email, not in a toast; while it runs the button keeps its name (redesign D2)", async ({ page, context }) => {
  await signedInAccount(context);
  const answer = held();
  await context.route("**/api/account", async (r) => {
    await answer.wait;
    await r.fulfill({ status: 500, json: {} });
  });
  await page.goto("/en/account");
  await page.getByTestId("account-delete").click();
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  await page.getByTestId("account-delete-email").fill("e2e@example.com");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(dialog.getByRole("button", { name: "Delete my account" })).toHaveAttribute("aria-busy", "true");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
  answer.go();
  await expect(dialog.getByRole("alert")).toContainText("The account wasn’t deleted");
  await expect(page.getByTestId("account-delete-email")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("page-toast")).toHaveCount(0);
});

test("too many attempts: said as that, not as a wrong code or address (redesign 4b, M5)", async ({ page }) => {
  const refused = (r: import("@playwright/test").Route) => r.fulfill({ status: 429, json: { message: "Too many requests. Please try again later." } });
  await page.route("**/api/auth/email-otp/send-verification-otp", refused);
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await page.getByTestId("sign-in-submit").click();
  await expect(signInDialog(page).getByRole("alert")).toHaveText("Too many attempts. Wait a few minutes and try again.");
  await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  await page.getByTestId("sign-in-submit").click();
  await page.route("**/api/auth/sign-in/email-otp", refused);
  await page.getByTestId("sign-in-code").fill("418203");
  await expect(signInDialog(page).getByRole("alert")).toHaveText("Too many attempts. Wait a few minutes and try again.");
});
