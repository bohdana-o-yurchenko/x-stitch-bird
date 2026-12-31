// The phone and tablet UI (docs/mobile-plan.md). Runs in the `phone` and `tablet` projects only (touch, narrow).
import { expect, test } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";

test("2.4: a dialog is a sheet from the bottom; Android back closes it first, then goes back a page", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.goto("/en/account");
  await page.getByTestId("account-delete").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // a sheet: as wide as the screen, at its bottom, its buttons touch-sized
  const view = page.viewportSize()!;
  await expect.poll(async () => { const b = (await dialog.boundingBox())!; return [Math.round(b.width), Math.round(b.y + b.height)]; }).toEqual([view.width, view.height]);
  expect((await dialog.getByRole("button", { name: "Cancel" }).boundingBox())!.height).toBeGreaterThanOrEqual(47);
  // back: the dialog first, the page after
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/account$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

test("2.4: closing a sheet from the screen leaves the history as it was", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.goto("/en/account");
  const before = await page.evaluate(() => history.length);
  await page.getByTestId("account-delete").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
  expect(before).toBeGreaterThan(0);
});

test("2.8: a file shared to the installed app is kept on the device by its worker, offline too — and the window goes on to /receive", async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/help");
  // the tiny worker serves any visit; installing the app brings the full one
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 30_000 }).toMatch(/\/sw\.js$/);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 90_000 }).toMatch(/\/sw-app\.js$/);
  await page.reload();
  await context.setOffline(true);
  const sent = await page.evaluate(async () => {
    const form = new FormData();
    form.append("files", new File(["<chart/>"], "storks.oxs", { type: "application/octet-stream" }));
    form.append("files", new File(["x"], "photo.jpg", { type: "image/jpeg" }));
    // the share sheet's POST, as Chrome makes it (the worker answers with a redirect to the Received screen)
    const res = await fetch("/share?l=en", { method: "POST", body: form, redirect: "manual" });
    return { type: res.type, status: res.status };
  });
  // a manual redirect is opaque to a page; the entry is what matters
  expect(sent.type).toBe("opaqueredirect");
  const entries = await page.evaluate(() => new Promise<{ name: string; type: string }[][]>((resolve) => {
    const r = indexedDB.open("xbird-inbox", 1);
    r.onsuccess = () => {
      const q = r.result.transaction("files").objectStore("files").getAll();
      q.onsuccess = () => resolve((q.result as { files: { name: string; type: string }[] }[]).map((e) => e.files.map((f) => ({ name: f.name, type: f.type }))));
    };
  }));
  expect(entries).toEqual([[{ name: "storks.oxs", type: "application/octet-stream" }, { name: "photo.jpg", type: "image/jpeg" }]]);
  await context.setOffline(false);
});

// 2.10: the server's text pages (landing, help, privacy, support) fit a phone: nothing sideways, nothing cut off
for (const path of ["/en", "/uk", "/en/help", "/en/help/draw", "/en/privacy", "/en/support", "/uk/help"])
  test(`2.10: ${path} fits the screen — no sideways scroll`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const over = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      const wide = [...document.querySelectorAll<HTMLElement>("body *")].filter((e) => e.getBoundingClientRect().right > w + 1 && getComputedStyle(e).position !== "fixed" && !e.closest("[data-allow-overflow]")).slice(0, 5).map((e) => `${e.tagName}.${e.className} ${Math.round(e.getBoundingClientRect().right)}>${w}`);
      return { scroll: document.documentElement.scrollWidth - w, wide };
    });
    expect(over.scroll, over.wide.join("\n")).toBeLessThanOrEqual(0);
  });

