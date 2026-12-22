// The stash as a file (SPEC §15.78) and the Stash view's own undo (BACKLOG B61): exported, changed and read back in place
// of what's there; amounts typed, then taken back with Ctrl+Z.
import { readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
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
  const amount = (code: string) => page.locator(`[data-ref='dmc:${code}'][data-testid=row-amount]`).first();
  await expect(amount("310")).toHaveValue(/^3\b/);
  await expect(amount("321")).toHaveValue(/^2\b/);
  return { server, amount };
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
  await expect(amount("310")).toHaveValue(/^7\b/);
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([7, undefined]);
});

test("two amounts typed, Ctrl+Z twice: both go back, the last first — and stay back", async ({ page, context }) => {
  const { server, amount } = await stashView(page, context);
  const type = async (code: string, v: string) => {
    await amount(code).click();
    await amount(code).fill(v);
    await amount(code).press("Enter");
  };
  await type("310", "5");
  await type("321", "6");
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([5, 6]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(amount("321")).toHaveValue(/^2\b/);
  await expect(amount("310")).toHaveValue(/^5\b/);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(amount("310")).toHaveValue(/^3\b/);
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([3, 2]);
  // the number that came back is selected: typing replaces it
  await expect(amount("310")).toBeFocused();
  await page.keyboard.type("4");
  await expect(amount("310")).toHaveValue("4");
  // left as it came back, nothing is saved again
  await page.keyboard.press("Escape");
  await page.getByTestId("view-compact").focus();
  await expect(amount("310")).toHaveValue(/^3\b/);
  await expect.poll(() => [skeins(server, "310"), skeins(server, "321")]).toEqual([3, 2]);
});

test("Enter as soon as a field has the focus: saved once, and the next row keeps the focus", async ({ page, context }) => {
  const { server, amount } = await stashView(page, context);
  // how often a field takes the focus: once each, not to and fro
  await page.evaluate(() => {
    const w = window as unknown as { focused: number };
    w.focused = 0;
    document.addEventListener("focusin", (e) => (e.target as HTMLElement).dataset.amount && w.focused++);
  });
  // focus, the number and Enter all before the next frame: a held key, or a slow device
  await amount("310").evaluate((el: HTMLInputElement) => {
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "5");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });
  await expect.poll(() => skeins(server, "310")).toBe(5);
  await expect(amount("321")).toBeFocused();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { focused: number }).focused)).toBe(2);
  expect(skeins(server, "321")).toBe(2);
});
