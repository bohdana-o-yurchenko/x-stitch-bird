import { expect, test, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { editorState, openEditor, choose, withOptions } from "./helpers";
import { signedInAccount, patternRoutes, seed } from "./account";

// The fabric picker (docs/refactor-plan.md, task 4.1).

const fabricSearch = (page: Page) => page.getByTestId("fabric-pick-search");
const fabrics = (page: Page) => page.getByTestId("fabric-pick-list").getByRole("option");
async function openFabricPicker(page: Page) {
  const rail = page.getByTestId("rail-fabric");
  if ((await rail.getAttribute("aria-pressed")) !== "true") await rail.click();
  const generic = page.getByTestId("fabric-generic");
  if (await generic.isVisible() && (await generic.getAttribute("aria-checked")) === "true") await page.getByTestId("fabric-catalogue").click();
  else await page.getByTestId("real-fabric-pick").click();
  await expect(page.getByTestId("fabric-pick-list")).toBeVisible();
}
const docFabric = (page: Page) => editorState<[number, string, string | null]>(page, "(ed) => [ed.doc.count, ed.doc.fabric, ed.doc.fabricRef?.id ?? null]");

test.describe("the editor's pickers", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("fabric picker: maker, type and words narrow the list", async ({ page }) => {
    await openFabricPicker(page);
    const all = await fabrics(page).count();
    const dialog = page.getByRole("dialog");
    await choose(dialog.getByRole("combobox", { name: "Maker" }), "DMC");
    const dmc = await fabrics(page).count();
    expect(dmc).toBeLessThan(all);
    await expect(fabrics(page).filter({ hasText: /^DMC / })).toHaveCount(dmc);
    await choose(dialog.getByRole("combobox", { name: "Type" }), "linen");
    const linen = await fabrics(page).count();
    expect(linen).toBeLessThan(dmc);
    await expect(fabrics(page).filter({ hasText: "Linen" })).toHaveCount(linen);
    await choose(dialog.getByRole("combobox", { name: "Maker" }), "");
    await choose(dialog.getByRole("combobox", { name: "Type" }), "");
    await fabricSearch(page).fill("belfast 32");
    await expect(fabrics(page).first()).toContainText("Belfast 32 ct");
    await expect(fabrics(page).filter({ hasText: "Belfast 32 ct" })).toHaveCount(await fabrics(page).count());
    await fabricSearch(page).fill("zzzz");
    await expect(fabrics(page)).toHaveCount(0);
  });

  test("fabric picker: fabrics of the design's count, and of twice it, come first", async ({ page }) => {
    await page.getByTestId("rail-fabric").click();
    for (const [count, first] of [["16", /\b(16|32) ct\b/], ["18", /\b(18|36) ct\b/]] as const) {
      await choose(page.getByTestId("fabric-count"), count);
      await openFabricPicker(page);
      const names = await fabrics(page).locator("b").allTextContents();
      const fit = names.map((n) => first.test(n));
      expect(fit[0]).toBe(true);
      // all that fit, then all that don't
      expect(fit.lastIndexOf(true)).toBe(fit.filter(Boolean).length - 1);
      await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    }
  });

  test("fabric picker: over one or over two sets the count; aida asks nothing", async ({ page }) => {
    await openFabricPicker(page);
    const use = page.getByRole("button", { name: "Use this fabric" });
    await expect(use).toBeDisabled();
    await fabricSearch(page).fill("stern-aida 14");
    await fabrics(page).first().click();
    await expect(page.getByRole("radio", { name: /^over two/ })).toHaveCount(0);
    await fabricSearch(page).fill("belfast 32");
    await fabrics(page).first().click();
    await expect(page.getByRole("radio", { name: "over two (16 ct)" })).toHaveAttribute("aria-checked", "true");
    await use.click();
    await expect(page.getByTestId("real-fabric-count")).toHaveText("Count: 16 ct");
    await openFabricPicker(page);
    // the one in use is marked; picked again, over one
    await fabricSearch(page).fill("belfast 32");
    await fabrics(page).first().click();
    await page.getByRole("radio", { name: "over one thread (32 ct)" }).click();
    await use.click();
    await expect(page.getByTestId("real-fabric-count")).toHaveText("Count: 32 ct over 1");
    expect((await docFabric(page))[0]).toBe(32);
  });
});

