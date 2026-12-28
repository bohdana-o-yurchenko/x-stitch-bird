// Redesign D2: the pictures of the sign-in dialog, the session's end, deleting the account, "no room" and What's new, to
// lay beside the canvas's board S5-signin-web-parts. Not a test — only with REDESIGN_PICTURES=1. They go to the main
// folder:  REDESIGN_PICTURES=1 E2E_PORT=3213 pnpm exec playwright test pictures-d2 --project=desktop --workers=2
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/D2");
const MB = 1024 * 1024;
const WIDTHS = [1440, 1240, 920, 720];
const LOOKS = [["light", "937-light"], ["dark", "550-dark"]] as const;
const MAIL = "oksana@example.com";

const never = () => new Promise<never>(() => {});

/** The dialog as it now stands, in a window of each width. */
async function shoot(page: Page, state: string, shade: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    await page.screenshot({ path: `${OUT}/S5-signin-web-parts-${state}-${shade}-${width}.png` });
  }
}

/** A quiet browser in Ukrainian with the look: nobody signed in, the sign-in dialog open on the Projects page. */
async function signInOpen(page: Page, look: string) {
  await seen(page.context());
  await page.context().addInitScript((l) => localStorage.setItem("xbird.look", l), look);
  await page.context().route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await page.goto("/uk/projects");
  await page.getByTestId("sign-in-first").getByRole("button", { name: "Увійти" }).click();
  await expect(page.getByTestId("sign-in-email")).toBeFocused();
}
const sends = (page: Page) => page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
async function toCode(page: Page) {
  await sends(page);
  await page.getByTestId("sign-in-email").fill(MAIL);
  await page.getByTestId("sign-in-submit").click();
  await expect(page.getByTestId("sign-in-code")).toBeFocused();
}

/** The dialog's states, each from the one just opened. */
const SIGN_IN: Record<string, (page: Page) => Promise<void>> = {
  "sign-in": async () => {},
  "sign-in-tablet": async (page) => {
    await page.evaluate(() => (document.documentElement.dataset.form = "tablet"));
  },
  "sending": async (page) => {
    await page.route("**/api/auth/email-otp/send-verification-otp", never);
    await page.getByTestId("sign-in-email").fill(MAIL);
    await page.getByTestId("sign-in-submit").click();
    await expect(page.getByTestId("sign-in-email")).toBeDisabled();
  },
  "not-sent": async (page) => {
    await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ status: 400, json: {} }));
    await page.getByTestId("sign-in-email").fill("oksana@exmple");
    await page.getByTestId("sign-in-submit").click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  },
  "google-failed": async (page) => {
    await page.route("**/api/auth/sign-in/social", (r) => r.fulfill({ status: 500, json: {} }));
    await page.getByTestId("sign-in-google").click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  },
  "code": async (page) => {
    await toCode(page);
    await page.getByTestId("sign-in-code").fill("41");
  },
  "signing-in": async (page) => {
    await toCode(page);
    await page.route("**/api/auth/sign-in/email-otp", never);
    await page.getByTestId("sign-in-code").fill("418203");
    await expect(page.getByTestId("sign-in-code-submit")).toHaveAttribute("aria-busy", "true");
  },
  "wrong-code": async (page) => {
    await toCode(page);
    await page.route("**/api/auth/sign-in/email-otp", (r) => r.fulfill({ status: 400, json: {} }));
    await page.getByTestId("sign-in-code").fill("418203");
    await expect(page.getByRole("alert").first()).toBeVisible();
  },
};

for (const [shade, look] of LOOKS) {
  for (const [state, make] of Object.entries(SIGN_IN))
    test(`${state}, ${shade}`, async ({ page }) => {
      await signInOpen(page, look);
      await make(page);
      await shoot(page, state, shade);
    });

  test(`session ended, ${shade}`, async ({ page }) => {
    const context = page.context();
    await seen(context);
    await context.addInitScript((l) => {
      localStorage.setItem("xbird.look", l);
      localStorage.setItem("xbird.mode", "stitch");
    }, look);
    await signedInAccount(context, { user: { id: "u", email: MAIL } });
    // a change waits on this device (as sync.spec does it), and the session is over when the network is back
    await page.goto("/uk/threads");
    await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
    await page.getByTestId("thread-search").fill("310");
    await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
    await context.setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await page.getByTestId("stash-section").getByTestId("add-skein").click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("xbird.unsent"))).toBe("u");
    await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
    await context.route("**/api/sync/pull*", (r) => r.fulfill({ status: 401, json: {} }));
    await context.setOffline(false);
    await page.reload();
    await expect(page.getByTestId("sign-in-email")).toHaveValue(MAIL);
    await shoot(page, "session-ended", shade);
  });

  for (const state of ["delete", "deleting", "not-deleted"])
    test(`${state}, ${shade}`, async ({ page }) => {
      const context = page.context();
      await seen(context);
      await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look);
      await signedInAccount(context);
      await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: MAIL, name: "Оксана", emailVerified: true } } }));
      await context.route("**/api/account", state === "deleting" ? never : (r) => r.fulfill({ status: 500, json: {} }));
      await page.goto("/uk/account");
      await page.getByTestId("account-delete").click();
      if (state !== "delete") {
        await page.getByTestId("account-delete-email").fill(MAIL);
        await page.getByRole("button", { name: "Видалити мій обліковий запис" }).click();
        if (state === "not-deleted") await expect(page.getByRole("alert").first()).toBeVisible();
      }
      await shoot(page, state, shade);
    });

  for (const [state, dialog] of Object.entries({
    "no-room-design": { type: "room", check: { ok: false, reason: "patterns", max: 20 }, local: false },
    "no-room-file": { type: "room", check: { ok: false, reason: "space", used: 146 * MB, max: 150 * MB, size: 6 * MB }, local: true },
    "whats-new": { type: "changelog" },
  }))
    test(`${state}, ${shade}`, async ({ page }) => {
      await seen(page.context());
      await page.context().addInitScript((l) => localStorage.setItem("xbird.look", l), look);
      await page.goto("/uk/editor");
      await page.waitForFunction(() => window.__xbird?.state.ready === true);
      await page.evaluate((d) => (window as unknown as { __xbird: { openDialog(d: unknown): void } }).__xbird.openDialog(d), dialog);
      await expect(page.getByRole("dialog")).toBeVisible();
      await shoot(page, state, shade);
    });
}
