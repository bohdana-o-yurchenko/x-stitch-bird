import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { chickadeePattern } from "../support/chickadee";

/**
 * The editor as the page exposes it (`window.__xbird`, set in ui/EditorApp.tsx) — typed loosely, for what tests reach
 * into; a test needing more casts it to its own shape.
 */
export interface XbirdHook {
  doc: { id: string; w: number; h: number; spent: number; meta: Record<string, string | undefined>; key: ({ t: string } | null)[]; layers: { stitches: Uint16Array } };
  state: { ready: boolean; tool: string; activeEntry: number; viewport: { zoom: number; offX: number; offY: number } };
  viewport: { width: number; height: number; fit(): void };
  store: { setState(s: object): void };
  commands: { run(command: string, args?: unknown): Promise<unknown> };
  underlay: { addFromFile(f: File): Promise<void> };
  changed(): void;
  setAccount(u: unknown): void;
}
declare global {
  interface Window {
    __xbird?: XbirdHook;
  }
}

export const fixture = (name: string) => resolve(process.cwd(), "tests/fixtures", name);
export const fixtureText = (name: string) => readFileSync(fixture(name), "utf8");
export const fixtureDataUrl = (name: string) => `data:image/png;base64,${readFileSync(fixture(name)).toString("base64")}`;

/**
 * The great tit (60 × 60) where the editor would show the start design: the tests' cells, counts and colours are its.
 * The real start design has a test of its own (startDesign.spec.ts). On every page this tab loads from now on.
 */
async function startWithChickadee(page: Page) {
  const { layers, ...rest } = chickadeePattern(ALL_SYMBOLS);
  const chart = { stitches: [...layers.stitches], beads: [...layers.beads], segments: layers.segments };
  await page.addInitScript(([doc, { stitches, beads, segments }]) => {
    type Doc = { id: string; w: number; h: number; key: ({ src: string } | null)[] };
    type Store = { setState(s: { doc?: Doc }, ...more: unknown[]): void };
    const chickadee = (id: string) => structuredClone({
      ...doc, id, layers: { stitches: Uint16Array.from(stitches), beads: Uint16Array.from(beads), partials: new Map(), segments, knots: [], ambiguous: new Set(), specials: [] },
    });
    const isStart = (d?: Doc) => d?.w === 112 && d.h === 126 && d.key.some((e) => e?.src === "combo:eye");
    let ed: { store: Store } | undefined;
    // the hook is set before the editor starts up: whatever start design it puts in from then on is the great tit
    Object.defineProperty(window, "__xbird", {
      configurable: true,
      get: () => ed,
      set: (made: { store: Store }) => {
        if (made !== ed) {
          const set = made.store.setState;
          made.store.setState = (s, ...more) => set(isStart(s?.doc) ? { ...s, doc: chickadee(s.doc!.id) as unknown as Doc } : s, ...more);
        }
        ed = made;
      },
    });
  }, [rest, chart] as const);
}

/** Fresh browser storage, editor loaded with the great tit (guide and feature tips already seen unless `firstVisit`); `startDesign`: with the real start design. */
const APP_VERSION = (JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as { version: string }).version;

export async function openEditor(page: Page, locale = "en", o: { firstVisit?: boolean; startDesign?: boolean } = {}) {
  if (!o.startDesign) await startWithChickadee(page);
  await page.goto(`/${locale}/editor`);
  // started up before storage is cleared: a page still starting would take the clearing for a first visit, open the
  // guide and mark it seen — and the page after the reload wouldn't show it
  await page.waitForFunction(() => window.__xbird?.state.ready === true);
  await page.evaluate(async ([first, version]) => {
    localStorage.clear();
    // the quick-start guide, feature tips and "What's new" appear on their own; tests start past them unless they ask
    if (!first) {
      for (const tour of ["guideSeen", "tipSeen.underlay", "tipSeen.reference", "tipSeen.autofill", "tipSeen.autofillReview", "tipSeen.keyEntry", "tipSeen.ownColours", "tipSeen.oxsCheck"]) localStorage.setItem(`xbird.${tour}`, "1");
      localStorage.setItem("xbird.seenVersion", version);
      // …and past the tip of the day (its own test turns it on)
      localStorage.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2000-01-01", day: null, off: true, offAt: 0, shown: {}, used: {} }));
    }
    for (const name of ["stitchwork", "xbird-guest"]) await new Promise((r) => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = r; });
  }, [!!o.firstVisit, APP_VERSION] as const);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
}

