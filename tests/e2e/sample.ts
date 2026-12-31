// The sample account of the pictures (looks.spec.ts, redesign.spec.ts): its patterns, a project, a stash.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { createPattern } from "../../src/core/pattern/createPattern";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

/** The browser's clock, and every date in the sample data. */
export const NOW = "2026-12-01T10:00:00Z";
const AT = Date.parse(NOW);
const DAY = 864e5;
const day = (n: number) => new Date(AT - n * DAY).toISOString().slice(0, 10);
const VERSION = (JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as { version: string }).version;

const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);

const need = (code: string, name: string, hex: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres });
const project = {
  id: "project:look0001", name: "Storks over the lake", status: "active", maker: "VDV", stitches: 4100, starred: true,
  started: AT - 40 * DAY, created: AT - 60 * DAY, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" },
  needs: {
    threads: [need("310", "Black", "#000000", 20), need("321", "Red", "#C72B3B", 12), need("3846", "Light Bright Turquoise", "#06E3E6", 8)],
    beads: [{ ref: "millhill:00123", brand: "Mill Hill", code: "00123", name: "Cream", hex: "#EFE6D0", beads: 300 }],
    fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true,
  },
};

/** The account the pages show: designs, a project with its days, a stash, one's own colour and fabric. */
export function sample() {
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
export async function seen(context: BrowserContext) {
  await context.addInitScript((version) => {
    for (const tour of ["guideSeen", "tipSeen.underlay", "tipSeen.reference", "tipSeen.autofill", "tipSeen.autofillReview", "tipSeen.keyEntry", "tipSeen.ownColours", "tipSeen.oxsCheck", "tipSeen.projects"]) localStorage.setItem(`xbird.${tour}`, "1");
    localStorage.setItem("xbird.seenVersion", version);
    localStorage.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2000-01-01", day: null, off: true, offAt: 0, shown: {}, used: {} }));
  }, VERSION);
}

/** A page of the sample account, loaded and quiet. */
export async function visit(page: Page, path: string, mode: "stitch" | "design" = "stitch") {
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
