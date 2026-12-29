// premobile P3: what a project is stitched on (a base for this project alone, a stash piece of another count, over two,
// a hand-typed kit) and its checklist — signed in, answered by the model of the account.
import { readFileSync } from "node:fs";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { fixture, choose, expectChosen, withOptions } from "./helpers";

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
  await page.getByTestId("project-fabric-table").getByRole("button", { name: /^More for/ }).click();
  await page.getByTestId("project-base").click();
  const dialog = page.getByTestId("base-dialog");
  await dialog.locator("[data-base=wood]").click();
  await choose(dialog.getByTestId("fabric-count"), "16");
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
  // To buy shows it with the fabric, as a blank — not again under To get
  await page.getByTestId("filter-buy").click();
  await expect(fabric).toContainText("heart blank");
  await expect(fabric).toContainText("Wood, 16 ct");
  await expect(rows(page)).toHaveCount(0);
  await fabric.getByTestId("order").click();
  await expect(page.getByTestId("on-the-way")).toContainText("heart blank");
  await expect(fabric.getByRole("checkbox")).toHaveCount(0);
  await page.getByTestId("on-the-way").getByTestId("received").click();
  // got it: nothing left to buy
  await expect(page.getByTestId("nothing-to-buy")).toBeVisible();
  await page.getByTestId("filter-all").click();
  await expect(page.getByTestId("fabric-state")).toHaveText("Bought");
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
  await withOptions(pick, (all) => expect(all).toHaveText(["Buy a new piece", "70 × 70 cm"]));
  await choose(pick, "stash:a14~1");
  await expect(toast(page)).toContainText("Now on");
  await expectChosen(pick, "stash:a14~1");
  await undo(page);
  await expectChosen(pick, "");
});

test("linen over two: any 18 ct fabric takes a 36 count piece, which asks, and over two it's stitched on 18", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "stash", count: 18 }, sources: KIT })], stash: [piece("l36~1", "fabric:zweigart-3217/52", 80, 80)] });
  await page.goto(URL);
  await choose(page.getByTestId("project-piece"), "stash:l36~1");
  await expect(page.getByTestId("over-dialog")).toBeVisible();
  await page.getByTestId("over-two").click();
  await expect(page.getByTestId("project-fabric")).toContainText("18 ct");
  await expectChosen(page.getByTestId("project-piece"), "stash:l36~1");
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
  await rows(page).nth(0).getByTitle(/More for/).click();
  await page.getByTestId("extra-got").click();
  await expect(rows(page).nth(0).getByTestId("extra-state")).toHaveAttribute("data-state", "got");
  // ordered and renamed by its ⋯
  await rows(page).nth(1).getByTitle(/More for/).click();
  await page.getByTestId("extra-order").click();
  await expect(rows(page).nth(1).getByTestId("extra-state")).toHaveText("on its way");
  await rows(page).nth(1).getByTitle(/More for/).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await rows(page).nth(1).getByTestId("extra-text-input").fill("charm 12203 ×2");
  await rows(page).nth(1).getByTestId("extra-text-input").press("Enter");
  await expect(rows(page).nth(1)).toContainText("charm 12203 ×2");
  await rows(page).nth(1).getByTitle(/More for/).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(rows(page)).toHaveCount(1);
  await undo(page);
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(1)).toContainText("charm 12203 ×2");
  await expect(rows(page).nth(1).getByTestId("extra-state")).toHaveAttribute("data-state", "ordered");
  await expect.poll(() => (server.items("project").get(ID) as unknown as { checklist?: unknown[] }).checklist?.length).toBe(2);
  await page.reload();
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(0).getByTestId("extra-state")).toHaveAttribute("data-state", "got");
  await expect(rows(page).nth(1).getByTestId("extra-state")).toHaveAttribute("data-state", "ordered");
});

test("a blank and a thing to get have Bought / Ordered — ordered, then received, ticked in place", async ({ page, context }) => {
  await account(context, { projects: [project({ fabric: { from: "own", base: "wood", count: 16, label: "heart blank" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }] })] });
  await page.goto(URL);
  const item = rows(page);
  await expect(item).toContainText("frame 20 × 25");
  await page.getByTestId("filter-buy").click();
  await item.getByTestId("bought").click();
  await page.getByTestId("filter-all").click();
  await expect(item.getByTestId("extra-state")).toHaveAttribute("data-state", "got");
  await page.getByTestId("filter-buy").click();
  const blank = page.getByTestId("project-fabric-table");
  await blank.getByTestId("order").click();
  await blank.getByTestId("received").click();
  await page.getByTestId("filter-all").click();
  await expect(page.getByTestId("fabric-state")).toHaveText("Bought");
});

