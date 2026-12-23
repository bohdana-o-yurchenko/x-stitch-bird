"use client";

import type { ThreadFields } from "./ThreadForm";
import { ThreadDialogView } from "./ThreadDialogView";
import { useThreadDialog } from "./useThreadDialog";

/**
 * Add or change one of your own threads / beads on the Threads and Beads pages: the usual form dialog — a title with
 * ✕, labelled fields (required ones starred, errors under the field), the destructive action on the left of the
 * footer, Cancel and the main action on the right. Enter saves, Esc closes.
 *
 * Not the editor's own thread form (`ThreadForm`, in the key picker) — that one is a different thing.
 * Fields are rows of the form body, so more can be added there later.
 */
export function ThreadDialog({ initial, onSave, ...props }: {
  kind: "thread" | "bead";
  brands: readonly string[];
  /** A brand's series to pick from (`seriesChoices`). */
  seriesOf: (brand: string) => readonly string[];
  initial: ThreadFields;
  /** Changing an existing one (Save, Delete…) rather than adding (Add). */
  editing: boolean;
  onSave: (f: ThreadFields) => void | Promise<void>;
  onDelete?: () => void;
  /** A new one like this: the same brand, name and colour, a code of its own. */
  onDuplicate?: () => void;
  onClose: () => void;
}) {
  return <ThreadDialogView {...props} {...useThreadDialog({ kind: props.kind, initial, editing: props.editing, onSave })} />;
}
