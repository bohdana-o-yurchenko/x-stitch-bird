"use client";

import { FABRIC_MAKERS } from "@/core/fabrics/fabrics";
import { FabricDialog } from "./FabricDialog";
import type { FabricList } from "./useFabricList";
import type { FabricEdits } from "./useOwnFabricEdits";

/** The form of a fabric of one's own: a new one, a copy or a change. */
export function FabricDialogsSection({ list, edits }: { list: FabricList; edits: FabricEdits }) {
  const { own, all } = list;
  const { editing, setEditing, fieldsOf, blank, save, remove } = edits;
  return (
    <>
      {editing && (
        <FabricDialog
          key={editing.fabric?.id ?? editing.copyOf?.id ?? "new"}
          makers={[...new Set([...FABRIC_MAKERS, ...(own ?? []).map((f) => f.maker)])]}
          fabrics={all}
          initial={editing.fabric ? fieldsOf(editing.fabric) : editing.copyOf ? fieldsOf(editing.copyOf) : blank}
          editing={!!editing.fabric}
          onSave={save}
          onDelete={editing.fabric ? () => {
            void remove(editing.fabric!);
            setEditing(null);
          } : undefined}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
