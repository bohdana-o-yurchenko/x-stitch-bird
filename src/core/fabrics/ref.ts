import type { FabricRef } from "../pattern/types";
import { canonicalFabricId } from "./fabrics";

/** A pattern's real fabric as read from a file (SPEC §15.69); anything else: none. */
export const cleanFabricRef = (v: unknown): FabricRef | undefined => {
  const r = v as Partial<FabricRef> | null;
  return r && typeof r.id === "string" && r.id.startsWith("fabric:") && r.id.length <= 120 && typeof r.name === "string" && r.name.length <= 200 ? { id: canonicalFabricId(r.id), name: r.name } : undefined;
};
