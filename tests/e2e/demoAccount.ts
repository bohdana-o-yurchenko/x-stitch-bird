// The materials' and projects' tests: an account with the demo design, its projects and stash.
import { readFileSync } from "node:fs";
import { expect, type Page, type BrowserContext } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { fixture } from "./helpers";
import { signedInAccount, patternRoutes, seed } from "./account";

export type Rec = { id: string } & Record<string, unknown>;
/** The demo design, with a Smyrna stitch in its key. */
export function bird() {
  const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);
  pattern.key.push({ t: "special", src: "dmc:321", n: 2, sym: "line:solid", special: "smyrna2" });
  pattern.specialsOn = ["smyrna2"];
  return { ...serializePattern(pattern), id: "bird", name: "Bird", fabricRef: { id: AIDA, name: "DMC Aida 14 ct · White" } };
}
export const AIDA = "fabric:dmc-aida-14/White";
export const th = (code: string, name: string, hex: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres });
export const project = (id: string, o: Record<string, unknown> = {}): Rec => ({ id: `project:${id}`, name: "Storks", status: "active", sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "stash" }, created: 1, ...o });
export const floss = (o: Record<string, unknown> = {}) => project("floss001", { needs: { threads: [th("310", "Black", "#000000", 20), th("321", "Red", "#C72B3B", 12)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, ...o });
/** The account: a design, its projects and stash, stitching unless said otherwise. */
export async function account(context: BrowserContext, o: { projects?: Rec[]; stash?: Rec[]; mode?: "stitch" | "design"; firstVisit?: boolean } = {}) {
  const server = new SyncServer();
  server.savePattern(bird());
  seed(server, "project", o.projects ?? []);
  seed(server, "stash", o.stash ?? []);
  await context.addInitScript((m) => localStorage.setItem("xbird.mode", m), o.mode ?? "stitch");
  const a = await signedInAccount(context, { server, firstVisit: o.firstVisit });
  await patternRoutes(context, server);
  return { ...a, server };
}
export async function openColour(page: Page, code = "310") {
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill(code);
  await page.getByTestId("thread-list").locator(`[data-colour="dmc:${code}"]`).click();
  await expect(page.getByTestId("colour-panel").getByRole("heading", { name: `DMC ${code}` })).toBeVisible();
}
