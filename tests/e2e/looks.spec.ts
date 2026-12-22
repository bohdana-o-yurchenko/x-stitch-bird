// The refactor's pictures (docs/refactor-plan.md, task 0.7): the main screens, light and dark, pixel for pixel. They are
// recorded on this computer at the start of a phase and are not in git:
// `pnpm exec playwright test looks --update-snapshots`, then `pnpm exec playwright test looks` after each task.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { createPattern } from "../../src/core/pattern/createPattern";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";
import { editorState, fixture, openEditor } from "./helpers";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

/** The browser's clock, and every date in the sample data. */
const NOW = "2026-12-01T10:00:00Z";
const AT = Date.parse(NOW);
const DAY = 864e5;
const day = (n: number) => new Date(AT - n * DAY).toISOString().slice(0, 10);
const VERSION = (JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as { version: string }).version;

const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);

const need = (code: string, name: string, hex: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres });
const project = {
  id: "project:look0001", name: "Storks over the lake", status: "active", maker: "Panna", stitches: 4100, starred: true,
  started: AT - 40 * DAY, created: AT - 60 * DAY, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" },
  needs: {
    threads: [need("310", "Black", "#000000", 20), need("321", "Red", "#C72B3B", 12), need("3846", "Light Bright Turquoise", "#06E3E6", 8)],
    beads: [{ ref: "millhill:00123", brand: "Mill Hill", code: "00123", name: "Cream", hex: "#EFE6D0", beads: 300 }],
    fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true,
  },
};

/** The account the pages show: designs, a project with its days, a stash, one's own colour and fabric. */
function sample() {
  const server = new SyncServer();
  const doc = serializePattern(pattern);
  const designs = [["bird", "Great tit", doc], ["wren", "Wren", serializePattern(createPattern(40, 30, "Wren"))], ["owl", "Winter owl", serializePattern(createPattern(60, 80, "Winter owl"))]] as const;
  designs.forEach(([id, name, d], i) => {
    server.savePattern({ ...d, id, name });
    server.patterns.get(id)!.updatedAt = AT - (i + 1) * DAY;
  });
  seed(server, "project", [project]);
  seed(server, "progress", [900, 600, 1200, 400, 800].map((stitches, i) => ({ id: `progress:look0001:${day(5 - i)}`, project: project.id, day: day(5 - i), stitches })));
  seed(server, "stash", [
    { id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 0 },
    { id: "stash:bead1", what: "bead", ref: "millhill:00123", packs: 2, loose: 0, scraps: 0 },
    { id: "stash:fabric1", what: "fabric", ref: "fabric:zweigart-3835/101", w: 35, h: 50 },
  ]);
  seed(server, "floss", [{ id: "custom:mine", kind: "thread", brand: "DMC", code: "310-old", name: "Old black", hex: "#111111" }]);
  seed(server, "fabric", [{ id: "fabric:own-mine0001", maker: "Zweigart", line: "Home dyed", type: "aida", count: 14, code: "", colourName: "Moss", look: { hex: "#8A9A5B" } }]);
  return server;
}

/** Nothing that appears by itself on a first visit: the guide, the tips, "What's new". */
async function seen(context: BrowserContext) {
  await context.addInitScript((version) => {
    for (const tour of ["guideSeen", "tipSeen.underlay", "tipSeen.reference", "tipSeen.autofill", "tipSeen.autofillReview", "tipSeen.keyEntry", "tipSeen.ownColours", "tipSeen.oxsCheck"]) localStorage.setItem(`xbird.${tour}`, "1");
    localStorage.setItem("xbird.seenVersion", version);
    localStorage.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2000-01-01", day: null, off: true, offAt: 0, shown: {}, used: {} }));
  }, VERSION);
}

