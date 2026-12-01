import { catalogueFabric, type Fabric } from "@/core/fabrics/fabrics";
import { accountItems } from "@/persistence";

/*
 * Fabrics (SPEC §15.69): the catalogue, and one's own in the account (signed in; the `fabric` list of user items).
 */
export const ownFabrics = accountItems("fabric");

/** A fabric by id: the catalogue's, else one of `own`. */
export const fabricById = (id: string, own: readonly Fabric[] = []): Fabric | undefined => catalogueFabric(id) ?? own.find((f) => f.id === id);
