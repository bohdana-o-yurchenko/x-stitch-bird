import { DMC_BY_CODE, dmcLabel } from "../catalog/catalog";
import { makeColor, mixHex, type ColorEntry } from "../color/colorEntry";
import data from "./data/fabrics.json";
import aliases from "./data/aliases.json";

/*
 * Real fabrics (SPEC §15.69): a maker's fabric of one count (Zweigart Lugana 25 ct) in one of its colours. The colour is drawn through DMC, so a fabric "like DMC 550" is exactly the app's DMC 550: one DMC
 * number, a blend of them in equal parts, or (only when no DMC fits, or for one's own) a colour of its own. Data:
 * scripts/catalog/import-fabrics.py from scripts/catalog/fabrics/*.csv.
 */

export const FABRIC_TYPES = ["aida", "evenweave", "linen"] as const;
export type FabricType = (typeof FABRIC_TYPES)[number];
export const isFabricType = (v: unknown): v is FabricType => typeof v === "string" && (FABRIC_TYPES as readonly string[]).includes(v);

/** How a fabric's colour is drawn: DMC numbers (one, or a blend in equal parts), or a colour of its own. */
export type Look = { dmc: string[] } | { hex: string };

export interface Fabric {
  /**
   * `fabric:<key>/<colour>` for the catalogue — the key is frozen in lines.csv (`zweigart-3835`: the maker's article),
   * never made from names, so renaming a fabric keeps its id; `fabric:own-…` (random) for one's own.
   */
  id: string;
  maker: string;
  /** The fabric's name: "Lugana", "Aida" — with the count, its series ("Lugana 25 ct"). */
  line: string;
  /** The catalogue's: the maker's article number, for ordering ("3835"). */
  article?: string;
  type: FabricType;
  /** Stitches per inch (over 1). */
  count: number;
  /** The maker's colour number ("101") — DMC's own fabrics: the floss number. */
  code: string;
  colourName: string;
  /** Null: not known yet. */
  look: Look | null;
  /** The look was compared with the real fabric. */
  checked: boolean;
  own?: boolean;
}

type Row = { maker: string; colours: [code: string, name: string, look: string[] | string | null, checked: boolean][]; lines: [key: string, article: string, name: string, type: FabricType, count: number, colours: string[]][] };

const lookOf = (v: string[] | string | null): Look | null => (v === null ? null : typeof v === "string" ? { hex: v } : { dmc: v });

/** Every catalogue fabric: each article in each of its colours, makers and articles in the data's order. */
export const FABRICS: readonly Fabric[] = (data as Row[]).flatMap(({ maker, colours, lines }) => {
  const byCode = new Map(colours.map((c) => [c[0], c]));
  return lines.flatMap(([key, article, line, type, count, codes]) =>
    codes.map((code): Fabric => {
      const [, colourName, look, checked] = byCode.get(code)!;
      return { id: `fabric:${key}/${code}`, maker, line, ...(article ? { article } : {}), type, count, code, colourName, look: lookOf(look), checked };
    }));
});

/** Keys retired from the catalogue → the key now (`zweigart-lugana-25` → `zweigart-3835`, ids of 2026-12-09). */
const ALIASES: Readonly<Record<string, string>> = aliases;

/**
 * A stored fabric id as the catalogue has it now: an old key is taken to its current one, anything else (one's own, a
 * current id) is kept. Cleaners of stored refs call it, so old stashes, projects and patterns keep their fabric.
 */
export function canonicalFabricId(id: string): string {
  const m = /^fabric:([^/]+)\/(.+)$/.exec(id);
  const now = m && Object.hasOwn(ALIASES, m[1]!) ? ALIASES[m[1]!] : undefined;
  return now ? `fabric:${now}/${m![2]}` : id;
}

const BY_ID = new Map(FABRICS.map((f) => [f.id, f]));
export const catalogueFabric = (id: string): Fabric | undefined => BY_ID.get(canonicalFabricId(id));
export const FABRIC_MAKERS: readonly string[] = [...new Set(FABRICS.map((f) => f.maker))];

/** The fabric's colour as the app draws it, or null while its look isn't known (or names a DMC the app lacks). */
export function lookHex(look: Look | null): string | null {
  if (!look) return null;
  if ("hex" in look) return look.hex;
  const parts = look.dmc.map((c) => DMC_BY_CODE.get(c));
  if (!parts.length || parts.some((e) => !e)) return null;
  return parts.length === 1 ? parts[0]!.hex : mixHex(parts.map((entry) => ({ entry: entry!, n: 1 })));
}

/** "DMC 3865", "DMC 3865 + Ecru", or null for a colour of its own. */
export const lookLabel = (look: Look | null): string | null => (look && "dmc" in look ? `DMC ${look.dmc.map(dmcLabel).join(" + ")}` : null);

/** What a fabric is called in one line: "Zweigart Lugana 25 ct · 101". */
export const fabricName = (f: Fabric): string => `${articleName(f)} · ${f.code}${f.colourName && f.colourName !== f.code ? ` ${f.colourName}` : ""}`;
/** The article in one line: "Zweigart Lugana 25 ct". */
export const articleName = (f: Pick<Fabric, "maker" | "line" | "count">): string => `${f.maker} ${f.line} ${f.count} ct`;

/** The article in its colour, the code in the name: "Zweigart Lugana 25 ct 101" — what's shown and copied. */
export const fabricTitle = (f: Pick<Fabric, "maker" | "line" | "count" | "code">): string => `${articleName(f)} ${f.code}`;

/** A neutral grey for a fabric whose colour isn't known yet (drawn hatched where shown). */
export const UNKNOWN_LOOK = "#D9D6CF";

/**
 * A fabric as a colour entry, for the swatches, the colour filters and sorts the Floss and Beads pages already have:
 * brand = maker, code = colour number, series = the article.
 */
export function fabricEntry(f: Fabric, order = 0): ColorEntry {
  return makeColor({ id: f.id, kind: "thread", brand: f.maker, code: f.code, name: f.colourName, hex: lookHex(f.look) ?? UNKNOWN_LOOK, order, series: `${f.line} ${f.count} ct`, ...(f.look && "dmc" in f.look ? { dmc: f.look.dmc.join("+") } : {}) });
}