test("3.1: the shell — a bar with ☰ and the page's title; the drawer lists the stitching pages only, marks the current one, closes on Android back first", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context);
  // a laptop-only page: said inside the phone's frame (the stitching pages come into it in 3.2 – 3.5)
  await page.goto("/en/patterns");
  await expect(page.getByTestId("mobile-bar")).toContainText("My designs");
  await page.getByTestId("topbar-menu").click();
  const nav = page.getByTestId("mobile-nav");
  await expect(nav).toBeVisible();
  // the pages a phone has: no Patterns, no editor, no Shopping
  await expect(nav.getByRole("link")).toHaveText(["Projects", "Floss", "Beads", "Fabrics", "My stats", "Account", "This device", "Help"]);
  await expect(nav.getByTestId("nav-projects")).not.toHaveAttribute("aria-current", "page");
  expect((await nav.getByTestId("nav-projects").boundingBox())!.height).toBeGreaterThanOrEqual(47);
  // Android back closes the drawer first
  await page.goBack();
  await expect(page.getByTestId("mobile-drawer")).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/patterns$/);
  // the language keeps the page
  await page.getByTestId("topbar-menu").click();
  await page.getByRole("radio", { name: "Українська" }).click();
  await expect(page).toHaveURL(/\/uk\/patterns$/);
});

// 3.2: Projects and a project
const PROJECT = { id: "project:k7m2x9qa", name: "Storks", patternId: "", status: "active", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1, stitches: 1000, started: Date.now() - 864e5 };
async function stitcher(context: import("@playwright/test").BrowserContext) {
  const server = new SyncServer();
  seed(server, "project", [{ ...PROJECT, patternId: undefined }]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  const account = await signedInAccount(context, { server });
  await patternRoutes(context, server);
  return { server, account };
}

test("3.2: Projects — grouped large rows; a project opens (a tablet keeps the list beside it); the quick log's − / + with its toast and Undo", async ({ page, context }, info) => {
  await stitcher(context);
  await page.goto("/en/projects");
  await expect(page.getByTestId("mobile-bar")).toContainText("Projects");
  await expect(page.getByTestId("group-active")).toContainText("Stitching");
  const row = page.getByTestId("project-row").first();
  await expect(row).toContainText("Storks");
  expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(64);
  await row.getByRole("link", { name: /Open “Storks”/ }).click();
  await expect(page).toHaveURL(/\/en\/projects\/k7m2x9qa$/);
  await expect(page.getByTestId("project-view")).toBeVisible();
  // a tablet has the list beside the project, a phone the project alone
  await expect(page.getByTestId("projects-page")).toHaveCount(info.project.name === "tablet" ? 1 : 0);
  // today's crosses with a thumb: +10, Undo, +10 again
  const stepper = page.getByTestId("quick-stepper");
  await expect(stepper.locator("output")).toHaveText("0");
  expect((await page.getByTestId("quick-stepper-inc").boundingBox())!.height).toBeGreaterThanOrEqual(47);
  await page.getByTestId("quick-stepper-inc").click();
  await expect(stepper.locator("output")).toHaveText("10");
  await expect(page.getByTestId("page-toast")).toContainText("+10 logged for today");
  await page.getByTestId("page-toast").getByRole("button", { name: /Undo/ }).click();
  await expect(stepper.locator("output")).toHaveText("0");
  await page.getByTestId("quick-step").getByRole("radio", { name: "50" }).click();
  await page.getByTestId("quick-stepper-inc").click();
  await expect(stepper.locator("output")).toHaveText("50");
  await page.getByTestId("quick-stepper-dec").click();
  await expect(stepper.locator("output")).toHaveText("0");
});

test("3.2: New project — ＋ in the bar opens it as a full-height sheet", async ({ page, context }) => {
  await stitcher(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const view = page.viewportSize()!;
  await expect.poll(async () => Math.round((await dialog.boundingBox())!.width)).toBe(view.width);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
});

test("3.2: Stats — the year's numbers and the months' chart at full width", async ({ page, context }) => {
  await stitcher(context);
  await page.goto("/en/projects/stats");
  await expect(page.getByTestId("stats-page")).toBeVisible();
  await expect(page.getByTestId("mobile-bar")).toContainText("My stats");
  const view = page.viewportSize()!;
  const box = (await page.getByTestId("stats-page").boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(view.width);
  await expect(page.getByTestId("stats-year")).toBeVisible();
});

// 3.3: Floss / Beads / Fabrics with their Shopping views
const NEEDY = {
  id: "project:need0001", name: "Owls", status: "planned", fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" }, overrides: {}, extra: {}, created: 1, stitches: 1000,
  needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 20 }], beads: [], fabric: { base: "fabric", count: 14, w: 40, h: 30 } },
};
async function stasher(context: import("@playwright/test").BrowserContext) {
  const server = new SyncServer();
  seed(server, "project", [NEEDY]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  const account = await signedInAccount(context, { server });
  await patternRoutes(context, server);
  return { server, account };
}

test("3.3: Floss — the stash view's big − / + for skeins, each with its toast and Undo", async ({ page, context }) => {
  const { server } = await stasher(context);
  await page.goto("/en/threads");
  await expect(page.getByTestId("mobile-bar")).toContainText("Floss");
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("stash-view").getByRole("radio", { name: "Stash" }).click();
  const row = page.locator('[data-testid=stash-row][data-colour="dmc:310"]');
  await expect(row).toBeVisible();
  const stepper = row.getByTestId("stepper-dmc:310");
  await expect(stepper.locator("output")).toHaveText("0");
  expect((await row.getByTestId("stepper-dmc:310-inc").boundingBox())!.height).toBeGreaterThanOrEqual(47);
  await row.getByTestId("stepper-dmc:310-inc").click();
  await expect(stepper.locator("output")).toHaveText("1");
  await expect(page.getByTestId("page-toast")).toContainText("DMC 310");
  await expect.poll(() => server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ skeins: 1 });
  await page.getByTestId("page-toast").getByRole("button", { name: /Undo/ }).click();
  await expect(stepper.locator("output")).toHaveText("0");
});

