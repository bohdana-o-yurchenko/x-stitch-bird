"use client";

import type { StashKind } from "@/core/stash/transfer";
import type { MenuItem } from "../kit";
import { ImportDialogView, StashFileMenuView } from "./StashFileView";
import { useImportDialog, useStashFile, type StashRead } from "./useStashFile";

/** The whole stash out and in (BACKLOG): the logic is in `useStashFile`, the looks in `StashFileView`. */
export function StashFileSection({ kind, extra }: { kind: StashKind; /** More of the page's ⋯, after the stash's. */ extra?: MenuItem[] }) {
  const f = useStashFile(kind);
  if (f.hidden) return null;
  return <StashFileMenuView ready={f.ready} kind={kind} canEdit={f.canEdit} changed={f.changed} file={f.file} extra={extra}
    importDialog={f.read && <ImportDialogSection read={f.read} booked={f.booked} onClose={f.closeRead} />}
    onExportPart={f.exportPart} onExportAll={f.exportAll} onPickFile={f.pickFile} onFile={(file) => void f.open(file)} onUndoSitting={f.undoSitting} />;
}

function ImportDialogSection({ read, booked, onClose }: { read: StashRead; booked: ReadonlySet<string>; onClose: () => void }) {
  const d = useImportDialog(read, booked);
  return <ImportDialogView read={read} mode={d.mode} onMode={d.setMode} kinds={d.kinds} found={d.found} onGo={d.go} onClose={onClose} />;
}
