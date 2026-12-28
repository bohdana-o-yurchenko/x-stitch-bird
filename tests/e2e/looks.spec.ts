// The refactor's pictures (docs/refactor-plan.md, task 0.7): the main screens, light and dark, pixel for pixel. They are
// recorded on this computer at the start of a phase and are not in git:
// `pnpm exec playwright test looks --update-snapshots`, then `pnpm exec playwright test looks` after each task.
import { expect, test, type Page } from "@playwright/test";
import { editorState, openEditor } from "./helpers";
import { NOW, visit } from "./sample";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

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
    await page.getByRole("button", { name: /^Design ▾$/ }).click();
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
    await page.getByTestId("project-floss").locator("li[data-row]").first().getByTestId("from").click();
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
      if (scheme === "dark") await expect(page.locator("html")).toHaveAttribute("data-theme", "550-dark");
      // the pointer out of the way: a row or a button left under it is drawn hovered
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      // entrances over (a dialog shot half-way in is see-through); loops never end and are left to `animations`
      await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
      await expect(page).toHaveScreenshot(`${name}-${scheme}.png`, { animations: "disabled", maxDiffPixels: 0, threshold: 0 });
    });
