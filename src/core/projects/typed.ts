import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "../catalog/catalog";
import type { ColorEntry } from "../color/colorEntry";
import type { BeadNeed, ThreadNeed } from "./projects";

/*
 * Colours typed as a list (SPEC §15.71: a project without a pattern) — "310 2,5, 3865, anchor 403 1": each a code,
 * the brand before it when it isn't the first one (DMC; Mill Hill for beads), an amount after it (metres of floss,
 * beads) or none. What isn't a known colour is given back to be said.
 */

const THREAD_BRANDS = Object.keys(THREAD_CATALOGUES);
const BEAD_BRANDS = Object.keys(BEAD_CATALOGUES);
const norm = (s: string) => s.toLowerCase().replace(/[\s-]/g, "").replace(/^схс/, "cxc");

function brandAt(words: string[], brands: string[]): { brand: string | null; used: number } {
  for (let n = Math.min(2, words.length - 1); n >= 1; n--) {
    const said = norm(words.slice(0, n).join(""));
    const b = brands.find((x) => norm(x) === said || (said.length >= 2 && norm(x).startsWith(said) && said !== ""));
    if (b) return { brand: b, used: n };
  }
  return { brand: null, used: 0 };
}

function find(kind: "thread" | "bead", brand: string, code: string): ColorEntry | undefined {
  const list = (kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES)[brand] ?? [];
  const c = code.toLowerCase();
  return list.find((e) => e.code.toLowerCase() === c) ?? (kind === "thread" && brand === "DMC" ? libraryColor(c === "white" ? "dmc:White" : `dmc:${code}`) : undefined) ?? list.find((e) => e.code.replace(/^0+/, "").toLowerCase() === c.replace(/^0+/, ""));
}

export interface Typed<N> {
  found: N[];
  /** Parts that aren't a known colour, as typed. */
  unknown: string[];
}

function parse<N>(text: string, kind: "thread" | "bead", make: (e: ColorEntry, amount: number) => N): Typed<N> {
  const found: N[] = [], unknown: string[] = [];
  const brands = kind === "thread" ? THREAD_BRANDS : BEAD_BRANDS;
  let last = brands[0]!;
  // a comma between digits ("1,5") is a decimal comma; any other comma, a semicolon or a new line separates
  for (const part of text.split(/[;\n]+|,(?!\d)|(?<!\d),/).map((p) => p.trim()).filter(Boolean)) {
    const words = part.split(/\s+/);
    const { brand, used } = brandAt(words, brands);
    if (brand) last = brand;
    const rest = words.slice(used);
    const amount = rest.length > 1 && /^\d+([.,]\d+)?$/.test(rest[rest.length - 1]!) ? Number(rest.pop()!.replace(",", ".")) : 0;
    const e = rest.length === 1 ? find(kind, brand ?? last, rest[0]!) : undefined;
    if (e) found.push(make(e, amount));
    else unknown.push(part);
  }
  return { found, unknown };
}

const colour = (e: ColorEntry) => ({ ref: e.id, brand: e.brand, code: e.code, name: e.name, hex: e.hex });

/** Floss typed as a list; amounts in metres. */
export const typedThreads = (text: string): Typed<ThreadNeed> => parse(text, "thread", (e, metres) => ({ ...colour(e), metres }));

/** Beads typed as a list; amounts in beads. */
export const typedBeads = (text: string): Typed<BeadNeed> => parse(text, "bead", (e, beads) => ({ ...colour(e), beads: Math.round(beads), ...(e.pack ? { pack: e.pack } : {}) }));
