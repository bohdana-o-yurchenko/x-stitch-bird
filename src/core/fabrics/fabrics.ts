import { DMC_BY_CODE, dmcLabel } from "../catalog/catalog";
import { makeColor, mixHex, type ColorEntry } from "../color/colorEntry";
import data from "./data/fabrics.json";

/*
 * Real fabrics (SPEC §15.69): a maker's article — one fabric of one count (Zweigart 3835 Lugana, 25 ct) — in one of
 * its colours. The colour is drawn through DMC, so a fabric "like DMC 550" is exactly the app's DMC 550: one DMC
 * number, a blend of them in equal parts, or (only when no DMC fits, or for one's own) a colour of its own. Data:
 * scripts/catalog/import-fabrics.py from scripts/catalog/fabrics/*.csv.
 */

export const FABRIC_TYPES = ["aida", "evenweave", "linen"] as const;
export type FabricType = (typeof FABRIC_TYPES)[number];
export const isFabricType = (v: unknown): v is FabricType => typeof v === "string" && (FABRIC_TYPES as readonly string[]).includes(v);

/** How a fabric's colour is drawn: DMC numbers (one, or a blend in equal parts), or a colour of its own. */
export type Look = { dmc: string[] } | { hex: string };

export interface Fabric {
  /** `fabric:<maker>-<article, or name-count>/<colour>` for the catalogue; `fabric:own-…` for one's own. */
  id: string;
  maker: string;
  /** The article's name: "Lugana", "Aida". */
  line: string;
  /** The maker's article number, when known ("3835"). */
  article?: string;
  type: FabricType;
  /** Stitches per inch (over 1). */
  count: number;
  material: string;
  /** The maker's colour number ("101") — DMC's own fabrics: the floss number. */
  code: string;
  colourName: string;
  /** Null: not known yet. */
  look: Look | null;
  /** The look was compared with the real fabric. */
  checked: boolean;
  own?: boolean;
}

const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

type Row = { maker: string; colours: [code: string, name: string, look: string[] | string | null, checked: boolean][]; lines: [article: string, name: string, type: FabricType, count: number, material: string, colours: string[]][] };

const lookOf = (v: string[] | string | null): Look | null => (v === null ? null : typeof v === "string" ? { hex: v } : { dmc: v });

/** Every catalogue fabric: each article in each of its colours, makers and articles in the data's order. */
export const FABRICS: readonly Fabric[] = (data as Row[]).flatMap(({ maker, colours, lines }) => {
  const byCode = new Map(colours.map((c) => [c[0], c]));
  return lines.flatMap(([article, line, type, count, material, codes]) =>
    codes.map((code): Fabric => {
      const [, colourName, look, checked] = byCode.get(code)!;
      return { id: `fabric:${slug(maker)}-${article ? slug(article) : `${slug(line)}-${count}`}/${code}`, maker, line, ...(article ? { article } : {}), type, count, material, code, colourName, look: lookOf(look), checked };
    }));
});

const BY_ID = new Map(FABRICS.map((f) => [f.id, f]));
export const catalogueFabric = (id: string): Fabric | undefined => BY_ID.get(id);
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
