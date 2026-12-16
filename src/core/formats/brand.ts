/*
 * The app's name inside the files it writes (B68 §8.1). It was "stitchwork" before it was xbird; files written then
 * — .xbird / .json patterns, a pattern inside a PDF, .oxs extras — keep opening for good. After R5 this is the only
 * place the old name lives (with the storage key registry and the old-database move).
 */

/** `app` in a pattern file: the name it's written with now, then the old one, still read. */
export const APP_IDS = ["xbird", "stitchwork"] as const;
export type AppId = (typeof APP_IDS)[number];
export const isAppId = (v: unknown): v is AppId => (APP_IDS as readonly unknown[]).includes(v);

/** The prefix of this app's own attributes in an .oxs file (`xbird_x`, `stitchwork_x`): the new name first. */
export const OXS_PREFIXES = ["xbird", "stitchwork"] as const;

/** The browser's database before B68 step D (R3): moved into the per-owner one once, then deleted. */
export const OLD_DB_NAME = "stitchwork";

/** One of this app's own .oxs attributes, under either name (`name` "" — the bare `xbird` / `stitchwork` one). */
export function ours(attrs: Readonly<Record<string, string | undefined>>, name: string): string | undefined {
  for (const p of OXS_PREFIXES) {
    const v = attrs[name ? `${p}_${name}` : p];
    if (v !== undefined) return v;
  }
  return undefined;
}
