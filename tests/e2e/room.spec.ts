// Quick wins QW5 (SPEC §15.35): the account's limits stop a new pattern or file before it's made — from the patterns
// page, a project or the editor — online and offline; the numbers show offline too.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, signedInAccount } from "./account";
import { openEditor } from "./helpers";

const MB = 1024 * 1024;

/** A free account with `n` patterns and `photos` bytes used, its patterns answered by the server model. */
async function freeAccount(context: BrowserContext, n: number, photos = 0) {
  const server = new SyncServer();
  for (let i = 0; i < n; i++) server.savePattern({ ...serializePattern(createPattern(10, 10, `Bird ${i + 1}`)), id: `bird${i + 1}`, name: `Bird ${i + 1}` });
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: n, maxPatterns: 20, photos, maxPhotos: 150 * MB, references: photos, projectFiles: 0, plan: "free" } }));
  return server;
}

const roomDialog = (page: Page) => page.getByTestId("room-dialog");

test("20 of 20 patterns: New on the patterns page is stopped before anything is picked — the editor isn't opened", async ({ page, context }) => {
  await freeAccount(context, 20);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").getByText("Bird 20", { exact: true })).toBeVisible();
  await expect(page.getByTestId("home-usage")).toHaveAttribute("data-level", "full");
  await page.getByTestId("home-new").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Blank design" }).click();
  await expect(roomDialog(page)).toBeVisible();
  await expect(page.getByTestId("room-reason")).toContainText("Your account holds 20 designs");
  await expect(page).toHaveURL(/\/en\/patterns$/);
  await roomDialog(page).getByRole("button", { name: "Got it" }).click();
  await expect(roomDialog(page)).toHaveCount(0);
});

test("20 of 20, offline after one visit: Duplicate is stopped too, counted on this device", async ({ page, context }) => {
  const server = await freeAccount(context, 20);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-usage")).toHaveAttribute("data-level", "full");
  await expect(page.getByTestId("home-pattern").getByTitle("More for “Bird 1”", { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await page.getByTestId("home-pattern").getByTitle("More for “Bird 1”", { exact: true }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(roomDialog(page)).toBeVisible();
  await expect(roomDialog(page)).toContainText("Counted on this device");
  await roomDialog(page).getByRole("button", { name: "Got it" }).click();
  await context.setOffline(false);
  expect(server.listPatterns()).toHaveLength(20);
});

test("20 of 20 in the editor: New is stopped, nothing replaces the pattern on screen", async ({ page, context }) => {
  await freeAccount(context, 20);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-usage")).toHaveAttribute("data-level", "full");
  await openEditor(page);
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __xbird?: { state: { account: unknown } } }).__xbird?.state.account)).toBe(true);
  const before = await page.evaluate(() => (window as unknown as { __xbird: { doc: { id: string } } }).__xbird.doc.id);
  await page.evaluate(() => void (window as unknown as { __xbird: { commands: { run(id: string): unknown } } }).__xbird.commands.run("file.new"));
  await expect(roomDialog(page)).toBeVisible();
  await expect(page.getByTestId("room-reason")).toHaveAttribute("data-reason", "patterns");
  expect(await page.evaluate(() => (window as unknown as { __xbird: { doc: { id: string } } }).__xbird.doc.id)).toBe(before);
});

test("space (D3): at 149 of 150 MB a 4 MB photo goes, a 7 MB one doesn't — offline too", async ({ page, context }) => {
  await freeAccount(context, 1, 149 * MB);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-usage")).toBeVisible();
  await openEditor(page);
  await expect.poll(() => page.evaluate(() => !!(window as unknown as { __xbird?: { state: { account: unknown } } }).__xbird?.state.account)).toBe(true);
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  /** A reference photo of about `mb` MB (noise doesn't compress), added the way a picked one is. */
  const add = (mb: number) => page.evaluate(async (size) => {
    const side = Math.round(Math.sqrt((size * 1024 * 1024) / 4));
    const c = document.createElement("canvas");
    c.width = c.height = side;
    const g = c.getContext("2d")!, img = g.createImageData(side, side);
    for (let i = 0; i < img.data.length; i++) img.data[i] = i % 4 === 3 ? 255 : (Math.random() * 256) | 0;
    g.putImageData(img, 0, 0);
    const blob = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/png"));
    const ed = (window as unknown as { __xbird: { addReferenceFromFile(f: File): Promise<void>; state: { dialog: unknown } } }).__xbird;
    void ed.addReferenceFromFile(new File([blob], "photo.png", { type: "image/png" }));
    return blob.size;
  }, mb);
  const answerLarge = async () => {
    // a very large photo asks first (SPEC §15.33): yes
    const large = page.getByRole("dialog").filter({ hasNotText: "No room" });
    if (await large.isVisible().catch(() => false)) await large.getByRole("button").last().click();
  };
  expect(await add(7)).toBeGreaterThan(6 * MB);
  await expect(roomDialog(page)).toBeVisible();
  await expect(page.getByTestId("room-reason")).toHaveAttribute("data-reason", "space");
  await roomDialog(page).getByRole("button", { name: "Got it" }).click();
  const before = await page.locator("[data-testid=reference-window]").count();
  expect(await add(4)).toBeLessThan(5 * MB);
  await page.waitForTimeout(500);
  await answerLarge();
  await expect(roomDialog(page)).toHaveCount(0);
  await expect.poll(() => page.locator("[data-testid=reference-window]").count()).toBe(before + 1);
  // now over the limit: nothing more, however small
  await add(0.2);
  await expect(roomDialog(page)).toBeVisible();
  await context.setOffline(false);
});

