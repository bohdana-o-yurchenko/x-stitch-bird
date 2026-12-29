"use client";

import { IconButton, TopBar } from "../../kit";
import { definePlay, flag, text, width } from "./play";

export const TopBarPlay = definePlay({
  height: 140,
  contain: true,
  knobs: {
    title: text("Проєкти"),
    under: text(),
    back: flag(),
    views: flag(),
    trailing: flag(true),
    action: flag(true),
    hidden: flag(),
    width: width(412),
  },
  draw: ({ title, under, back, views, trailing, action, hidden }, set) => (
    <div style={{ height: 90, position: "relative", contain: "layout" }}>
      <TopBar title={title} hidden={hidden} back={back ? { label: "Назад", onBack: () => {} } : undefined}
        views={views ? { label: "Що показати", items: ["Проєкти", "Запаси", "Замовлення"].map((v) => ({ label: v, checked: v === title, onClick: () => set({ title: v }) })) } : undefined}
        trailing={trailing ? <IconButton icon="cloud" variant="quiet" label="Синхронізовано" size="lg" /> : undefined}
        action={action ? <IconButton icon="plus" variant="filled" label="Додати" size="lg" /> : undefined}>{under || undefined}</TopBar>
    </div>
  ),
});
