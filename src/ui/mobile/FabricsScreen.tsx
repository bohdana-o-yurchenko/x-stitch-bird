"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cutsFor } from "@/core/stash/shop";
import { FABRIC_CUTS, newPieceId, type FabricStash } from "@/core/stash/stash";
import { getFabric } from "@/editor/orders";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { Async } from "../common/Async";
import { ColourCell } from "../common/ColourCell";
import { EmptyState } from "../common/EmptyState";
import { useFormFactor } from "../hooks/useFormFactor";
import { useFabricList, type FabricItem } from "../fabrics/useFabricList";
import { useFabricPanel } from "../fabrics/useFabricPanel";
import { useOwnFabricEdits, type FabricsPage } from "../fabrics/useOwnFabricEdits";
import { Button, ButtonGroup, Chip, RowsSkeleton, SearchField, Select, Sheet, Stepper, Tag } from "../kit";
import { useChange } from "../projects/changes";
import { STASH_FILTERS } from "@/core/stash/filters";
import { useReceive } from "../stash/useShopActions";
import s from "./mobile.module.css";
import { colourLabel } from "@/core/labels/colourLabel";

const PAGE = 60;
const NONE: FabricStash[] = [];

/**
 * Fabrics on a phone or tablet (mobile plan 3.3): the same screen as Floss and Beads — search, gallery · stash · shopping,
 * the maker, article and stash filters in a sheet (a tablet: a pane) — a row per fabric: in the stash view its pieces
 * with a big − (one free piece) and + (a cut, chosen in a sheet), in the shopping view what projects lack of it, Ordered
 * and Received. The laptop page's own logic (the fabric hooks), each change with its toast and Undo.
 */