test("the manufacturer is picked from the list, as in the new project dialog, or typed new", async ({ page, context }) => {
  const { server } = await account(context, { projects: [project({ id: "project:other001", name: "Owl", maker: "Lanarte" }), project()] });
  await page.goto(URL);
  await page.getByTestId("project-maker").click();
  const field = page.getByTestId("project-maker-input");
  await field.fill("lana");
  await page.getByRole("option", { name: "Lanarte" }).click();
  await expect(page.getByTestId("project-maker")).toHaveText("Lanarte");
  await expect.poll(() => (server.items("project").get(ID) as unknown as { maker?: string }).maker).toBe("Lanarte");
  await page.getByTestId("project-maker").click();
  await field.fill("Snowbird");
  await field.press("Enter");
  await expect(page.getByTestId("project-maker")).toHaveText("Snowbird");
  await expect.poll(() => (server.items("project").get(ID) as unknown as { maker?: string }).maker).toBe("Snowbird");
});

test("Want to stitch: To buy lists the blank and the fabric to find, as Kitting does — the blank in Fabric only", async ({ page, context }) => {
  await account(context, { projects: [project({ status: "wish", fabric: { from: "own", base: "wood", count: 16, label: "heart blank" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }] })] });
  await page.goto(URL);
  await page.getByTestId("filter-buy").click();
  await expect(page.getByTestId("wish-note")).toBeVisible();
  const blank = page.getByTestId("project-fabric-table");
  await expect(blank).toContainText("heart blank");
  await expect(page.getByTestId("project-extras")).toContainText("frame 20 × 25");
  await expect(page.getByTestId("project-extras")).not.toContainText("heart blank");
  await blank.getByTestId("order").click();
  await expect(page.getByTestId("on-the-way")).toContainText("heart blank");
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
  await page.getByTestId("project-fabric-table").getByRole("button", { name: /^More for/ }).click();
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
  await rows(a.page).nth(0).getByTitle(/More for/).click();
  await a.page.getByTestId("extra-got").click();
  await rows(b.page).nth(1).getByTitle(/More for/).click();
  await b.page.getByTestId("extra-got").click();
  for (const d of [a, b]) {
    await d.context.setOffline(false);
    await d.page.evaluate(() => window.dispatchEvent(new Event("online")));
  }
  await expect.poll(() => (server.items("project").get(ID) as unknown as { checklist: { done?: boolean }[] }).checklist.map((i) => !!i.done), { timeout: 15_000 }).toEqual([true, true]);
  for (const d of [a, b]) {
    await d.page.reload();
    await expect(rows(d.page).nth(0).getByTestId("extra-state")).toHaveAttribute("data-state", "got");
    await expect(rows(d.page).nth(1).getByTestId("extra-state")).toHaveAttribute("data-state", "got");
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

test("finishing: at once, the set-aside leaves the stash, the piece is used up; then the kit's leftovers, from the congratulations", async ({ page, context }) => {
  const th = (code: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name: code, hex: "#000000", metres });
  const aida14 = "fabric:dmc-aida-14/White";
  const { server } = await account(context, {
    projects: [project({
      patternId: undefined, status: "active", sources: KIT, overrides: { "dmc:321": "stash" }, fabric: { from: "stash", ref: aida14, name: "DMC Aida 14 ct · White", piece: "stash:a14~1" },
      needs: { threads: [th("310", 6), th("321", 3)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true },
    })],
    stash: [{ id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 1, metres: 0 }, piece("a14~1", aida14, 70, 70)],
  });
  await page.goto(URL);
  await page.getByTestId("project-status").click();
  await page.getByRole("menuitemradio", { name: "Finished" }).click();
  await expect(toast(page)).toContainText("is finished");
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 0, metres: 5 });
  await expect.poll(() => server.items("stash").has("stash:a14~1")).toBe(false);
  await page.getByTestId("celebrate-leftovers").click();
  const dialog = page.getByTestId("leftovers-dialog");
  // only the kit's colour is asked; nothing left yet: nothing to add
  const kit = dialog.getByTestId("leftovers-rows").locator("> *");
  await expect(kit).toHaveCount(1);
  await expect(kit).toContainText("DMC 310");
  await expect(page.getByTestId("leftovers-save")).toBeDisabled();
  await kit.getByTestId("leftovers-left-inc").click();
  await kit.getByTestId("leftovers-left-inc").click();
  await expect(kit.getByTestId("leftovers-left-value")).toHaveValue("1");
  await page.getByTestId("leftovers-save").click();
  await expect(toast(page)).toContainText("1 colour added to the stash");
  await expect(dialog).toBeHidden();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ metres: 1 });
});

