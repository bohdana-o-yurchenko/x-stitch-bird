import { deflateSync, gzipSync } from "node:zlib";
import { BEADS, DMC, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { FABRICS } from "@/core/fabrics/fabrics";
import { cleanOwnFabric } from "@/core/fabrics/own";
import { shoppingList } from "@/core/calculator/shopping";
import { serializePattern } from "@/core/formats/json/serialize";
import { listingOf, patternHeader } from "@/core/pattern/header";
import { createPattern } from "@/core/pattern/createPattern";
import type { CustomColor, Pattern } from "@/core/pattern/types";
import { cleanProgress, progressId } from "@/core/projects/progress";
import { cleanProject, needsOf, type Project, type Status } from "@/core/projects/projects";
import { cleanPriceRecord, splitPrices } from "@/core/stash/prices";
import { cleanStashItem } from "@/core/stash/stash";
import { cleanWant } from "@/core/stash/wants";

/*
 * A large but real account for `load.perf.ts` (audit b68 §19.1): 3 000 stash entries, 300 own colours, 40 projects
 * with two years of progress, 100 patterns with previews. Made by the same code the app uses and passed through every
 * `clean*` the server runs, so the pages take it as the server's. The same on every run (no randomness).
 */

const DAY = 864e5;
const NOW = Date.UTC(2026, 11, 1);
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

/** A small deterministic random. */
function rand(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function must<T>(v: T | null, what: string): T {
  if (v === null) throw new Error(`fixture refused by its cleaner: ${what}`);
  return v;
}

// ── patterns ──────────────────────────────────────────────────────────────────────────────────────────────────────

const SIZES = [[120, 160], [200, 200], [250, 320], [300, 300], [180, 240], [400, 300]] as const;
export const PATTERN_COUNT = 100;
export const patternId = (i: number) => `perf-pattern-${String(i).padStart(3, "0")}`;
export const patternName = (i: number) => `Perf pattern ${String(i).padStart(3, "0")}`;
/** The one the editor opens: 500 × 650, like `drawing.perf.ts`'s smaller chart. */
export const EDITOR_PATTERN = patternId(0);

/** A chart of blocky colour regions (compresses like a real one, unlike noise), `colours` DMC colours. */
export function makePattern(i: number): Pattern {
  const [w, h] = i === 0 ? [500, 650] : SIZES[i % SIZES.length]!;
  const r = rand(i + 1), colours = 20 + Math.floor(r() * 40);
  const p = createPattern(w, h, patternName(i));
  p.id = patternId(i);
  for (let k = 1; k <= colours; k++) p.key[k] = { t: "thread", src: DMC[(i * 7 + k * 13) % DMC.length]!.id, n: 2, st: "full", sym: String.fromCharCode(64 + (k % 26) + 1) };
  const cell = 6 + Math.floor(r() * 10);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const bx = Math.floor(x / cell), by = Math.floor(y / cell), v = (bx * 7919 + by * 104729 + i) % 97;
      // a chart from a photo is dithered: a third of the cells take a neighbouring shade
      const base = 1 + (v % colours), noisy = r() < 0.35 ? 1 + ((base - 1 + Math.floor(r() * 5) + colours - 2) % colours) : base;
      p.layers.stitches[y * w + x] = v < 6 ? 0 : noisy;
    }
  return p;
}

const updatedAt = (i: number) => NOW - i * 3 * DAY;

/** The pattern list as `GET /api/patterns` answers it. */
function patternList() {
  return Array.from({ length: PATTERN_COUNT }, (_, i) => {
    const [w, h] = i === 0 ? [500, 650] : SIZES[i % SIZES.length]!;
    const colours = 20 + Math.floor(rand(i + 1)() * 40);
    return {
      id: patternId(i), name: patternName(i), w, h, designer: `Designer ${i % 12}`, updatedAt: updatedAt(i), hasPreview: true,
      details: { colours, stitches: Math.round(w * h * 0.88), beads: 0, backstitch: 0, count: 14, spent: 0, bytes: 60_000 + w * h, photos: { count: 0, bytes: 0 }, versions: 4 },
      // the account keeps each pattern's header (B68 §15.10): what its colours use — no document read for that
      header: listingOf(patternHeader(makePattern(i))),
    };
  });
}

const docs = new Map<string, string>();
/** A pattern's file as `GET /api/patterns/:id` answers it (made once, on first ask). */
export function patternDoc(id: string): string | null {
  const i = Number(id.replace("perf-pattern-", ""));
  if (!id.startsWith("perf-pattern-") || !(i >= 0 && i < PATTERN_COUNT)) return null;
  if (!docs.has(id)) docs.set(id, JSON.stringify({ ...serializePattern(makePattern(i)), saved: updatedAt(i) }));
  return docs.get(id)!;
}

// ── a preview picture: a real PNG of the pattern's size class, ~10–30 KB like the app's ─────────────────────────────

function crc32(buf: Buffer) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]);
  len.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const previews = new Map<string, Buffer>();