/** Screen position (page coordinates) of the centre of chart cell (x, y). */
export async function cellPoint(page: Page, x: number, y: number) {
  return page.evaluate(([cx, cy]) => {
    const ed = window.__xbird!;
    const r = document.querySelector("[data-testid=chart]")!.getBoundingClientRect();
    const { zoom, offX, offY } = ed.state.viewport;
    return { x: r.left + 26 + offX + (cx! + 0.5) * zoom, y: r.top + 26 + offY + (cy! + 0.5) * zoom };
  }, [x, y]);
}

export const editorState = <T>(page: Page, fn: string): Promise<T> =>
  page.evaluate(`(() => { const ed = window.__xbird; return (${fn})(ed); })()`) as Promise<T>;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MENU_BUTTONS = { pattern: /^(Design|Дизайн) ▾$/, app: /^(More|Ще)$/ };

/** Click through a header menu: `menuAction(page, "pattern", "Preview images (PNG)", "Preview image — stitched")`. Items match by label start. */
export async function menuAction(page: Page, menu: keyof typeof MENU_BUTTONS, ...path: string[]) {
  await page.getByRole("button", { name: MENU_BUTTONS[menu] }).click();
  for (const name of path) await page.getByRole("menuitem", { name: new RegExp(`^${escape(name)}`) }).click();
}

/** Pattern ▾: `fileAction(page, "New", "Blank pattern…")`. */
export const fileAction = (page: Page, ...path: string[]) => menuAction(page, "pattern", ...path);

/** Pattern ▾, its Export group: `exportAction(page, "Shopping list (CSV)")`. */
export const exportAction = (page: Page, ...path: string[]) => menuAction(page, "pattern", ...path);

/** The work file (the menu item, then the dialog's button — SPEC §15.45) or the .oxs (saved straight from Export). */
export async function saveFile(page: Page, kind: "xbird" | "oxs") {
  if (kind === "oxs") return exportAction(page, "Open Cross Stitch file (.oxs)");
  await fileAction(page, "Download work file (.xbird)");
  await page.getByRole("dialog").getByRole("button", { name: "Save .xbird" }).click();
}

/** Opens ☰ (language, theme, help). */
export const openAppMenu = (page: Page) => page.getByRole("button", { name: MENU_BUTTONS.app }).click();

export async function loadFixture(page: Page, name: string) {
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, "Open .xbird work file…");
  await (await chooser).setFiles(fixture(name));
}

/** Screen position of grid point (x, y) — a cell corner, where backstitch and knots go. */
export const gridPoint = (page: Page, x: number, y: number) => cellPoint(page, x - 0.5, y - 0.5);

/** Press on cell `a`, drag to cell `b`, release. */
export async function dragCells(page: Page, a: [number, number], b: [number, number]) {
  const from = await cellPoint(page, ...a), to = await cellPoint(page, ...b);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
}

/**
 * Signed in, as far as the editor knows (the account itself isn't reachable in tests) — after the real session check,
 * which would otherwise answer "signed out" over it.
 */
export async function pretendSignedIn(page: Page, email = "e2e@example.com") {
  await expect.poll(() => editorState<boolean>(page, "(ed) => ed.state.accountKnown")).toBe(true);
  await page.evaluate((e) => window.__xbird!.setAccount({ id: "e2e", email: e }), email);
}

/** Waits for a thing's animations (its entrance, B65) to end: its box is then the one it keeps. */
export async function settled(locator: Locator) {
  await locator.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
}

/** A kind's records in one of the page's local databases (B68: the guest's, signed out), as the person sees them. */
export function localRecords<T = Record<string, unknown>>(page: Page, kind: string, db = "xbird-guest"): Promise<T[]> {
  return page.evaluate(([k, name]) => new Promise<T[]>((resolve) => {
    const open = indexedDB.open(name!);
    open.onsuccess = () => {
      const d = open.result;
      if (!d.objectStoreNames.contains("records")) return resolve([]);
      const all = d.transaction("records").objectStore("records").getAll();
      all.onsuccess = () => resolve((all.result as { kind: string; server: T | null; view?: T | null }[]).filter((r) => r.kind === k).map((r) => (r.view !== undefined ? r.view : r.server)).filter((x): x is T => !!x));
    };
    open.onerror = () => resolve([]);
  }), [kind, db] as const);
}

