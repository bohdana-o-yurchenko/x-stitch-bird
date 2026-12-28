"use client";

import { useState } from "react";
import { ListHead, listOrderClass, listSearchClass, TouchListHead, ViewSwitch } from "../../common/ListHead";
import { SearchField } from "../../common/SearchField";
import { Button, Select, Tabs } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard } from "../StateBoard";

const go = () => {};
function Head({ title = "Проєкти", count = 7, start = "", busy, order, page }: { title?: string; count?: number; page?: boolean; start?: string; busy?: boolean; order?: boolean }) {
  const [q, setQ] = useState(start), [view, setView] = useState<"gallery" | "list">("list");
  return (
    <ListHead title={title} count={busy ? null : count} page={page}>
      <SearchField className={listSearchClass} label={order ? "Пошук дизайнів" : "Пошук проєктів"} value={q} onChange={setQ} disabled={busy} />
      {order && <Select className={listOrderClass} label="Порядок" value="recent" onChange={go}><option value="recent">Нещодавні</option></Select>}
      <ViewSwitch label="Вигляд" labels={{ gallery: "Галерея", list: "Список" }} value={view} onChange={setView} disabled={busy} testId="live-view" />
      <Button variant="primary" icon="plus">{order ? "Новий" : "Новий проєкт"}</Button>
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
        { name: "Laptop", width: 1000, draw: <Head /> },
        { name: "With an order, on My designs", width: 1000, draw: <Head title="Усі дизайни" count={5} order /> },
        { name: "The list is the page", width: 1000, draw: <Head title="DMC" count={615} page /> },
        { name: "While the list loads", width: 1000, draw: <Head busy /> },
        { name: "What a search is, still being typed", width: 1000, draw: <Head title="Усі дизайни" count={1} start="мак" /> },
      ]),
      { name: "Phone, under the page’s name", width: 380, draw: <TouchListHead search={search} filterLabel="Фільтри й вигляд" onFilters={go} testId="live-filters" /> },
      { name: "Phone: what is filtered is said on the button", width: 380, draw: <TouchListHead search={search} filterLabel="Фільтри й вигляд" filter="DMC" onFilters={go} testId="live-filtered" /> },
      ...(touch ? [] : [{ name: "Tablet: views too", width: 760, draw: <TouchListHead search={search} views={views} filterLabel="Фільтри й вигляд" filter="DMC" onFilters={go} /> }]),
    ]} />
  );
}
