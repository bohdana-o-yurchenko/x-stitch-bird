"use client";

import type { Project } from "@/core/projects/projects";
import { FocusFullDialog } from "./FocusFullDialog";
import { StarButtonView } from "./StarButtonView";
import { useFocus } from "./useFocus";

/** ★ in focus. */
export function StarButtonSection({ p, canEdit, onNotice }: { p: Project; canEdit: boolean; onNotice?: (text: string) => void }) {
  const f = useFocus(p, canEdit, onNotice);
  if (!f.shown) return null;
  return <StarButtonView on={f.on} canEdit={canEdit} onToggle={() => void f.toggle()}
    full={f.full && <FocusFullDialog name={p.name} others={f.inFocus()} onClose={f.closeFull} onReplace={f.replace} />} />;
}