export function preview(id: string): Buffer {
  if (previews.has(id)) return previews.get(id)!;
  const i = Number(id.replace("perf-pattern-", "")) || 0, W = 240, H = 240, r = rand(i + 7);
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const o = y * (W * 3 + 1) + 1 + x * 3, b = (Math.floor(x / 4) * 31 + Math.floor(y / 4) * 17 + i) % 255, n = r() < 0.3 ? 12 : 0;
      raw[o] = (b * 3) & 255; raw[o + 1] = (b * 5 + n) & 255; raw[o + 2] = (b * 7) & 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  previews.set(id, png);
  return png;
}

// ── the small records ────────────────────────────────────────────────────────────────────────────────────────────

function stash() {
  const threads = Object.values(THREAD_CATALOGUES).flat(), r = rand(42);
  const out: unknown[] = [];
  for (const e of threads) out.push({ id: `stash:${e.id}`, what: "thread", ref: e.id, skeins: Math.floor(r() * 4), metres: Math.round(r() * 8 * 10) / 10 });
  for (const e of BEADS) out.push({ id: `stash:${e.id}`, what: "bead", ref: e.id, packs: Math.floor(r() * 3), loose: Math.floor(r() * 40), scraps: 0 });
  for (let n = 0; out.length < 3000; n++) {
    const f = FABRICS[n % FABRICS.length]!;
    out.push({ id: `stash:${f.id}~p${n.toString(36).padStart(5, "0")}`, what: "fabric", ref: f.id, w: 30 + (n % 5) * 10, h: 40 + (n % 4) * 10 });
  }
  return out.slice(0, 3000).map((v, n) => must(cleanStashItem(v), `stash ${n}`));
}

const ownColours = (): CustomColor[] =>
  Array.from({ length: 300 }, (_, n) => ({ id: `custom:perf${n}`, kind: n % 5 === 4 ? "bead" : "thread", brand: n % 3 ? "Kreinik" : "Hand-dyed", code: String(100 + n), name: `Colour ${n}`, hex: `#${((n * 2654435761) >>> 8 & 0xffffff).toString(16).padStart(6, "0")}` }));

const ownFabrics = () =>
  Array.from({ length: 20 }, (_, n) => must(cleanOwnFabric({ id: `fabric:own-perf${n}`, maker: "Hand-dyed", line: `Linen ${n}`, type: "linen", count: 28 + (n % 5), code: "", colourName: "", look: null }), `fabric ${n}`));

const wants = () => {
  const threads = THREAD_CATALOGUES.DMC!;
  return Array.from({ length: 150 }, (_, n) => must(cleanWant({ id: `want:${threads[n * 3]!.id}`, what: "thread", ref: threads[n * 3]!.id, unit: "skeins", n: 1 + (n % 3), at: NOW - n * DAY }), `want ${n}`));
};

