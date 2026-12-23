// The pickers as they are (docs/refactor-plan.md, task 4.1), before they become shared parts: the fabric picker, the
// key form's colour picker and blend finder, the PDF chart's thread search, and replacing / adding a colour in a project.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { ANCHOR } from "../../src/core/catalog/catalog";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";
import { editorState, fileAction, fixture, openEditor } from "./helpers";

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

async function addToKey(page: Page) {
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  const form = page.getByTestId("key-form");
  await expect(form).toBeVisible();
  return form;
}
const colours = (page: Page) => page.getByTestId("key-form").getByRole("listbox").getByRole("option");

/** The messy chart, up to its key step, at the row whose thread isn't read (open by itself). */
async function pdfKey(page: Page) {
  await fileAction(page, "New", "From a PDF chart…");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF…" }).click();
  await (await chooser).setFiles(fixture("other-app-chart-messy.pdf"));
  await expect(page.getByTestId("pdf-chart-grids")).toBeVisible();
  const next = page.getByRole("dialog").getByRole("button", { name: "Next", exact: true });
  await next.click();
  await expect(page.getByTestId("pdf-chart-faded")).toBeVisible();
  await next.click();
  await expect(page.getByTestId("pdf-chart-key")).toBeVisible();
  const row = page.getByTestId("pdf-chart-row").first();
  const search = row.getByTestId("pdf-chart-search");
  await expect(search).toBeVisible();
  return { row, search, head: row.getByRole("button").first() };
}

/** The fixtures' symbols have no fill colour: the reading is given one, as a coloured chart's would have. */
const colouredChart = (page: Page, colour: string) => page.addInitScript((fill) => {
  const Real = window.Worker;
  window.Worker = class extends Real {
    constructor(url: string | URL, options?: WorkerOptions) {
      super(url, options);
      this.addEventListener("message", (e) => {
        const walk = (v: unknown, depth: number) => {
          if (!v || typeof v !== "object" || depth > 3) return;
          const symbols = (v as { symbols?: unknown }).symbols;
          if (Array.isArray(symbols)) for (const x of symbols) (x as { fill: string }).fill = fill;
          else for (const inner of Object.values(v)) walk(inner, depth + 1);
        };
        walk(e.data, 0);
      });
    }
  };
}, colour);

