// Pictures of the stash's rows, the shopping list and the designer's list (redesign C2), to lay beside S3-floss-web and
// the pieces MT06 · MT07 · "For a designer" of S3-stash-web-parts. Skipped without REDESIGN_PICTURES=1; they go to
// docs/redesign-pictures/phase4/C2/ of the main folder.
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { seed, signedInAccount } from "./account";
import { project, th, type Rec } from "./demoAccount";
import { SyncServer } from "../support/syncServer";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken by hand");
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

const MAIN = [resolve(process.cwd(), "../../.."), process.cwd()].find((d) => existsSync(resolve(d, "docs/redesign-canvas"))) ?? process.cwd();
const OUT = resolve(MAIN, "docs/redesign-pictures/phase4/C2");

const thread = (code: string, skeins: number, metres = 0, more: Record<string, unknown> = {}): Rec => ({ id: `stash:dmc:${code}`, what: "thread", ref: `dmc:${code}`, skeins, metres, ...more });
const STASH: Rec[] = [thread("304", 1), thread("309", 1, 5.5), thread("310", 3), thread("312", 16, 3.5), thread("315", 2), thread("319", 1), thread("3846", 0, 0, { ordered: { skeins: 1 } })];
const NEEDS = { beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true };
const STORKS = project("lelek001", { name: "Лелеки над озером", needs: { ...NEEDS, threads: [th("321", "Red", "#C72B3B", 12), th("742", "Tangerine Light", "#FFBF57", 5), th("3846", "Light Bright Turquoise", "#06E3E6", 8), th("310", "Black", "#000000", 20)] } });

type Look = "937-light" | "550-dark";
const LOOKS: Look[] = ["937-light", "550-dark"];
const mode = (look: Look) => look.split("-")[1]!;

async function open(page: Page, context: BrowserContext, look: Look, o: { role?: "stitch" | "design"; read?: boolean; path?: string; beads?: boolean } = {}) {
  const server = new SyncServer();
  seed(server, "project", [STORKS]);
  seed(server, "stash", [
    ...STASH,
    ...(o.beads ? [
      { id: "stash:bead:00557", what: "bead", ref: "bead:00557", packs: 3, loose: 0, scraps: 0 },
      { id: "stash:preciosa:10020:10/0", what: "bead", ref: "preciosa:10020", size: "10/0", packs: 0, loose: 30, scraps: 0, grams: 20 },
      { id: "stash:preciosa:10020:11/0", what: "bead", ref: "preciosa:10020", size: "11/0", packs: 0, loose: 0, scraps: 0, grams: 5 },
    ] : []),
  ]);
  seed(server, "note", [{ id: "note:dmc:312", ref: "dmc:312", what: "thread", text: "у синій коробці на верхній полиці, разом із нитками для осіннього листя" }]);
  seed(server, "want", [{ id: "want:dmc:319", what: "thread", ref: "dmc:319", unit: "skeins", n: 1, at: 1 }]);
  seed(server, "floss", [{ id: "custom:yarn7", kind: "thread", brand: "Моя пряжа", code: "7", name: "з ринку", hex: "#613A6B" }, { id: "custom:yarn12", kind: "thread", brand: "Моя пряжа", code: "12", name: "Подарунок від мами", hex: "#D8A24A" }]);
  await context.addInitScript(([l, m]) => {
    localStorage.setItem("xbird.look", l!);
    localStorage.setItem("xbird.mode", m!);
  }, [look, o.role ?? "stitch"]);
  await signedInAccount(context, { server });
  if (o.read) await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "free", admin: false, roles: { design: "use", stitch: "read" } } }));
  await page.goto(`/uk/${o.path ?? "threads"}`);
}

/** A brand picked in the side panel; narrow, it isn't there: the list of all brands stays. */
const brand = async (page: Page, name: RegExp) => {
  if (page.viewportSize()!.width >= 920) await page.getByTestId("thread-brands").getByRole("button", { name }).click();
};

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: resolve(OUT, `${name}.png`) });
}

