import type { FeatureId, Level, Plan } from "@/core/access/access";
import type { AccessChange, AccountAccess } from "@/core/access/admin";

/* Who may use what (SPEC §15.68): the signed-in user's own levels, and the admin page's list and changes. */

export interface MyAccess {
  plan: Plan;
  admin: boolean;
  features: Record<FeatureId, Level>;
}

async function json<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { credentials: "same-origin", ...init });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const accessApi = {
  /** The signed-in user's levels; null signed out or offline. */
  mine: () => json<MyAccess>("/api/account/access"),
  /** Admins: accounts whose email contains `query`. */
  list: (query: string) => json<AccountAccess[]>(`/api/admin/access?${new URLSearchParams({ q: query })}`),
  /** Admins: sets one account's plan and grants. */
  async set(userId: string, change: AccessChange): Promise<boolean> {
    try {
      const res = await fetch(`/api/admin/access/${encodeURIComponent(userId)}`, { method: "PUT", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) });
      return res.ok;
    } catch {
      return false;
    }
  },
};
