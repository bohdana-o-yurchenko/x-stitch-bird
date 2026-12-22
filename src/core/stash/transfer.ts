import { BEAD_CATALOGUES, dmcNumber, libraryColor, THREAD_CATALOGUES } from "../catalog/catalog";
import type { ColorEntry } from "../color/colorEntry";
import { catalogueFabric, FABRICS, fabricTitle, type Fabric } from "../fabrics/fabrics";
import type { CustomColor } from "../pattern/types";
import { skeinMetres } from "../calculator/skeins";
import { NOTE } from "../text/limits";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, emptyBead, emptyThread, isEmpty, newPieceId, PRECIOSA_SIZES, stashId, type BeadStash, type PreciosaSize, type StashItem, type ThreadStash } from "./stash";
import { shownName } from "../labels/colourLabel";

/*
 * The whole stash out and in as a CSV file (BACKLOG): one row per floss colour, bead colour (and Preciosa size), piece
 * of fabric — what one has, not what's on its way. Opens in any spreadsheet; one typed by hand (or another app's, with
 * a header row) reads too: the columns are found by their names, a colour by its id or by brand and number. Pure.
 */

export type StashKind = "thread" | "bead" | "fabric";

/** The columns, in order. `id` last: it makes a file read back exactly; without it brand and number do. */
export const STASH_COLUMNS = ["kind", "brand", "code", "name", "skeins", "metres", "packs", "beads", "leftovers", "grams", "size", "width_cm", "height_cm", "note", "id"] as const;
type Column = (typeof STASH_COLUMNS)[number];

/** Names a column may have in a file made by hand (lower case): ours, Ukrainian, the usual others. */
const ALIASES: Record<Column, string[]> = {
  kind: ["kind", "type", "вид", "тип"],
  brand: ["brand", "maker", "manufacturer", "бренд", "виробник"],
  code: ["code", "number", "no", "#", "colour", "color", "номер", "код"],
  name: ["name", "colour name", "color name", "назва"],
  skeins: ["skeins", "skein", "мотки", "мотків", "моток"],
  metres: ["metres", "meters", "metre", "meter", "m", "метри", "м"],
  packs: ["packs", "pack", "пакети", "пакетів"],
  beads: ["beads", "loose", "бусини", "бусин", "шт"],
  leftovers: ["leftovers", "scraps", "залишки"],
  grams: ["grams", "g", "грами", "г"],
  size: ["size", "розмір"],
  width_cm: ["width_cm", "width", "w", "ширина"],
  height_cm: ["height_cm", "height", "h", "висота"],
  note: ["note", "notes", "нотатка"],
  id: ["id"],
};

const KIND_WORDS: Record<StashKind, string[]> = { thread: ["thread", "floss", "муліне", "нитки"], bead: ["bead", "beads", "бісер", "бусини"], fabric: ["fabric", "тканина"] };

// ——— out ———

/** What a file says of a colour or fabric: own ones are looked up in the lists given. */
export interface Known {
  threads: readonly CustomColor[];
  fabrics: readonly Fabric[];
}