test("3.3: Floss — the Shopping view lists what is to buy; Ordered puts it on its way, Received brings it into the stash", async ({ page, context }, info) => {
  const { server } = await stasher(context);
  await page.goto("/en/threads");
  await page.getByTestId("stash-view").getByRole("radio", { name: "Shopping" }).click();
  const row = page.locator('[data-testid=shop-row][data-colour="dmc:310"]');
  await expect(row).toBeVisible({ timeout: 15_000 });
  await row.getByTestId("order").click();
  await expect(page.getByTestId("page-toast")).toContainText("Ordered");
  await expect.poll(() => (server.items("stash").get("stash:dmc:310") as { ordered?: unknown } | undefined)?.ordered, { timeout: 15_000 }).toBeTruthy();
  // it left "to buy"; on its way it is under that filter, with Received
  if (info.project.name === "phone") await page.getByTestId("stash-filters").click();
  await page.getByTestId("stash-coming").click();
  if (info.project.name === "phone") await page.getByRole("dialog").getByRole("button", { name: "Show" }).click();
  await expect(row.getByTestId("received")).toBeVisible();
  await row.getByTestId("received").click();
  await expect.poll(() => (server.items("stash").get("stash:dmc:310") as { skeins?: number } | undefined)?.skeins ?? 0, { timeout: 15_000 }).toBeGreaterThan(0);
});

