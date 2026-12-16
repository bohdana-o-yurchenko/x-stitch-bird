// premobile P3: what a project is stitched on (a base for this project alone, a stash piece of another count, over two,
// a hand-typed kit) and its checklist — signed in, answered by the model of the account.
import { readFileSync } from "node:fs";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);
const BIRD = { ...serializePattern(pattern), id: "bird", name: "Bird" };
const ID = "project:wood0001", URL = "/en/projects/wood0001";
const KIT = { floss: "kit", beads: "kit" };
const project = (o: Record<string, unknown> = {}) => ({ id: ID, name: "Bird", patternId: "bird", status: "planned", fabric: { from: "kit" }, sources: KIT, overrides: {}, extra: {}, created: 1, ...o });
const piece = (id: string, ref: string, w: number, h: number): Rec => ({ id: `stash:${id}`, what: "fabric", ref, w, h });

type Rec = { id: string } & Record<string, unknown>;
async function account(context: BrowserContext, o: { projects?: Rec[]; stash?: Rec[]; server?: SyncServer } = {}) {
  const server = o.server ?? new SyncServer();
  if (!o.server) {
    server.savePattern(BIRD);
    seed(server, "project", o.projects ?? [project()]);
    if (o.stash) seed(server, "stash", o.stash);
  }
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  const a = await signedInAccount(context, { server });
  await patternRoutes(context, server);
  return { ...a, server };
}

const flossOf = (text: string) => {
  const m = /floss ([\d.]+) → ([\d.]+) m/.exec(text);
  return m ? { from: Number(m[1]), to: Number(m[2]) } : null;
};
const toast = (page: Page) => page.getByTestId("page-toast");
const undo = (page: Page) => toast(page).getByRole("button", { name: /Undo/ }).click();
const rows = (page: Page) => page.getByTestId("project-extras").getByTestId("extra-row");

test("a wooden base for this project alone: to get → ordered → got it, listed in the project's To buy until then, nothing in Fabrics", async ({ page, context }) => {
  const { server } = await account(context);
  await page.goto(URL);
  await expect(page.getByTestId("project-fabric")).toBeVisible();
  await page.getByTestId("project-fabric-menu").click();
  await page.getByTestId("project-base").click();
  const dialog = page.getByTestId("base-dialog");
  await dialog.locator("[data-base=wood]").click();
  await dialog.getByTestId("fabric-count").selectOption("16");
  await expect(dialog.getByTestId("base-thickness")).toHaveValue("3");
  await dialog.getByTestId("base-own").click();
  await dialog.getByTestId("base-label").fill("heart blank");
  await dialog.getByRole("button", { name: "Use" }).click();
  // worked out again on 3 mm wood: more floss
  await expect(toast(page)).toContainText("Now on");
  const floss = flossOf((await toast(page).textContent()) ?? "");
  expect(floss).not.toBeNull();
  expect(floss!.to).toBeGreaterThan(floss!.from);
  // the blank is a row of its fabric only — not again under To get
  const fabric = page.getByTestId("project-fabric-table");
  await expect(page.getByTestId("fabric-state")).toHaveText("To get");
  await expect(fabric).toContainText("heart blank");
  await expect(rows(page)).toHaveCount(0);
  // the project's To buy tab lists it with the fabric, as a blank — not again under To get
  await page.getByTestId("tab-buy").click();
  await expect(page.getByTestId("buy-fabric")).toContainText("heart blank");
  await expect(page.getByTestId("buy-fabric")).toContainText("Wood, 16 ct");
  await expect(page.getByTestId("buy-extras")).toHaveCount(0);
  // ordered from What to buy (the materials' To get has no Ordered button)
  await page.getByTestId("buy-fabric").getByTestId("order").click();
  await expect(page.getByTestId("buy-fabric")).toContainText("on its way");
  // Materials only says its state: ordered and got in What to buy alone
  await page.getByTestId("tab-materials").click();
  await expect(page.getByTestId("fabric-state")).toHaveText("Ordered");
  await expect(fabric.getByRole("checkbox")).toHaveCount(0);
  await expect(rows(page)).toHaveCount(0);
  await page.getByTestId("tab-buy").click();
  await page.getByTestId("buy-fabric").getByTestId("extra-received").click();
  await expect(page.getByTestId("fabric-state")).toHaveText("Got it");
  // got it: nothing left to buy, so no To buy tab
  await expect(page.getByTestId("tab-buy")).toHaveCount(0);
  // nothing went to the stash or to Fabrics
  expect(server.items("fabric").size).toBe(0);
  expect([...server.items("stash").keys()]).toEqual([]);
});