test.describe("the editor's pickers", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("fabric picker: maker, type and words narrow the list", async ({ page }) => {
    await openFabricPicker(page);
    const all = await fabrics(page).count();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: "Maker" }).selectOption("DMC");
    const dmc = await fabrics(page).count();
    expect(dmc).toBeLessThan(all);
    await expect(fabrics(page).filter({ hasText: /^DMC / })).toHaveCount(dmc);
    await dialog.getByRole("combobox", { name: "Type" }).selectOption("linen");
    const linen = await fabrics(page).count();
    expect(linen).toBeLessThan(dmc);
    await expect(fabrics(page).filter({ hasText: "Linen" })).toHaveCount(linen);
    await dialog.getByRole("combobox", { name: "Maker" }).selectOption("");
    await dialog.getByRole("combobox", { name: "Type" }).selectOption("");
    await fabricSearch(page).fill("belfast 32");
    await expect(fabrics(page).first()).toContainText("Belfast 32 ct");
    await expect(fabrics(page).filter({ hasText: "Belfast 32 ct" })).toHaveCount(await fabrics(page).count());
    await fabricSearch(page).fill("zzzz");
    await expect(fabrics(page)).toHaveCount(0);
  });

  test("fabric picker: fabrics of the design's count, and of twice it, come first", async ({ page }) => {
    await page.getByTestId("rail-fabric").click();
    for (const [count, first] of [["16", /\b(16|32) ct\b/], ["18", /\b(18|36) ct\b/]] as const) {
      await page.getByTestId("fabric-count").selectOption(count);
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

  test("key form: a tab per brand, DMC's series, sorted by number or by colour", async ({ page }) => {
    const form = await addToKey(page);
    const tabs = form.getByTestId("brand-tabs");
    await tabs.getByRole("tab", { name: "Anchor" }).click();
    await expect(colours(page).first()).toHaveAttribute("data-id", /^anchor:/);
    await tabs.getByRole("tab", { name: "DMC" }).click();
    await expect(colours(page).first()).toHaveAttribute("data-id", "dmc:B5200");
    const all = await colours(page).count();
    const series = form.getByRole("combobox", { name: "All series" });
    const value = await series.locator("option").nth(2).getAttribute("value");
    await series.selectOption(value!);
    const some = await colours(page).count();
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(all);
    await series.selectOption("all");
    const first = () => colours(page).first().getAttribute("data-id");
    await form.getByRole("button", { name: "By number" }).click();
    await expect.poll(first).not.toBe("dmc:B5200");
    await form.getByRole("button", { name: "By colour" }).click();
    await expect.poll(first).toBe("dmc:B5200");
  });

  test("key form: Enter picks the exact code, else the first match", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByTestId("brand-tabs").getByRole("tab", { name: "DMC" }).click();
    const search = form.getByPlaceholder("Search DMC colours");
    // by colour, 31 isn't the first of what "31" matches — Enter still takes its own code
    await form.getByRole("button", { name: "By number" }).click();
    await search.fill("31");
    await expect(colours(page).first()).not.toHaveAttribute("data-id", "dmc:31");
    await search.press("Enter");
    await expect(page.getByTestId("key-preview")).toContainText(/DMC 31\D/);
    await expect(search).toHaveValue("");
    // no code "99": the first shown
    await search.fill("99");
    const id = (await colours(page).first().getAttribute("data-id"))!;
    await search.press("Enter");
    await expect(page.getByTestId("key-preview")).toContainText(`DMC ${id.slice(4)}`);
  });

  test("key form: a catalogue colour copied as one's own keeps its name and colour", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByTestId("brand-tabs").getByRole("tab", { name: "DMC" }).click();
    await form.getByPlaceholder("Search DMC colours").fill("666");
    await page.locator("[data-id='dmc:666']").hover();
    await page.getByRole("button", { name: "Duplicate 666" }).click();
    const tf = page.getByTestId("thread-form");
    await expect(tf.getByLabel("Name")).toHaveValue(/Red/);
    await expect(tf.getByLabel("Code")).toHaveValue("");
    await tf.getByLabel("Code").fill("666x");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toHaveCount(0);
    await expect(page.getByTestId("key-preview")).toContainText("666x");
  });

  test("key form: the numbered organizer asks for its first number at once, then offers the next", async ({ page }) => {
    await fileAction(page, "New", "Blank pattern…");
    const dialog = page.getByRole("dialog");
    await dialog.getByTestId("uses-threads-mode").locator("[data-mode='organizer']").click();
    await dialog.getByRole("button", { name: "Create" }).click();
    const form = await addToKey(page);
    const tf = page.getByTestId("thread-form");
    await expect(tf.getByLabel("Number")).toHaveValue("1");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toHaveCount(0);
    await form.getByRole("button", { name: "Add a number" }).click();
    await expect(tf.getByLabel("Number")).toHaveValue("2");
    await tf.getByLabel("Number").fill("1");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toContainText("This number is already in the organizer.");
  });

  test("blend finder: a suggestion picked fills the two floss lines", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByRole("button", { name: "Blend" }).click();
    await form.getByText("Find a blend for a colour:").click();
    await form.getByRole("button", { name: "Find", exact: true }).click();
    const found = form.getByRole("button", { name: /ΔE/ }).first();
    await expect(found).toBeVisible({ timeout: 15_000 });
    const [a, b] = (await found.locator("b").textContent())!.split(" + ");
    await found.click();
    await expect(form.getByTestId("colour-line")).toHaveText([new RegExp(a!), new RegExp(b!)]);
  });

  test("PDF chart: a brand's threads searched and picked", async ({ page }) => {
    const { search, head } = await pdfKey(page);
    const results = search.getByRole("option");
    // no colour in the PDF's cells: no closest one offered
    await expect(search.getByRole("button", { name: /Closest to its colour/ })).toHaveCount(0);
    await search.getByRole("button", { name: "Anchor", exact: true }).click();
    await expect(results.first()).toContainText("Anchor ");
    // the whole catalogue, drawn as it's scrolled to: only some rows at once, the last one reachable
    await expect.poll(() => results.count()).toBeLessThan(ANCHOR.length);
    const scroller = search.getByRole("listbox").locator("..");
    const last = results.filter({ hasText: `Anchor ${ANCHOR.at(-1)!.code}` });
    await expect.poll(async () => {
      await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      return last.count();
    }).toBe(1);
    await search.getByRole("button", { name: "DMC", exact: true }).click();
    await search.getByPlaceholder("Search colours").fill("310");
    await expect(results.first()).toContainText("DMC 310");
    await results.first().click();
    await expect(head).toContainText("DMC 310");
  });

  test("PDF chart: Enter in the search picks the exact code, else the first", async ({ page }) => {
    const { search, head, row } = await pdfKey(page);
    const field = search.getByPlaceholder("Search colours");
    // nothing typed: nothing to pick
    await field.press("Enter");
    await expect(search).toBeVisible();
    await expect(head).toContainText("Not read");
    // in CXC "white" is first matched by B5200 Snow White, but it is White's own code
    await search.getByRole("button", { name: "CXC", exact: true }).click();
    await field.fill("white");
    await expect(search.getByRole("option").first()).toContainText("CXC B5200");
    await field.press("Enter");
    await expect(head).toContainText("CXC White");
    // no code "99": the first shown
    await head.click();
    await row.getByPlaceholder("Search colours").fill("99");
    const first = (await row.getByRole("option").first().locator("b").textContent())!;
    await row.getByPlaceholder("Search colours").press("Enter");
    await expect(head).toContainText(first);
  });

  test("PDF chart: the closest of the brand, as the eye sees it, to the colour of the chart's cells", async ({ page }) => {
    // a blue whose nearest in red, green and blue (825) isn't the nearest to look at (798)
    await colouredChart(page, "#4060C0");
    await page.reload();
    await expect(page.locator("[data-entry]").first()).toBeVisible();
    const { search, head } = await pdfKey(page);
    const closest = search.getByRole("button", { name: /Closest to its colour/ });
    await expect(closest).toContainText("DMC 798");
    await closest.click();
    await expect(head).toContainText("DMC 798");
  });
});

