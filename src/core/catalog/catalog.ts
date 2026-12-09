import { makeColor, type ColorEntry } from "../color/colorEntry";
import anchorData from "./data/anchor.json";
import avroraData from "./data/avrora.json";
import dimensionsData from "./data/dimensions.json";
import dmcData from "./data/dmc.json";
import dmcLinesData from "./data/dmc-lines.json";
import madeiraData from "./data/madeira.json";
import millHillData from "./data/millhill.json";
import preciosaData from "./data/preciosa.json";

/**
 * DMC's white is "Blanc" on the label. Only what is shown: its id (`dmc:White`), the charts' equivalents and the saved
 * fabric looks keep "White", so stored patterns and stashes read as before.
 */
export const dmcLabel = (code: string) => (code === "White" ? "Blanc" : code);

/** The series a bead of one's own is listed in when it was given none (stored as none). */
export const CUSTOM_SERIES = "Custom";

/** DMC's stranded cotton, the line every other brand and line is matched through. */
export const DMC_STRANDED = "Mouliné Spécial";

/** DMC's stranded cotton (Mouliné Spécial) — what equivalents, fabrics and imports mean by "DMC 310". */
export const DMC: readonly ColorEntry[] = (dmcData as [string, string, string][]).map(([code, name, hex], order) =>
  makeColor({ id: `dmc:${code}`, kind: "thread", brand: "DMC", code: dmcLabel(code), name, hex, order, series: DMC_STRANDED }),
);

/** The catalogue's own number of a DMC floss, as ids and equivalents have it ("White", shown as "Blanc"). */
export const dmcNumber = (e: ColorEntry) => (e.id.startsWith("dmc:") ? e.id.slice(4) : e.code);

/** Stranded cotton by the catalogue's number (`dmcNumber`). */
export const DMC_BY_CODE = new Map(DMC.map((e) => [dmcNumber(e), e]));

/**
 * DMC's other stranded lines (`scripts/catalog/import-dmc-lines.py`, codes from DMC's product pages): Étoile (C310),
 * Light Effects (E168), Satin (S310). Each is its stranded twin with the line's letter — its colour and name, and the
 * twin as its DMC equivalent, so other brands match it through the twin. A code with no twin waits for a colour of its
 * own (left out).
 */
export const DMC_LINES: readonly ColorEntry[] = (dmcLinesData as { line: string; rows: string[][] }[])
  .flatMap(({ line, rows }) => rows.flatMap(([code, twin]) => {
    const t = twin ? DMC_BY_CODE.get(twin) : undefined;
    return t ? [{ code: code!, line, twin: t }] : [];
  }))
  .map(({ code, line, twin }, i) =>
    makeColor({ id: `dmc:${code}`, kind: "thread", brand: "DMC", code, name: twin.name, hex: twin.hex, order: DMC.length + i, series: line, dmc: dmcNumber(twin) }),
  );

/**
 * Other thread brands, from open data (NOTICE.md; `scripts/catalog/import-kxstitch.py`): rows [code, name, hex,
 * DMC equivalent if known].
 */
const brandCatalogue = (brand: string, prefix: string, rows: string[][]): readonly ColorEntry[] =>
  rows.map(([code, name, hex, dmc], order) => makeColor({ id: `${prefix}:${code}`, kind: "thread", brand, code: code!, name: name!, hex: hex!, ...(dmc ? { dmc } : {}), order }));

export const ANCHOR = brandCatalogue("Anchor", "anchor", anchorData as string[][]);
export const MADEIRA = brandCatalogue("Madeira", "madeira", madeiraData as string[][]);
export const DIMENSIONS = brandCatalogue("Dimensions", "dimensions", dimensionsData as string[][]);
/** Avrora: numbers and colours only — the maker gives no colour names. */
export const AVRORA = brandCatalogue("Avrora", "avrora", avroraData as string[][]);

/** DMC's newer 01–35, which CXC doesn't make. */
const NEWER_DMC = /^(0[1-9]|[12]\d|3[0-5])$/;
/**
 * CXC (СХС): copies DMC's range under DMC's own numbers, so it is DMC's list — but a floss of its own, as the stash
 * and the shopping list must tell the two apart.
 */
export const CXC = brandCatalogue("CXC", "cxc", DMC.filter((e) => !NEWER_DMC.test(e.code)).map((e) => [dmcNumber(e), e.name, e.hex, dmcNumber(e)]));

/** Built-in thread catalogues by brand, in the order brands are offered (SPEC §15.28). */
export const THREAD_CATALOGUES: Readonly<Record<string, readonly ColorEntry[]>> = { DMC: [...DMC, ...DMC_LINES], Anchor: ANCHOR, Madeira: MADEIRA, Dimensions: DIMENSIONS, Avrora: AVRORA, CXC };

