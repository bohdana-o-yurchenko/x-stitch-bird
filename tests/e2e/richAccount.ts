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

/**
 * Two years of stitching, the numbers of the stats' boards (S4-stats-web-month): crosses by project and month, November 2026 day by day.
 * `of`: "many" twelve projects in every day of November and seven digits in the year; "one" a single project.
 */
export function stitched(of: "board" | "many" | "one" = "board") {
  const P: Record<string, [name: string, pic: Pic | null, status: string, total: number, finished?: string, days?: number]> = {
    kalyna: ["Гілка калини", "wreath", "done", 4800, "2026-04-18", 100], sunf: ["Соняшник", "poppy", "done", 4800, "2026-07-09", 92], titb: ["Волове очко", "owl", "active", 5180], hutw: ["Зимова хатинка", "boat", "done", 2600, "2026-11-28", 80],
    storks: ["Лелеки над озером", "storks", "active", 4100], foxy: ["Лисиця", "fox", "paused", 5000], owlw: ["Зимова сова", "owl", "active", 500], town: ["Старе місто", null, "active", 3000],
    poppy: ["Маки", "poppy", "done", 3000, "2025-04-26", 110], wreath: ["Різдвяний вінок", "wreath", "done", 7700, "2025-12-20", 240],
  };
  const YEAR: Record<string, Record<string, number>> = {
    "2025-01": { poppy: 700 }, "2025-02": { poppy: 1100 }, "2025-03": { poppy: 900 }, "2025-04": { poppy: 300, wreath: 400 }, "2025-06": { wreath: 800 }, "2025-07": { wreath: 1200 }, "2025-08": { wreath: 600 }, "2025-09": { wreath: 1300 },
    "2025-10": { wreath: 1500 }, "2025-11": { wreath: 1200 }, "2025-12": { wreath: 700, kalyna: 500 }, "2026-01": { kalyna: 900 }, "2026-02": { kalyna: 1400 }, "2026-03": { kalyna: 1300, sunf: 300 }, "2026-04": { kalyna: 700, sunf: 800 },
    "2026-05": { sunf: 1600 }, "2026-06": { sunf: 1500 }, "2026-07": { sunf: 600, titb: 400 }, "2026-08": { titb: 900 }, "2026-09": { titb: 700, hutw: 500 }, "2026-10": { titb: 500, hutw: 1360 }, "2026-12": { titb: 374, storks: 3880 },
  };
  const NOV: Record<number, Record<string, number>> = { 3: { hutw: 120 }, 4: { hutw: 80 }, 7: { hutw: 160, titb: 100 }, 8: { hutw: 140 }, 16: { hutw: 60, titb: 60, foxy: 40 }, 17: { titb: 60 }, 21: { hutw: 60, titb: 40, foxy: 40, owlw: 20 }, 22: { hutw: 60, titb: 40, foxy: 40, owlw: 20, storks: 20 }, 28: { hutw: 60 }, 29: { titb: 40 } };
  const two = (n: number) => String(n).padStart(2, "0"), progress: Rec[] = [];
  const log = (id: string, day: string, stitches: number) => progress.push({ id: `progress:${id}:${day}`, project: `project:${id}`, day, stitches, minutes: Math.min(600, Math.round(stitches / 2)) });
  const FLOSS = [["310", "#000000"], ["321", "#C72B3B"], ["742", "#FFBF57"], ["3865", "#FFFBEF"], ["3799", "#565656"], ["3846", "#06E3E6"], ["319", "#205F2E"]] as const;
  const make = (id: string, i: number) => {
    const [name, pic, status, stitches, finished, days] = P[id]!, end = finished ? Date.parse(`${finished}T12:00:00Z`) : 0;
    return project(id, {
      name, status, stitches, created: i + 1, ...(pic ? { image: picture(pic) } : {}), ...(end ? { finished: end, started: end - days! * DAY } : {}), fabric: { from: "kit" },
      needs: end ? { threads: FLOSS.map(([c, hex], k) => th(c, "Колір", hex, 40 - k * 4)), beads: [], fabric: i % 2 ? { base: "fabric", count: 32, w: 30, h: 30, name: "Zweigart Belfast 32 ct, 53 Raw Linen" } : { base: "fabric", count: 14, w: 30, h: 30, name: "Zweigart Aida 14 ct, White", ref: "fabric:dmc-aida-14/White" }, manual: true } : null,
    });
  };
  if (of === "one") {
    for (const d of [2, 5, 6, 7, 12]) log("storks", `2026-12-${two(d)}`, 200 + d * 10);
    return { projects: [make("storks", 0)], stash: [] as Rec[], progress };
  }
  if (of === "many") {
    P.boat = [LONG, "boat", "active", 9000];
    P.forest = ["Осінній ліс", null, "paused", 9000];
    for (let d = 1; d <= 30; d++) Object.keys(P).forEach((id, i) => { if ((d * 7 + i * 5) % 4 < 2) log(id, `2026-11-${two(d)}`, 60 + ((d * 37 + i * 53) % 9) * 200); });
    for (let m = 1; m <= 10; m++) log("storks", `2026-${two(m)}-10`, 90_000 + m * 9000);
    return { projects: Object.keys(P).map((id, i) => ({ ...make(id, i), status: P[id]![2] === "done" ? "paused" : P[id]![2], finished: undefined })), stash: [] as Rec[], progress };
  }
  // a month's crosses on five days of it, the odd ones on the first
  for (const [month, by] of Object.entries(YEAR)) for (const [id, n] of Object.entries(by)) [3, 6, 9, 12, 15].forEach((d, i) => log(id, `${month}-${two(d)}`, Math.floor(n / 5) + (i ? 0 : n % 5)));
  for (const [d, by] of Object.entries(NOV)) for (const [id, n] of Object.entries(by)) log(id, `2026-11-${two(+d)}`, n);
  return { projects: Object.keys(P).map(make), stash: [] as Rec[], progress };
}

/** Signed in, on `path` (Ukrainian), everything loaded. `data`: another account's than `records`. */
export async function rich(page: Page, context: BrowserContext, path: string, o: { look?: Look; mode?: "stitch" | "design"; motion?: boolean; data?: { projects: Rec[]; stash: Rec[]; progress: Rec[] } } = {}) {
  const d = o.data ?? records();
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
