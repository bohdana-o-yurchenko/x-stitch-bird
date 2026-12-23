// The redesign's inventory pictures (docs/redesign-inventory.md): every surface looks.spec.ts has none of, light,
// English, on the same sample account. Not a test — only with REDESIGN_PICTURES=1; kept out of git.
//   REDESIGN_PICTURES=1 pnpm exec playwright test redesign --project=desktop
//   REDESIGN_PICTURES=1 NEXT_PUBLIC_MOBILE_SCREENS=1 pnpm exec playwright test redesign --project=desktop
// The second run takes the phone and tablet screens (they exist only in that build).
import { expect, devices, test, type Page } from "@playwright/test";
import { MOBILE_SCREENS } from "../../src/core/nav/formFactor";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { dragCells, editorState, fileAction, fixture, openEditor } from "./helpers";
import { NOW, sample, seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

async function shot(page: Page, name: string) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  // entrances over; a loop never ends
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
  await page.screenshot({ path: `docs/redesign-pictures/${name}.png` });
}

interface Who { admin?: boolean; stitch?: boolean; mode?: "stitch" | "design"; server?: ReturnType<typeof sample>; fresh?: boolean }

/** Signed in to the sample account (not yet anywhere). */
async function account(page: Page, o: Who = {}) {
  const context = page.context();
  if (!o.fresh) await seen(context);
  await context.addInitScript((m) => localStorage.setItem("xbird.mode", m), o.mode ?? "stitch");
  const server = o.server ?? sample();
  const user = o.admin ? { id: "u", email: "e2e@example.com", role: "admin" } : undefined;
  const a = await signedInAccount(context, { server, stitch: o.stitch, user });
  await patternRoutes(context, server);
  return a;
}

async function go(page: Page, path: string, o: Who = {}) {
  await account(page, o);
  await page.goto(`/en${path}`);
  await page.waitForLoadState("networkidle");
}

async function signedOut(page: Page, path: string) {
  await seen(page.context());
  await page.context().route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.context().route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await page.goto(`/en${path}`);
  await page.waitForLoadState("networkidle");
}

async function editor(page: Page) {
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page);
  await page.waitForLoadState("networkidle");
}

/** The sample account's project, as the server holds it. */
const projectRecord = (server: ReturnType<typeof sample>) => server.pull(0).records.find((r) => r.kind === "project")!.data as Record<string, unknown> & { id: string };
const see = (page: Page, id: string) => expect(page.getByTestId(id).first()).toBeVisible();
const press = (page: Page, id: string) => page.getByTestId(id).first().click();
const item = (page: Page, name: string | RegExp) => page.getByRole("menuitem", { name }).first().click();
const run = (page: Page, fn: string) => editorState(page, `(ed) => (${fn}, 0)`);
const dialog = async (page: Page, what: string) => {
  await run(page, `ed.openDialog(${what})`);
  await expect(page.getByRole("dialog").first()).toBeVisible();
};
const project = (page: Page) => go(page, "/projects/look0001");
const choose = async (page: Page, open: () => Promise<unknown>, file: string) => {
  const chooser = page.waitForEvent("filechooser");
  await open();
  await (await chooser).setFiles(file);
};
/** A route that never answers: what a page shows while it waits. */
const hang = () => new Promise<void>(() => {});

type Take = (page: Page) => Promise<unknown>;

