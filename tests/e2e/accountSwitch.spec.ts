// A → out → B → out → A in one browser (docs/refactor-audit.md C9): each sees only their own, and what A changed
// offline before signing out goes up when A is back.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { openEditor } from "./helpers";

interface Person {
  user: { id: string; email: string };
  server: SyncServer;
  design: string;
  project: string;
  /** The floss they have, and how many skeins. */
  colour: string;
  skeins: number;
}

function person(id: string, design: string, project: string, colour: string, skeins: number): Person {
  const server = new SyncServer(), file = serializePattern(createPattern(10, 10, design));
  server.savePattern({ ...file, id: `design-${id}`, name: design });
  seed(server, "stash", [{ id: `stash:dmc:${colour}`, what: "thread", ref: `dmc:${colour}`, skeins, metres: 0 }]);
  seed(server, "project", [{ id: `project:${id.repeat(8)}`, name: project, status: "planned", fabric: { from: "stash" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1 }]);
  return { user: { id, email: `${id}@example.com` }, server, design, project, colour, skeins };
}

/** This browser's session is theirs from the next request on, till they sign out. */
async function signIn(context: BrowserContext, p: Person) {
  await signedInAccount(context, { server: p.server, user: p.user });
  await patternRoutes(context, p.server);
  await context.route("**/api/auth/sign-out*", async (r) => {
    await context.route("**/api/auth/get-session*", (g) => g.fulfill({ json: null }));
    await context.route(/\/api\/(sync|items|patterns)/, (g) => g.fulfill({ status: 401, json: { error: "session" } }));
    await r.fulfill({ json: { success: true } });
  });
}

const shown = (page: Page, text: string) => page.getByText(text, { exact: true });

/** The colour's panel on Floss: how many skeins the stash says. */
async function amount(page: Page, colour: string) {
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill(colour);
  await page.getByTestId("thread-list").getByText(colour, { exact: true }).first().click();
  await expect(page.getByTestId("colour-panel").getByRole("heading", { name: `DMC ${colour}` })).toBeVisible();
  return page.getByTestId("stash-section").getByTestId("stash-amount");
}

/** Signed in: their design, floss and project — nothing of the other's. */
async function sees(page: Page, mine: Person, other: Person) {
  await page.goto("/en/patterns");
  // on top and in the list
  await expect(shown(page, mine.design)).toHaveCount(2, { timeout: 15_000 });
  await expect(shown(page, other.design)).toHaveCount(0);
  await page.goto("/en/threads");
  await expect(await amount(page, mine.colour)).toContainText(`${mine.skeins} skeins`);
  await expect(await amount(page, other.colour)).toContainText("none yet");
  await page.goto("/en/projects");
  await expect(shown(page, mine.project)).toBeVisible();
  await expect(shown(page, other.project)).toHaveCount(0);
}

/** Signed out: none of theirs on any of the pages. */
async function seesNothingOf(page: Page, p: Person) {
  for (const path of ["/en/patterns", "/en/threads", "/en/projects"]) {
    await page.goto(path);
    await expect(page.getByTestId("sign-in").first()).toBeVisible({ timeout: 15_000 });
    // (the page's own reading of this browser has had time to show something)
    await page.waitForTimeout(500);
    await expect(shown(page, p.design), path).toHaveCount(0);
    await expect(shown(page, p.project), path).toHaveCount(0);
    await expect(page.getByTestId("stash-amount").filter({ hasText: `${p.skeins} skeins` }), path).toHaveCount(0);
  }
}

/** The account's menu ▸ Sign out; with changes waiting, *Sign out anyway*. */
async function signOut(page: Page, waiting = false) {
  await page.getByTestId("account").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  if (waiting) await page.getByRole("dialog").getByRole("button", { name: "Sign out anyway" }).click();
  // signing out leads to the landing page (redesign L18)
  await expect(page.getByTestId("landing")).toBeVisible({ timeout: 15_000 });
}

/** The page notices what another tab did to the session, as when it comes back into view. */
const comeBack = (page: Page) => page.evaluate(() => {
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(new Event("focus"));
});

test("A → out → B → out → A: each sees only their own; a change A made offline goes up when A is back", async ({ context }) => {
  test.setTimeout(90_000);
  const a = person("a", "Owl", "Storks", "310", 4), b = person("b", "Fox", "Herons", "321", 2);
  await asInstalled(context);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signIn(context, a);
  const page = await context.newPage();
  await sees(page, a, b);

  // A takes one more skein offline, and signs out with it still waiting
  await page.goto("/en/threads");
  const skeins = await amount(page, a.colour);
  await context.setOffline(true);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(skeins).toContainText("5 skeins");
  // back online, but it doesn't get through before A signs out
  await context.route(/\/api\/items\//, (r) => r.abort());
  await context.setOffline(false);
  await signOut(page, true);
  const stash = (p: Person) => p.server.items("stash").get(`stash:dmc:${a.colour}`);
  expect(stash(a)).toMatchObject({ skeins: 4 });
  await seesNothingOf(page, a);

  await signIn(context, b);
  await sees(page, b, a);
  // A's waiting change is A's: not sent as B
  expect(stash(b)).toBeUndefined();
  await page.goto("/en/patterns");
  await signOut(page);
  await seesNothingOf(page, b);

  await signIn(context, a);
  a.skeins = 5;
  await page.goto("/en/threads");
  await expect.poll(() => stash(a), { timeout: 15_000 }).toMatchObject({ skeins: 5 });
  await sees(page, a, b);
});

test("A → out → B with a second tab open: nothing of A's shows in it, and A's waiting change isn't sent as B", async ({ context }) => {
  test.setTimeout(90_000);
  const a = person("a", "Owl", "Storks", "310", 4), b = person("b", "Fox", "Herons", "321", 2);
  await asInstalled(context);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signIn(context, a);
  const page = await context.newPage(), other = await context.newPage();
  await sees(page, a, b);
  await other.goto("/en/projects");
  await expect(shown(other, a.project)).toBeVisible();

  await page.goto("/en/threads");
  const skeins = await amount(page, a.colour);
  await context.setOffline(true);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(skeins).toContainText("5 skeins");
  // back online, but it doesn't get through before A signs out
  await context.route(/\/api\/items\//, (r) => r.abort());
  await context.setOffline(false);
  await signOut(page, true);
  await comeBack(other);
  await expect(shown(other, a.project)).toHaveCount(0, { timeout: 15_000 });

  await signIn(context, b);
  await page.goto("/en/projects");
  await expect(shown(page, b.project)).toBeVisible({ timeout: 15_000 });
  await comeBack(other);
  await expect(shown(other, a.project)).toHaveCount(0);
  await other.reload();
  await expect(shown(other, b.project)).toBeVisible({ timeout: 15_000 });
  await expect(shown(other, a.project)).toHaveCount(0);
  expect(b.server.items("stash").get(`stash:dmc:${a.colour}`)).toBeUndefined();
  expect([...b.server.items("project").keys()]).toEqual(["project:bbbbbbbb"]);
});

test("signing out in the editor leads to the landing page too, and the site opens there next time (redesign L18)", async ({ context }) => {
  const a = person("a", "Owl", "Storks", "310", 4);
  await signIn(context, a);
  const page = await context.newPage();
  await openEditor(page);
  await expect(page.getByTestId("account")).toBeVisible({ timeout: 15_000 });
  await signOut(page);
  await expect(page).toHaveURL(/\/en$/);
  await page.reload();
  await expect(page.getByTestId("landing")).toBeVisible();
});
