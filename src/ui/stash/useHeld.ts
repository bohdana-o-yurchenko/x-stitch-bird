import { useState } from "react";

const NONE: ReadonlySet<string> = new Set();

/**
 * The Ordering view with a stash filter on (`on`, null: none): what the filter kept stays kept, though ordering or
 * receiving takes it out of the filter (to buy → on its way), so a row moves instead of vanishing. Forgotten when the
 * filter or the view changes.
 */
export function useHeld(on: string | null, now: ReadonlySet<string> | null): ReadonlySet<string> {
  const [held, setHeld] = useState({ on: null as string | null, ids: NONE });
  const base = on === held.on ? held.ids : NONE;
  const ids = on && now && [...now].some((id) => !base.has(id)) ? new Set([...base, ...now]) : base;
  if (on !== held.on || ids !== held.ids) setHeld({ on, ids });
  return ids;
}