const LAPTOP: Record<string, Take> = {
  // ——— public pages ———
  landing: (p) => signedOut(p, ""),
  "start-signed-out": async (p) => { await signedOut(p, "/start?sign-in=1"); await see(p, "sign-in-first"); },
  help: async (p) => { await signedOut(p, "/help"); await see(p, "help"); },
  "help-page": async (p) => { await signedOut(p, "/help"); await p.locator('main a[href*="/help/"]').first().click(); await p.waitForURL(/help\/.+/); await p.waitForLoadState("networkidle"); },
  support: async (p) => { await signedOut(p, "/support"); await see(p, "support"); },
  privacy: async (p) => { await signedOut(p, "/privacy"); await see(p, "privacy"); },
  "sign-in-first": async (p) => { await signedOut(p, "/projects"); await see(p, "sign-in-first"); },
  "not-found": async (p) => { await signedOut(p, "/nothing-here"); await see(p, "not-found"); },
  "not-for-you": async (p) => { await go(p, "/projects", { stitch: false, mode: "design" }); await see(p, "not-for-you"); },
  received: (p) => go(p, "/receive"),
  "account-unreachable": async (p) => {
    await account(p);
    await p.context().route("**/api/account/access", hang);
    await p.goto("/en/projects");
    await expect(p.getByTestId("account-unreachable")).toBeVisible({ timeout: 15_000 });
  },
  // ——— admin ———
  usage: async (p) => {
    await account(p, { admin: true });
    await p.context().route(/\/api\/stats/, (r) => r.fulfill({ json: [{ feature: "editor.open", clicksOut: 40, keysOut: 0, clicksIn: 80, keysIn: 0 }, { feature: "file.print", clicksOut: 11, keysOut: 2, clicksIn: 18, keysIn: 4 }] }));
    await p.goto("/en/stats");
    await see(p, "stats-page");
    await p.waitForLoadState("networkidle");
  },
  access: async (p) => {
    await account(p, { admin: true });
    await p.context().route("**/api/admin/access?*", (r) => r.fulfill({ json: [{ userId: "u2", email: "maker@example.com", created: NOW, plan: "free", grants: [{ role: "design" }] }] }));
    await p.goto("/en/access");
    await see(p, "access-row");
  },
  // ——— projects ———
  "projects-loading": async (p) => { await account(p); await p.context().route("**/api/sync/pull*", hang); await p.goto("/en/projects"); await see(p, "projects-loading"); },
  "projects-empty": async (p) => { const { SyncServer } = await import("../support/syncServer"); await go(p, "/projects", { server: new SyncServer() }); await see(p, "projects-empty"); },
  "projects-by-readiness": async (p) => { await go(p, "/projects"); await p.getByTestId("projects-group-by").selectOption("readiness"); },
  "projects-by-maker": async (p) => { await go(p, "/projects"); await p.getByTestId("projects-group-by").selectOption("maker"); },
  "projects-view-rows": async (p) => { await go(p, "/projects"); await p.getByTestId("projects-view-list").click(); },

  "project-menu": async (p) => { await project(p); await p.getByTitle(/More for/).first().click(); await expect(p.getByRole("menu")).toBeVisible(); },
  "project-delete": async (p) => { await project(p); await p.getByTitle(/More for/).first().click(); await item(p, /Delete/); await expect(p.getByRole("dialog")).toBeVisible(); },
  "project-status-menu": async (p) => { await project(p); await press(p, "project-status"); await expect(p.getByRole("menu")).toBeVisible(); },
  celebration: async (p) => { await project(p); await press(p, "project-status"); await press(p, "status-done"); await see(p, "celebration"); await p.waitForTimeout(2500); },
  leftovers: async (p) => {
    // leftovers are offered only for what came from a kit
    const server = sample();
    const rec = server.pull(0).records.find((r) => r.kind === "project")!.data as Record<string, unknown> & { id: string };
    server.push("project", rec.id, { ...rec, sources: { floss: "kit", beads: "kit" } }, 1, ["kit"], "seed");
    await go(p, "/projects/look0001", { server });
    await press(p, "project-status"); await press(p, "status-done"); await press(p, "celebrate-leftovers"); await see(p, "leftovers-dialog");
  },
  "log-day": async (p) => { await project(p); await press(p, "diary-add"); await press(p, "add-day"); await see(p, "log-dialog"); },
  "log-days": async (p) => { await project(p); await press(p, "diary-add"); await press(p, "add-days"); await see(p, "days-dialog"); },
  "project-diary": async (p) => { await project(p); await p.getByTestId("diary").scrollIntoViewIfNeeded(); },
  "project-materials": async (p) => { await project(p); await p.getByTestId("project-fabric").scrollIntoViewIfNeeded(); },
  "project-to-get": async (p) => { await project(p); await p.getByTestId("project-extras").scrollIntoViewIfNeeded(); },
  "project-to-buy": async (p) => { await project(p); await press(p, "filter-buy"); await p.getByTestId("readiness").scrollIntoViewIfNeeded(); },
  "project-fabric-menu": async (p) => { await project(p); await press(p, "project-fabric-menu"); await expect(p.getByRole("menu")).toBeVisible(); },
  "fabric-pick": async (p) => { await project(p); await press(p, "project-fabric-menu"); await press(p, "project-fabric-pick"); await see(p, "fabric-pick-list"); },
  "base-dialog": async (p) => { await project(p); await press(p, "project-fabric-menu"); await press(p, "project-base"); await see(p, "base-dialog"); },
  "change-colours": async (p) => { await project(p); await p.getByRole("button", { name: "Change the colours…" }).first().click(); await expect(p.getByRole("dialog")).toBeVisible(); },
  "colour-source-menu": async (p) => { await project(p); await p.getByTestId("row-floss").first().getByTestId("from").click(); await expect(p.getByRole("menu")).toBeVisible(); },
  "take-dialog": async (p) => { await project(p); await p.getByTestId("project-materials").or(p.getByTestId("project-view")).getByRole("radio", { name: "kit", exact: true }).nth(1).click(); await p.getByRole("button", { name: "Take from the stash…" }).first().click(); await expect(p.getByRole("dialog")).toBeVisible(); },
  prices: async (p) => { await project(p); await press(p, "project-prices"); await see(p, "prices-dialog"); },
  "maker-pick": async (p) => { await project(p); await p.getByTestId("project-maker").click(); },
  "date-picker": async (p) => { await project(p); await p.getByTestId("event-date").first().click(); await see(p, "calendar-prev"); },
  "stats-month": async (p) => { await go(p, "/projects/stats"); await press(p, "stats-view-month"); await see(p, "stats-month-calendar"); },
  "share-month": async (p) => { await go(p, "/projects/stats"); await press(p, "stats-view-month"); await press(p, "share-month"); await see(p, "share-dialog"); },
  // ——— floss, beads, fabrics ———
  "floss-empty-search": async (p) => { await go(p, "/threads"); await p.getByTestId("thread-search").fill("zzzz"); await see(p, "list-empty"); },
  "floss-stash-file-menu": async (p) => { await go(p, "/threads"); await p.getByTestId("view-compact").click(); await press(p, "stash-file"); await expect(p.getByRole("menu")).toBeVisible(); },
  "floss-loading": async (p) => { await account(p); await p.context().route("**/api/sync/pull*", hang); await p.goto("/en/threads"); await p.getByTestId("view-compact").click(); await p.waitForTimeout(800); },
  "floss-own-colour": async (p) => { await go(p, "/threads"); await p.getByRole("button", { name: "+ Floss" }).click(); await see(p, "thread-dialog"); },
  "fabric-own": async (p) => { await go(p, "/fabrics"); await press(p, "fabric-add"); await see(p, "fabric-dialog"); },
  "brand-menu": async (p) => {
    const server = sample();
    seed(server, "floss", [{ id: "custom:plum", kind: "thread", brand: "Homemade", code: "1", name: "Plum", hex: "#663366" }]);
    await go(p, "/threads", { server });
    await p.getByTestId("thread-brands").getByRole("button", { name: /^Homemade/ }).click();
    await p.getByRole("button", { name: "Rename Homemade" }).click();
    await expect(p.getByRole("dialog")).toBeVisible();
  },
  "add-piece-menu": async (p) => { await go(p, "/fabrics"); await p.getByTestId("view-compact").click(); await press(p, "add-piece"); },
  "ordering-change-amount": async (p) => {
    const server = sample();
    seed(server, "stash", [{ id: "stash:order", what: "thread", ref: "dmc:321", skeins: 0, metres: 0, ordered: { skeins: 2 } }]);
    await go(p, "/threads", { server });
    await p.getByTestId("view-shopping").click();
    await p.getByTestId("ordering").getByTitle(/More for/).first().click();
    await item(p, /Change/);
    await see(p, "change-amount");
  },
  // ——— my designs ———
  "designs-loading": async (p) => { await account(p, { mode: "design" }); await p.context().route(/\/api\/(patterns|sync)/, hang); await p.goto("/en/patterns"); await p.waitForTimeout(800); },
  "designs-empty": async (p) => { const { SyncServer } = await import("../support/syncServer"); await go(p, "/patterns", { mode: "design", server: new SyncServer() }); await see(p, "home-empty"); },
  "design-menu": async (p) => { await go(p, "/patterns", { mode: "design" }); await p.getByTitle(/More for/).first().click(); await expect(p.getByRole("menu")).toBeVisible(); },
  "design-rename": async (p) => { await go(p, "/patterns", { mode: "design" }); await p.getByTitle(/More for/).first().click(); await item(p, /Rename/); await see(p, "rename-input"); },
  "design-delete": async (p) => { await go(p, "/patterns", { mode: "design" }); await p.getByTitle(/More for/).first().click(); await item(p, /Delete/); await expect(p.getByRole("dialog")).toBeVisible(); },
  "design-photos": async (p) => { await go(p, "/patterns", { mode: "design" }); await p.getByTitle(/More for/).first().click(); await item(p, /References/); await expect(p.getByRole("dialog")).toBeVisible(); },
  "new-design-menu": async (p) => { await go(p, "/patterns", { mode: "design" }); await p.getByTestId("home-new").getByRole("button").click(); await expect(p.getByRole("menu")).toBeVisible(); },
  // ——— account and app ———
  "delete-account": async (p) => { await go(p, "/account"); await press(p, "account-delete"); await see(p, "account-delete-email"); },
  "sync-reset": async (p) => { await go(p, "/threads"); await press(p, "sync-button"); await press(p, "sync-reset"); await see(p, "sync-reset-dialog"); },
  "session-menu": async (p) => { await go(p, "/projects"); await press(p, "account"); },
  "whats-new": async (p) => { await editor(p); await dialog(p, `{ type: "changelog" }`); },
  "tip-of-day": async (p) => {
    await editor(p);
    await run(p, `ed.store.setState({ tipCard: "open" })`);
    await see(p, "tip-card");
  },
  guide: async (p) => {
    await p.route("**/api/**", (r) => r.fulfill({ json: [] }));
    await p.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
    await openEditor(p, "en", { firstVisit: true });
    await see(p, "guide");
  },
  toast: async (p) => { await project(p); await p.getByTestId("quick-log").fill("100"); await press(p, "quick-log-add"); await see(p, "page-toast"); },
  offline: async (p) => { await go(p, "/projects"); await p.context().setOffline(true); await press(p, "sync-button"); },
  "not-saved": async (p) => { await account(p).then((a) => a.fail(100)); await p.goto("/en/projects/look0001"); await p.waitForLoadState("networkidle"); await press(p, "star"); await p.waitForTimeout(1500); await press(p, "sync-button"); },
  // ——— editor ———
  "dialog-specials": async (p) => { await editor(p); await dialog(p, `{ type: "specials" }`); },
  "dialog-delete-entry": async (p) => { await editor(p); await dialog(p, `{ type: "deleteEntry", index: ed.doc.key.findIndex((e, i) => i > 0 && e), count: 120 }`); },
  "dialog-mirror": async (p) => { await editor(p); await dialog(p, `{ type: "mirrorFromCentre" }`); },
  "dialog-extend": async (p) => { await editor(p); await dialog(p, `{ type: "extendCanvas" }`); },
  "dialog-large-photo": async (p) => { await editor(p); await dialog(p, `{ type: "largePhoto", w: 9000, h: 7000, answer: () => {} }`); },
  "dialog-pk-issues": async (p) => { await editor(p); await dialog(p, `{ type: "patternKeeper", issues: [{ kind: "half", count: 4 }, { kind: "bead", count: 56 }] }`); },
  "dialog-text-fallback": async (p) => { await editor(p); await dialog(p, `{ type: "textFallback", ext: "oxs", text: "<chart />" }`); },
  "dialog-room": async (p) => { await editor(p); await dialog(p, `{ type: "room", check: { ok: false, reason: "space", used: 157286400, max: 157286400, size: 4194304 }, local: false }`); },
  "dialog-pdf-intro": async (p) => { await editor(p); await dialog(p, `{ type: "pdfPatternIntro" }`); },
  "dialog-pdf-unreadable": async (p) => { await editor(p); await dialog(p, `{ type: "pdfUnreadable", name: "pages.pdf" }`); },
  "dialog-file-choice": async (p) => { await editor(p); await dialog(p, `{ type: "fileChoice" }`); },
  "dialog-same-pattern": async (p) => { await editor(p); await dialog(p, `{ type: "samePattern", name: "Great tit", age: "older", answer: () => {} }`); },
  "dialog-unmatched": async (p) => { await editor(p); await dialog(p, `{ type: "unmatchedColours", count: 3, answer: () => {} }`); },
  "dialog-live-conflict": async (p) => { await editor(p); await run(p, `ed.openDialog({ type: "liveConflict", theirs: { rev: 2, doc: ed.toFile ? ed.toFile() : ed.doc } })`); },
  "dialog-keep-pattern": async (p) => { await editor(p); await dialog(p, `{ type: "keepPattern", then: { command: "file.chooseFile" } }`); },
  "dialog-drop": async (p) => { await editor(p); await run(p, `ed.openDialog({ type: "dropChoice", file: new File([""], "photo.png", { type: "image/png" }) })`); await see(p, "drop-choices"); },
  "dialog-image-import": async (p) => { await editor(p); await choose(p, () => fileAction(p, "New", "From a photo…"), fixture("underlay.png")); await expect(p.getByRole("dialog")).toBeVisible(); },
  straighten: async (p) => { await editor(p); await press(p, "rail-references"); await choose(p, () => press(p, "underlay-add"), fixture("underlay.png")); await see(p, "straighten-canvas"); },
  "underlay-panel": async (p) => {
    await editor(p); await press(p, "rail-references"); await choose(p, () => press(p, "underlay-add"), fixture("underlay.png"));
    await p.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click(); await see(p, "underlay-panel");
  },
  "reference-window": async (p) => { await editor(p); await press(p, "rail-references"); await choose(p, () => press(p, "ref-window-add"), fixture("underlay.png")); await see(p, "reference-window"); },
  "dialog-pdf-page": async (p) => { await editor(p); await press(p, "rail-references"); await choose(p, () => press(p, "underlay-add"), fixture("pages.pdf")); await see(p, "pdf-pages"); },
  "pdf-chart-grids": async (p) => { await editor(p); await choose(p, async () => { await fileAction(p, "New", "From a PDF chart…"); await p.getByRole("button", { name: "Choose a PDF…" }).click(); }, fixture("other-app-chart-messy.pdf")); await see(p, "pdf-chart-grids"); },
  "pdf-chart-key": async (p) => {
    await LAPTOP["pdf-chart-grids"]!(p);
    const d = p.getByRole("dialog"), next = d.getByRole("button", { name: "Next", exact: true });
    await next.click(); await p.getByLabel("Stitch them like the rest").check(); await next.click(); await see(p, "pdf-viewer-mark"); await p.waitForTimeout(4000);
  },
  "stage-groups": async (p) => { await editor(p); await press(p, "groups-toggle"); await see(p, "groups-pop"); },
  "match-bar": async (p) => {
    await editor(p); await press(p, "rail-references"); await choose(p, () => press(p, "underlay-add"), fixture("underlay.png"));
    await p.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click(); await p.keyboard.press("Escape"); await press(p, "match-start");
    await dragCells(p, [5, 5], [5, 5]); await p.waitForTimeout(1500);
  },
  "selection-replace": async (p) => { await editor(p); await run(p, `ed.commands.run("selection.all")`); },
  "colour-picker": async (p) => { await editor(p); await run(p, `ed.commands.run("key.add")`); await see(p, "key-form"); await p.getByTestId("brand-tabs").scrollIntoViewIfNeeded(); },
  "symbol-picker": async (p) => { await editor(p); await run(p, `ed.commands.run("key.add")`); await press(p, "symbol-button"); },
  "symbol-drawer": async (p) => { await editor(p); await run(p, `ed.commands.run("key.add")`); await press(p, "symbol-button"); await press(p, "symbol-draw"); await see(p, "symbol-drawer"); },
  "special-picker": async (p) => {
    await editor(p);
    await run(p, `ed.doc.specialsOn = ["smyrna2"], ed.changed({ keys: true }), ed.commands.run("key.add")`);
    await p.getByTestId("key-form").locator('[data-kind="special"]').click(); await see(p, "special-picker");
  },
  "special-editor": async (p) => { await go(p, "/stitches", { mode: "design" }); await press(p, "stitch-new"); await see(p, "special-editor"); },
  "blend-finder": async (p) => { await editor(p); await run(p, `ed.commands.run("key.add")`); await see(p, "key-form"); await p.getByTestId("key-form").getByRole("button", { name: "Blend", exact: true }).or(p.getByTestId("key-form").getByRole("radio", { name: "Blend", exact: true })).first().click(); await p.getByText("Find a blend for a colour").click(); await p.waitForTimeout(500); },
  "check-results": async (p) => { await editor(p); await press(p, "rail-checks"); await p.getByTestId("checks-panel").getByRole("checkbox").first().check(); await press(p, "checks-run"); await see(p, "checks-results"); },
  "reader-check-results": async (p) => {
    await go(p, "/check", { mode: "design" });
    await press(p, "check-tab-oxs");
    await press(p, "check-item-1"); await press(p, "check-ok"); await press(p, "check-results");
    await see(p, "check-results-dialog");
  },
  // ——— states a mock can force ———
  "sign-in-code": async (p) => {
    await signedOut(p, "/start?sign-in=1");
    await p.context().route("**/api/auth/email-otp/send-verification-otp*", (r) => r.fulfill({ json: { success: true } }));
    await press(p, "sign-in-email");
    await p.getByTestId("sign-in-email").fill("maker@example.com");
    await press(p, "sign-in-submit");
    await see(p, "sign-in-code");
  },
  "session-expired": async (p) => {
    const a = await account(p); a.fail(100);
    await p.goto("/en/projects/look0001"); await p.waitForLoadState("networkidle");
    await press(p, "star"); await p.waitForTimeout(1000);
    await p.context().route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
    await p.reload(); await see(p, "sign-in-dialog");
  },
  "sign-out-waiting": async (p) => {
    const a = await account(p); a.fail(100);
    await p.goto("/en/projects/look0001"); await p.waitForLoadState("networkidle");
    await press(p, "star"); await p.waitForTimeout(1000);
    await press(p, "account"); await item(p, /Sign out/); await expect(p.getByRole("dialog")).toBeVisible();
  },
  "sync-problems": async (p) => {
    const a = await account(p);
    await p.goto("/en/projects/look0001"); await p.waitForLoadState("networkidle");
    a.answer(400, { error: "invalid" });
    await press(p, "star"); await p.waitForTimeout(1500); await press(p, "sync-button"); await see(p, "sync-panel");
  },
  "sync-panel-installed": async (p) => { await asInstalled(p.context()); await go(p, "/projects"); await press(p, "sync-button"); await see(p, "sync-panel"); },
  "offline-page": async (p) => {
    await seen(p.context());
    await p.goto("/en/help"); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload();
    await p.context().setOffline(true); await p.goto("/en/patterns").catch(() => {}); await see(p, "offline-page");
  },
  "stash-import": async (p) => {
    await go(p, "/threads"); await p.getByTestId("view-compact").click(); await press(p, "stash-file");
    const chooser = p.waitForEvent("filechooser"); await item(p, /Import from a file/);
    await (await chooser).setFiles({ name: "stash.csv", mimeType: "text/csv", buffer: Buffer.from("kind,brand,code,skeins,metres\nfloss,DMC,310,2,0\nfloss,DMC,321,1,0\n") });
    await expect(p.getByRole("dialog")).toBeVisible();
  },
  "live-bar": async (p) => {
    await account(p, { mode: "design" });
    await p.goto("/en/editor?open=bird"); await p.waitForFunction(() => window.__xbird?.state.ready === true); await p.waitForTimeout(1000);
    const second = await p.context().newPage();
    await second.goto("/en/editor?open=bird"); await second.waitForFunction(() => window.__xbird?.state.ready === true); await second.waitForTimeout(1500);
    for (const q of [second, p]) if (await q.getByTestId("live-bar").isVisible()) { await q.bringToFront(); await q.screenshot({ path: "docs/redesign-pictures/live-bar.png" }); return; }
    throw new Error("no live bar");
  },
  "project-with-pattern": async (p) => {
    const server = sample(), rec = projectRecord(server);
    server.push("project", rec.id, { ...rec, patternId: "bird" }, 1, ["link"], "seed");
    await go(p, "/projects/look0001", { server }); await see(p, "project-files");
  },
  "project-finished": async (p) => {
    const server = sample(), rec = projectRecord(server);
    server.push("project", rec.id, { ...rec, status: "done", finished: Date.parse(NOW) }, 1, ["done"], "seed");
    await go(p, "/projects/look0001", { server }); await see(p, "project-view");
  },
  "projects-many": async (p) => {
    const server = sample(), rec = projectRecord(server);
    const statuses = ["active", "active", "active", "paused", "planned", "gathered", "kitting", "wish", "done", "done", "active", "wish"];
    seed(server, "project", statuses.map((status, i) => ({
      ...rec, id: `project:many${String(i).padStart(4, "0")}`, status, starred: i < 2, maker: i % 2 ? "Чарівна Мить" : "Dimensions",
      name: i % 3 === 0 ? "Дуже довга назва вишивки — лелеки над весняним озером із човном і очеретом" : `Sampler ${i + 1}`,
      ...(status === "done" ? { finished: Date.parse(NOW) } : {}),
    })));
    await go(p, "/projects", { server }); await see(p, "projects-page");
  },
  "focus-full": async (p) => {
    const server = sample(), rec = projectRecord(server);
    seed(server, "project", ["Winter fox", "Rowan", "Heron"].map((name, i) => ({ ...rec, id: `project:fox000${i}`, name, starred: i < 2 })));
    await go(p, "/projects/fox0002", { server });
    await press(p, "star"); await see(p, "focus-replace");
  },
  tooltip: async (p) => { await editor(p); await p.getByTestId("toolbar").getByRole("button").nth(3).hover(); await p.waitForTimeout(1200); await p.screenshot({ path: "docs/redesign-pictures/tooltip.png" }); },
};

