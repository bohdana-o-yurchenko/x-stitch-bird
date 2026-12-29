// Redesign H2a: a chart read from a PDF, to lay beside the canvas's boards S9-pdf-web and S9-pdf-chart-web. Not a test — only with
// REDESIGN_PICTURES=1. They go to the main folder:
// REDESIGN_PICTURES=1 E2E_PORT=3219 pnpm exec playwright test tests/e2e/pictures-H2a.spec.ts --project=desktop
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { fixture, openEditor } from "./helpers";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/H2a");

const open = async (page: Page, name: string, scheme: "light" | "dark" = "light") => {
  await page.setViewportSize({ width: 1440, height: 937 });
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  if (scheme === "dark") await page.context().addInitScript(() => localStorage.setItem("xbird.look", "550-dark"));
  await openEditor(page, "uk");
  await page.evaluate(async (data) => {
    const blob = await (await fetch(data)).blob();
    await (window.__xbird!.commands.run as (c: string, a: unknown) => Promise<unknown>)("file.loadPdf", new File([blob], "synychka.pdf", { type: "application/pdf" }));
  }, `data:application/pdf;base64,${readFileSync(fixture(name)).toString("base64")}`);
  await expect(page.getByRole("dialog")).toBeVisible();
};
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};
const next = (page: Page) => page.getByRole("dialog").getByRole("button", { name: "Далі", exact: true }).click();

for (const scheme of ["light", "dark"] as const) {
  test(`the steps, ${scheme}`, async ({ page }) => {
    await open(page, "other-app-chart-messy.pdf", scheme);
    const end = scheme === "light" ? "" : "-dark";
    await expect(page.getByTestId("pdf-chart-grids").locator("img")).toHaveCount(2);
    await shot(page, `grids${end}`);
    await next(page);
    await shot(page, `faded${end}`);
    await next(page);
    const key = page.getByTestId("pdf-chart-key");
    await expect(key.getByTestId("pdf-viewer").locator("img")).toBeVisible();
    const unset = key.getByTestId("pdf-chart-row").filter({ hasText: "Не зчитано" }).getByRole("button").first();
    await shot(page, `key-choosing${end}`);
    await unset.click();
    await page.mouse.move(0, 0);
    await shot(page, `key${end}`);
    if (scheme === "light") for (const [w, h] of [[1240, 800], [920, 800], [720, 900]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await shot(page, `key-${w}`);
      await page.setViewportSize({ width: 1440, height: 937 });
    }
    await unset.click();
    await key.getByPlaceholder("Пошук кольорів").fill("3865");
    await page.keyboard.press("Enter");
    await key.getByRole("tab", { name: "Дизайн" }).click();
    await shot(page, `key-design${end}`);
    await next(page);
    await shot(page, `done${end}`);
  });
}

test("couldn't be read, and which page", async ({ page }) => {
  await open(page, "pages.pdf");
  await shot(page, "unreadable");
  await page.getByTestId("drop-behind").click();
  await expect(page.getByTestId("pdf-pages").locator("img")).toHaveCount(3);
  await shot(page, "page-pick");
});

test("the intro, and pages that can't be pictured", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 937 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openEditor(page, "uk");
  await page.evaluate(() => (window.__xbird!.commands.run as (c: string) => Promise<unknown>)("file.newFromPdf"));
  await expect(page.getByTestId("pdf-pattern-intro")).toBeVisible();
  await shot(page, "intro");
  await page.getByRole("dialog").getByRole("button", { name: "Скасувати" }).click();
  await page.evaluate(() => void (HTMLCanvasElement.prototype.toBlob = (done) => done(null)));
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles(fixture("pages.pdf"));
  await expect(page.getByTestId("pdf-pages").getByRole("option", { name: "Сторінка 3" })).toBeVisible();
  await page.getByRole("option", { name: "Сторінка 2" }).click();
  await page.mouse.move(0, 0);
  await shot(page, "page-buttons");
});
