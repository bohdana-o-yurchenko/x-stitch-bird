// The stash as a file (SPEC §15.78) and the Stash view's own undo (BACKLOG B61): exported, changed and read back in place
// of what's there; amounts typed on the row's amount (redesign, board StockRow), then taken back with Ctrl+Z.
import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";

const thread = (code: string, skeins: number) => ({ id: `stash:dmc:${code}`, what: "thread", ref: `dmc:${code}`, skeins, metres: 0 });

/** Floss, stitching, the Stash view, only what's in the stash: DMC 310 (3 skeins) and 321 (2). */
async function stashView(page: Page, context: BrowserContext) {
  const server = new SyncServer();
  seed(server, "stash", [thread("310", 3), thread("321", 2)]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByRole("switch", { name: /^In my stash/ }).click();
  const amount = (code: string) => page.locator(`[data-colour='dmc:${code}'] [data-testid=row-amount]`);
  await expect(amount("310")).toContainText("3 skeins");
  await expect(amount("321")).toContainText("2 skeins");
  return { server, amount };
}
/** A number typed on a row's amount. */
async function type(page: Page, amount: Locator, v: string) {
  await amount.focus();
  await page.keyboard.type(v);
  await page.keyboard.press("Enter");
}
const skeins = (server: SyncServer, code: string) => (server.items("stash").get(`stash:dmc:${code}`) as { skeins?: number } | undefined)?.skeins;

test("the app's own export, changed and read back in place of what's there: what's found and skipped is said", async ({ page, context }) => {
  const { server, amount } = await stashView(page, context);
  await page.getByTestId("stash-file").click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export my floss (CSV)" }).click();
  const csv = readFileSync(await (await download).path(), "utf8");
  const [head, ...rows] = csv.trim().split("\n");
  const black = rows.find((r) => r.endsWith("dmc:310"))!;
  expect(black).toContain("DMC,310,Black,3,");
  // one amount changed, one code nobody has added, DMC 321's row left out
  const changed = [head, black.replace("DMC,310,Black,3,", "DMC,310,Black,7,"), "thread,DMC,99999,Nobody,1,,,,,,,,,,", ""].join("\n");
  await page.getByTestId("stash-file-input").setInputFiles({ name: "stash.csv", mimeType: "text/csv", buffer: Buffer.from(changed, "utf8") });
  await expect(page.getByTestId("import-found")).toContainText("1");
  await expect(page.getByTestId("import-skipped")).toContainText("1");
  await page.getByTestId("import-replace").click();
  await page.getByRole("dialog").getByRole("button", { name: /^Replace/ }).last().click();
  await expect(page.getByTestId("page-toast")).toContainText("Imported");
  await expect(amount("310")).toContainText("7 skeins");
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([7, undefined]);
});

test("two amounts typed, Ctrl+Z twice: both go back, the last first — and stay back", async ({ page, context }) => {
  const { server, amount } = await stashView(page, context);
  await type(page, amount("310"), "5");
  await expect.poll(() => skeins(server, "310")).toBe(5);
  await type(page, amount("321"), "6");
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([5, 6]);
  await amount("321").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(amount("321")).toContainText("2 skeins");
  await expect(amount("310")).toContainText("5 skeins");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(amount("310")).toContainText("3 skeins");
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([3, 2]);
  // the number that came back has the keys: typing replaces it
  await expect(amount("310")).toBeFocused();
  await page.keyboard.type("4");
  const typed = page.locator("[data-colour='dmc:310'] [data-testid=row-amount-typed]");
  await expect(typed).toHaveValue("4");
  // left with Escape, nothing is saved
  await page.keyboard.press("Escape");
  await expect(amount("310")).toContainText("3 skeins");
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([3, 2]);
});

test("a number typed and Enter at once: saved once, and the next row's amount has the keys", async ({ page, context }) => {
  const { server, amount } = await stashView(page, context);
  await amount("310").focus();
  // the number and Enter before the next frame: a held key, or a slow device
  await page.keyboard.type("5\n");
  await expect.poll(() => skeins(server, "310")).toBe(5);
  await expect(amount("321")).toBeFocused();
  await page.waitForTimeout(500);
  await expect(amount("321")).toBeFocused();
  expect(skeins(server, "321")).toBe(2);
});
