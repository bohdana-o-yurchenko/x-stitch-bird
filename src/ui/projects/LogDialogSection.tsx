"use client";

import type { HistoryDay } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { LogDialogView } from "./LogDialogView";
import { useLogDialog } from "./useLogDialog";

/** Logging a day (or changing one). */
export function LogDialogSection({ p, total, doneBefore, entry, onClose }: { p: Project; total: number | null; doneBefore: number; entry?: HistoryDay; onClose: () => void }) {
  const l = useLogDialog({ p, total, doneBefore, entry });
  return <LogDialogView editing={!!entry} total={total} mode={l.mode} onMode={l.setMode} day={l.day} onDay={l.setDay} value={l.value} onValue={l.setValue} withTime={l.withTime} onWithTime={l.setWithTime}
    minutes={l.minutes} onMinutes={l.setMinutes} note={l.note} onNote={l.setNote} v={l.v} stitches={l.stitches} ok={l.ok} onSave={l.save} onClose={onClose} />;
}
