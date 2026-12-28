"use client";

import type { Project } from "@/core/projects/projects";
import { DaysDialogView } from "./DaysDialogView";
import { DiaryView } from "./DiaryView";
import { LogDialogSection } from "./LogDialogSection";
import { useDaysDialog } from "./useDaysDialog";
import { useDiary } from "./useDiary";

/** A project's diary (or its last days) and the dialogs that add to it. */
export function DiarySection({ p, canEdit, end, lit, recent }: {
  p: Project; canEdit: boolean; end?: HTMLElement | null; lit?: string | null;
  /** The last days only, on the Progress tab: this opens the whole diary. */
  recent?: () => void;
}) {
  const d = useDiary(p);
  const { g } = d;
  return (
    <DiaryView total={g.total} end={end ?? null} lit={lit ?? null} recent={recent} canEdit={canEdit} daysCount={g.days.length} rows={d.rows} dating={d.dating} labelOf={d.labelOf} keyOf={d.keyOf}
      onDating={d.setDating} onRedate={d.redate} onEdit={d.setEditing} onDeleteDay={d.deleteDay} onRemoveEvent={d.removeEvent} onRemoveStart={d.removeStart}
      onAddOne={() => d.setAdding("one")} onAddSeveral={() => d.setAdding("several")}
      dialogs={<>
        {d.editing && <LogDialogSection p={p} total={g.total} doneBefore={d.editing.total} entry={d.editing} onClose={() => d.setEditing(null)} />}
        {d.adding === "one" && <LogDialogSection p={p} total={g.total} doneBefore={g.done} onClose={() => d.setAdding(null)} />}
        {d.adding === "several" && <DaysDialogSection p={p} logged={new Set(g.days.map((x) => x.entry.day))} onClose={() => d.setAdding(null)} />}
      </>} />
  );
}

function DaysDialogSection({ p, logged, onClose }: { p: Project; logged: ReadonlySet<string>; onClose: () => void }) {
  const d = useDaysDialog(p, logged);
  return <DaysDialogView from={d.from} onFrom={d.setFrom} to={d.to} onTo={d.setTo} crosses={d.crosses} onCrosses={d.setCrosses} spread={d.spread} onSpread={d.setSpread}
    amount={d.amount} span={d.span} days={d.days} skipped={d.skipped} first={d.first} moves={d.moves} onSave={d.save} onClose={onClose} />;
}
