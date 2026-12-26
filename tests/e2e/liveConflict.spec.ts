// Two devices on one design (SPEC §15.34): changed here and elsewhere since the same revision — one of the two is gone on
// with, the other kept in Versions. The question is opened through the editor, as LiveSync opens it.
import { expect, test, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { editorState, openEditor } from "./helpers";

const name = (page: Page) => editorState<string>(page, "(ed) => ed.doc.name");
/** The names the kept versions have, by why each was kept. */
const versions = (page: Page) => editorState<[string, string][]>(page, "(ed) => ed.snapshots.list().then((l) => Promise.all(l.map(async (v) => [v.reason, JSON.parse((await ed.persistence.snapshots.get(ed.doc.id, v.time)).data).name])))");

async function conflict(page: Page) {
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page);
  await editorState(page, `(ed) => (ed.commands.run("pattern.rename", "Mine"), 0)`);
  const theirs = { ...serializePattern(createPattern(20, 30, "Theirs")), id: await editorState<string>(page, "(ed) => ed.doc.id") };
  await page.evaluate((doc) => (window.__xbird as unknown as { openDialog(d: object): void }).openDialog({ type: "liveConflict", theirs: { rev: 2, doc } }), theirs);
  const dialog = page.getByTestId("live-conflict");
  await expect(dialog).toBeVisible();
  return dialog;
}

test("Use theirs: the other device's design comes into the editor, mine is kept in Versions", async ({ page }) => {
  const dialog = await conflict(page);
  await page.getByTestId("live-use-theirs").click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => name(page)).toBe("Theirs");
  expect(await editorState<number[]>(page, "(ed) => [ed.doc.w, ed.doc.h]")).toEqual([20, 30]);
  await expect.poll(() => versions(page)).toContainEqual(["thisDevice", "Mine"]);
});

test("Keep mine: the design stays, theirs is kept in Versions", async ({ page }) => {
  const dialog = await conflict(page);
  await page.getByTestId("live-keep-mine").click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => versions(page)).toContainEqual(["otherDevice", "Theirs"]);
  expect(await name(page)).toBe("Mine");
});

test("Escape and the backdrop don't close it: only a choice does", async ({ page }) => {
  const dialog = await conflict(page);
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);
  await expect(dialog).toBeVisible();
  expect(await name(page)).toBe("Mine");
});

test("each side says when it was changed: today the time, else the day too; a time not known is left out (redesign L10)", async ({ page }) => {
  await conflict(page);
  await expect(page.getByTestId("live-conflict")).toContainText("W 20 × H 30");
  await expect(page.getByTestId("live-conflict")).not.toContainText("Changed at");
  await page.evaluate(() => {
    const ed = window.__xbird as unknown as { state: { dialog: { theirs: object } }; openDialog(d: object): void; closeDialog(): void };
    const { theirs } = ed.state.dialog, day = new Date();
    ed.closeDialog();
    ed.openDialog({ type: "liveConflict", theirs: { ...theirs, updatedAt: new Date(2025, 11, 25, 13, 52).getTime() }, mineAt: day.setHours(0, 5, 0, 0) });
  });
  await expect(page.getByTestId("live-conflict")).toContainText(/Changed at 00:05, W \d+ × H \d+/);
  await expect(page.getByTestId("live-conflict")).toContainText("Changed 25 Dec 2025, 13:52, W 20 × H 30");
});

test("another window draws: the tools that change the design are off and say why, looking around still works (redesign L17)", async ({ page }) => {
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page);
  const live = (role: string) => editorState(page, `(ed) => (ed.store.setState({ live: { role: "${role}", others: 1 } }), 0)`);
  const bar = page.getByTestId("toolbar"), tool = (id: string) => bar.locator(`[data-guide="tool-${id}"]`);
  await expect(tool("pencil")).toBeEnabled();
  await live("following");
  await expect(page.getByTestId("live-bar")).toBeVisible();
  for (const id of ["pencil", "eraser", "line", "fill", "autofill"]) await expect(tool(id)).toBeDisabled();
  await expect(bar.locator("[data-guide='mirror']")).toBeDisabled();
  await expect(bar).toHaveAccessibleDescription(/edited in another window/);
  // pointed at, a tool that is off says it too
  const box = (await tool("pencil").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId("tooltip")).toContainText("edited in another window");
  await tool("pan").click();
  await expect(tool("pan")).toHaveAttribute("aria-pressed", "true");
  await live("editing");
  await expect(tool("pencil")).toBeEnabled();
});
