"use client";

import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ColourTable, type ColourTableRow } from "../common/ColourTable";
import { GetRow } from "../common/GetRow";
import { SourceChip, Stepper, useDevice } from "../kit";
import type { BuyPlaces } from "./MaterialsView";
import s from "./materials.module.css";
import type { ColourTableVM, MaterialRow } from "./useColourTable";

function TakenBy({ note }: { note: NonNullable<MaterialRow["note"]> }) {
  return (
    <span title={note.title} data-testid="taken-by">
      {note.words} <Link href={note.href} data-testid="taken-by-link">«{note.name}»</Link>{note.place ? ` (№${note.place})` : ""}{note.more > 0 ? ` +${note.more}` : ""}
    </span>
  );
}

/** A project's floss or beads: all of them by their state, the ready ones folded; or what is to buy, each with its answers. */
export function ColourTableView({ kind, vm, buying, canEdit, places }: { kind: "floss" | "beads"; vm: ColourTableVM; /** Only what's to buy. */ buying: boolean; canEdit: boolean; places: BuyPlaces }) {
  const t = useTranslations("projectsPage");
  const touch = useDevice() !== "laptop";
  if (buying) {
    const get = (r: MaterialRow) => (
      <GetRow key={r.key} moveAs={`needs ${r.key}`} testId={`row-${kind}`} state={r.receive ? "way" : "get"} read={!canEdit}
        thing={{
          hex: r.hex, round: r.round, code: r.label, title: r.name ?? "",
          note: r.note ? <TakenBy note={r.note} /> : r.orders,
        }}
        amount={r.stepper && <Stepper size={touch ? "lg" : "sm"} wide {...r.stepper} />}
        need={r.needs.sub ?? r.needs.main} under={r.needs.sub ? r.needs.main : undefined}
        onBought={r.bought} onOrdered={r.order} onReceived={r.receive} />
    );
    return (
      <div data-testid={`project-${kind}`}>
        <ul className={s.list}>{vm.rows.filter((r) => !r.receive).map(get)}</ul>
        {places.way && createPortal(vm.rows.filter((r) => r.receive).map(get), places.way)}
        {places.sum && vm.total && createPortal(<span data-testid="together">{vm.total}</span>, places.sum)}
      </div>
    );
  }
  const row = (r: MaterialRow): ColourTableRow => ({
    id: r.key,
    on: r.flash,
    hex: r.hex,
    round: r.round,
    code: r.label,
    title: r.name,
    was: r.insteadOf && { code: r.insteadOf.code, back: r.insteadOf.undo },
    need: r.needs.main,
    under: r.needs.sub,
    source: <><SourceChip label={r.from.label} items={r.from.items} title={t("from")} testId="from" />{r.from.sub && <small className={s.under}>{r.from.sub}</small>}</>,
    states: r.lines.map((l) => ({ kind: l.dot, text: <span title={l.title}>{l.text}</span> })),
    note: r.note ? <TakenBy note={r.note} /> : r.orders,
    menu: r.menu,
  });
  return <div className={s.table}><ColourTable testId={`project-${kind}`} label={t(`cat_${kind}`)} rows={vm.rows.map(row)}
    more={{ label: t("readyColours", { n: vm.folded.length }), rows: vm.folded.map(row) }} /></div>;
}