test("the stash's pieces: only those of the project's kind are offered — none, only that it's to buy; one picked, Undo goes back", async ({ page, context }) => {
  const aida14 = "fabric:dmc-aida-14/White";
  await account(context, { projects: [project({ fabric: { from: "stash", ref: aida14, name: "DMC Aida 14 ct · White" } })], stash: [piece("a18~1", "fabric:dmc-aida-18/White", 70, 70)] });
  await page.goto(URL);
  // an 18 ct piece is another fabric: not offered — nothing to choose, so no dropdown
  await expect(page.getByTestId("fabric-short")).toHaveText("No piece big enough in the stash — to buy");
  await expect(page.getByTestId("project-piece")).toHaveCount(0);
});

test("a piece of the project's fabric: picked by its size; Undo goes back", async ({ page, context }) => {
  const aida14 = "fabric:dmc-aida-14/White";
  await account(context, { projects: [project({ fabric: { from: "stash", ref: aida14, name: "DMC Aida 14 ct · White" } })], stash: [piece("a14~1", aida14, 70, 70), piece("a18~1", "fabric:dmc-aida-18/White", 70, 70)] });
  await page.goto(URL);
  const pick = page.getByTestId("project-piece");
  await expect(pick.locator("option")).toHaveText(["Buy a new piece", "70 × 70 cm"]);
  await pick.selectOption("stash:a14~1");
  await expect(toast(page)).toContainText("Now on");
  await expect(pick).toHaveValue("stash:a14~1");
  await undo(page);
  await expect(pick).toHaveValue("");
});

test("linen over two: any 18 ct fabric takes a 36 count piece, which asks, and over two it's stitched on 18", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "stash", count: 18 }, sources: KIT })], stash: [piece("l36~1", "fabric:zweigart-3217/52", 80, 80)] });
  await page.goto(URL);
  await page.getByTestId("project-piece").selectOption("stash:l36~1");
  await expect(page.getByTestId("over-dialog")).toBeVisible();
  await page.getByTestId("over-two").click();
  await expect(page.getByTestId("project-fabric")).toContainText("18 ct");
  await expect(page.getByTestId("project-piece")).toHaveValue("stash:l36~1");
});

test("a checklist: add two (Enter), tick one, order the other, change its text, remove it — Undo puts it back; as left after a reload", async ({ page, context }) => {
  const { server } = await account(context);
  await page.goto(URL);
  const input = page.getByTestId("check-input");
  await expect(page.getByTestId("extras-empty")).toBeVisible();
  await input.fill("frame 20 × 25");
  await input.press("Enter");
  await expect(rows(page)).toHaveCount(1);
  await input.fill("charm ×2");
  await input.press("Enter");
  await expect(rows(page)).toHaveCount(2);
  await expect(input).toHaveValue("");
  await rows(page).nth(0).getByTestId("extra-got").click();
  await expect(rows(page).nth(0)).toHaveAttribute("data-state", "got");
  // ordered in What to buy; the materials' row says so
  await expect(rows(page).nth(1).getByTestId("extra-order")).toHaveCount(0);
  await page.getByTestId("tab-buy").click();
  await page.getByTestId("buy-extras-table").getByTestId("extra-row").filter({ hasText: "charm ×2" }).getByTestId("order").click();
  await page.getByTestId("tab-materials").click();
  await expect(rows(page).nth(1).getByTestId("extra-ordered-tag")).toBeVisible();
  await rows(page).nth(1).getByTestId("extra-text").click();
  await rows(page).nth(1).getByTestId("extra-text-input").fill("charm 12203 ×2");
  await rows(page).nth(1).getByTestId("extra-text-input").press("Enter");
  await expect(rows(page).nth(1)).toContainText("charm 12203 ×2");
  await rows(page).nth(1).getByTitle(/More for/).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(rows(page)).toHaveCount(1);
  await undo(page);
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(1)).toContainText("charm 12203 ×2");
  await expect(rows(page).nth(1)).toHaveAttribute("data-state", "ordered");
  await expect.poll(() => (server.items("project").get(ID) as unknown as { checklist?: unknown[] }).checklist?.length).toBe(2);
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0)).toHaveAttribute("data-state", "got");
  await expect(rows(page).nth(1)).toHaveAttribute("data-state", "ordered");
});

