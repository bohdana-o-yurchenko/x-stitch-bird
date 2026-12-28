// Pictures of the editor's bars (redesign E1), to lay beside the canvas's boards. Not a test: skipped without
// REDESIGN_PICTURES=1. They go to the main folder's docs/redesign-pictures/phase4/E1 (PICTURES_DIR: elsewhere).
//   REDESIGN_PICTURES=1 E2E_PORT=3214 pnpm exec playwright test tests/e2e/pictures-e1.spec.ts --project=desktop --workers=2
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { cellPoint, editorState, fixtureDataUrl, openEditor } from "./helpers";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken on request");
test.describe.configure({ timeout: 90_000 });

const DIR = process.env.PICTURES_DIR ?? resolve(process.cwd(), "../../../docs/redesign-pictures/phase4/E1");
const LOOKS = { light: "937-light", dark: "550-dark" } as const;
const WIDTHS = [1440, 1240, 920, 720] as const;

async function look(page: Page, theme: keyof typeof LOOKS) {
  await page.evaluate((v) => {
    document.documentElement.dataset.theme = v;
    (window.__xbird as unknown as { refreshChrome(): void }).refreshChrome();
  }, LOOKS[theme]);
}

async function shot(page: Page, board: string, theme: keyof typeof LOOKS = "light") {
  // the words after an action are not on the boards
  await page.addStyleTag({ content: "[role=status]:has(> button[aria-label]) { display: none !important; }" });
  mkdirSync(DIR, { recursive: true });
  await look(page, theme);
  const width = page.viewportSize()!.width;
  // what moves has come to rest, and the chart is drawn
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.screenshot({ path: resolve(DIR, `${board}-${theme}-${width}.png`) });
}

async function nameIt(page: Page) {
  const name = page.getByRole("textbox", { name: "Назва дизайну" });
  await name.fill("Синичка");
  await name.press("Enter");
}

/** The editor as the boards draw it: Ukrainian, signed in as Богдана, the demo's great tit. */
async function editor(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await signedInAccount(page.context(), { user: { id: "u", email: "bohdana@example.com" } });
  await page.context().route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "bohdana@example.com", name: "Богдана", emailVerified: true } } }));
  // the open design goes up and nobody else has it
  let rev = 1;
  await page.context().route("**/api/patterns/*", (r) => (r.request().method() === "PUT" ? r.fulfill({ json: { rev: ++rev } }) : r.fulfill({ status: 404, json: {} })));
  await page.context().route("**/api/patterns/*/live", (r) => r.fulfill({ status: 404, json: {} }));
  await openEditor(page, "uk");
  await nameIt(page);
  await editorState(page, "(ed) => (ed.viewport.fit(), 0)");
  await page.mouse.move(2, 500);
}

const both = ["light", "dark"] as const;

for (const width of WIDTHS)
  test(`P-editor-laptop at ${width}`, async ({ page }) => {
    await editor(page, width);
    for (const theme of both) await shot(page, "P-editor-laptop", theme);
  });