const prices = () => splitPrices({ currency: "UAH", floss: { DMC: 45, Anchor: 40, Madeira: 42 }, beads: { "Mill Hill/Glass Seed Beads": 95 }, fabric: { "35x50": 380 } }).map((r) => must(cleanPriceRecord(r), r.id));

/** 40 projects on patterns 0…39: 6 being stitched, 4 paused, 10 in the queue, 10 wished for, 10 finished. */
function projects() {
  const statuses: Status[] = [...Array(6).fill("active"), ...Array(4).fill("paused"), "planned", "planned", "planned", "gathered", "gathered", "gathered", "kitting", "kitting", "kitting", "kitting", ...Array(10).fill("wish"), ...Array(10).fill("done")];
  return statuses.map((status, n) => {
    const p = makePattern(n), needs = needsOf(p, shoppingList(p)), started = NOW - (720 - n * 15) * DAY;
    const begun = status === "active" || status === "paused" || status === "done";
    const raw: Project = {
      id: `project:perf${String(n).padStart(4, "0")}`, name: patternName(n), patternId: p.id, status, fabric: { from: "stash" }, sources: { floss: n % 2 ? "stash" : "kit", beads: "kit" },
      overrides: {}, extra: {}, rank: n, maker: `Designer ${n % 12}`, needs, needsAt: updatedAt(n) + 1, created: started - 30 * DAY,
      ...(begun ? { started, events: [{ day: day(started), status: "active" as Status }, ...(status === "done" ? [{ day: day(started + 200 * DAY), status: "done" as Status }] : [])] } : {}),
      ...(status === "done" ? { finished: started + 200 * DAY } : {}), ...(n < 3 ? { starred: true } : {}),
    };
    return must(cleanProject(raw), `project ${n}`);
  });
}

/** About two years of stitching days over the begun projects: ~700 entries. */
function progress(list: Project[]) {
  const out = [];
  for (const p of list.filter((p) => p.started)) {
    for (let d = 0; d < 35; d++) {
      const t = p.started! + d * 5 * DAY;
      if (t > NOW) break;
      out.push(must(cleanProgress({ id: progressId(p.id, day(t)), project: p.id, day: day(t), stitches: 150 + ((d * 37) % 300), minutes: 40 + (d % 50) }), `progress ${p.id}`));
    }
  }
  return out;
}

const projectList = projects();

/** What each account route answers (GET). */
export const ACCOUNT = {
  stash: stash(),
  want: wants(),
  price: prices(),
  fabric: ownFabrics(),
  project: projectList,
  progress: progress(projectList),
  threads: ownColours(),
  patterns: patternList(),
};

/** A JSON answer and its size on the wire (gzipped, as Vercel sends it). */
const sized = new Map<unknown, { body: string; wire: number }>();
export function answer(v: unknown): { body: string; wire: number } {
  if (!sized.has(v)) {
    const body = JSON.stringify(v);
    sized.set(v, { body, wire: gzipSync(body).length });
  }
  return sized.get(v)!;
}

/** The figures of the account, for the report (the pattern documents: all of them, made here once). */
export function summary() {
  const docs = Array.from({ length: PATTERN_COUNT }, (_, i) => patternDoc(patternId(i))!);
  return {
    ...Object.fromEntries(Object.entries(ACCOUNT).map(([k, v]) => [k, { n: v.length, kbGz: Math.round(answer(v).wire / 1024) }])),
    documents: { n: docs.length, mb: Math.round(docs.reduce((a, d) => a + d.length, 0) / 1e5) / 10, mbGz: Math.round(docs.reduce((a, d) => a + answer(d).wire, 0) / 1e5) / 10, editorKbGz: Math.round(answer(docs[0]!).wire / 1024) },
  };
}

/** A pattern's whole header (the route /api/patterns/:id/header). */
export function patternHeaderOf(id: string): string | null {
  const i = Number(id.replace("perf-pattern-", ""));
  if (!id.startsWith("perf-pattern-") || !(i >= 0 && i < PATTERN_COUNT)) return null;
  return JSON.stringify(patternHeader(makePattern(i)));
}