/** Signed in, one project typed by hand that needs DMC 310, and Anchor 403 in the stash. */
async function project(context: BrowserContext) {
  const server = new SyncServer();
  const black = { ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 12 };
  seed(server, "project", [{ id: "project:pick0001", name: "Bird", status: "planned", fabric: { from: "kit" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1, needs: { threads: [black], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } }]);
  seed(server, "stash", [{ id: "stash:anchor:403", what: "thread", ref: "anchor:403", skeins: 0, metres: 4 }]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  return server;
}
const subs = (server: SyncServer) => (server.items("project").get("project:pick0001") as { subs?: object } | undefined)?.subs ?? null;
const replace = async (page: Page) => {
  await page.goto("/en/projects/pick0001");
  await page.getByTestId("row-floss").getByTestId("from").click();
  await page.getByRole("menuitem", { name: "Replace with another colour…" }).click();
  await expect(page.getByTestId("sub-replaced")).toBeVisible();
};
const listRows = (page: Page) => page.getByTestId("sub-all").locator("[data-colour]");

test("replacing a colour: the closest four, a brand's colours only, only my stash's", async ({ page, context }) => {
  await project(context);
  await replace(page);
  await expect(page.getByTestId("sub-pick")).toHaveCount(4);
  await page.getByTestId("sub-brand").selectOption("Anchor");
  await expect(listRows(page).first()).toHaveAttribute("data-colour", /^anchor:/);
  await expect(page.getByTestId("sub-all").locator('[data-colour^="dmc:"]')).toHaveCount(0);
  await page.getByTestId("sub-in-stash").check();
  await expect(listRows(page)).toHaveCount(1);
  await expect(listRows(page)).toHaveAttribute("data-colour", "anchor:403");
  await page.getByTestId("sub-brand").selectOption("");
  await page.getByTestId("sub-in-stash").uncheck();
  await page.getByTestId("sub-search").fill("310");
  // the colour being replaced is not offered
  await expect(page.getByTestId("sub-all").locator('[data-colour="dmc:310"]')).toHaveCount(0);
});

test("replacing a colour: a double click on a closest one, or on a row, replaces at once", async ({ page, context }) => {
  const server = await project(context);
  await replace(page);
  await page.getByTestId("sub-pick").first().dblclick();
  await expect(page.getByTestId("sub-replaced")).toHaveCount(0);
  await expect.poll(() => subs(server)).toEqual({ "dmc:310": "anchor:403" });
  await page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => subs(server)).toBeNull();
  await replace(page);
  await page.getByTestId("sub-search").fill("666");
  await page.getByTestId("sub-all").locator('[data-colour="dmc:666"]').dblclick();
  await expect.poll(() => subs(server)).toEqual({ "dmc:310": "dmc:666" });
});

test("adding a colour to a project by hand: brands on the left, a search, one button", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").click();
  await page.getByTestId("new-without-pattern").click();
  await page.getByTestId("new-source-floss-stash").click();
  await page.getByTestId("add-floss").click();
  const brands = page.getByTestId("sub-brands");
  await brands.getByRole("button", { name: /^Anchor\b/ }).click();
  await expect(listRows(page).first()).toHaveAttribute("data-colour", /^anchor:/);
  await brands.getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("sub-search").fill("666");
  await page.getByTestId("sub-all").locator('[data-colour="dmc:666"]').click();
  await page.getByRole("button", { name: "Add DMC 666" }).click();
  await expect(page.getByTestId("manual-floss")).toContainText("666");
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
  await expect(page.getByRole("dialog").getByRole("combobox", { name: "Maker" }).locator("option", { hasText: "Home Weaver" })).toHaveCount(1);
  await fabricSearch(page).fill("mystery");
  await expect(fabrics(page)).toHaveCount(1);
  await expect(fabrics(page).first()).toContainText("yours");
  await fabrics(page).first().click();
  await expect(page.getByRole("dialog")).toContainText("the pattern keeps its own");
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
