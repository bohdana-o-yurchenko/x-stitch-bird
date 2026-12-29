import { gzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { account as withBird } from "./demoAccount";
import { fixture, fixtureDataUrl, listRows, settled } from "./helpers";
import { account, stored, lastMonth, pick } from "./byHand";

// New project: typed by hand (SPEC §15.71, §15.91), with its colours.

async function newByHand(page: Page, name: string, maker: string) {
  await page.getByTestId("project-add").click();
  await page.getByTestId("new-without-pattern").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-project-maker").fill(maker);
  await page.getByTestId("new-project-maker").press("Tab");
}
const create = async (page: Page) => {
  await page.getByRole("dialog").getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByTestId("new-project-about")).toHaveCount(0);
};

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

test("a project by hand: in the list and in the account, with its maker; finished before, with both dates", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/projects");
  await newByHand(page, "Autumn sampler", "VDV");
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ name: "Autumn sampler", maker: "VDV", status: "wish" }]);
  await page.goto("/en/projects");
  await expect(page.getByText("Autumn sampler").first()).toBeVisible();

  const from = lastMonth(10), to = lastMonth(20);
  await newByHand(page, "Old robin", "Dimensions");
  await page.getByTestId("new-status").click();
  await page.getByTestId("new-done").click();
  await pick(page, "new-started", from.day);
  await pick(page, "new-finished", to.day);
  await create(page);
  await expect.poll(() => stored(server, "project").find((p) => p.name === "Old robin")).toMatchObject({
    maker: "Dimensions", status: "done", started: from.at, finished: to.at,
    events: [{ day: from.day, status: "active" }, { day: to.day, status: "done" }],
  });
  await page.goto("/en/projects");
  // finished ones are folded
  await page.getByTestId("group-done").getByRole("button").first().click();
  await expect(page.getByTestId("group-done").getByText("Old robin").first()).toBeVisible();
});

// What is saved for each way to begin (redesign A2: the dialog is redrawn, the records stay).

const KIT = { sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" } };
const png = () => Buffer.from(fixtureDataUrl("underlay.png").split(",")[1]!, "base64");
async function choose(page: Page, testId: string, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId(testId).click();
  await (await chooser).setFiles(file);
}

test("saved from one of my designs: the design, its name, wished, all from the kit", async ({ page, context }) => {
  const { server } = await withBird(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-from-pattern").click();
  await page.getByTestId("pick-patterns").getByRole("button", { name: "Bird", exact: true }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Next", exact: true }).click();
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ patternId: "bird", name: "Bird", status: "wish", ...KIT }]);
});

test("saved from a design file: the file, its name and what it needs", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await choose(page, "new-from-file", fixture("1.oxs"));
  await expect(page.getByTestId("new-attached")).toContainText("1.oxs");
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ status: "wish", file: { name: "1.oxs" }, ...KIT }]);
  const [p] = stored(server, "project");
  expect((p!.needs as { threads: unknown[] }).threads.length).toBeGreaterThan(0);
  expect(p!.file).toMatchObject({ w: expect.any(Number), h: expect.any(Number), size: expect.any(Number), id: expect.any(String) });
});

test("saved by hand: a photo, the crosses, the fabric and colours from the stash", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/projects");
  await newByHand(page, "Poppies", "VDV");
  await choose(page, "new-project-photo", { name: "kit.png", mimeType: "image/png", buffer: png() });
  await page.getByTestId("new-project-stitches").fill("4 100");
  for (const c of ["fabric", "floss", "beads"]) await page.getByTestId(`new-source-${c}-stash`).click();
  const fabric = page.getByTestId("new-card-fabric");
  await fabric.getByLabel("width").fill("30");
  await fabric.getByLabel("height").fill("40");
  await page.getByTestId("manual-floss-input").fill("310 2");
  await page.getByTestId("manual-floss-input").press("Enter");
  await page.getByTestId("manual-beads-input").fill("00557 30");
  await page.getByTestId("manual-beads-input").press("Enter");
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{
    name: "Poppies", maker: "VDV", stitches: 4100, image: expect.any(String), status: "wish",
    sources: { floss: "stash", beads: "stash" }, fabric: { from: "stash" },
    needs: { fabric: { w: 30, h: 40 }, threads: [{ ref: "dmc:310", metres: expect.any(Number) }], beads: [{ beads: 30 }] },
  }]);
});

test("saved with another app's progress: being stitched, its days logged", async ({ page, context }) => {
  const server = await account(context);
  const stitches = [["2026-10-12", 3], ["2026-10-21", 2]].map(([d, n]) => Array.from({ length: Number(n) }, (_, i) => `<stitch x="${i}" y="1" palindex="1" stitched_time="${d}T10:00:00"/>`).join("")).join("");
  const xml = `<?xml version="1.0"?><chart_progress xmlns="http://xrestyky.com/2025/chart_progress"><properties charttitle="Storks" chartwidth="40" chartheight="40" stitchesperinch="14"/><fullstitches>${stitches}</fullstitches></chart_progress>`;
  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-without-pattern").click();
  await choose(page, "new-add-progress", { name: "storks.opgz", mimeType: "application/octet-stream", buffer: gzipSync(Buffer.from(xml)) });
  await expect(page.getByTestId("progress-added")).toBeVisible();
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ name: "Storks", status: "active", events: [{ day: "2026-10-12", status: "active" }] }]);
  await expect.poll(() => stored(server, "progress").map((d) => d.day).sort(), { timeout: 15_000 }).toEqual(["2026-10-12", "2026-10-21"]);
});

