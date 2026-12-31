"use client";

import { BottomNav, type NavPlace } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

const PLACES: NavPlace[] = [
  { id: "projects", label: "Проєкти", icon: "hoop", href: "#projects" },
  { id: "stash", label: "Запаси", icon: "spool", href: "#stash" },
  { id: "stats", label: "Статистика", icon: "stats", href: "#stats" },
  { id: "me", label: "Я", icon: "me", href: "#me" },
];

export const BottomNavPlay = definePlay({
  height: 140,
  contain: true,
  knobs: {
    label: text("Розділи"),
    places: number(4, { min: 2, max: 4 }),
    current: choice<"projects" | "stash" | "stats" | "me" | "none">({ projects: 1, stash: 1, stats: 1, me: 1, none: 1 }, "projects"),
    wide: flag(),
    hidden: flag(),
    width: width(412),
  },
  draw: ({ places, current, ...v }, set) => (
    <div style={{ height: 90, position: "relative", contain: "layout" }}>
      <BottomNav {...v} places={PLACES.slice(0, places)} current={current === "none" ? null : current} onGo={(p) => set({ current: p.id as typeof current })} />
    </div>
  ),
});
