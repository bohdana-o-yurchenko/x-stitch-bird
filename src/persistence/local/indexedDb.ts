/**
 * The pattern stores ("refs", "snaps", "underlays", "images", "patterns", "patternMeta", "drafts" — SPEC §15.7,
 * §15.15, …). Since B68 step D they live in the per-owner database (patternDb.ts); the old "stitchwork" database is
 * moved in once and deleted.
 */
export { openPatternDb as openDb, run } from "./patternDb";
export type { PatternStore as StoreName } from "./ownerDb";