const DIARY = [
  { id: "progress:wood0001:2026-12-01", project: ID, day: "2026-12-01", stitches: 120 },
  { id: "progress:wood0001:2026-12-02", project: ID, day: "2026-12-02", stitches: 80 },
];
/** A kit's photo of the project's own: two blocks on plain cloth. Added offline, so it is on this device only. */
async function addPhoto(page: Page, context: BrowserContext) {
  await context.route("**/api/pictures/**", (r) => r.abort());
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!;
    [c.width, c.height] = [280, 350];
    g.fillStyle = "#f0ebe1";
    g.fillRect(0, 0, 280, 350);
    g.fillStyle = "#141414";
    g.fillRect(40, 40, 120, 120);
    g.fillStyle = "#c81e32";
    g.fillRect(160, 220, 70, 70);
    return c.toDataURL().split(",")[1]!;
  });
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  const chooser = page.waitForEvent("filechooser");
  await page.getByTitle("More for “Bird”").click();
  await page.getByRole("menuitem", { name: "Add a photo" }).click();
  await (await chooser).setFiles({ name: "kit.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await expect(page.locator("img[src^='blob:']").first()).toBeVisible({ timeout: 15_000 });
}
async function finish(page: Page) {
  await page.getByTestId("project-status").click();
  await page.getByRole("menuitemradio", { name: "Finished" }).click();
  await expect(page.getByTestId("celebration")).toBeVisible();
}

test("congratulations: the picture is sewn once more, a press goes to the end — the seal and the rain; then a press beside it closes", async ({ page, context }) => {
  const { server } = await account(context, { projects: [project({ status: "active", patternId: undefined })] });
  seed(server, "progress", DIARY);
  await page.goto(URL);
  await expect(page.getByTestId("progress-card")).toContainText("200");
  await addPhoto(page, context);
  await finish(page);
  const dialog = page.getByTestId("celebration");
  await expect(dialog.getByTestId("celebrate-cloth")).toBeVisible();
  await expect(dialog.getByTestId("celebrate-seal")).toBeHidden();
  await dialog.getByRole("heading").click();
  await expect(dialog.getByTestId("celebrate-cloth")).toBeHidden();
  await expect(dialog.getByTestId("celebrate-seal")).toBeVisible();
  await expect(page.getByTestId("celebrate-rain")).toBeVisible();
  // the figures say what they end with
  await expect(dialog.getByTestId("celebrate-facts")).toContainText("2days");
  await page.mouse.click(5, 300);
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId("celebrate-rain")).toHaveCount(0);
});

