import { libraryColor } from "../../catalog/catalog";
import { cleanSamples } from "../../matching/match";
import { LAYERS } from "../../layers/registry";
import { cleanEntry, fixEntrySymbols, keepEntryFields } from "../../pattern/keyEntries";
import { cleanMeta } from "../../pattern/meta";
import { startClear } from "../../pattern/cloth";
import { createPattern, DEFAULT_FABRIC, DEFAULT_GRID, MAX_SIZE } from "../../pattern/createPattern";
import type { CustomColor, GridNumbering, KeyEntry, Pattern, SpecialDef } from "../../pattern/types";
import { upgradeSymbol } from "../../symbols/symbols";
import { cleanUnderlay, type UnderlayData } from "../../underlay/underlay";
import { cleanSpecialDef, cleanSpecialsOn } from "../../specials/specials";
import { unknownFields, XBIRD_VERSION, type FileVersion, type PatternFile } from "./serialize";
import { cleanSetting, isBaseId, SETTING_IDS } from "../../calculator/fabric";
import { cleanFabricRef } from "../../fabrics/ref";
import { isAppId } from "../brand";

export class PatternFormatError extends Error {}

/** The file was written by a newer пташечка (a higher .xbird version than this app knows). */
export class NewerFileError extends PatternFormatError {}

/**
 * Upgrades for older .xbird files: XBIRD_MIGRATIONS[n] turns a version-n file into version n + 1. Empty while the
 * format is at version 1; every XBIRD_VERSION bump adds one step here (.claude/skills/release/RELEASING.md).
 */
const XBIRD_MIGRATIONS: Record<number, (d: PatternFile) => PatternFile> = {};

/** Brings a file up to XBIRD_VERSION; refuses files from a newer app. */
export function upgradeFile(d: PatternFile): PatternFile {
  const from = Number.isInteger(d.xbird) && d.xbird! >= 1 ? d.xbird! : 1;
  if (from > XBIRD_VERSION) throw new NewerFileError(`File format ${from} is newer than ${XBIRD_VERSION}`);
  let out = d;
  for (let n = from; n < XBIRD_VERSION; n++) out = XBIRD_MIGRATIONS[n]!(out);
  return { ...out, xbird: XBIRD_VERSION };
}

const LAYER_FIELD: Record<string, string> = Object.fromEntries(LAYERS.map((l) => [l.id, l.fileField]));

/** v1 key entries were `{ id, sym }` and always full crosses or beads. */
function migrateV1Key(raw: { id: string; sym: string }, strands: number): Omit<KeyEntry, "sym"> & { sym: string } {
  const bead = libraryColor(raw.id)?.kind === "bead";
  return bead
    ? { t: "bead", src: raw.id, sym: raw.sym }
    : { t: "thread", src: raw.id, n: raw.id.startsWith("blend:") ? null : strands, st: "full", sym: raw.sym };
}

function cleanGrid(raw: unknown): GridNumbering {
  const g = (raw ?? {}) as Partial<GridNumbering>;
  return {
    x0: Number.isFinite(g.x0) ? Number(g.x0) : DEFAULT_GRID.x0,
    y0: Number.isFinite(g.y0) ? Number(g.y0) : DEFAULT_GRID.y0,
    label: g.label === 5 ? 5 : 10,
    fromCentre: !!g.fromCentre,
  };
}

/** A chart can't be bigger than the app makes one (SPEC: 5..500): a file claiming more would only exhaust memory. */
const fits = (d: PatternFile) => d.w <= MAX_SIZE && d.h <= MAX_SIZE;
const isDoc = (d: unknown): d is PatternFile => !!d && typeof d === "object" && isAppId((d as PatternFile).app) && !!(d as PatternFile).w && !!(d as PatternFile).h && fits(d as PatternFile);

/** The versions a .xbird file carries, oldest first; anything malformed is skipped. */
export function cleanVersions(raw: unknown): FileVersion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is FileVersion => !!v && Number.isFinite(v.time) && isDoc(v.doc))
    .map((v) => ({ time: Number(v.time), reason: typeof v.reason === "string" ? v.reason : "timer", doc: v.doc }))
    .sort((a, b) => a.time - b.time);
}

/**
 * Special stitches as the unreleased "stamps" of 2.4.0 development builds had them — a backstitch entry with `stamp`,
 * the layer `stamps`, own ones in `stampDefs` — become special stitch entries (SPEC §15.58). Released versions never
 * wrote them (they were hidden), so this only keeps test files from those builds opening.
 */
