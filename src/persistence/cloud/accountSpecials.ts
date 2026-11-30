import type { SpecialDef } from "@/core/pattern/types";
import { account } from "./accountPatterns";

/*
 * The signed-in user's own special stitches (SPEC §15.62), through the app's API (/api/specials). Signed out, nothing
 * here runs: they're kept in this browser then (editor/specialsLibrary).
 */

async function call(path: string, init?: RequestInit): Promise<Response | null> {
  if (!account.signedIn) return null;
  try {
    const res = await fetch(`/api/specials${path}`, { credentials: "same-origin", ...init });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

export const accountSpecialApi = {
  /** All of them; null when the account can't be reached (or signed out). */
  async list(): Promise<SpecialDef[] | null> {
    const res = await call("");
    return res ? ((await res.json()) as SpecialDef[]) : null;
  },
  async save(d: SpecialDef): Promise<boolean> {
    const body = { id: d.id, name: d.name, w: d.w, h: d.h, lines: d.lines };
    return !!(await call(`/${encodeURIComponent(d.id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  },
  async remove(id: string): Promise<boolean> {
    return !!(await call(`/${encodeURIComponent(id)}`, { method: "DELETE" }));
  },
};
