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
  await expect(page.getByTestId("fabric-state")).toHaveText("To get");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("heart blank");
  await expect(rows(page).first()).toHaveAttribute("data-state", "get");
  // the project's To buy tab lists it
  await page.getByTestId("tab-buy").click();
  await expect(page.getByTestId("buy-extras")).toContainText("heart blank");
  await page.getByTestId("tab-materials").click();
  await rows(page).first().getByTestId("extra-order").click();
  await expect(rows(page).first()).toHaveAttribute("data-state", "ordered");
  await expect(page.getByTestId("fabric-state")).toHaveText("Ordered");
  await rows(page).first().getByTestId("extra-got").click();
  await expect(rows(page).first()).toHaveAttribute("data-state", "got");
  await expect(page.getByTestId("fabric-state")).toHaveText("Got it");
  // Undo of Got it brings Ordered back
  await undo(page);
  await expect(rows(page).first()).toHaveAttribute("data-state", "ordered");
  await rows(page).first().getByTestId("extra-got").click();
  // got it: nothing left to buy, so no To buy tab
  await expect(page.getByTestId("tab-buy")).toHaveCount(0);
  // nothing went to the stash or to Fabrics
  expect(server.items("fabric").size).toBe(0);
  expect([...server.items("stash").keys()]).toEqual([]);
});

test("a piece of another count from the stash: its fabric becomes the project's, the floss is counted again; Undo goes back", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "stash" }, sources: KIT })], stash: [piece("a18~1", "fabric:dmc-aida-18/White", 70, 70)] });
  await page.goto(URL);
  await expect(page.getByTestId("project-piece")).toBeVisible();
  await expect(page.getByTestId("project-fabric")).toContainText("14 ct");
  // another fabric than the project's: in the group of the others
  await expect(page.getByTestId("project-piece").locator("optgroup")).toHaveCount(1);
  await page.getByTestId("project-piece").selectOption("stash:a18~1");
  await expect(toast(page)).toContainText(/Now on .*18/);
  await expect(page.getByTestId("project-piece")).toHaveValue("stash:a18~1");
  const floss = flossOf((await toast(page).textContent()) ?? "");
  expect(floss!.to).toBeLessThan(floss!.from);
  await expect(page.getByTestId("project-fabric")).toContainText("18 ct");
  await undo(page);
  await expect(page.getByTestId("project-piece")).toHaveValue("");
  await expect(page.getByTestId("project-fabric")).toContainText("14 ct");
});

test("linen over two: a 36 count piece asks, and over two it's stitched on 18", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "stash" }, sources: KIT })], stash: [piece("l36~1", "fabric:zweigart-3217/52", 80, 80)] });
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
  await rows(page).nth(1).getByTestId("extra-order").click();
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

test("a kit typed in by hand: another base changes the base line, never the floss — and says so", async ({ page, context }) => {
  const manual = project({
    patternId: undefined, name: "Kit", sources: { ...KIT, floss: "stash" },
    needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric", count: 14, w: 0, h: 0 }, manual: true },
  });
  await account(context, { projects: [manual] });
  await page.goto(URL);
  // from the kit nothing is asked of the fabric: Other base is reached from the stash side
  await page.getByTestId("source-fabric-stash").click();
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