// Redesign A2: the dialog as the canvas draws it (S1-new-web-parts, PL12).
test("materials are lines of the dialog, another app's progress under them, the status and the units named", async ({ page, context }) => {
  await account(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-without-pattern").click();
  const about = page.getByTestId("new-project-about");
  await expect(about.getByText("Status", { exact: true })).toBeVisible();
  await settled(page.getByRole("dialog"));
  const box = async (testId: string) => (await page.getByTestId(testId).boundingBox())!;
  // one short line each: the name, what that means, kit | stash
  for (const c of ["fabric", "floss", "beads"]) {
    const line = page.getByTestId(`new-card-${c}`);
    await expect(line.getByText("All from the kit.")).toBeVisible();
    expect((await box(`new-card-${c}`)).height).toBeLessThan(64);
  }
  // the progress button stands under the materials, not under the picture
  const [picture, later, progress] = [await box("new-project-photo"), await box("new-later"), await box("new-add-progress")];
  expect(progress.x).toBeGreaterThan(picture.x + picture.width);
  expect(progress.y).toBeGreaterThan(later.y);
  await page.getByTestId("new-source-floss-stash").click();
  await page.getByTestId("manual-floss-input").fill("310 2");
  await page.getByTestId("manual-floss-input").press("Enter");
  await expect(about.getByText("Amounts in", { exact: true })).toBeVisible();
});

async function openPicker(page: Page) {
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-from-pattern").click();
}

test("the designs: the first of the materials has no line over it; nothing found clears the search", async ({ page, context }) => {
  await withBird(context);
  await page.goto("/en/projects");
  await openPicker(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("snow");
  await expect(dialog.getByText("Try another search or clear the filters.")).toBeVisible();
  await dialog.getByRole("button", { name: "Clear filters" }).click();
  await expect(dialog.getByRole("searchbox")).toHaveValue("");
  await dialog.getByRole("button", { name: "Bird", exact: true }).first().click();
  await dialog.getByRole("button", { name: "Next", exact: true }).click();
  const line = (c: string) => page.getByTestId(`new-card-${c}`).locator("> div").first().evaluate((el) => getComputedStyle(el, "::before").content);
  expect(await line("fabric")).toBe("none");
  expect(await line("floss")).not.toBe("none");
});

test("the designs still coming: the picker waits for them in its place", async ({ page, context }) => {
  await withBird(context);
  let come = () => {};
  const held = new Promise<void>((r) => (come = r));
  await context.route("**/api/patterns", async (r) => {
    await held;
    await r.fallback();
  });
  await page.goto("/en/projects");
  await openPicker(page);
  const picker = page.getByTestId("new-project-pattern");
  await expect(picker.locator("[aria-busy=true]")).toBeVisible();
  await expect(picker.getByRole("checkbox")).toBeDisabled();
  come();
  await expect(picker.getByRole("button", { name: "Bird", exact: true }).first()).toBeVisible();
});

test("designs that can't be read: the picker says so, Try again reads them", async ({ page, context }) => {
  await withBird(context);
  // an answer that isn't a list: the designs can't be read
  let broken = true;
  await context.route("**/api/patterns", (r) => (broken ? r.fulfill({ json: {} }) : r.fallback()));
  await page.goto("/en/projects");
  await openPicker(page);
  const picker = page.getByTestId("new-project-pattern");
  await expect(picker.getByText("Couldn’t read your designs")).toBeVisible();
  broken = false;
  await picker.getByRole("button", { name: "Try again" }).click();
  await expect(picker.getByRole("button", { name: "Bird", exact: true }).first()).toBeVisible();
});

test("a design file with the account full: said before, and the project is made without the file (redesign 4b, M6)", async ({ page, context }) => {
  const MB = 1024 * 1024;
  const server = await account(context);
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 1, maxPatterns: 20, photos: 150 * MB, maxPhotos: 150 * MB, references: 150 * MB, projectFiles: 0, plan: "free" } }));
  await page.goto("/en/projects");
  await page.getByTestId("project-add").first().click();
  await choose(page, "new-from-file", fixture("1.oxs"));
  await expect(page.getByTestId("new-project-about")).toContainText("The file won’t be saved: 150 of 150 MB are used");
  await create(page);
  await expect.poll(() => stored(server, "project")).toHaveLength(1);
  const [p] = stored(server, "project");
  expect(p!.file).toBeUndefined();
  expect((p!.needs as { threads: unknown[] }).threads.length).toBeGreaterThan(0);
  await expect(page.getByTestId("page-toast")).toContainText("Created without the file");
});