test("What to buy: a blank and a thing to get have Bought / Ordered as the other rows — ordered, then received, ticked in place", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "own", base: "wood", count: 16, label: "heart blank" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }] })] });
  await page.goto(URL);
  await page.getByTestId("tab-buy").click();
  const item = page.getByTestId("buy-extras-table").getByTestId("extra-row");
  await expect(item).toContainText("frame 20 × 25");
  await item.getByTestId("bought").click();
  await expect(item).toHaveAttribute("data-state", "got");
  await expect(item).toContainText("Got it");
  const blank = page.getByTestId("buy-fabric").locator("tbody tr");
  await blank.getByTestId("order").click();
  await expect(blank).toContainText("on its way");
  // received: nothing left to buy, so the tab goes and the materials show
  await blank.getByTestId("extra-received").click();
  await expect(page.getByTestId("tab-buy")).toHaveCount(0);
  await expect(page.getByTestId("fabric-state")).toHaveText("Got it");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).filter({ hasText: "frame" })).toHaveAttribute("data-state", "got");
});

test("Want to stitch: its To buy lists the blank and the fabric to find, as Kitting does — the blank in Fabric only", async ({ page, context }) => {
  await account(context, { projects: [project({ status: "wish", fabric: { from: "own", base: "wood", count: 16, label: "heart blank" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }] })] });
  await page.goto(URL);
  await page.getByTestId("tab-buy").click();
  await expect(page.getByTestId("wish-note")).toBeVisible();
  await expect(page.getByTestId("buy-fabric")).toContainText("heart blank");
  await expect(page.getByTestId("buy-extras-table")).toContainText("frame 20 × 25");
  await expect(page.getByTestId("buy-extras-table")).not.toContainText("heart blank");
  const blank = page.getByTestId("buy-fabric").locator("tbody tr");
  await blank.getByTestId("order").click();
  await expect(blank).toContainText("on its way");
});

test("a kit typed in by hand: another base changes the base line, never the floss — and says so", async ({ page, context }) => {
  const manual = project({
    patternId: undefined, name: "Kit", sources: { ...KIT, floss: "stash" },
    needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric", count: 14, w: 0, h: 0 }, manual: true },
  });
  await account(context, { projects: [manual] });
  await page.goto(URL);
  // from the kit nothing is asked of the fabric: Other base is reached from the stash side
  await page.getByTestId("source-fabric-stash").click();
  await page.getByTestId("project-fabric-menu").click();
  await page.getByTestId("project-base").click();
  const dialog = page.getByTestId("base-dialog");
  await dialog.locator("[data-base=wood]").click();
  await dialog.getByRole("button", { name: "Use" }).click();
  await expect(toast(page)).toContainText("floss 10 → 10 m");
  await expect(page.getByTestId("fabric-hint")).toHaveText("as typed — not recounted");
});

async function device(browser: Browser, server: SyncServer) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  await asInstalled(context);
  await account(context, { server });
  return { context, page: await context.newPage() };
}

