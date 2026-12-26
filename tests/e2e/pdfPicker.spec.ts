import { expect, test, type Page } from "@playwright/test";
import { ANCHOR } from "../../src/core/catalog/catalog";
import { fileAction, fixture, openEditor } from "./helpers";

// The PDF chart's thread search (docs/refactor-plan.md, task 4.1).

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
