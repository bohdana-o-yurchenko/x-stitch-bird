import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { NEW_MATERIALS, type Materials } from "@/core/pattern/brands";

/*
 * What a pattern uses, and the presets that set it (SPEC §15.63, §15.64): its kinds of stitches and its materials.
 * Two presets are built in — Simple (the default) and Everything; a person saves their own (`own:` ids), kept in the
 * account when signed in (editor/presetsLibrary, /api/presets).
 */

/** A pattern's kinds of stitches and materials (beads on: `!materials.noBeads`). */
export interface PatternUses {
  /** Backstitch (on unless switched off; presets saved before it could be read as on). */
  back: boolean;
  knots: boolean;
  partials: boolean;
  specials: boolean;
  materials: Materials;
}

/** A named starting point for a new pattern: what it uses. */
export interface UsesPreset {
  id: string;
  name: string;
  uses: PatternUses;
}

const ALL_BEAD_BRANDS = Object.keys(BEAD_CATALOGUES);

/** The built-in presets: the simplest (the default), and everything there is. */
export const BUILT_IN_PRESETS = {
  simple: { back: true, knots: false, partials: false, specials: false, materials: { brands: ["DMC"], onlyBrand: true, beadBrands: ALL_BEAD_BRANDS, onlyBeadBrand: false, noBeads: true } },
  everything: { back: true, knots: true, partials: true, specials: true, materials: NEW_MATERIALS },
} satisfies Record<string, PatternUses>;
export type BuiltInPreset = keyof typeof BUILT_IN_PRESETS;
export const BUILT_IN_PRESET_IDS = Object.keys(BUILT_IN_PRESETS) as BuiltInPreset[];
export const isBuiltInPreset = (id: string): id is BuiltInPreset => (BUILT_IN_PRESET_IDS as string[]).includes(id);

/** One's own presets' ids start so. */
export const OWN_PRESET = "own:";
/** At most this many of one's own. */
export const MAX_PRESETS = 30;
const MAX_NAME = 60, MAX_BRANDS = 40, MAX_BRAND = 60;

const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));
/** The same settings, as far as they show: beads' brands only count with beads on. */
export function sameUses(a: PatternUses, b: PatternUses): boolean {
  const m = a.materials, n = b.materials;
  return a.back === b.back && a.knots === b.knots && a.partials === b.partials && a.specials === b.specials && sameList(m.brands, n.brands) && m.onlyBrand === n.onlyBrand
    && m.noBeads === n.noBeads && (m.noBeads || (sameList(m.beadBrands, n.beadBrands) && m.onlyBeadBrand === n.onlyBeadBrand));
}

function cleanBrands(v: unknown): string[] | null {
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX_BRANDS) return null;
  const out = [...new Set(v.filter((b): b is string => typeof b === "string").map((b) => b.trim()))];
  return out.length === v.length && out.every((b) => b.length > 0 && b.length <= MAX_BRAND) ? out : null;
}

/** What a pattern uses, as read from storage or the network; null when it isn't one. */
export function cleanUses(v: unknown): PatternUses | null {
  const u = v as Partial<PatternUses> | null, m = u?.materials as Partial<Materials> | undefined;
  if (!u || typeof u !== "object" || !m || typeof m !== "object") return null;
  if (typeof u.knots !== "boolean" || typeof u.partials !== "boolean" || typeof u.specials !== "boolean") return null;
  if (u.back !== undefined && typeof u.back !== "boolean") return null;
  if (typeof m.onlyBrand !== "boolean" || typeof m.onlyBeadBrand !== "boolean" || typeof m.noBeads !== "boolean") return null;
  const brands = cleanBrands(m.brands), beadBrands = cleanBrands(m.beadBrands);
  if (!brands || !beadBrands) return null;
  return { back: u.back ?? true, knots: u.knots, partials: u.partials, specials: u.specials, materials: { brands, onlyBrand: m.onlyBrand, beadBrands, onlyBeadBrand: m.onlyBeadBrand, noBeads: m.noBeads } };
}

/** A preset of one's own, as read from storage or the network; null when it isn't one. */
export function cleanPreset(v: unknown): UsesPreset | null {
  const p = v as Partial<UsesPreset> | null;
  if (!p || typeof p !== "object" || typeof p.id !== "string" || !p.id.startsWith(OWN_PRESET) || p.id.length > 40) return null;
  const name = typeof p.name === "string" ? p.name.trim().slice(0, MAX_NAME) : "";
  const uses = cleanUses(p.uses);
  return name && uses ? { id: p.id, name, uses } : null;
}
