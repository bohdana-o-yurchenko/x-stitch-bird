import { isPlan, isRoleId, ROLE_IDS, type Plan, type RoleId } from "./access";

/* The admin page's view of who may use what (SPEC §15.68): one account's plan and the roles given to it (§15.79). */

export interface Grant {
  role: RoleId;
  /** ISO time it ends; absent: no end. */
  until?: string;
  note?: string;
}

/** What the admin sets for one account. `free` with no end and no note: no plan row at all. */
export interface AccessChange {
  plan: Plan;
  until?: string;
  note?: string;
  grants: Grant[];
}

/** One account as the admin page lists it. */
export interface AccountAccess {
  id: string;
  email: string;
  admin: boolean;
  plan: Plan;
  planUntil: string | null;
  note: string;
  grants: { role: RoleId; until: string | null; note: string }[];
}

const NOTE = 200;
const note = (v: unknown): string | null | undefined => (v === undefined || v === null ? undefined : typeof v === "string" && v.length <= NOTE ? v.trim() : null);
const time = (v: unknown): string | null | undefined => {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v !== "string") return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

/** A change as sent by the admin page, cleaned; null when it isn't one. */
export function cleanAccessChange(v: unknown): AccessChange | null {
  const c = v as Partial<Record<keyof AccessChange, unknown>> | null;
  if (!c || typeof c !== "object" || !isPlan(c.plan) || !Array.isArray(c.grants) || c.grants.length > ROLE_IDS.length) return null;
  const until = time(c.until), n = note(c.note);
  if (until === null || n === null) return null;
  const grants: Grant[] = [];
  for (const g of c.grants as Partial<Record<keyof Grant, unknown>>[]) {
    const gu = time(g?.until), gn = note(g?.note);
    if (!g || !isRoleId(g.role) || gu === null || gn === null || grants.some((x) => x.role === g.role)) return null;
    grants.push({ role: g.role, ...(gu ? { until: gu } : {}), ...(gn !== undefined ? { note: gn } : {}) });
  }
  return { plan: c.plan, ...(until ? { until } : {}), ...(n !== undefined ? { note: n } : {}), grants };
}