test("Account page offline after a reload: the space as last read, said to be counted on this device", async ({ page, context }) => {
  await freeAccount(context, 3, 12 * MB);
  await page.goto("/en/account");
  await expect(page.getByTestId("account-space")).toBeVisible();
  await expect(page.getByTestId("account-space-checked")).toContainText("Checked");
  // the account can't be reached any more; the reading kept on this device shows
  await context.route("**/api/usage", (r) => r.abort());
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByTestId("account-space-checked")).toContainText("Counted on this device");
  await expect(page.getByTestId("account-space-patterns")).toContainText("3 of 20");
  await context.setOffline(false);
});

test("the storage is in the pages' bar only when nearly full, over 75 %; the Account page has it always (redesign L12)", async ({ page, context }) => {
  const server = await freeAccount(context, 15);
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").getByText("Bird 15", { exact: true })).toBeVisible();
  await expect(page.getByTestId("home-usage")).toHaveCount(0);
  await page.goto("/en/account");
  await expect(page.getByTestId("account-space-patterns")).toHaveAttribute("data-level", "ok");
  // the 16th, made on another device
  server.savePattern({ ...serializePattern(createPattern(10, 10, "Bird 16")), id: "bird16", name: "Bird 16" });
  await page.reload();
  await expect(page.getByTestId("account-space-patterns")).toHaveAttribute("data-level", "high");
  await expect(page.getByTestId("home-usage")).toHaveAttribute("data-level", "high");
});

test("the Account page: who is signed in stands in a panel at the side, the room and the plan beside it — no settings menu (redesign D1)", async ({ page, context }) => {
  await freeAccount(context, 3, 12 * MB);
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "oksana@example.com", name: "Oksana", createdAt: "2026-03-14T12:00:00.000Z", emailVerified: true } } }));
  await page.goto("/en/account");
  const panel = page.getByTestId("account-panel"), main = page.getByTestId("account-page");
  await expect(panel).toContainText("Signed in as");
  await expect(panel.getByTestId("account-email")).toHaveText("oksana@example.com");
  await expect(panel).toContainText("Oksana");
  await expect(panel).toContainText(/14 March 2026|March 14, 2026/);
  await expect(page.getByRole("navigation", { name: "Settings" })).toHaveCount(0);
  await expect(page.getByTestId("plan-free")).toContainText("Your plan");
  await expect(page.getByTestId("plan-free").getByRole("listitem")).toHaveCount(3);
  await expect(page.getByTestId("plan-pro")).toContainText("Coming soon.");
  const side = (await panel.boundingBox())!;
  expect(side.x).toBe(0);
  expect((await main.boundingBox())!.x).toBeGreaterThanOrEqual(side.width);
  // under 920 the panel goes on top
  await page.setViewportSize({ width: 720, height: 900 });
  await expect.poll(async () => (await panel.boundingBox())!.y + (await panel.boundingBox())!.height <= (await main.boundingBox())!.y).toBe(true);
});

test("a large account nearly full: its numbers with thousands, amber, what to do — and no offer of more to who has Pro (redesign D1)", async ({ page, context }) => {
  await freeAccount(context, 3);
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 212, maxPatterns: 500, photos: 1810 * MB, maxPhotos: 2048 * MB, references: 1680 * MB, projectFiles: 130 * MB, plan: "pro" } }));
  await page.goto("/en/account");
  const space = page.getByTestId("account-space-photos");
  await expect(space).toHaveAttribute("data-level", "high");
  await expect(space).toContainText("1,810 of 2,048 MB");
  await expect(space).toContainText("References 1,680 MB");
  await expect(page.getByTestId("account-space-hint")).toContainText("Almost full.");
  await expect(page.getByTestId("more-space")).toHaveCount(0);
});
