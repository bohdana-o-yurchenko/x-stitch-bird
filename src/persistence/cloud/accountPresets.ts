import type { UsesPreset } from "@/core/presets/presets";
import { account } from "./accountPatterns";

/*
 * The signed-in user's own presets for a new pattern (SPEC §15.64), through the app's API (/api/presets). Signed out,
 * nothing here runs: they're kept in this browser then (editor/presetsLibrary).
 */

async function call(path: string, init?: RequestInit): Promise<Response | null> {
  if (!account.signedIn) return null;
  try {
    const res = await fetch(`/api/presets${path}`, { credentials: "same-origin", ...init });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

export const accountPresetApi = {
  /** All of them; null when the account can't be reached (or signed out). */
  async list(): Promise<UsesPreset[] | null> {
    const res = await call("");
    return res ? ((await res.json()) as UsesPreset[]) : null;
  },
  async save(p: UsesPreset): Promise<boolean> {
    const body = { id: p.id, name: p.name, uses: p.uses };
    return !!(await call(`/${encodeURIComponent(p.id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
  },
  async remove(id: string): Promise<boolean> {
    return !!(await call(`/${encodeURIComponent(id)}`, { method: "DELETE" }));
  },
};