const cell = (v: string | number | undefined) => {
  const s = v === undefined || v === 0 ? "" : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * The stash as CSV (what one has; orders left out), `kinds` of it, sorted by kind, brand and number. `notes`: the notes
 * on the colours and fabrics (core/notes) by their id — in each of their rows.
 */
export function stashToCsv(items: Iterable<StashItem>, known: Known, kinds: readonly StashKind[] = ["thread", "bead", "fabric"], notes: ReadonlyMap<string, string> = new Map()): string {
  const own = new Map(known.threads.map((c) => [c.id, c]));
  const ownFabric = new Map(known.fabrics.map((f) => [f.id, f]));
  const rows: { sort: string; cells: Partial<Record<Column, string | number>> }[] = [];
  for (const i of items) {
    if (!kinds.includes(i.what)) continue;
    if (i.what === "fabric") {
      if (i.ordered) continue;
      const f = catalogueFabric(i.ref) ?? ownFabric.get(i.ref);
      rows.push({ sort: `3 ${f ? fabricTitle(f) : i.ref}`, cells: { kind: "fabric", brand: f?.maker, code: f?.code, name: f ? fabricTitle(f) : "", width_cm: i.w, height_cm: i.h, note: notes.get(i.ref), id: i.ref } });
      continue;
    }
    const e: Pick<ColorEntry, "brand" | "code" | "name"> | undefined = libraryColor(i.ref) ?? own.get(i.ref);
    const code = e?.code ?? "";
    const base = { kind: i.what, brand: e?.brand, code, name: e && (shownName(e) ?? ""), note: notes.get(i.ref), id: i.ref };
    const sort = `${i.what === "thread" ? 1 : 2} ${e?.brand ?? ""} ${code.padStart(8, "0")}`;
    if (i.what === "thread") {
      if (i.skeins || i.metres) rows.push({ sort, cells: { ...base, skeins: i.skeins, metres: i.metres } });
    } else if (i.packs || i.loose || i.scraps || i.grams) rows.push({ sort, cells: { ...base, packs: i.packs, beads: i.loose, leftovers: i.scraps, grams: i.grams, size: i.size } });
  }
  rows.sort((a, b) => a.sort.localeCompare(b.sort, undefined, { numeric: true }));
  return [STASH_COLUMNS.join(","), ...rows.map((r) => STASH_COLUMNS.map((c) => cell(r.cells[c])).join(","))].join("\n") + "\n";
}

// ——— in ———

/** Rows of a CSV: commas, semicolons (a spreadsheet in Ukrainian) or tabs; quotes as spreadsheets write them. */
export function readCsv(text: string): string[][] {
  const body = text.replace(/^﻿/, "");
  const first = body.split(/\r?\n/, 1)[0] ?? "";
  const sep = [",", ";", "\t"].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (quoted) {
      if (c === '"' && body[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && body[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** A number as people write it: "1,5", "2 ", "" (none). Null: not one. */
function amount(v: string | undefined): number | null {
  const s = (v ?? "").trim().replace(",", ".").replace(/\s+/g, "");
  if (!s) return 0;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 9999 ? n : null;
}

const norm = (s: string) => s.trim().toLowerCase();

/** A colour by brand and number in the catalogues and one's own; DMC's "White" is also "Blanc". */
function findColour(kind: "thread" | "bead", brand: string, code: string, own: readonly CustomColor[]): string | null {
  const b = norm(brand), c = norm(code).replace(/^0+(?=\d)/, "");
  const same = (x: string) => norm(x).replace(/^0+(?=\d)/, "") === c;
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  for (const [name, list] of Object.entries(catalogues)) {
    if (b && norm(name) !== b) continue;
    // DMC's white is "Blanc" and "White"
    const hit = list.find((e) => same(e.code) || same(dmcNumber(e)));
    if (hit) return hit.id;
  }
  return own.find((x) => x.kind === kind && (!b || norm(x.brand) === b) && same(x.code))?.id ?? null;
}

/** A fabric by its title ("Zweigart Lugana 25 ct 101") among the catalogue's and one's own. */
const findFabric = (name: string, all: readonly Fabric[]) => all.find((f) => norm(fabricTitle(f)) === norm(name))?.id ?? null;

export interface ReadStash {
  /** The entries read, one per colour (amounts of the same colour added up), a piece each. */
  items: StashItem[];
  /** The notes read: one per colour or fabric (the last row's that has one). */
  notes: { what: StashKind; ref: string; text: string }[];
  /** Lines that couldn't be read: their number in the file (1 is the header) and why. */
  skipped: { line: number; why: "colour" | "amount" | "kind" }[];
}

/**
 * Reads a stash file. A row's kind is its `kind` column, else `fallback` (the page it's read on). Amounts of the same
 * colour are added up; each fabric row is a piece.
 */
export function parseStashCsv(text: string, known: Known, fallback: StashKind): ReadStash {
  const rows = readCsv(text);
  const head = (rows[0] ?? []).map(norm);
  const at = Object.fromEntries(STASH_COLUMNS.map((c) => [c, head.findIndex((h) => ALIASES[c].includes(h))])) as Record<Column, number>;
  const get = (r: string[], c: Column) => (at[c] >= 0 ? (r[at[c]] ?? "").trim() : "");
  const allFabrics = [...FABRICS, ...known.fabrics];
  const ownFabrics = new Set(known.fabrics.map((f) => f.id));
  const entries = new Map<string, StashItem>();
  const notes = new Map<string, ReadStash["notes"][number]>();
  const noted = (what: StashKind, ref: string, text: string) => void (text && notes.set(ref, { what, ref, text: text.slice(0, NOTE) }));
  const skipped: ReadStash["skipped"] = [];
  rows.slice(1).forEach((r, n) => {
    const line = n + 2;
    const k = norm(get(r, "kind"));
    const kind = k ? (Object.entries(KIND_WORDS).find(([, words]) => words.includes(k))?.[0] as StashKind | undefined) : fallback;
    if (!kind) return void skipped.push({ line, why: "kind" });
    const id = get(r, "id");
    const note = get(r, "note");
    if (kind === "fabric") {
      const ref = (id && (catalogueFabric(id) || ownFabrics.has(id)) ? id : null) ?? findFabric(get(r, "name"), allFabrics);
      if (!ref) return void skipped.push({ line, why: "colour" });
      const w = amount(get(r, "width_cm")), h = amount(get(r, "height_cm"));
      if (!w || !h || w > 1000 || h > 1000) return void skipped.push({ line, why: "amount" });
      const piece = { id: newPieceId(ref), what: "fabric" as const, ref, w, h };
      entries.set(piece.id, piece);
      noted("fabric", ref, note);
      return;
    }
    const ownIds = new Set(known.threads.filter((c) => c.kind === kind).map((c) => c.id));
    const known1 = id && ((libraryColor(id) && (libraryColor(id)!.kind === "bead") === (kind === "bead")) || ownIds.has(id)) ? id : null;
    const ref = known1 ?? findColour(kind, get(r, "brand"), get(r, "code"), known.threads);
    if (!ref) return void skipped.push({ line, why: "colour" });
    const nums = (["skeins", "metres", "packs", "beads", "leftovers", "grams"] as const).map((c) => amount(get(r, c)));
    if (nums.some((x) => x === null)) return void skipped.push({ line, why: "amount" });
    const [skeins, metres, packs, beads, leftovers, grams] = nums as number[];
    if (kind === "thread") {
      const was = (entries.get(stashId(ref)) as ThreadStash | undefined) ?? emptyThread(ref);
      // a part of a skein: its metres
      const whole = Math.floor(skeins!), brand = libraryColor(ref)?.brand ?? known.threads.find((c) => c.id === ref)?.brand ?? "";
      entries.set(was.id, { ...was, skeins: was.skeins + whole, metres: Math.round((was.metres + metres! + (skeins! - whole) * skeinMetres({ brand })) * 100) / 100 });
      noted("thread", ref, note);
      return;
    }
    const e = libraryColor(ref);
    const weighed = e ? beadUnit(e) === "weight" : false;
    const sz = get(r, "size");
    const size: PreciosaSize | undefined = weighed ? (sz in PRECIOSA_SIZES ? (sz as PreciosaSize) : DEFAULT_PRECIOSA_SIZE) : undefined;
    const was = (entries.get(stashId(ref, size)) as BeadStash | undefined) ?? emptyBead(ref, size);
    entries.set(was.id, {
      ...was, packs: was.packs + Math.round(packs!), loose: was.loose + Math.round(beads!), scraps: was.scraps + Math.round(leftovers!),
      ...(grams || was.grams !== undefined ? { grams: Math.round(((was.grams ?? 0) + grams!) * 100) / 100 } : {}),
    });
    noted("bead", ref, note);
  });
  const items = [...entries.values()].filter((i) => !isEmpty(i));
  return { items, notes: [...notes.values()], skipped };
}

/** What a read file holds, by kind. */
export const countByKind = (items: readonly StashItem[]) => ({
  thread: items.filter((i) => i.what === "thread").length,
  bead: items.filter((i) => i.what === "bead").length,
  fabric: items.filter((i) => i.what === "fabric").length,
});