test("S8-editor-dark: a selection", async ({ page }) => {
  await editor(page);
  await page.keyboard.press("s");
  const chart = (await page.getByTestId("chart").boundingBox())!;
  await page.mouse.move(chart.x + chart.width * 0.35, chart.y + chart.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(chart.x + chart.width * 0.6, chart.y + chart.height * 0.65, { steps: 5 });
  await page.mouse.up();
  await page.mouse.move(2, 500);
  for (const theme of both) await shot(page, "S8-editor-dark", theme);
  // a pasted piece
  await page.keyboard.press("ControlOrMeta+c");
  await page.mouse.move(chart.x + chart.width * 0.3, chart.y + chart.height * 0.3);
  await page.keyboard.press("ControlOrMeta+v");
  await page.mouse.move(2, 500);
  for (const theme of both) await shot(page, "S8-stage-web.pasted", theme);
});

test("S8-editor-states: tools and the status line", async ({ page }) => {
  await editor(page);
  await page.keyboard.press("q");
  for (const theme of both) await shot(page, "S8-editor-states.partial", theme);
  await page.keyboard.press("p");
  // a special stitch chosen: the demo has none, so one is made as the key form would
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), ed.doc.key.push({ t: "special", src: "dmc:321", n: 2, special: "smyrna1", sym: ed.doc.key[1].sym }), ed.changed({ keys: true }), ed.store.setState({ activeEntry: ed.doc.key.length - 1 }), 0)`);
  for (const theme of both) await shot(page, "S8-editor-states.special", theme);
  await editorState(page, `(ed) => (ed.store.setState({ activeEntry: 1, hoverCell: { x: 36, y: 31 } }), 0)`);
  for (const theme of both) await shot(page, "S8-status-web.over", theme);
  await editorState(page, `(ed) => (ed.store.setState({ panelCollapsed: true }), 0)`);
  for (const theme of both) await shot(page, "S8-status-web.panel-hidden", theme);
});

test("S8-status-web: signed out", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page, "uk");
  await nameIt(page);
  for (const theme of both) await shot(page, "S8-status-web.signed-out", theme);
});

test("P-editor-laptop: the editor still on its way", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // a browser that guesses "stitches only" waits for the session before it starts the editor
  await page.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await page.route("**/api/auth/get-session*", () => {});
  await page.goto("/uk/editor");
  await expect(page.getByTestId("editor-shell")).toBeVisible();
  mkdirSync(DIR, { recursive: true });
  for (const theme of both) {
    // the spinner comes only after its second: the fade's end is waited for
    await page.evaluate(async (v) => {
      document.documentElement.dataset.theme = v;
      await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
    }, LOOKS[theme]);
    await page.screenshot({ path: resolve(DIR, `P-editor-laptop.waiting-${theme}-1440.png`) });
  }
});

test("P-editor-laptop: a new, empty design", async ({ page }) => {
  await editor(page);
  await page.getByRole("button", { name: /^Дизайн ▾$/ }).click();
  await page.getByRole("menuitem", { name: /^Новий/ }).hover();
  await page.getByRole("menuitem", { name: /^Порожній дизайн/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Створити" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.mouse.move(2, 500);
  for (const theme of both) await shot(page, "P-editor-laptop.empty", theme);
});

for (const width of WIDTHS)
  test(`P-editor-laptop: a long Ukrainian name at ${width}`, async ({ page }) => {
    await editor(page, width);
    const name = page.getByRole("textbox", { name: "Назва дизайну" });
    await name.fill("Синичка на засніженій горобиновій гілочці біля старого дідусевого вікна");
    await name.press("Enter");
    await page.mouse.move(2, 500);
    await shot(page, "P-editor-laptop.long-name");
  });

test("S8-status-web: offline", async ({ page }) => {
  await editor(page);
  await page.context().setOffline(true);
  await editorState(page, `(ed) => (ed.store.setState({ saveState: "offline" }), 0)`);
  await page.keyboard.press("p");
  const chart = (await page.getByTestId("chart").boundingBox())!;
  await page.mouse.click(chart.x + chart.width / 2, chart.y + chart.height / 2);
  await page.mouse.move(2, 500);
  await expect(page.locator("header").first().getByRole("button", { name: /офлайн|без зв|немає/i })).toBeVisible();
  for (const theme of both) await shot(page, "S8-status-web.offline", theme);
});

test("S8-status-web: the account full", async ({ page }) => {
  await editor(page);
  await editorState(page, `(ed) => (ed.store.setState({ saveState: "full" }), 0)`);
  for (const theme of both) await shot(page, "S8-status-web.full", theme);
});

for (const width of [1440, 720])
  test(`S8-editor-menus at ${width}`, async ({ page }) => {
    await editor(page, width);
    await page.getByRole("button", { name: /^Дизайн ▾$/ }).click();
    await page.getByRole("menuitem", { name: /^Новий/ }).hover();
    for (const theme of both) await shot(page, "S8-editor-menus.design", theme);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Трансформація ▾$/ }).click();
    for (const theme of both) await shot(page, "S8-editor-menus.transform", theme);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Ще$/ }).click();
    for (const theme of both) await shot(page, "S8-editor-menus.more", theme);
    await page.keyboard.press("Escape");
    await page.getByTestId("shortcuts-button").click();
    for (const theme of both) await shot(page, "S8-editor-menus.shortcuts", theme);
    await page.keyboard.press("Escape");
    await page.getByTestId("groups-toggle").click();
    for (const theme of both) await shot(page, "S8-editor-menus.kinds", theme);
  });

test("S8-hints-web: a tool pointed at", async ({ page }) => {
  await editor(page);
  await page.locator('[data-guide="tool-line"]').hover();
  await expect(page.getByTestId("tooltip")).toBeVisible();
  for (const theme of both) await shot(page, "S8-hints-web", theme);
});

test("S8-stage-web: another window draws", async ({ page }) => {
  await editor(page);
  await editorState(page, `(ed) => (ed.store.setState({ live: { role: "following", others: 1 } }), 0)`);
  for (const theme of both) await shot(page, "S8-stage-web.live", theme);
  await editorState(page, `(ed) => (ed.store.setState({ live: { role: "takingOver", others: 1 } }), 0)`);
  await shot(page, "S8-stage-web.taking");
});

test("S8-stage-web: the picture behind, autofill, a reference window", async ({ page }) => {
  await editor(page);
  await editorState(page, `(ed) => (ed.store.setState({ tool: "pencil" }), 0)`);
  const open = (command: string) => page.evaluate(async ([url, cmd]) => {
    const blob = await (await fetch(url!)).blob();
    await window.__xbird!.commands.run(cmd!, new File([blob], "synychka.png", { type: "image/png" }));
  }, [fixtureDataUrl("underlay.png"), command] as const);
  await open("underlay.open");
  await page.getByTestId("straighten").getByRole("button", { name: "Залишити як є" }).click();
  await page.waitForFunction(() => !!(window.__xbird!.state as unknown as { underlay: unknown }).underlay);
  await editorState(page, `(ed) => (ed.underlay.data.behind && ed.commands.run("underlay.toggleBehind"), 0)`);
  for (const theme of both) await shot(page, "S8-stage-web.underlay-edit", theme);
  await editorState(page, `(ed) => (ed.commands.run("underlay.toggleBehind"), ed.commands.run("tool.select", "autofill"), 0)`);
  for (const theme of both) await shot(page, "S8-stage-web.autofill-pick", theme);
  const p = await cellPoint(page, 25, 25);
  await page.mouse.move(p.x, p.y);
  await page.mouse.click(p.x, p.y);
  if (await page.getByTestId("match-count").isVisible({ timeout: 8000 }).catch(() => false)) {
    await page.getByTestId("match-decline").hover();
    for (const theme of both) await shot(page, "S8-stage-web.autofill-review", theme);
  }
});

test("S8-stage-web: a reference window", async ({ page }) => {
  await editor(page);
  await page.evaluate(async (url) => {
    const blob = await (await fetch(url)).blob();
    await window.__xbird!.commands.run("reference.open", new File([blob], "kliuch-synychka.png", { type: "image/png" }));
  }, fixtureDataUrl("underlay.png"));
  await expect(page.getByTestId("reference-window")).toBeVisible();
  for (const theme of both) await shot(page, "S8-stage-web.reference", theme);
});