const PHONE: Record<string, Take> = {
  "received-pick-project": async (p) => { await PHONE["received-files"]!(p); await press(p, "received-attach"); await see(p, "pick-project"); },
  "add-piece": async (p) => { await go(p, "/fabrics"); await p.getByTestId("stash-view").getByText("Stash").click(); await p.getByTestId("stash-row").first().getByRole("button", { name: /Add to/ }).click(); await expect(p.getByRole("dialog")).toBeVisible(); },
  projects: async (p) => { await go(p, "/projects"); await see(p, "project-row"); },
  "projects-loading": async (p) => { await account(p); await p.context().route("**/api/sync/pull*", hang); await p.goto("/en/projects"); await p.waitForTimeout(800); },
  "projects-empty": LAPTOP["projects-empty"]!,
  "new-project": async (p) => { await go(p, "/projects"); await press(p, "project-add"); await see(p, "new-project-how"); },
  project: async (p) => { await project(p); await see(p, "progress-card"); },
  "project-menu": async (p) => { await project(p); await p.getByTitle(/More for/).first().click(); await expect(p.getByRole("menu")).toBeVisible(); },
  stats: async (p) => { await go(p, "/projects/stats"); await see(p, "stats-page"); },
  floss: async (p) => { await go(p, "/threads"); await see(p, "thread-list"); },
  "floss-stash": async (p) => { await go(p, "/threads"); await p.getByTestId("stash-view").getByText("Stash").click(); },
  "floss-shopping": async (p) => { await go(p, "/threads"); await p.getByTestId("stash-view").getByText(/Shopping|Ordering/).click(); },
  "floss-filters": async (p) => { await go(p, "/threads"); await press(p, "stash-filters"); },
  beads: async (p) => { await go(p, "/beads"); await see(p, "thread-list"); },
  fabrics: async (p) => { await go(p, "/fabrics"); await see(p, "thread-list"); },
  account: async (p) => { await go(p, "/account"); await see(p, "account-page"); },
  received: async (p) => { await go(p, "/receive"); await see(p, "received-empty"); },
  "received-files": async (p) => {
    await go(p, "/projects");
    await p.evaluate(() => new Promise<void>((done) => {
      const open = indexedDB.open("xbird-inbox", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("files", { keyPath: "id" });
      open.onsuccess = () => {
        const tx = open.result.transaction("files", "readwrite");
        tx.objectStore("files").put({ id: "e1", at: Date.now(), files: [{ name: "Robin.oxs", type: "", blob: new Blob(["<chart/>"]) }, { name: "start.png", type: "image/png", blob: new Blob(["x"]) }] });
        tx.oncomplete = () => done();
      };
    }));
    await p.goto("/en/receive?id=e1");
    await see(p, "received-file");
  },
  drawer: async (p) => { await go(p, "/projects"); await press(p, "topbar-menu"); await see(p, "mobile-drawer"); },
  "on-laptop": async (p) => { await go(p, "/patterns", { mode: "design" }); await see(p, "on-laptop"); },
};

const TABLET: Record<string, Take> = {
  projects: PHONE.projects!,
  floss: PHONE.floss!,
};

const pictures = (prefix: string, list: Record<string, Take>) => {
  for (const [name, take] of Object.entries(list))
    test(`${prefix}${name}`, async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.emulateMedia({ colorScheme: "light" });
      await take(page);
      // these take their own (the pointer must stay; another window)
      if (name !== "tooltip" && name !== "live-bar") await shot(page, `${prefix}${name}`);
    });
};

test.use({ actionTimeout: 8_000 });

if (!MOBILE_SCREENS) {
  pictures("", LAPTOP);
  test.describe("a phone before its screens are released", () => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
    pictures("phone-", { "mobile-soon": async (p) => { await signedOut(p, "/projects"); await see(p, "mobile-soon"); } });
  });
} else {
  test.describe("phone", () => {
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
    pictures("phone-", PHONE);
  });
  test.describe("tablet", () => {
    test.use({ viewport: { width: 800, height: 1280 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    pictures("tablet-", TABLET);
  });
}