function upgradeStamps(d: Partial<PatternFile> & { pal?: unknown[]; stamps?: unknown; stampDefs?: unknown }) {
  if (d.stamps !== undefined && d.specialStitches === undefined) d.specialStitches = d.stamps as unknown[];
  if (d.stampDefs !== undefined && d.specialDefs === undefined) d.specialDefs = d.stampDefs as SpecialDef[];
  let used = false;
  d.pal = d.pal?.map((e) => {
    const old = e as (KeyEntry & { stamp?: unknown }) | null;
    if (!old || old.t !== "back" || typeof old.stamp !== "string" || !old.stamp) return e;
    used = true;
    const { stamp, ...rest } = old;
    return { ...rest, t: "special" as const, special: stamp };
  });
  if (used && !d.specialsOn) d.specialsOn = [];
}

/** Reads any Stitchwork JSON (v1–v4). `symbols` normalises chart symbols to this device's set. */
export function parsePattern(raw: unknown, symbols: readonly string[]): { pattern: Pattern; refs: unknown[] | null; underlay: UnderlayData | null; versions: FileVersion[] } {
  if (!isDoc(raw)) throw new PatternFormatError(raw && typeof raw === "object" && !fits(raw as PatternFile) ? `Chart is larger than ${MAX_SIZE} × ${MAX_SIZE}` : "Not an xbird pattern file");
  const d = upgradeFile(raw) as Partial<PatternFile> & PatternFile & { pal?: unknown[] };
  const p = createPattern(d.w, d.h, d.name || "Untitled pattern");
  if (d.id) p.id = d.id;
  p.count = d.count || 14;
  p.strands = d.strands || 2;
  p.fabric = d.fabric || DEFAULT_FABRIC;
  if (isBaseId(d.base) && d.base !== "fabric") p.base = d.base;
  const ref = cleanFabricRef(d.fabricRef);
  if (ref) p.fabricRef = ref;
  // given a colour by an app that doesn't know the field: it no longer holds
  if (d.clearCloth === true) startClear(p);
  for (const f of SETTING_IDS) {
    const v = cleanSetting(f, d[f]);
    if (v !== undefined) p[f] = v;
  }
  p.blends = d.blends ?? {};
  p.combos = d.combos ?? {};
  p.customs = Object.fromEntries(Object.values(d.customs ?? {}).map((c: CustomColor) => [c.id, { ...c }]));
  p.meta = cleanMeta(d.meta);
  const brands = Array.isArray(d.brands) ? [...new Set(d.brands.filter((b): b is string => typeof b === "string" && !!b.trim()).map((b) => b.trim()))] : [];
  if (brands.length) p.brands = brands;
  const beadBrands = Array.isArray(d.beadBrands) ? [...new Set(d.beadBrands.filter((b): b is string => typeof b === "string" && !!b.trim()).map((b) => b.trim()))] : [];
  if (beadBrands.length) p.beadBrands = beadBrands;
  if (d.onlyBrand === true) p.onlyBrand = true;
  if (d.onlyBeadBrand === true) p.onlyBeadBrand = true;
  if (d.noBeads === true) p.noBeads = true;
  p.grid = cleanGrid(d.grid);
  p.spent = Number.isFinite(d.spent) && d.spent! > 0 ? d.spent! * 1000 : 0;
  const samples = cleanSamples(d.samples);
  if (samples) p.samples = samples;
  upgradeStamps(d);
  const own = (Array.isArray(d.specialDefs) ? d.specialDefs : []).map(cleanSpecialDef).filter((s): s is SpecialDef => !!s);
  if (own.length) p.specialDefs = Object.fromEntries(own.map((s) => [s.id, s]));
  const on = cleanSpecialsOn(d.specialsOn);
  if (on) p.specialsOn = on;
  if (d.noPartials === true) p.noPartials = true;
  if (d.noKnots === true) p.noKnots = true;
  if (d.noBack === true) p.noBack = true;
  const v = d.v ?? 1;
  const pal = (d.pal ?? []).map((e) => {
    if (!e) return null;
    const entry = v < 2 ? migrateV1Key(e as unknown as { id: string; sym: string }, d.strands || 2) : (e as KeyEntry);
    return keepEntryFields(entry, cleanEntry(entry, upgradeSymbol(entry.sym)));
  });
  p.key = [null, ...pal];
  fixEntrySymbols(p, symbols);
  const size = { w: p.w, h: p.h };
  for (const l of LAYERS) l.set(p.layers, l.parse((d as unknown as Record<string, unknown>)[LAYER_FIELD[l.id]!], size));
  const extra = unknownFields(d);
  if (extra) p.extra = extra;
  return { pattern: p, refs: Array.isArray(d.refs) ? d.refs : null, underlay: cleanUnderlay(d.underlay), versions: cleanVersions(d.versions) };
}
