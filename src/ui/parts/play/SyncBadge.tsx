"use client";

import { useRef, useState } from "react";
import { SyncBadgeView } from "../../common/SyncStatusView";
import { choice, definePlay, flag, icon, text, width } from "./play";

type Badge = Omit<Parameters<typeof SyncBadgeView>[0], "open" | "anchor" | "onToggle" | "onClosePanel" | "panel" | "notice" | "saveBar" | "dialogs">;

function Live(v: Badge) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <SyncBadgeView {...v} open={open} anchor={anchor} notice={null} saveBar={null} dialogs={null} panel={<p style={{ margin: 0 }}>Востаннє сьогодні, 14:20</p>} onToggle={() => setOpen(!open)} onClosePanel={() => setOpen(false)} />;
}

export const SyncBadgePlay = definePlay({
  knobs: {
    state: choice<"synced" | "syncing" | "offline" | "attention" | "notSynced">({ synced: 1, syncing: 1, offline: 1, attention: 1, notSynced: 1 }, "synced"),
    icon: icon("cloud"),
    word: text(),
    label: text("Синхронізовано, 14:20"),
    slow: flag(),
    guest: flag(),
    compact: flag(),
    width: width(340),
  },
  draw: ({ word, ...v }) => <Live {...v} word={word || null} disabled={v.guest} />,
});
