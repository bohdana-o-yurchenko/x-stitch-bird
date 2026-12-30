"use client";

import { useState } from "react";
import { listSearchClass, ListHead, TouchListHead, ViewSwitch } from "../../common/ListHead";
import { SearchField } from "../../common/SearchField";
import { Button, Tabs } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

interface Shown { kind: "laptop" | "touch"; title: string; count: number; counted: boolean; page: boolean; two: boolean; help: boolean; filter: string; views: boolean; disabled: boolean }

function Head({ kind, title, count, counted, page, two, help, filter, views, disabled }: Shown) {
  const [q, setQ] = useState(""), [view, setView] = useState<"gallery" | "list">("list"), [tab, setTab] = useState("stash");
  const search = <SearchField className={listSearchClass} size={kind === "touch" ? "lg" : "md"} label="Пошук проєктів" value={q} onChange={setQ} disabled={disabled} />;
  if (kind === "touch")
    return <TouchListHead search={search} filter={filter || undefined} filterLabel="Фільтри й вигляд" onFilters={() => {}} disabled={disabled}
      views={views ? <Tabs label="Вигляд" size="lg" value={tab} onChange={setTab} options={[{ value: "gallery", label: "Галерея" }, { value: "stash", label: "Запаси" }]} /> : undefined} />;
  return (
    <ListHead title={title} count={counted ? count : null} page={page || two} under={two && search} help={help ? "projects#queue" : undefined}>
      {!two && search}
      <ViewSwitch label="Вигляд" labels={{ gallery: "Галерея", list: "Список" }} value={view} onChange={setView} disabled={disabled} testId="pg-view" />
      <Button variant="primary" icon="plus">Проєкт</Button>
    </ListHead>
  );
}

export const ListHeadPlay = definePlay({
  height: 160,
  knobs: {
    kind: choice<"laptop" | "touch">({ laptop: 1, touch: 1 }, "laptop"),
    title: text("Проєкти"),
    count: number(7, { max: 9999 }),
    counted: flag(true),
    page: flag(),
    two: flag(),
    help: flag(),
    filter: text(),
    views: flag(),
    disabled: flag(),
    width: width(900),
  },
  draw: (v) => <Head {...v} />,
});