/**
 * Mill Hill, per series: beads per package, and the beads as [code, name, DMC equivalent, beads per package if not
 * the series', colour if there is no DMC equivalent]. Treasures have no DMC equivalent: their colour is read off the
 * maker's product photo.
 */
type BeadRow = [code: string, name: string, dmc: string, pack?: number, hex?: string];

export const BEADS: readonly ColorEntry[] = (millHillData as { series: string; pack: number; beads: BeadRow[] }[]).flatMap(
  (s) => s.beads.map(([code, name, dmc, pack, hex]) => ({ code, name, dmc, series: s.series, pack: pack ?? s.pack, hex })),
).map(({ code, name, dmc, series, pack, hex }, order) =>
  makeColor({ id: `bead:${code}`, kind: "bead", brand: "Mill Hill", code, name, ...(dmc ? { dmc } : {}), series, pack, order, hex: hex ?? DMC_BY_CODE.get(dmc)?.hex ?? "#B0B0B0" }),
);


/**
 * Preciosa Rocailles (SPEC §15.30) from Preciosa's own sample cards (`scripts/catalog/import-preciosa.py`): rows
 * [code, finish, colour, article number]. A code comes in several finishes (13600 plain, 13600 matt), told apart by
 * the article number — so the id carries it unless it's the plain one (311 19 001). The finish is the name and the
 * series; there's no package count (sold by weight).
 */
const PLAIN_ART = "311 19 001";
export const PRECIOSA: readonly ColorEntry[] = (preciosaData as [string, string, string, string][]).map(([code, finish, hex, art], order) =>
  makeColor({ id: `preciosa:${code}${art === PLAIN_ART ? "" : "/" + art.replace(/\s/g, "")}`, kind: "bead", brand: "Preciosa", code, name: finish, series: finish, hex, order }),
);

/** Built-in bead catalogues by brand, in the order they're offered. */
export const BEAD_CATALOGUES: Readonly<Record<string, readonly ColorEntry[]>> = { "Mill Hill": BEADS, Preciosa: PRECIOSA };

const LIBRARY = new Map<string, ColorEntry>([...DMC, ...DMC_LINES, ...ANCHOR, ...MADEIRA, ...DIMENSIONS, ...AVRORA, ...CXC, ...BEADS, ...PRECIOSA].map((e) => [e.id, e]));

/** Built-in thread or bead by id (`dmc:310`, `dmc:C310`, `anchor:403`, `madeira:2713`, `bead:00557`, `preciosa:13600`). */
export const libraryColor = (id: string): ColorEntry | undefined => LIBRARY.get(id);

/** Picker search (SPEC §8.1): code prefix, name substring, "dmc 310" for beads, or series. */
export function matchesQuery(e: ColorEntry, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  return (
    e.code.toLowerCase().startsWith(q) ||
    e.name.toLowerCase().includes(q) ||
    (!!e.dmc && [e.dmc, dmcLabel(e.dmc)].some((c) => `dmc ${c.toLowerCase()}`.startsWith(q))) ||
    (!!e.series && e.series !== DMC_STRANDED && e.series.toLowerCase().includes(q))
  );
}

const BRAND_ORDER = Object.keys(THREAD_CATALOGUES);
const brandRank = (e: ColorEntry) => (BRAND_ORDER.indexOf(e.brand) + 1 || BRAND_ORDER.length + 1);

/** Catalogue order: DMC, then the other built-in brands, then everything else, each in its own order. */
export const byNumber = (a: ColorEntry, b: ColorEntry) => brandRank(a) - brandRank(b) || a.order - b.order;

export const byHue = (a: ColorEntry, b: ColorEntry) => a.hue - b.hue;

/**
 * The numbered organizer (SPEC §15.52): the "brand" of floss that is only a number in a kit's organizer (1, 2, 3 …), kept
 * in one pattern. Reserved name; the UI shows it translated. Its colours show as the bare number, no brand, no name.
 */
export const ORGANIZER = "Numbered organizer";

let beadWord = "Bead";
/** The word that prefixes an organizer bead ("Bead 3"), in the interface language; the UI sets it. */
export const setBeadWord = (w: string) => { beadWord = w; };
export const getBeadWord = () => beadWord;

/** A thread or bead as the key and the shopping list name it: "DMC 310", "MH 00557", or just "3" for the organizer's. */
export const brandCode = (e: ColorEntry | undefined): string => {
  if (!e) return "?";
  if (e.brand === ORGANIZER) return e.kind === "bead" ? `${beadWord} ${e.code}` : e.code;
  if (e.brand === "DMC") return `DMC ${e.code}`;
  if (e.brand === "Mill Hill") return `MH ${e.code}`;
  return e.brand ? `${e.brand} ${e.code}` : e.code;
};