test("3.3: Beads — Preciosa to buy is said in grams on the phone, the same number as on a laptop", async ({ page, context, browser }) => {
  const server = new SyncServer();
  // 500 beads of 10/0, about 91 a gram: 10 g by fives
  seed(server, "project", [{ ...NEEDY, id: "project:beads001", sources: { floss: "kit", beads: "stash" },
    needs: { threads: [], beads: [{ ref: "preciosa:10020", brand: "Preciosa", code: "10020", name: "Natural Transparent", hex: "#CDC173", beads: 500 }], fabric: NEEDY.needs.fabric } }]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  await page.goto("/en/beads");
  await page.getByTestId("stash-view").getByRole("radio", { name: "Shopping" }).click();
  const row = page.locator('[data-testid=shop-row][data-colour="preciosa:10020"]');
  await expect(row).toContainText("To buy 10 g", { timeout: 15_000 });
  const laptop = await browser.newContext({ viewport: { width: 1600, height: 900 }, hasTouch: false, isMobile: false, deviceScaleFactor: 1 });
  await laptop.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(laptop, { server });
  const desk = await laptop.newPage();
  await desk.goto("/en/beads");
  await desk.getByTestId("view-shopping").click();
  // the amount is a field there since the redesign: its number, and the unit beside it
  const buy = desk.locator('[data-testid=order-row][data-ref="preciosa:10020"]').getByTestId("to-buy");
  await expect(buy.getByTestId("to-buy-n")).toHaveValue("10", { timeout: 15_000 });
  await expect(buy).toHaveText("g");
  await laptop.close();
});

test("3.3: Filters — a sheet on a phone, a pane on a tablet; the brand narrows the list; Beads and Fabrics have the same screen", async ({ page, context }, info) => {
  await stasher(context);
  await page.goto("/en/beads");
  await expect(page.getByTestId("mobile-bar")).toContainText("Beads");
  if (info.project.name === "phone") {
    await page.getByTestId("stash-filters").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.goBack();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  } else await expect(page.getByTestId("stash-filter-panel")).toBeVisible();
  await page.goto("/en/fabrics");
  await expect(page.getByTestId("mobile-bar")).toContainText("Fabrics");
  await expect(page.getByTestId("fabrics-page")).toBeVisible();
});

// 3.3: Fabrics — the pieces and what projects lack of them
const LINEN = "fabric:zweigart-3835/100";
const [HELD, FREE] = [`stash:${LINEN}~held`, `stash:${LINEN}~free`];
/** A project on 40 × 30 cm of the linen: with `piece` that piece of the stash is set aside for it, without it lacks one. */
const onLinen = (piece?: string) => ({ ...NEEDY, id: "project:linen001", sources: { floss: "kit", beads: "kit" }, fabric: piece ? { from: "stash", piece } : { from: "stash" },
  needs: { threads: [], beads: [], fabric: { base: "fabric", count: 25, w: 40, h: 30, ref: LINEN } } });
async function linen(context: import("@playwright/test").BrowserContext, project: ReturnType<typeof onLinen>, pieces: string[] = []) {
  const server = new SyncServer();
  seed(server, "project", [project]);
  seed(server, "stash", pieces.map((id, i) => ({ id, what: "fabric", ref: LINEN, w: 35 + 15 * i, h: 50 + 20 * i })));
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  return server;
}
async function fabricRow(page: import("@playwright/test").Page, view: "Stash" | "Shopping") {
  await page.goto("/en/fabrics");
  await page.getByTestId("stash-view").getByRole("radio", { name: view }).click();
  if (view === "Stash") await page.getByTestId("thread-search").fill("100");
  return page.locator(`[data-testid=${view === "Stash" ? "stash" : "shop"}-row][data-colour="${LINEN}"]`);
}

test("3.3: Fabrics — the stash filters are named as on a laptop", async ({ page, context }, info) => {
  await linen(context, onLinen());
  await page.goto("/en/fabrics");
  await expect(page.getByTestId("fabrics-page")).toBeVisible();
  if (info.project.name === "phone") await page.getByTestId("stash-filters").click();
  await expect(page.getByTestId("stash-filter-panel").getByRole("group").last().getByRole("button")).toHaveText(["In my stash", "To buy", "On its way", "Set aside", "Free"]);
});

test("3.3: Fabrics — the sheet for a new piece has a Close button", async ({ page, context }) => {
  await linen(context, onLinen());
  await (await fabricRow(page, "Stash")).getByTestId(`stepper-${LINEN}-inc`).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("3.3: Fabrics — − takes a free piece, never one set aside for a project", async ({ page, context }) => {
  const server = await linen(context, onLinen(HELD), [HELD, FREE]);
  const row = await fabricRow(page, "Stash");
  const stepper = row.getByTestId(`stepper-${LINEN}`);
  await expect(stepper.locator("output")).toHaveText("2");
  await row.getByTestId(`stepper-${LINEN}-dec`).click();
  await expect(stepper.locator("output")).toHaveText("1");
  await expect.poll(() => [...server.items("stash").keys()], { timeout: 15_000 }).toEqual([HELD]);
  // only the set-aside one is left
  await expect(row.getByTestId(`stepper-${LINEN}-dec`)).toBeDisabled();
  await expect(row.getByTestId(`stepper-${LINEN}-inc`)).toBeEnabled();
});

test("3.3: Fabrics — Order asks for a cut the chart fits on, not its very size", async ({ page, context }) => {
  const server = await linen(context, onLinen());
  const row = await fabricRow(page, "Shopping");
  await row.getByTestId("order").click({ timeout: 15_000 });
  await expect(page.getByTestId("page-toast")).toContainText("35×50");
  await expect.poll(() => [...server.items("stash").values()], { timeout: 15_000 }).toMatchObject([{ ref: LINEN, w: 35, h: 50, ordered: true }]);
});

// 3.4: Account and This device
test("3.4: Account — one column of cards: who, the room, this device, the version; Sign out and Delete are touch-sized; This device is in the drawer too", async ({ page, context }) => {
  await stitcher(context);
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 3, maxPatterns: 500, photos: 1048576, maxPhotos: 2147483648, plan: "pro" } }));
  await page.goto("/en/account");
  await expect(page.getByTestId("mobile-bar")).toContainText("Account");
  await expect(page.getByTestId("account-email")).toHaveText("e2e@example.com");
  await expect(page.getByTestId("account-space")).toBeVisible();
  await expect(page.getByTestId("device-card")).toContainText("This device");
  await expect(page.getByTestId("account-page")).toContainText("пташечка 3.0.3");
  expect((await page.getByTestId("sign-out").boundingBox())!.height).toBeGreaterThanOrEqual(47);
  // Delete asks first, in a sheet; back closes it
  await page.getByTestId("account-delete").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // This device, from the drawer
  await page.getByTestId("topbar-menu").click();
  await page.getByTestId("nav-device").click();
  await expect(page).toHaveURL(/\/en\/account#device$/);
});

