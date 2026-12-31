"use client";

import { useState } from "react";
import { ListHead, listOrderClass, listSearchClass, TouchListHead, ViewSwitch } from "../../common/ListHead";
import { SearchField } from "../../common/SearchField";
import { Button, Select, Tabs } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard } from "../StateBoard";

const go = () => {};
function Head({ title = "Усі проєкти", count = 13, start = "", busy, page, two }: { title?: string; count?: number; page?: boolean; two?: boolean; start?: string; busy?: boolean }) {
  const [q, setQ] = useState(start), [view, setView] = useState<"gallery" | "list">("list");
  const search = <SearchField className={listSearchClass} label="Пошук проєктів" value={q} onChange={setQ} disabled={busy} />;
  const sort = <Select className={listOrderClass} label="Порядок" value="recent" onChange={go} disabled={busy}><option value="recent">Нещодавні</option></Select>;
  return (
    <ListHead title={title} count={busy ? null : count} page={page || two} under={two && <>{search}{sort}</>}>
      <ViewSwitch label="Вигляд" labels={{ gallery: "Галерея", list: "Список" }} value={view} onChange={setView} disabled={busy} testId="live-view" />
      <Button variant="primary" icon="plus">Проєкт</Button>
    </ListHead>
  );
}
const search = <SearchField size="lg" label="Пошук муліне" value="" onChange={go} />;

export function ListHeadExample() {
  const touch = useFormFactor() !== "laptop";
  const views = <Tabs label="Вигляд" size="lg" value="stash" onChange={go} options={[{ value: "gallery", label: "Галерея" }, { value: "stash", label: "Запаси" }, { value: "orders", label: "Замовлення" }]} />;
  return (
    <SampleBoard items={[
      ...(touch ? [] : [
        { name: "The list is the page", width: 1000, draw: <Head title="DMC" count={615} page /> },
        { name: "While the list loads", width: 1000, draw: <Head title="DMC" busy page /> },
        { name: "Beside something else", width: 1000, draw: <Head title="Проєкти" count={7} /> },
        { name: "Two rows, on Projects and My designs", width: 808, draw: <Head two /> },
        { name: "Two rows, while the list loads", width: 808, draw: <Head busy two /> },
        { name: "What a search is, still being typed", width: 808, draw: <Head title="Усі дизайни" count={1} start="мак" two /> },
      ]),
      { name: "Phone, under the page’s name", width: 380, draw: <TouchListHead search={search} filterLabel="Фільтри й вигляд" onFilters={go} testId="live-filters" /> },
      { name: "Phone: what is filtered is said on the button", width: 380, draw: <TouchListHead search={search} filterLabel="Фільтри й вигляд" filter="DMC" onFilters={go} testId="live-filtered" /> },
      ...(touch ? [] : [{ name: "Tablet: views too", width: 760, draw: <TouchListHead search={search} views={views} filterLabel="Фільтри й вигляд" filter="DMC" onFilters={go} /> }]),
    ]} />
  );
}
