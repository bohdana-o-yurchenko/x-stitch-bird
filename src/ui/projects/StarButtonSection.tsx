"use client";

import type { Project } from "@/core/projects/projects";
import { StarButtonView } from "./StarButtonView";
import { useFocus } from "./useFocus";

/** ★ in focus. */
export function StarButtonSection({ p, canEdit, onNotice, size }: { p: Project; canEdit: boolean; onNotice?: (text: string) => void; size?: number }) {
  const f = useFocus(p, canEdit, onNotice);
  if (!f.shown) return null;
  return <StarButtonView name={p.name} on={f.on} canEdit={canEdit} size={size} full={f.full} others={f.full ? f.inFocus() : []} onToggle={() => void f.toggle()} onCloseFull={f.closeFull} onReplace={f.replace} />;
}