// 3.5: Received files — what was shared to the app, from its inbox
import { readFileSync } from "node:fs";
import { fixture } from "./helpers";

/** Puts a share in the page's inbox, as the worker does, and returns its id. */
async function share(page: import("@playwright/test").Page, files: { name: string; type: string; text?: string; base64?: string }[]) {
  return page.evaluate(async (list) => {
    const id = `t${Date.now().toString(36)}`;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("xbird-inbox", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("files", { keyPath: "id" });
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const blobs = list.map((f) => ({ name: f.name, type: f.type, blob: new Blob([f.base64 ? Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0)) : f.text ?? ""], { type: f.type }) }));
    await new Promise<void>((resolve) => {
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put({ id, at: Date.now(), files: blobs });
      tx.oncomplete = () => resolve();
    });
    db.close();
    return id;
  }, files);
}

test("3.5: Received — a shared .oxs becomes a new project (the dialog, a sheet, taken from the inbox once); a picture, an unknown file and an empty inbox are each said", async ({ page, context }) => {
  const { server } = await stitcher(context);
  await page.goto("/en/projects");
  const oxs = readFileSync(fixture("1.oxs"), "utf8");
  const id = await share(page, [{ name: "storks.oxs", type: "application/octet-stream", text: oxs }, { name: "photo", type: "", base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" }, { name: "notes.csv", type: "text/csv", text: "a,b" }]);
  await page.goto(`/en/receive?id=${id}`);
  await expect(page.getByTestId("mobile-bar")).toContainText("Received");
  const cards = page.getByTestId("received-file");
  await expect(cards).toHaveCount(3);
  await expect(cards.filter({ hasText: "storks.oxs" })).toHaveAttribute("data-kind", "pattern");
  await expect(cards.filter({ hasText: "photo" })).toHaveAttribute("data-kind", "picture");
  await expect(cards.filter({ hasText: "notes.csv" }).getByTestId("received-unknown")).toBeVisible();
  // a pattern: new project from it
  await cards.filter({ hasText: "storks.oxs" }).getByTestId("received-new").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const view = page.viewportSize()!;
  await expect.poll(async () => Math.round((await dialog.boundingBox())!.width)).toBe(view.width);
  await dialog.getByRole("button", { name: /Create|Add|Save/ }).last().click();
  await expect(page).toHaveURL(/\/en\/projects\/[a-z0-9]+$/, { timeout: 15_000 });
  await expect.poll(() => [...server.items("project").values()].some((p) => (p as { file?: { name?: string } }).file?.name === "storks.oxs"), { timeout: 15_000 }).toBe(true);
  // taken once: the same address again has nothing
  await page.goto(`/en/receive?id=${id}`);
  await expect(page.getByTestId("received-empty")).toBeVisible();
  await page.goto("/en/receive");
  await expect(page.getByTestId("received-empty")).toBeVisible();
});

test("3.5: Received — a shared picture is added as a project's photo (offline too)", async ({ page, context }) => {
  const { server } = await stitcher(context);
  await page.goto("/en/projects");
  const id = await share(page, [{ name: "kit.png", type: "image/png", base64: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" }]);
  await page.goto(`/en/receive?id=${id}`);
  await page.getByTestId("received-photo").click();
  await expect(page.getByTestId("pick-project")).toBeVisible();
  await page.getByTestId("pick-project-row").first().click();
  await expect(page).toHaveURL(/\/en\/projects\/k7m2x9qa$/);
  await expect.poll(() => String((server.items("project").get("project:k7m2x9qa") as { image?: string } | undefined)?.image ?? ""), { timeout: 15_000 }).toMatch(/^img:/);
});

// 3.7: the installed app on Android
import { asInstalled } from "./account";

test("3.7: in a browser tab This device says how to install on a phone (⋮ ▸ Install app); in the app's own window it says so, with the version", async ({ page, context }) => {
  await stitcher(context);
  await page.goto("/en/account");
  await expect(page.getByTestId("device-card")).toContainText("Tap the browser menu");
  await expect(page.getByTestId("device-card")).toContainText("Install app");
  // the manifest the phone's install sheet reads: any orientation, the real screens, a share target
  const m = await (await page.request.get("/en/manifest.webmanifest")).json();
  expect([m.orientation, m.display, m.screenshots.length, m.share_target.method]).toEqual(["any", "standalone", 3, "POST"]);
  for (const s of m.screenshots) expect((await page.request.get(s.src)).headers()["content-type"]).toBe("image/png");
  const app = await context.newPage();
  await asInstalled(context);
  await app.goto("/en/account");
  await expect(app.getByTestId("device-installed")).toContainText("Version");
  await expect(app.getByTestId("device-card").getByTestId("device-install")).toHaveCount(0);
});

// 3.8: the end-to-end flows of the whole
import { gzipSync } from "node:zlib";

test("3.8: a progress file shared to the app is imported into a project — its days logged, the project's start moved back", async ({ page, context }) => {
  const { server } = await stitcher(context);
  await page.goto("/en/projects");
  const xml = `<?xml version="1.0"?><chart_progress xmlns="http://xrestyky.com/2025/chart_progress"><properties charttitle="Storks" chartwidth="40" chartheight="40" stitchesperinch="14"/><fullstitches>${
    [["2026-10-12", 3], ["2026-10-21", 2]].map(([d, n]) => Array.from({ length: Number(n) }, (_, i) => `<stitch x="${i}" y="1" palindex="1" stitched_time="${d}T10:00:00"/>`).join("")).join("")
  }</fullstitches></chart_progress>`;
  const id = await share(page, [{ name: "storks.opgz", type: "application/octet-stream", base64: gzipSync(Buffer.from(xml)).toString("base64") }]);
  await page.goto(`/en/receive?id=${id}`);
  const card = page.getByTestId("received-file");
  await expect(card).toHaveAttribute("data-kind", "progress");
  await expect(card).toContainText("2 days stitched, 5 crosses");
  await card.getByTestId("received-import").click();
  await page.getByTestId("pick-project-row").first().click();
  await expect(page).toHaveURL(/\/en\/projects\/k7m2x9qa$/);
  await expect(page.getByTestId("page-toast")).toContainText("Хрестики");
  await expect.poll(() => [...server.items("progress").values()].map((p) => (p as unknown as { day: string }).day).sort(), { timeout: 15_000 }).toEqual(["2026-10-12", "2026-10-21"]);
});

test("3.8: offline → a change on the phone → online → synced (the badge says Offline and what waits, then Synced)", async ({ page, context }) => {
  const { server } = await stasher(context);
  await page.goto("/en/threads");
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("stash-view").getByRole("radio", { name: "Stash" }).click();
  const row = page.locator('[data-testid=stash-row][data-colour="dmc:310"]');
  await expect(row).toBeVisible();
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", /synced|syncing/, { timeout: 15_000 });
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await row.getByTestId("stepper-dmc:310-inc").click();
  await expect(row.getByTestId("stepper-dmc:310").locator("output")).toHaveText("1");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "offline");
  expect(server.items("stash").has("stash:dmc:310")).toBe(false);
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => server.items("stash").get("stash:dmc:310"), { timeout: 20_000 }).toMatchObject({ skeins: 1 });
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 20_000 });
});