test("fabric picker: one's own fabric of unknown colour is offered, and keeps the design's colour", async ({ page, context }) => {
  const server = new SyncServer();
  seed(server, "fabric", [{ id: "fabric:own-pick0001", maker: "Home Weaver", line: "Mystery", type: "aida", count: 14, code: "", colourName: "", look: null }]);
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  // the account doesn't have the open pattern: this window edits it (else it would only follow)
  await context.route("**/api/patterns/*/live", (r) => r.fulfill({ status: 404, json: {} }));
  await openEditor(page);
  const [, colour] = await docFabric(page);
  await openFabricPicker(page);
  await withOptions(page.getByRole("dialog").getByRole("combobox", { name: "Maker" }), (all) => expect(all.filter({ hasText: "Home Weaver" })).toHaveCount(1));
  await fabricSearch(page).fill("mystery");
  await expect(fabrics(page)).toHaveCount(1);
  await expect(fabrics(page).first()).toContainText("yours");
  await fabrics(page).first().click();
  await expect(page.getByRole("dialog")).toContainText("the design keeps its own");
  await page.getByRole("button", { name: "Use this fabric" }).click();
  await expect.poll(() => docFabric(page)).toEqual([14, colour, "fabric:own-pick0001"]);
});

test("fabric picker in Ukrainian: colours are named and searched in Ukrainian", async ({ page }) => {
  await openEditor(page, "uk");
  await page.getByTestId("rail-fabric").click();
  await page.getByTestId("fabric-catalogue").click();
  await fabricSearch(page).fill("античний білий");
  await expect(fabrics(page).first()).toContainText("Античний білий");
  await expect(fabrics(page).first()).not.toContainText("Antique White");
});

test("fabric picker: every result can be scrolled to and picked, past the 300th too", async ({ page, context }) => {
  const server = new SyncServer();
  const own = Array.from({ length: 80 }, (_, i) => ({ id: `fabric:own-many${String(i).padStart(4, "0")}`, maker: "Zz Weaver", line: "Run", type: "aida", count: 22, code: String(i), colourName: `Shade ${i}`, look: { hex: "#8A9A5B" } }));
  seed(server, "fabric", own);
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await context.route("**/api/patterns/*/live", (r) => r.fulfill({ status: 404, json: {} }));
  await openEditor(page);
  await openFabricPicker(page);
  // only the rows in view are drawn
  await expect.poll(() => fabrics(page).count()).toBeLessThan(80);
  const scroller = page.getByTestId("fabric-pick-list").locator("..");
  const last = fabrics(page).filter({ hasText: "Run 22 ct · 79 Shade 79" });
  await expect.poll(async () => {
    await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    return last.count();
  }).toBe(1);
  await last.click();
  await expect(last).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Use this fabric" }).click();
  await expect.poll(async () => (await docFabric(page))[2]).toBe("fabric:own-many0079");
});

test("fabric picker: one's own that can't be read are said, the makers' fabrics still offered", async ({ page, context }) => {
  const server = new SyncServer();
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await context.route("**/api/patterns/*/live", (r) => r.fulfill({ status: 404, json: {} }));
  await context.route("**/api/sync/pull*", (r) => r.fulfill({ status: 500, json: { error: "down" } }));
  await openEditor(page);
  await openFabricPicker(page);
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("retry")).toBeVisible();
  await expect(dialog).toContainText("Your account can't be reached");
  await expect(fabrics(page).first()).toBeVisible();
});