export function FabricsScreen() {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const tm = useTranslations("mobile");
  const ts = useTranslations("stash");
  const tablet = useFormFactor() === "tablet";
  const parts = useFabricList();
  const shownPanel = useFabricPanel(parts);
  const f = { ...parts, ...shownPanel, ...useOwnFabricEdits(parts, shownPanel) };
  const [filters, setFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [shownFor, setShownFor] = useState("");
  if (!f.allowed) return null;
  const key = `${f.query}|${f.maker}|${f.inArticle}|${f.shownView}|${f.stashFilter}|${f.inPatterns}`;
  if (shownFor !== key) {
    setShownFor(key);
    setLimit(PAGE);
  }
  const views: readonly ("gallery" | "compact" | "shopping")[] = f.stitching ? ["gallery", "compact", "shopping"] : ["gallery", "compact"];
  const active = [f.inArticle, f.stashFilter].filter(Boolean).length + (f.maker ? 1 : 0) + (f.inPatterns && !f.stitching ? 1 : 0);
  const panel = (
    <div className={s.filters} data-testid="stash-filter-panel">
      <Select size="lg" label={tm("brandLabel")} value={f.maker ?? ""} onChange={(v: string) => { f.setMaker(v || null); f.setArticle(null); }}
        options={[{ value: "", label: tt("allBrands") }, ...f.makers.map(([m, n]) => ({ value: m, label: `${m} (${n})` }))]} />
      {f.maker && f.articlesOf(f.maker).length > 1 && (
        <Select size="lg" label={tt("series")} value={f.inArticle ?? ""} onChange={(v: string) => f.setArticle(v || null)}
          options={[{ value: "", label: tt("allSeries") }, ...f.articlesOf(f.maker).map(([x, c]) => ({ value: x, label: `${x} (${c})` }))]} />
      )}
      {!f.stitching && (
        <div className={s.chips}>
          <Chip size="lg" pressed={f.inPatterns} onClick={() => f.setInPatterns(!f.inPatterns)} testId="in-patterns">{tt("inMyPatterns")}{f.usedCount != null && ` (${f.usedCount})`}</Chip>
        </div>
      )}
      {f.stitching && (
        <div className={s.chips} role="group">
          {STASH_FILTERS.filter((x) => x !== "usedUp").map((x) => <Chip key={x} size="lg" pressed={f.stashFilter === x} onClick={() => f.setStashFilter(f.stashFilter === x ? null : (x as never))}>{ts(`filter_${x}`)}</Chip>)}
        </div>
      )}
      <Button size="lg" variant="ghost" onClick={f.clearFilters}>{tt("clearFilters")}</Button>
    </div>
  );
  const list = (
    <section className={s.screen} data-testid="fabrics-page">
      <SearchField size="lg" label={tc("searchFor.fabrics")} value={f.query} onChange={f.setQuery} testId="thread-search" />
      <div className={s.viewRow}>
        <ButtonGroup size="lg" label={tt("view")} value={f.shownView} testId="stash-view"
          onChange={(v: "gallery" | "compact" | "shopping") => { f.setView(v); if (v === "shopping" && !f.stashFilter) f.setStashFilter("buy"); else if (v !== "shopping" && f.stashFilter === "buy") f.setStashFilter(null); }}
          options={views.map((v) => ({ value: v, label: tm(v === "gallery" ? "view_gallery" : v === "compact" ? "view_stash" : "view_shopping") }))} />
        {!tablet && <Button size="lg" onClick={() => setFilters(true)} testId="stash-filters">{tm("filters")}{active > 0 && <Tag>{active}</Tag>}</Button>}
      </div>
      <Async data={f.own || f.failed ? f.shown : null} failed={false} skeleton={<RowsSkeleton rows={8} thumb={26} height={64} lines={1} />}
        isEmpty={(l) => !l.length} empty={<EmptyState testId="list-empty" title={tt("noMatch")} hint={tt("noMatchHint")}><Button size="lg" onClick={f.clearFilters}>{tt("clearFilters")}</Button></EmptyState>}>
        {(items) => (
          <>
            <ul className={s.stashRows} data-testid="thread-list">{items.slice(0, limit).map((i) => <Row key={i.entry.id} item={i} f={f} />)}</ul>
            {items.length > limit && <Button size="lg" onClick={() => setLimit((n) => n + PAGE)} testId="show-more">{tm("showMore")}</Button>}
          </>
        )}
      </Async>
      {!tablet && filters && <Sheet title={tm("filtersTitle")} onClose={() => setFilters(false)} buttons={[{ label: tm("filtersDone"), primary: true }]}>{panel}</Sheet>}
      <span hidden>{t("title")}</span>
    </section>
  );
  if (!tablet) return list;
  return (
    <div className={s.split}>
      <aside className={s.splitList}><div className={s.screen}>{panel}</div></aside>
      <div className={s.splitDetail}>{list}</div>
    </div>
  );
}

type F = FabricsPage;

function Row({ item, f }: { item: FabricItem; f: F }) {
  const tm = useTranslations("mobile");
  const tp = useTranslations("projectsPage");
  const ts = useTranslations("stash");
  const tt = useTranslations("threadsPage");
  const run = useChange();
  const receive = useReceive();
  const [adding, setAdding] = useState(false);
  const entry = item.entry, ref = entry.id;
  const { label, name } = colourLabel(entry);
  const cell = <ColourCell hex={entry.hex} label={label} name={name} />;
  const canEdit = f.stash.level === "use";
  const pieces = f.piecesByRef.get(ref) ?? NONE;
  if (f.shownView === "compact" && f.stitching && f.stash.items) {
    // a piece set aside for a project isn't taken from here
    const free = pieces.filter((p) => !f.plan?.pieces.has(p.id));
    const take = () => {
      const piece = free[0];
      if (!piece) return;
      void run(async () => {
        const undo = snapshot({ stash: [piece.id] });
        return (await stashStore.remove(piece.id)) ? undo : null;
      }, () => ts("takeFrom", { code: label, what: `${piece.w}×${piece.h}` }));
    };
    const add = (w: number, h: number) => {
      const id = newPieceId(ref);
      void run(async () => {
        const undo = snapshot({ stash: [id] });
        return (await stashStore.put({ id, what: "fabric", ref, w, h })) ? undo : null;
      }, () => ts("addTo", { code: label, what: `${w}×${h}` }));
    };
    return (
      <li className={s.stashRow} data-colour={ref} data-testid="stash-row">
        {cell}
        <Stepper value={pieces.length} min={pieces.length - free.length} disabled={!canEdit} onStep={(d) => (d > 0 ? setAdding(true) : take())} label={label} labels={{ dec: ts("takeFrom", { code: label, what: "" }).trim(), inc: ts("addTo", { code: label, what: "" }).trim() }} testId={`stepper-${ref}`} />
        {adding && (
          <Sheet title={`${tm("addPiece")} — ${label}`} onClose={() => setAdding(false)} buttons={[{ label: tt("close") }]}>
            <div className={s.chips}>{FABRIC_CUTS.map(([w, h]) => <Button key={`${w}x${h}`} size="lg" onClick={() => { add(w, h); setAdding(false); }} testId={`cut-${w}x${h}`}>{w}×{h}</Button>)}</div>
          </Sheet>
        )}
      </li>
    );
  }
  if (f.shownView === "shopping" && f.stitching && f.stash.items) {
    const b = f.shopBy.get(ref);
    const first = b?.lacking[0];
    // what's ordered: the smallest usual cut the need fits on, as the laptop's Ordering offers
    const order = (need: NonNullable<typeof first>) => {
      const [w, h] = cutsFor(need.w, need.h)[0]!.split("x").map(Number) as [number, number];
      void run(() => getFabric("order", need.project, ref, w, h), () => tp("orderedToast", { what: `${w}×${h}`, colour: label }));
    };
    return (
      <li className={s.shopRow} data-colour={ref} data-testid="shop-row">
        {cell}
        {b?.coming.length ? (
          <span className={s.shopActions}><Tag tone="accent">{tm("coming")}</Tag>{canEdit && <Button size="lg" onClick={() => void receive(b.coming.map((x) => x.id))} testId="received">{tp("received")}</Button>}</span>
        ) : first && canEdit ? (
          <span className={s.shopActions}>
            <small className={s.toBuy}>{first.name} · {first.w}×{first.h}</small>
            <Button size="lg" onClick={() => order(first)} testId="order">{tp("orderIt")}</Button>
          </span>
        ) : null}
      </li>
    );
  }
  return <li className={s.stashRow} data-colour={ref}>{cell}<small>{tm("piecesN", { n: pieces.length })}</small></li>;
}
