"use client";

import { PickList } from "../../kit";
import { CLOSE, COLOURS, FABRICS } from "../pickSamples";
import { choice, definePlay, flag, text, width } from "./play";

export const PickListPlay = definePlay({
  height: 420,
  knobs: {
    label: text("Кольори"),
    rows: choice<"colours" | "close" | "fabrics" | "none">({ colours: 1, close: 1, fabrics: 1, none: 1 }, "colours"),
    look: choice<"menu" | "plain" | "match">({ menu: 1, plain: 1, match: 1 }, "menu"),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    chosen: text("310"),
    query: text(),
    search: flag(true),
    create: flag(),
    none: text("Нічого не знайдено"),
    noneArt: choice<"noMatch" | "empty">({ noMatch: 1, empty: 1 }, "noMatch"),
    columns: flag(),
    toolsShown: flag(),
    follow: flag(),
    width: width(320),
  },
  draw: ({ rows, chosen, query, search, create, none, ...v }, set) => {
    const all = { colours: COLOURS, close: CLOSE, fabrics: FABRICS, none: [] }[rows];
    return (
      <PickList {...v} chosen={chosen} onPick={(id) => set({ chosen: id })} none={none || undefined} rows={all.filter((r) => `${r.code} ${r.title ?? ""}`.toLowerCase().includes(query.toLowerCase()))}
        search={search ? { label: "Пошук кольорів", clearLabel: "Очистити", value: query, onChange: (next) => set({ query: next }) } : undefined}
        create={create && query ? { label: `Додати «${query}»`, onPick: () => {} } : undefined} />
    );
  },
});
