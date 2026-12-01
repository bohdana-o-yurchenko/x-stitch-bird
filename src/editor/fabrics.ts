import { catalogueFabric, type Fabric } from "@/core/fabrics/fabrics";
import { accountItems } from "@/persistence";
import { fetchCached, peek, updateCached } from "./sessionCache";

/*
 * Fabrics (SPEC §15.69): the catalogue, and one's own in the account (signed in; the `fabric` list of user items) —
 * kept for this tab, so the Fabrics page draws them at once when it's come back to.
 */
const api = accountItems("fabric");

export const ownFabrics = {
  list: () => fetchCached("fabrics", () => api.list()),
  /** As read last in this tab (undefined: not yet). */
  peek: () => peek<Fabric[]>("fabrics"),
  async save(f: Fabric): Promise<boolean> {
    const ok = await api.save(f);
    if (ok) updateCached<Fabric[]>("fabrics", (list) => [...list.filter((x) => x.id !== f.id), f]);
    return ok;
  },
  async remove(id: string): Promise<boolean> {
    const ok = await api.remove(id);
    if (ok) updateCached<Fabric[]>("fabrics", (list) => list.filter((x) => x.id !== id));
    return ok;
  },
};

/** A fabric by id: the catalogue's, else one of `own`. */
export const fabricById = (id: string, own: readonly Fabric[] = []): Fabric | undefined => catalogueFabric(id) ?? own.find((f) => f.id === id);
