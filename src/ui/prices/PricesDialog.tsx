"use client";

import type { PriceLine } from "@/core/stash/prices";
import type { Project } from "@/core/projects/projects";
import { PricesView } from "./PricesView";
import { usePricesDialog } from "./usePricesDialog";

/**
 * A project's prices (BACKLOG B56), one dialog: its currency; a skein of each library floss brand it uses, a pack of
 * each bead series (a gram of Preciosa); each own colour and each checklist thing on its own; one price for its
 * fabric or blank. Only what the project uses (`lines`) is shown. Empty: no price.
 */
export function PricesDialog({ project, lines, onClose }: { project: Project; lines: readonly PriceLine[]; onClose: () => void }) {
  return <PricesView onClose={onClose} {...usePricesDialog(project, lines)} />;
}
