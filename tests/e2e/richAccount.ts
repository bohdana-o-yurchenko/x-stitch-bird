// An account with much in it, in Ukrainian, with the canvas's own pictures (docs/redesign-canvas/_blob, not in git): for
// the pictures laid beside the boards (pictures-4b.spec.ts).
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { seed } from "./account";
import { account, project, th, type Rec } from "./demoAccount";
import { seen } from "./sample";

/** The main folder: the canvas's files and the pictures are only there (`REDESIGN_MAIN`: from a folder elsewhere). */
export const MAIN = [process.env.REDESIGN_MAIN, resolve(process.cwd(), "../../.."), process.cwd()].find((d) => d && existsSync(resolve(d, "docs/redesign-canvas")))!;
const BLOB = { storks: "e4f08153d018c93c8e03666c6b579f66", boat: "85e7f8c782fc3997be4c75c7e96af61b", owl: "a036a2c7803ac1e3b5cadcda9f24d0a7", wreath: "8f440c511aa41807b5046bdff4df6574", poppy: "04bba64b427c03cdf1d4832db1d9a31e", fox: "f72d6bfa0e0d2df2406b718b051d6a13" };
type Pic = keyof typeof BLOB;
const bytes = (k: Pic) => readFileSync(resolve(MAIN, "docs/redesign-canvas/_blob", BLOB[k]));
const picture = (k: Pic) => `img:${createHash("sha256").update(bytes(k)).digest("hex").slice(0, 32)}`;

export const AT = Date.parse("2026-12-20T10:00:00Z");
const DAY = 864e5;
const day = (n: number) => new Date(AT - n * DAY).toISOString().slice(0, 10);
export const LONG = "Дуже довга назва вишивки — лелеки над весняним озером";
export type Look = "937-light" | "550-dark";

export function records() {
  let next = 300;
  const colours = (n: number) => Array.from({ length: n }, () => th(String(next++), "Колір", "#777777", 10));
  const stash: Rec[] = [];
  const make = (id: string, name: string, status: string, o: { maker?: string; pic?: Pic; stitches?: number; lack?: number; all?: number; coming?: number; starred?: boolean; finished?: number }) => {
    const short = colours(o.lack ?? 0), there = colours(o.all ?? 0), way = colours(o.coming ?? 0), threads = [...short, ...there, ...way];
    there.forEach((c) => stash.push({ id: `stash:${c.ref}`, what: "thread", ref: c.ref, skeins: 5, metres: 0 }));
    way.forEach((c) => stash.push({ id: `stash:${c.ref}`, what: "thread", ref: c.ref, skeins: 0, metres: 0, ordered: { skeins: 5 } }));
    return project(id, {
      name, status, ...(o.maker ? { maker: o.maker } : {}), ...(o.pic ? { image: picture(o.pic) } : {}), ...(o.stitches ? { stitches: o.stitches } : {}), ...(o.starred ? { starred: true } : {}),
      ...(o.finished ? { finished: o.finished, started: o.finished - 30 * DAY } : {}), fabric: { from: "kit" }, needs: threads.length ? { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } : null,
    });
  };
  const projects = [
    make("proj0001", "Лелеки над озером", "active", { maker: "VDV", pic: "storks", stitches: 4100, lack: 5, all: 3, starred: true }),
    make("proj0002", LONG, "active", { maker: "Dimensions", pic: "boat", stitches: 4100, lack: 5, all: 2, starred: true }),
    make("proj0004", "Зимова сова", "active", { maker: "VDV", pic: "owl", stitches: 5000, lack: 2, all: 3 }),
    make("proj0005", "Різдвяний вінок", "paused", { maker: "Dimensions", pic: "wreath", stitches: 3000, all: 3 }),
    make("proj0006", "Човен і лелека", "planned", { maker: "VDV", pic: "boat", stitches: 4000, lack: 2, all: 1, coming: 1 }),
    make("proj0007", "Маки", "gathered", { maker: "Чарівна Мить", pic: "poppy", stitches: 2000, all: 3 }),
    make("proj0008", "Осінній ліс", "kitting", { maker: "Dimensions", stitches: 6000, lack: 11 }),
    make("proj0009", "Лисиця", "wish", { maker: "VDV", pic: "fox", lack: 7 }),
    make("proj0011", "Соняхи", "done", { maker: "Dimensions", stitches: 3000, finished: Date.UTC(2026, 10, 2, 12) }),
  ];
  const progress = ([["proj0001", 3900], ["proj0004", 400], ["proj0005", 1200]] as const).flatMap(([id, total]) =>
    [3, 2, 1].map((n) => ({ id: `progress:${id}:${day(n)}`, project: `project:${id}`, day: day(n), stitches: Math.floor(total / 3) })));
  stash.push({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 4 }, { id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 1, metres: 0, ordered: { skeins: 2 } }, { id: "stash:bead1", what: "bead", ref: "millhill:00123", packs: 2, loose: 0, scraps: 0 });
  return { projects, stash, progress };
}

/** Signed in, on `path` (Ukrainian), everything loaded. */
export async function rich(page: Page, context: BrowserContext, path: string, o: { look?: Look; mode?: "stitch" | "design"; motion?: boolean } = {}) {
  const d = records();
  await page.clock.setFixedTime(AT);
  if (!o.motion) await page.emulateMedia({ reducedMotion: "reduce" });
  await seen(context);
  await context.addInitScript((l) => localStorage.setItem("xbird.look", l), o.look ?? "937-light");
  const a = await account(context, { projects: d.projects, stash: d.stash, mode: o.mode });
  seed(a.server, "progress", d.progress);
  for (const [id, name, w, h] of [["wren", "Волове очко", 40, 30], ["square", "Квадрат", 125, 125]] as const) a.server.savePattern({ ...serializePattern(createPattern(w, h, name)), id, name });
  const byId = new Map((Object.keys(BLOB) as Pic[]).map((k) => [picture(k), bytes(k)]));
  await context.route("**/api/pictures/*", (r) => {
    const got = byId.get(decodeURIComponent(new URL(r.request().url()).pathname.split("/").pop()!));
    return got ? r.fulfill({ json: { url: `data:image/png;base64,${got.toString("base64")}` } }) : r.fulfill({ status: 404 });
  });
  await page.goto(`/uk${path}`);
  await expect(page.getByTestId("sync-status").first()).toHaveAttribute("data-state", "synced");
  return a;
}