for (const [width, height] of [[1440, 900], [1240, 860], [920, 820], [720, 900]] as const) for (const look of LOOKS) {
  test(`the rows, the shopping list and the designer's list at ${width} ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    await open(page, context, look);
    await page.getByTestId("view-compact").click();
    await brand(page, /^DMC\b/);
    await page.getByTestId("thread-search").fill("31");
    const row = page.getByTestId("thread-list").locator('[data-colour="dmc:312"]');
    await expect(row.getByTestId("row-amount")).toBeVisible();
    await row.hover();
    await shoot(page, `rows-${mode(look)}-${width}`);
    await page.getByTestId("thread-search").fill("");
    await page.getByTestId("view-shopping").click();
    await expect(page.getByTestId("order-row").first()).toBeVisible();
    await shoot(page, `ordering-${mode(look)}-${width}`);
  });
  test(`the designer's list at ${width} ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    await open(page, context, look, { role: "design" });
    await page.getByTestId("view-compact").click();
    await brand(page, /^DMC\b/);
    await page.getByTestId("thread-list").locator('[data-colour]').nth(1).hover();
    await shoot(page, `designer-${mode(look)}-${width}`);
  });
}

for (const look of LOOKS) {
  test(`own brand, typed wrong, not saved, read-only ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1240, height: 700 });
    await open(page, context, look);
    await page.getByTestId("view-compact").click();
    await brand(page, /^Моя пряжа/);
    await shoot(page, `own-brand-${mode(look)}`);
    await brand(page, /^DMC\b/);
    await page.getByTestId("thread-search").fill("31");
    const amount = page.getByTestId("thread-list").locator('[data-colour="dmc:310"]').getByTestId("row-amount");
    await amount.focus();
    await page.keyboard.type("7");
    const typed = page.getByTestId("row-amount-typed");
    await typed.fill("abc");
    await typed.press("Enter");
    await expect(page.getByTestId("page-toast")).toBeVisible();
    await shoot(page, `typed-wrong-${mode(look)}`);
    if (await typed.isVisible()) await typed.press("Escape");
    // the browser's own storage refuses: what "Not done" looks like
    await page.evaluate(() => {
      IDBObjectStore.prototype.put = () => {
        throw new DOMException("full", "QuotaExceededError");
      };
    });
    await amount.click();
    await page.waitForTimeout(800);
    await shoot(page, `not-saved-${mode(look)}`);
  });
  test(`read-only and the fabrics' shopping list ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1240, height: 700 });
    await open(page, context, look, { read: true });
    await page.getByTestId("view-compact").click();
    await brand(page, /^DMC\b/);
    await expect(page.getByTestId("list-read-only")).toBeVisible();
    await shoot(page, `read-only-${mode(look)}`);
  });
  test(`beads in packs and by weight ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1240, height: 700 });
    await open(page, context, look, { beads: true, path: "beads" });
    await page.getByTestId("view-compact").click();
    await brand(page, /^Mill Hill\b/);
    await page.getByTestId("thread-search").fill("00557");
    await shoot(page, `beads-packs-${mode(look)}`);
    await brand(page, /^Preciosa\b/);
    await page.getByTestId("thread-search").fill("10020");
    await shoot(page, `beads-weight-${mode(look)}`);
  });
  test(`nothing to order, and a fabric to buy ${look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1240, height: 700 });
    await open(page, context, look, { path: "fabrics" });
    await page.getByTestId("view-shopping").click();
    await expect(page.getByTestId("ordering-empty")).toBeVisible();
    await shoot(page, `nothing-to-order-${mode(look)}`);
    await page.getByTestId("view-gallery").click();
    await page.getByTestId("thread-list").locator("[data-colour]").first().click();
    await page.getByTestId("stash-section").getByTestId("fabric-list").click();
    await page.getByTestId("view-shopping").click();
    await expect(page.getByTestId("order-row")).toBeVisible();
    await shoot(page, `ordering-fabrics-${mode(look)}`);
  });
}