/** A page of the sample account, loaded and quiet. */
async function visit(page: Page, path: string, mode: "stitch" | "design" = "stitch") {
  const context = page.context();
  await seen(context);
  await context.addInitScript((m) => localStorage.setItem("xbird.mode", m), mode);
  const server = sample();
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await page.goto(`/en${path}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
}

/** The editor, signed out, with the demo pattern. */
async function editor(page: Page) {
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page);
  await page.waitForLoadState("networkidle");
}

const dialog = async (page: Page, what: string) => {
  await editorState(page, `(ed) => (ed.openDialog(${what}), 0)`);
  await expect(page.getByRole("dialog")).toBeVisible();
};

const railSection = async (page: Page, id: string) => {
  const rail = page.getByTestId(`rail-${id}`);
  if ((await rail.getAttribute("aria-pressed")) !== "true") await rail.click();
  const head = page.getByTestId(`section-${id}`);
  if ((await head.getAttribute("aria-expanded")) !== "true") await head.click();
  await expect(head).toHaveAttribute("aria-expanded", "true");
};

// Chrome repaints only what changed, and the edge of a rounded corner then comes out a shade off from a whole paint:
// two pixels that differ from run to run. Painted whole here, always.
test.use({ launchOptions: { args: ["--disable-partial-raster"] } });

const keyIndex = (page: Page, kind: string) => editorState<number>(page, `(ed) => ed.doc.key.findIndex((e) => e && e.t === "${kind}")`);

const openColour = async (page: Page) => {
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").locator('[data-colour="dmc:310"]').click();
  await expect(page.getByTestId("colour-panel")).toBeVisible();
};

const newProject = async (page: Page) => {
  await page.getByTestId("project-add").first().click();
  await expect(page.getByTestId("new-project-how")).toBeVisible();
};

const PICTURES: Record<string, (page: Page) => Promise<unknown>> = {
  // ——— the editor ———
  editor: async (page) => editor(page),
  ...Object.fromEntries(["references", "checks", "totals", "fabric", "grid", "materials", "info", "versions"].map((id) => [`side-${id}`, async (page: Page) => {
    await editor(page);
    await railSection(page, id);
    if (id === "totals") await expect(page.getByTestId("totals")).toBeVisible();
  }])),
  "key-add": async (page) => {
    await editor(page);
    await editorState(page, `(ed) => (ed.commands.run("key.add"), 0)`);
    await expect(page.getByTestId("key-form")).toBeVisible();
  },
  "key-edit": async (page) => {
    await editor(page);
    await editorState(page, `(ed) => (ed.commands.run("key.edit", ${await keyIndex(page, "cross")}), 0)`);
    await expect(page.getByTestId("key-form")).toBeVisible();
  },
  "key-bead": async (page) => {
    await editor(page);
    await editorState(page, `(ed) => (ed.commands.run("key.add"), 0)`);
    await page.getByTestId("key-form").locator('[data-kind="bead"]').click();
    await expect(page.getByTestId("bead-placement")).toBeVisible();
  },
  "key-special": async (page) => {
    // the demo pattern has no special stitch: one put in its key, then edited
    await editor(page);
    await editorState(page, `(ed) => {
      const k = ed.doc.key.push({ t: "special", src: "dmc:321", n: 2, sym: "line:solid", special: "smyrna2" }) - 1;
      ed.doc.specialsOn = ["smyrna2"];
      ed.changed({ keys: true });
      ed.commands.run("key.edit", k);
      return 0;
    }`);
    await expect(page.getByTestId("special-open")).toBeVisible();
  },
  "dialog-new": async (page) => {
    await editor(page);
    await dialog(page, `{ type: "newPattern" }`);
  },
  "dialog-print": async (page) => {
    await editor(page);
    await dialog(page, `{ type: "print" }`);
    await expect(page.getByTestId("print-preview")).toBeVisible();
    await expect(page.getByTestId("print-building")).toHaveCount(0);
  },
  "dialog-resize": async (page) => {
    await editor(page);
    await dialog(page, `{ type: "resize" }`);
  },
  "dialog-replace": async (page) => {
    await editor(page);
    await dialog(page, `{ type: "replaceKey" }`);
  },
  "dialog-goto": async (page) => {
    await editor(page);
    await dialog(page, `{ type: "goToCell" }`);
  },
  "menu-pattern": async (page) => {
    await editor(page);
    await page.getByRole("button", { name: /^Pattern ▾$/ }).click();
    await expect(page.getByRole("menu")).toBeVisible();
  },
  "menu-transform": async (page) => {
    await editor(page);
    await page.getByRole("button", { name: /^Transform ▾$/ }).click();
    await expect(page.getByRole("menu")).toBeVisible();
  },
  "menu-shortcuts": async (page) => {
    await editor(page);
    await page.getByTestId("shortcuts-button").click();
    await expect(page.getByTestId("shortcuts")).toBeVisible();
  },
  "menu-more": async (page) => {
    await editor(page);
    await page.getByRole("button", { name: /^More$/ }).click();
    await expect(page.getByRole("menu")).toBeVisible();
  },
  "sign-in": async (page) => {
    await editor(page);
    await page.getByTestId("sign-in").click();
    await expect(page.getByTestId("sign-in-dialog")).toBeVisible();
  },
  // ——— the pages ———
  "designs-tiles": async (page) => {
    await visit(page, "/patterns", "design");
    await expect(page.getByText("Great tit").first()).toBeVisible();
  },
  "designs-list": async (page) => {
    await visit(page, "/patterns", "design");
    await page.getByTestId("home-view-list").click();
    await expect(page.getByText("Great tit").first()).toBeVisible();
  },
  "pages-menu": async (page) => {
    await visit(page, "/patterns", "design");
    await page.getByTestId("pages-menu").getByRole("button").click();
    await expect(page.getByRole("menu")).toBeVisible();
  },
  ...Object.fromEntries(["gallery", "compact", "shopping"].map((view) => [`floss-${view}`, async (page: Page) => {
    await visit(page, "/threads");
    await page.getByTestId(`view-${view}`).click();
    await expect(page.getByTestId(view === "shopping" ? "ordering" : "thread-list")).toBeVisible();
  }])),
  beads: async (page) => {
    await visit(page, "/beads");
    await expect(page.getByTestId("thread-list")).toBeVisible();
  },
  fabrics: async (page) => {
    await visit(page, "/fabrics");
    await expect(page.getByTestId("thread-list")).toBeVisible();
  },
  "panel-colour": async (page) => {
    await visit(page, "/threads");
    await openColour(page);
  },
  "panel-fabric": async (page) => {
    await visit(page, "/fabrics");
    await page.getByTestId("thread-list").locator("[data-colour]").first().click();
    await expect(page.getByTestId("fabric-panel")).toBeVisible();
  },
  "panel-stitch": async (page) => {
    await visit(page, "/stitches", "design");
    await page.getByTestId("stitch-card").first().click();
    await expect(page.getByTestId("stitch-view")).toBeVisible();
  },
  stitches: async (page) => {
    await visit(page, "/stitches", "design");
    await expect(page.getByTestId("stitches-page")).toBeVisible();
  },
  projects: async (page) => {
    await visit(page, "/projects");
    await expect(page.getByTestId("projects-page")).toContainText("Storks over the lake");
  },
  project: async (page) => {
    await visit(page, "/projects/look0001");
    await expect(page.getByTestId("project-view")).toBeVisible();
  },
  "new-project-how": async (page) => {
    await visit(page, "/projects");
    await newProject(page);
  },
  "new-project-pick": async (page) => {
    await visit(page, "/projects");
    await newProject(page);
    await page.getByTestId("new-from-pattern").click();
    await expect(page.getByTestId("pick-patterns")).toContainText("Great tit");
  },
  "new-project-details": async (page) => {
    await visit(page, "/projects");
    await newProject(page);
    await page.getByTestId("new-without-pattern").click();
    await expect(page.getByTestId("new-project-name")).toBeVisible();
  },
  "replace-colour": async (page) => {
    await visit(page, "/projects/look0001");
    await page.getByTestId("row-floss").first().getByTestId("from").click();
    await page.getByRole("menuitem", { name: "Replace with another colour…" }).click();
    await expect(page.getByTestId("sub-pick").first()).toBeVisible();
  },
  share: async (page) => {
    await visit(page, "/projects/look0001");
    await page.getByTestId("share-project").click();
    await expect(page.getByTestId("share-dialog")).toBeVisible();
  },
  stats: async (page) => {
    await visit(page, "/projects/stats");
    await expect(page.getByTestId("stats-page")).toBeVisible();
  },
  "reader-check": async (page) => {
    await visit(page, "/check", "design");
    await expect(page.getByTestId("reader-check")).toBeVisible();
  },
  account: async (page) => {
    await visit(page, "/account");
    await expect(page.getByTestId("account-page")).toBeVisible();
    await expect(page.getByTestId("account-skeleton")).toHaveCount(0);
  },
  "sync-panel": async (page) => {
    await visit(page, "/threads");
    await page.getByTestId("sync-button").click();
    await expect(page.getByTestId("sync-panel")).toBeVisible();
  },
};

for (const scheme of ["light", "dark"] as const)
  for (const [name, open] of Object.entries(PICTURES))
    test(`looks: ${name}, ${scheme}`, async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      // the app's theme is its own choice (☰ ▸ Theme); the system's scheme too, which the stats' chart follows
      await page.emulateMedia({ colorScheme: scheme });
      if (scheme === "dark") await page.context().addInitScript(() => localStorage.setItem("xbird.theme", "dark"));
      await open(page);
      if (scheme === "dark") await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      // the pointer out of the way: a row or a button left under it is drawn hovered
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      // entrances over (a dialog shot half-way in is see-through); loops never end and are left to `animations`
      await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
      await expect(page).toHaveScreenshot(`${name}-${scheme}.png`, { animations: "disabled", maxDiffPixels: 0, threshold: 0 });
    });
