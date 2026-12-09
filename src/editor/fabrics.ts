import { catalogueFabric, type Fabric } from "@/core/fabrics/fabrics";
import { peekKinds, putItem, readKinds, removeItem } from "./sync/kinds";

/*
 * Fabrics (SPEC §15.69): the catalogue, and one's own — records of the kind `fabric` on the records engine (B68 step
 * B): kept on this device, shown at once, synced behind.
 */

export const ownFabrics = {
  list: () => readKinds<Fabric>(["fabric"]),
  /** What this device has (undefined: not yet). */
  peek: () => peekKinds<Fabric>(["fabric"]),
  save: (f: Fabric) => putItem("fabric", f as never),
  remove: (id: string) => removeItem(["fabric"], id),
};

/** A fabric by id: the catalogue's, else one of `own`. */
export const fabricById = (id: string, own: readonly Fabric[] = []): Fabric | undefined => catalogueFabric(id) ?? own.find((f) => f.id === id);
