/*
 * Which groups of a page's list are closed (redesign L5: every group folds by its heading, and the page remembers it).
 * Kept in this browser as `closedGroups`: page → group → closed or not, and only what differs from how the page
 * starts — so a page that later starts otherwise is followed by everyone who never touched it.
 */

export type ClosedGroups = Readonly<Record<string, Readonly<Record<string, boolean>>>>;

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** What's stored, cleaned: anything that isn't "group: closed or not" is left out. */
export function cleanClosed(v: unknown): ClosedGroups {
  if (!isRecord(v)) return {};
  const pages = Object.entries(v).map(([page, groups]) => [page, isRecord(groups) ? Object.entries(groups).filter(([, shut]) => typeof shut === "boolean") : []] as const);
  return Object.fromEntries(pages.filter(([, groups]) => groups.length).map(([page, groups]) => [page, Object.fromEntries(groups) as Record<string, boolean>]));
}

/** `atFirst`: the groups the page starts with closed (all others start open). */
export function isClosed(all: ClosedGroups, page: string, group: string, atFirst: readonly string[] = []): boolean {
  const groups = Object.hasOwn(all, page) ? all[page]! : {};
  return Object.hasOwn(groups, group) ? groups[group]! : atFirst.includes(group);
}

/** With a group closed or opened. */
export function withClosed(all: ClosedGroups, page: string, group: string, closed: boolean, atFirst: readonly string[] = []): ClosedGroups {
  const { [page]: was = {}, ...others } = all, { [group]: _, ...rest } = was;
  void _;
  const groups = closed === atFirst.includes(group) ? rest : { ...rest, [group]: closed };
  return Object.keys(groups).length ? { ...others, [page]: groups } : others;
}
