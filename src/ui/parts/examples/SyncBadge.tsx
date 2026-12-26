"use client";

import { useRef, useState } from "react";
import { SyncBadgeView } from "../../common/SyncStatusView";
import type { IconName } from "../../kit";
import type { Pose } from "../poses";
import { Posed, SampleBoard } from "../StateBoard";

function Badge({ state = "synced", icon = "cloud", word = null, label, slow = false, guest = false, compact }: { state?: string; icon?: IconName; word?: string | null; label: string; slow?: boolean; guest?: boolean; compact?: boolean }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <SyncBadgeView compact={compact} guest={guest} state={state} icon={icon} word={word} label={label} slow={slow} open={open} anchor={anchor} disabled={guest}
    notice={null} saveBar={null} dialogs={null} panel={<p style={{ margin: 0 }}>Востаннє сьогодні, 14:20</p>} onToggle={() => setOpen(!open)} onClosePanel={() => setOpen(false)} />;
}
const well = (as: Pose[]) => <Posed as={as} on="button"><Badge label="Синхронізовано, 14:20" /></Posed>;

export function SyncBadgeExample() {
  return (
    <SampleBoard items={[
      { name: "Synced", width: 80, draw: <Badge label="Синхронізовано, 14:20" /> },
      { name: "Hover", width: 80, draw: well(["hover"]) },
      { name: "Focus", width: 80, draw: well(["focus"]) },
      { name: "Pressed", width: 80, draw: well(["hover", "press"]) },
      { name: "Syncing", width: 80, draw: <Badge state="syncing" slow label="Синхронізація…" /> },
      { name: "Signed out", width: 80, draw: <Badge guest icon="device" label="Збережено лише на цьому пристрої" /> },
      { name: "Offline", width: 200, draw: <Badge state="offline" icon="offline" word="очікує 3" label="Офлайн, очікує 3" /> },
      { name: "A problem", width: 200, draw: <Badge state="attention" icon="warn" word="1 проблема" label="1 проблема" /> },
      { name: "Not saved", width: 220, draw: <Badge state="notSynced" icon="warn" word="Не синхронізовано, 2" label="Не синхронізовано, 2" /> },
      { name: "The session is over", width: 340, draw: <Badge state="attention" icon="warn" word="Увійдіть знову, щоб синхронізувати" label="Увійдіть знову, щоб синхронізувати" /> },
      { name: "A new version", width: 160, draw: <Badge icon="retry" word="Оновити" label="Готова нова версія" /> },
      { name: "Photos to fetch", width: 160, draw: <Badge icon="image" word="Фото?" label="Завантажити фото для роботи без інтернету?" /> },
      { name: "In the editor’s status bar", width: 160, draw: <Badge compact state="attention" icon="warn" word="1 проблема" label="1 проблема" /> },
    ]} />
  );
}
