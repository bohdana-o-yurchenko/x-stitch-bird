// Your own thread or bead (SPEC §15.28, §15.103): what a form shows and keeps of it, and why it can't be saved.
import { CUSTOM_SERIES, ORGANIZER } from "./catalog";

/** A colour's series as the form shows it: a bead's "Custom" is none. */
export const formSeries = (series: string | undefined) => (series && series !== CUSTOM_SERIES ? series : "");

/** The series to keep for what the form says: none for a thread; a bead with none is listed in "Custom". */
export const savedSeries = (kind: "thread" | "bead", f: { brand: string; series: string }): string | undefined =>
  f.series.trim() || (kind === "bead" && f.brand !== ORGANIZER ? CUSTOM_SERIES : undefined);

/** "a1b2c3" or "#a1b2c3" as "#A1B2C3". */
export const asHex = (v: string) => `#${v.replace("#", "").toUpperCase()}`;

export type OwnColourProblem = "noBrand" | "noCode" | "reservedBrand" | "codeTaken";

/**
 * The first reason what's typed can't be saved; null: none. Only the fields given are checked (a form that says each
 * field's own error asks field by field). `reserved`: names that aren't brands to type; `taken`: the code is in use.
 */
export function checkOwnColour(fields: { brand?: string; code?: string }, { reserved = [], taken = false }: { reserved?: readonly string[]; taken?: boolean } = {}): OwnColourProblem | null {
  const brand = fields.brand?.trim(), code = fields.code?.trim();
  if (brand === "") return "noBrand";
  if (code === "") return "noCode";
  if (brand !== undefined && reserved.some((r) => r.toLowerCase() === brand.toLowerCase())) return "reservedBrand";
  return taken ? "codeTaken" : null;
}
