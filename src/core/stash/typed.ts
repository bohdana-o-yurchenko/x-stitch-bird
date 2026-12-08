import { SCRAP_BEADS, type BeadStash, type ThreadStash } from "./stash";

/*
 * The Stash manager's one field per colour (BACKLOG B61): an amount typed as one says it — "2" skeins, "½" or "0.5"
 * half a skein, "3m" metres, "2 + 3m" both; beads in the brand's unit. Empty: none. Pure.
 */

/** What a bead is counted in, in the field: packs, beads (big ones), grams (Preciosa). */
export type BeadField = "packs" | "loose" | "grams";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** "1,5" and "1.5"; "½", "1½". */
const NUMBER = /^(\d+(?:[.,]\d+)?)?(½)?$/;
const METRES = /^(m|м|м\.|m\.)$/i;

function number(s: string): number | null {
  const m = NUMBER.exec(s);
  if (!m || (!m[1] && !m[2])) return null;
  return (m[1] ? Number(m[1].replace(",", ".")) : 0) + (m[2] ? 0.5 : 0);
}

/** Tokens: numbers, each optionally followed by a metre mark ("3m", "3 m"); "+" and spaces between. */
function tokens(text: string): { n: number; metres: boolean }[] | null {
  const parts = text.trim().toLowerCase().replace(/\+/g, " ").split(/\s+/).filter(Boolean);
  const out: { n: number; metres: boolean }[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!, unit = /^([\d.,½]+)\s*(m\.?|м\.?)$/.exec(p);
    if (unit) {
      const n = number(unit[1]!);
      if (n === null) return null;
      out.push({ n, metres: true });
      continue;
    }
    if (METRES.test(p)) {
      const last = out.at(-1);
      if (!last || last.metres) return null;
      last.metres = true;
      continue;
    }
    const n = number(p);
    if (n === null) return null;
    out.push({ n, metres: false });
  }
  return out;
}

/** Floss typed: whole skeins, and metres (a part of a skein turned into its metres). Null: not an amount. */
export function parseThread(text: string, skeinMetres: number): { skeins: number; metres: number } | null {
  const list = tokens(text);
  if (!list) return null;
  let skeins = 0, metres = 0;
  for (const t of list) {
    if (t.metres) metres += t.n;
    else {
      skeins += Math.floor(t.n);
      metres += (t.n - Math.floor(t.n)) * skeinMetres;
    }
  }
  if (skeins > 9999 || metres > 9999) return null;
  return { skeins, metres: r2(metres) };
}

/** Floss as the field shows it: "2", "3m", "2 + 3m"; "" for none. `m`: the metre mark of the language. */
export function formatThread(item: Pick<ThreadStash, "skeins" | "metres">, m: string): string {
  const parts = [item.skeins ? String(item.skeins) : "", item.metres ? `${item.metres}${m}` : ""];
  return parts.filter(Boolean).join(" + ");
}

/** Beads typed: one number of the field's unit (whole, but grams). Null: not an amount. */
export function parseBeads(text: string, field: BeadField): number | null {
  const s = text.trim().replace(/\s*(g|г|гр)\.?$/i, "");
  if (!s) return 0;
  const n = number(s);
  if (n === null || n > 9999) return null;
  return field === "grams" ? r2(n) : Math.floor(n) === n ? n : null;
}

/** The bead field's number ("" for none). */
export const beadFieldValue = (item: BeadStash, field: BeadField): string => {
  const n = field === "packs" ? item.packs : field === "loose" ? item.loose : (item.grams ?? 0);
  return n ? String(n) : "";
};

/** A bead entry with its field set; the rest (leftovers, loose beads of a pack colour) kept. */
export const withBeadField = (item: BeadStash, field: BeadField, n: number): BeadStash =>
  field === "packs" ? { ...item, packs: n } : field === "loose" ? { ...item, loose: n } : { ...item, grams: n };

/** What a bead entry has besides its field, in beads (shown beside it): leftovers, loose ones of a pack colour. */
export const beadExtra = (item: BeadStash, field: BeadField): number =>
  item.scraps * SCRAP_BEADS + (field === "loose" ? 0 : item.loose);
