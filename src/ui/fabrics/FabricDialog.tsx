"use client";

import type { Fabric } from "@/core/fabrics/fabrics";
import { FabricDialogView } from "./FabricDialogView";
import { useFabricDialog } from "./useFabricDialog";

export type FabricFields = Omit<Fabric, "id" | "checked" | "own" | "article">;

/**
 * Add or change one of your own fabrics (SPEC §15.69): maker, fabric, type, count, its colour's number and name, and
 * how it looks — like one DMC, a blend of up to three DMC, or a colour of its own. The same dialog as the
 * Floss and Beads pages' (header, labelled fields, the footer's actions). The fabric is one of the maker's (picked —
 * its type and count come along, so a new colour needs only its own fields) or a new one (SPEC §15.103).
 */
export function FabricDialog({ fabrics, initial, onSave, ...props }: {
  makers: readonly string[];
  /** Every fabric known (the catalogue's and one's own): the makers' fabrics to pick from. */
  fabrics: readonly Fabric[];
  initial: FabricFields;
  editing: boolean;
  onSave: (f: FabricFields) => void | Promise<void>;
  onDelete?: () => void;
  onClose: () => void;
}) {
  return <FabricDialogView {...props} {...useFabricDialog({ fabrics, initial, onSave })} />;
}