test("two devices tick different items offline: both ticks stay on both", async ({ browser }) => {
  const server = new SyncServer();
  server.savePattern(BIRD);
  seed(server, "project", [project({ checklist: [{ id: "chk:aaaaaaaa", text: "frame" }, { id: "chk:bbbbbbbb", text: "charm" }] })]);
  const a = await device(browser, server), b = await device(browser, server);
  await Promise.all([a.page.goto(URL), b.page.goto(URL)]);
  await expect(rows(a.page)).toHaveCount(2);
  await expect(rows(b.page)).toHaveCount(2);
  await a.context.setOffline(true);
  await b.context.setOffline(true);
  await rows(a.page).nth(0).getByTestId("extra-got").click();
  await rows(b.page).nth(1).getByTestId("extra-got").click();
  for (const d of [a, b]) {
    await d.context.setOffline(false);
    await d.page.evaluate(() => window.dispatchEvent(new Event("online")));
  }
  await expect.poll(() => (server.items("project").get(ID) as unknown as { checklist: { done?: boolean }[] }).checklist.map((i) => !!i.done), { timeout: 15_000 }).toEqual([true, true]);
  for (const d of [a, b]) {
    await d.page.reload();
    await expect(rows(d.page).nth(0)).toHaveAttribute("data-state", "got");
    await expect(rows(d.page).nth(1)).toHaveAttribute("data-state", "got");
    await d.context.close();
  }
});

// mobile 1.3: a kit's photo added offline shows at once, waits on this device, goes up after reconnecting
test("a project photo added offline is there at once and uploaded after reconnecting", async ({ page, context }) => {
  const { server } = await account(context, { projects: [project({ patternId: undefined })] });
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const uploaded: string[] = [];
  let reachable = false;
  await context.route("**/api/pictures/**", (r) => {
    if (!reachable) return r.abort();
    const id = decodeURIComponent(new globalThis.URL(r.request().url()).pathname.split("/").pop()!);
    if (r.request().method() === "POST") return r.fulfill({ json: { method: "PUT", url: "https://storage.test/up", headers: {} } });
    if (r.request().method() === "PUT") {
      uploaded.push(id);
      return r.fulfill({ status: 204 });
    }
    return r.fulfill({ status: 404, json: {} });
  });
  await context.route("https://storage.test/**", (r) => r.fulfill({ status: 200 }));
  await page.goto(URL);
  await expect(page.getByTestId("project-status")).toBeVisible();
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  const chooser = page.waitForEvent("filechooser");
  await page.getByTitle("More for “Bird”").click();
  await page.getByRole("menuitem", { name: "Add a photo" }).click();
  await (await chooser).setFiles({ name: "kit.png", mimeType: "image/png", buffer: png });
  // there at once, from this device
  await expect(page.locator("img[src^='blob:']").first()).toBeVisible({ timeout: 15_000 });
  expect(uploaded).toEqual([]);
  reachable = true;
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => uploaded.length, { timeout: 15_000 }).toBe(1);
  await expect.poll(() => String(server.items("project").get(ID)?.image ?? ""), { timeout: 15_000 }).toMatch(/^img:/);
});

test("deleting a project asks first, says so in a toast, and Undo brings it back with every day of its progress", async ({ page, context }) => {
  const server = new SyncServer();
  server.savePattern(BIRD);
  seed(server, "project", [project()]);
  seed(server, "progress", [
    { id: "progress:wood0001:2026-12-01", project: ID, day: "2026-12-01", stitches: 120 },
    { id: "progress:wood0001:2026-12-02", project: ID, day: "2026-12-02", stitches: 80, note: "evening" },
  ]);
  await account(context, { server });
  await page.goto(URL);
  await page.getByTitle("More for “Bird”").click();
  await page.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(toast(page)).toContainText("deleted");
  await expect.poll(() => server.items("project").has(ID)).toBe(false);
  await expect.poll(() => server.items("progress").size).toBe(0);
  await undo(page);
  await expect.poll(() => server.items("project").has(ID)).toBe(true);
  await expect.poll(() => [...server.items("progress").values()].map((e) => (e as unknown as { stitches?: number; note?: string }).stitches).sort()).toEqual([120, 80].sort());
  expect((server.items("progress").get("progress:wood0001:2026-12-02") as unknown as { note?: string }).note).toBe("evening");
});
