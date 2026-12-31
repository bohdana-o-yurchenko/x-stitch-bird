// B69 H3, M2: patterns deleted on another device, and an account's patterns when its session ends.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, signedInAccount } from "./account";

const file = (id: string, name: string) => ({ ...serializePattern(createPattern(10, 10, name)), id, name });

async function installed(context: BrowserContext, server: SyncServer) {
  await asInstalled(context);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  const page = await context.newPage();
  await page.goto("/en/patterns");
  return page;
}
const stored = (page: Page, db = "xbird-u-u") => page.evaluate(async (name) => {
  // not there yet: not made by looking
  const idb = await new Promise<IDBDatabase | null>((ok) => { const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction!.abort(); r.onsuccess = () => ok(r.result); r.onerror = (e) => (e.preventDefault(), ok(null)); });
  if (!idb) return [];
  const keys = await new Promise<IDBValidKey[]>((ok) => { const q = idb.transaction("patterns").objectStore("patterns").getAllKeys(); q.onsuccess = () => ok(q.result); });
  idb.close();
  return keys.sort();
}, db);
/** Renames “Owl” here while offline: the account doesn't hear of it. */
async function renameOffline(context: BrowserContext, page: Page, name: string) {
  await context.setOffline(true);
  // (a mocked route still answers while the browser is "offline": the save must not get there)
  await context.route(/\/api\/patterns\/owl$/, (r) => r.abort());
  await inList(page).getByTitle("More for “Owl”").click();
  await page.getByRole("menuitem", { name: "Rename…" }).click();
  await page.getByTestId("rename-input").fill(name);
  const tried = page.waitForEvent("requestfailed", (r) => r.method() === "PUT" && r.url().endsWith("/api/patterns/owl"));
  await page.getByTestId("rename-input").press("Enter");
  await expect(inList(page).getByText(name, { exact: true })).toBeVisible();
  await tried;
}
/** The list: the three last worked on are on top of it too. */
const inList = (page: Page) => page.getByTestId("home-pattern");
const nameThere = (server: SyncServer) => server.listPatterns().find((p) => p.id === "owl")?.name;
const wake = (page: Page) => page.evaluate(() => window.dispatchEvent(new Event("online")));

test("a pattern deleted on another device leaves the list and this device — said once", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("bird", "Bird"));
  server.savePattern(file("owl", "Owl"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["bird", "owl"]);
  await expect(inList(page).getByText("Owl", { exact: true })).toBeVisible();
  server.deletePattern("owl");
  await wake(page);
  await expect(page.getByText("Owl", { exact: true })).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByTestId("page-toast")).toContainText("“Owl” was deleted on another device");
  await expect.poll(() => stored(page)).toEqual(["bird"]);
  expect(server.listPatterns().map((p) => p.id)).toEqual(["bird"]);
});

test("changed here and deleted there: the change wins — the pattern comes back, and it's said", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  server.savePattern(file("bird", "Bird"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["bird", "owl"]);
  await context.setOffline(true);
  // (a mocked route still answers while the browser is "offline": the save must not get there)
  await page.route(/\/api\/patterns\/owl$/, (r) => r.abort());
  await inList(page).getByTitle("More for “Owl”").click();
  await page.getByRole("menuitem", { name: "Rename…" }).click();
  await page.getByTestId("rename-input").fill("Barn owl");
  await page.getByTestId("rename-input").press("Enter");
  await expect(inList(page).getByText("Barn owl", { exact: true })).toBeVisible();
  server.deletePattern("owl");
  await page.unroute(/\/api\/patterns\/owl$/);
  await context.setOffline(false);
  await wake(page);
  await expect.poll(() => server.listPatterns().find((p) => p.id === "owl")?.name, { timeout: 15_000 }).toBe("Barn owl");
  await expect(page.getByTestId("page-toast")).toContainText("your changes brought it back");
  await expect(inList(page).getByText("Barn owl", { exact: true })).toBeVisible();
});

test("the session ends without Sign out, and another account signs in: none of the first one's patterns", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["owl"]);
  // ended elsewhere: the pull is refused, the session says nobody
  await context.route("**/api/sync/pull*", (r) => r.fulfill({ status: 401, json: { error: "session" } }));
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await context.route(/\/api\/patterns/, (r) => r.fulfill({ status: 401, json: {} }));
  await page.reload();
  await expect.poll(() => stored(page, "xbird-guest")).toEqual([]);
  // another person
  const other = new SyncServer();
  await signedInAccount(context, { server: other });
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s2", userId: "v", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "v", email: "other@example.com", name: "", emailVerified: true } } }));
  await patternRoutes(context, other);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-empty")).toBeVisible();
  await expect(page.getByText("Owl", { exact: true })).toHaveCount(0);
  expect(await stored(page, "xbird-u-v")).toEqual([]);
  expect(await stored(page, "xbird-u-u")).toEqual(["owl"]);
});