test("congratulations: by itself it ends at the seal; with no picture there is only the seal; Escape closes", async ({ page, context }) => {
  await account(context, { projects: [project({ status: "active", patternId: undefined })] });
  await page.goto(URL);
  await finish(page);
  const dialog = page.getByTestId("celebration");
  await expect(dialog.getByTestId("celebrate-seal")).toBeVisible();
  await expect(dialog.getByTestId("celebrate-picture")).toHaveCount(0);
  await expect(page.getByTestId("celebrate-rain")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("congratulations with less motion: the finished picture at once, no rain", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await account(context, { projects: [project({ status: "active", patternId: undefined })] });
  await page.goto(URL);
  await expect(page.getByTestId("progress-card")).toBeVisible();
  await addPhoto(page, context);
  await finish(page);
  const dialog = page.getByTestId("celebration");
  await expect(dialog.getByTestId("celebrate-picture").locator("img")).toBeVisible();
  await expect(dialog.getByTestId("celebrate-seal")).toBeVisible();
  await expect(dialog.getByTestId("celebrate-cloth")).toBeHidden();
  await expect(page.getByTestId("celebrate-rain")).toHaveCount(0);
});

test("replacing a colour: its figures, the closest the stash has first, a filtered list, one button — the same swap, with Undo", async ({ page, context }) => {
  const th = { ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 12 };
  const { server } = await account(context, {
    projects: [project({ patternId: undefined, sources: { floss: "stash", beads: "stash" }, needs: { threads: [th], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } })],
    stash: [{ id: "stash:anchor:403", what: "thread", ref: "anchor:403", skeins: 0, metres: 4 }],
  });
  await page.goto(URL);
  await page.getByTestId("project-floss").locator("li[data-row]").getByTestId("from").click();
  await page.getByRole("menuitem", { name: "Replace with another colour…" }).click();
  await expect(page.getByTestId("sub-replaced")).toContainText("needs 12 m · 2 skeins · in my stash 0 m · short 12 m");
  const closest = page.getByTestId("sub-pick");
  await expect(closest.first()).toContainText("Anchor 403");
  await expect(closest.first()).toContainText("4 m free");
  await expect(page.getByTestId("sub-use")).toBeDisabled();
  await page.getByTestId("sub-search").fill("zzzz");
  await page.getByTestId("sub-clear").click();
  await page.getByTestId("sub-in-stash").check();
  await expect(page.getByTestId("sub-all").locator("[data-row]")).toHaveCount(1);
  await closest.first().click();
  await expect(page.getByTestId("sub-summary")).toHaveText("Stitch with Anchor 403 — 4 m in stash, still short 8 m");
  await page.getByTestId("sub-use").click();
  await expect.poll(() => (server.items("project").get(ID) as { subs?: object })?.subs).toEqual({ "dmc:310": "anchor:403" });
  await toast(page).getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => (server.items("project").get(ID) as { subs?: object })?.subs ?? null).toBeNull();
});

test("being stitched: its progress first; the materials and the diary are tabs beside it", async ({ page, context }) => {
  const th = { ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 6 };
  await account(context, { projects: [project({ patternId: undefined, status: "active", sources: { floss: "stash", beads: "stash" }, needs: { threads: [th], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } })] });
  await page.goto(URL);
  await expect(page.getByTestId("progress-card")).toBeVisible();
  await page.getByTestId("tab-materials").click();
  await expect(page.getByTestId("project-floss").locator("li[data-row]")).toHaveCount(1);
  await expect(page.getByTestId("progress-card")).toHaveCount(0);
  await page.getByTestId("tab-diary").click();
  await expect(page.getByTestId("diary-event").first()).toBeVisible();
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

test("what to get counts with the materials: ordered is on its way, got is ready and off To buy", async ({ page, context }) => {
  const checklist = [{ id: "chk:aaaaaaaa", text: "frame 30 × 40" }, { id: "chk:bbbbbbbb", text: "charm", ordered: true }, { id: "chk:cccccccc", text: "stand", done: true }];
  const needs = { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true };
  await account(context, { projects: [project({ patternId: undefined, name: "Kit", sources: KIT, fabric: { from: "kit" }, needs, checklist })] });
  await page.goto(URL);
  const strip = page.getByTestId("readiness");
  // the kit's floss and fabric, and the stand
  await expect(strip).toContainText("3 of 5 ready");
  await expect(strip).toContainText("1 on its way, 1 short");
  await page.getByTestId("filter-buy").click();
  const way = page.getByTestId("on-the-way").getByTestId("extra-row");
  await expect(way).toHaveText(/charm/);
  await expect(rows(page)).toHaveCount(1);
  await rows(page).getByTestId("bought").click();
  await expect(rows(page)).toHaveCount(0);
  await way.getByTestId("received").click();
  await expect(page.getByTestId("nothing-to-buy")).toBeVisible();
  await page.getByTestId("filter-all").click();
  await expect(strip).toContainText("All 5 ready");
  await undo(page);
  await page.getByTestId("filter-buy").click();
  await expect(way).toHaveText(/charm/);
});

test("kit or stash for all of the floss is said, and Undo brings back a colour's own source", async ({ page, context }) => {
  const threads = [["310", "Black", "#000000"], ["321", "Red", "#C72B3B"]].map(([code, name, hex]) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres: 10 }));
  const { server } = await account(context, { projects: [project({ patternId: undefined, name: "Kit", sources: KIT, fabric: { from: "kit" }, overrides: { "dmc:321": "stash" }, needs: { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } })] });
  const kept = () => server.items("project").get(ID) as unknown as { sources: { floss: string }; overrides: Record<string, string> };
  await page.goto(URL);
  await page.getByTestId("source-floss-stash").click();
  await expect(toast(page)).toContainText("Floss: from my stash");
  await expect.poll(() => [kept().sources.floss, kept().overrides]).toEqual(["stash", {}]);
  await undo(page);
  await expect(page.getByTestId("source-floss-kit")).toHaveAttribute("aria-checked", "true");
  await expect.poll(() => [kept().sources.floss, kept().overrides]).toEqual(["kit", { "dmc:321": "stash" }]);
});