/** Counts, from each page's start, the toasts with these words — as they're added (a toast leaves after a while). */
export async function countToasts(context: BrowserContext, words: string) {
  await context.addInitScript((w) => {
    const page = window as Window & { toastsSaid?: number };
    page.toastsSaid = 0;
    new MutationObserver((list) => {
      for (const m of list)
        for (const n of m.addedNodes)
          if (n instanceof HTMLElement) {
            const t = n.matches("[data-testid=page-toast]") ? n : n.querySelector("[data-testid=page-toast]");
            if (t?.textContent?.includes(w)) page.toastsSaid!++;
          }
    }).observe(document, { childList: true, subtree: true });
  }, words);
}
export const toastsSaid = (page: Page) => page.evaluate(() => (window as Window & { toastsSaid?: number }).toastsSaid);

export const count = (page: Page, expr: string) => editorState<number>(page, `(ed) => ${expr}`);
export const fulls = (page: Page) => count(page, "ed.doc.layers.stitches.filter(Boolean).length");
/** + Add → a floss by number → Add. `type`: the stitch type tab, as named in the form. */
export async function addFloss(page: Page, code: string, type?: string) {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  if (type) await form.getByRole("radio", { name: type }).click();
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill(code);
  await page.locator(`[data-id='dmc:${code}']`).click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
}
export const num = (page: Page, expr: string) => editorState<number>(page, `(ed) => ${expr}`);
export const stitched = (page: Page) => num(page, "ed.doc.layers.stitches.filter(Boolean).length");
export const addToKey = async (page: Page) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  return page.getByTestId("key-form");
};
export const listRows = (page: Page) => page.getByTestId("sub-all").locator("[data-colour]");
export async function openBlack(page: Page) {
  await page.goto("/en/threads");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await expect(page.getByTestId("stash-section")).toBeVisible();
}

/** The key form's brand menu (the design's brands with their series, and adding one), opened from the brand beside the search. */
export async function openBrands(page: Page) {
  await page.getByTestId("brand-button").click();
  const menu = page.getByTestId("brand-menu");
  await expect(menu).toBeVisible();
  return menu;
}
export async function pickBrand(page: Page, brand: string) {
  const menu = await openBrands(page);
  await menu.locator(`[data-brand="${brand}"]`).click();
  // a brand with series keeps it open, for one of them
  if ((await page.getByTestId("brand-button").getAttribute("aria-expanded")) === "true") await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
}

/** The dropdown's options, open while `look` runs (kit `Select`). */
export async function withOptions(select: Locator, look: (options: Locator) => Promise<unknown>) {
  if (await select.evaluate((el) => el.tagName === "SELECT")) return void (await look(select.locator("option")));
  await select.click();
  const list = select.page().locator(`[id="${await select.getAttribute("aria-controls")}"]`);
  await expect(list).toBeVisible();
  await look(list.getByRole("option"));
  // (not by the list: one that has closed is seen a moment longer, and Esc would then close what is under it)
  if (await select.count() && (await select.getAttribute("aria-expanded")) === "true") await select.page().keyboard.press("Escape");
  await expect(list).toHaveCount(0);
}

/** One of `withOptions`, by its value. */
export const optionOf = (options: Locator, value: string) => options.and(options.page().locator(`option[value=${JSON.stringify(value)}], [data-value=${JSON.stringify(value)}]`));

/** Takes an option of a dropdown, by its value or by its words (in place of Playwright's own, which knows only the browser's). */
export async function choose(select: Locator, option: string | { label: string }) {
  if (await select.evaluate((el) => el.tagName === "SELECT")) return void (await select.selectOption(option));
  await withOptions(select, async (options) => {
    const one = typeof option === "string" ? optionOf(options, option) : options.filter({ hasText: option.label }).first();
    await one.click();
  });
}

/** What a dropdown has chosen, by its value or by its words. */
export async function expectChosen(select: Locator, option: string | { label: string }) {
  await expect(select).toBeVisible();
  const native = await select.evaluate((el) => el.tagName === "SELECT");
  if (typeof option !== "string") return expect(native ? select.locator("option:checked") : select).toHaveText(option.label);
  return native ? expect(select).toHaveValue(option) : expect(select).toHaveAttribute("data-value", option);
}