test("offline, a pattern this device doesn't have: said, and the list stays — no editor with another pattern (quick wins QW4)", async ({ context, page }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  // its file never reaches this tab
  await context.route(/\/api\/patterns\/(owl|batch)$/, (r) => r.abort());
  await page.goto("/en/patterns");
  await expect(inList(page).getByText("Owl", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await inList(page).getByText("Owl", { exact: true }).click();
  await expect(page.getByTestId("page-toast")).toContainText("isn’t on this device yet");
  await expect(page).toHaveURL(/\/en\/patterns$/);
  await context.setOffline(false);
  // reached by its address when its file can't be had: back on the list, said there — never the demo in its place
  await page.goto("/en/editor?open=owl");
  await expect(page).toHaveURL(/\/en\/patterns$/, { timeout: 15_000 });
  await expect(page.getByTestId("page-toast").filter({ hasText: "Couldn’t open that design" })).toBeVisible();
});

test("a pattern deleted offline reaches the account after reconnecting — gone on another device (mobile 1.2)", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  server.savePattern(file("bird", "Bird"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["bird", "owl"]);
  await context.setOffline(true);
  // (a mocked route still answers while the browser is "offline": the delete must not get there)
  await page.route(/\/api\/patterns\/owl$/, (r) => r.abort());
  await inList(page).getByTitle("More for “Owl”").click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Owl", { exact: true })).toHaveCount(0);
  await expect.poll(() => stored(page)).toEqual(["bird"]);
  expect(server.listPatterns().map((p) => p.id).sort()).toEqual(["bird", "owl"]);
  await page.unroute(/\/api\/patterns\/owl$/);
  await context.setOffline(false);
  await wake(page);
  await expect.poll(() => server.listPatterns().map((p) => p.id), { timeout: 15_000 }).toEqual(["bird"]);
  // another device
  const other = await context.newPage();
  await other.goto("/en/patterns");
  await expect(inList(other).getByText("Bird", { exact: true })).toBeVisible();
  await expect(other.getByText("Owl", { exact: true })).toHaveCount(0);
});

test("a design changed offline reaches the account once back online, from My designs — the editor isn't opened", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["owl"]);
  await renameOffline(context, page, "Barn owl");
  expect(nameThere(server)).toBe("Owl");
  await context.unroute(/\/api\/patterns\/owl$/);
  await context.setOffline(false);
  await expect.poll(() => nameThere(server), { timeout: 10_000 }).toBe("Barn owl");
  await expect(page).toHaveURL(/\/en\/patterns$/);
});

test("a design changed offline reaches the account from a page without designs too (Floss)", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["owl"]);
  await renameOffline(context, page, "Barn owl");
  // the account's patterns can't be reached yet as the other page opens
  await context.setOffline(false);
  await page.goto("/en/threads");
  await expect(page.getByTestId("account")).toBeVisible();
  await context.setOffline(true);
  expect(nameThere(server)).toBe("Owl");
  await context.unroute(/\/api\/patterns\/owl$/);
  await context.setOffline(false);
  await expect.poll(() => nameThere(server), { timeout: 10_000 }).toBe("Barn owl");
});

test("a design the account can't take yet: never “Synced”, listed as waiting, and Sign out asks first", async ({ context }) => {
  const server = new SyncServer();
  server.savePattern(file("owl", "Owl"));
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(["owl"]);
  const status = page.getByTestId("sync-status");
  await expect(status).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await renameOffline(context, page, "Barn owl");
  // back online, the upload still blocked
  const tried = page.waitForEvent("requestfailed", (r) => r.method() === "PUT" && r.url().endsWith("/api/patterns/owl"));
  await context.setOffline(false);
  await tried;
  await expect(status).toHaveAttribute("data-state", "syncing");
  await expect(page.getByTestId("sync-button")).toHaveAccessibleName(/Syncing/);
  // (the records' cycle is long over by now: it stays so while the design waits)
  await page.waitForTimeout(2000);
  await expect(status).toHaveAttribute("data-state", "syncing");
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("sync-waiting")).toContainText("1");
  await page.getByTestId("sync-button").click();
  await page.getByTestId("account").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("dialog")).toContainText(/1 change hasn.t reached your account yet/);
  expect(nameThere(server)).toBe("Owl");
});
