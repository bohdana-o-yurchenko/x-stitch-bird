"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX } from "@/core/catalog/colourInfo";
import type { ColorEntry } from "@/core/color/colorEntry";
import { wantUnitOf } from "@/core/stash/wants";
import type { BeadStash, StashItem, ThreadStash } from "@/core/stash/stash";
import { Async } from "../common/Async";
import { ColourCell } from "../common/ColourCell";
import { EmptyState } from "../common/EmptyState";
import { useFormFactor } from "../hooks/useFormFactor";
import { Button, ButtonGroup, Chip, RowsSkeleton, SearchField, Select, Sheet, Stepper, Tag } from "../kit";
import { STASH_FILTERS } from "../stash/stashFilters";
import { stepOf, useGetColour, useReceive, useStashStep } from "../stash/useShopActions";
import { useColourPanel } from "../threads/useColourPanel";
import { useInventoryList } from "../threads/useInventoryList";
import { useOwnColourEdits, type InventoryPage } from "../threads/useOwnColourEdits";
import s from "./mobile.module.css";

const PAGE = 60;
const NONE: StashItem[] = [];

/**
 * Floss and Beads on a phone or tablet (mobile plan 3.3): search on top, the view under it — gallery · stash · shopping —
 * the brand, series, colour family and stash filters in a bottom sheet (a tablet: a pane on the left), and a row per
 * colour: in the stash view a big − / + for its skeins (packs, beads, grams); in the shopping view what is to buy with
 * Ordered / Bought, and Received for what is on its way. Everything is the laptop's page's own logic
 * (the inventory hooks, the stash's named changes), each change with its toast and Undo.
 */
export function StashScreen({ kind }: { kind: "thread" | "bead" }) {
  const t = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const tm = useTranslations("mobile");
  const tablet = useFormFactor() === "tablet";
  const parts = useInventoryList(kind);
  const shownPanel = useColourPanel(kind, parts);
  const inv = { ...parts, ...shownPanel, ...useOwnColourEdits(kind, parts, shownPanel) };
  const { allowed, query, setQuery, stitching, shown, shownView, setView, stashFilter, setStashFilter, threads, failed, reload } = { ...inv, reload: () => inv.loadOwn() };
  const [filters, setFilters] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [shownFor, setShownFor] = useState("");
  if (!allowed) return null;
  // a new search, brand or view starts from the top of the list again
  const key = `${query}|${inv.brand}|${inv.family}|${inv.inSeries}|${shownView}|${stashFilter}`;
  if (shownFor !== key) {
    setShownFor(key);
    setLimit(PAGE);
  }
  const views: readonly ("gallery" | "compact" | "shopping")[] = stitching ? ["gallery", "compact", "shopping"] : ["gallery", "compact"];
  const active = [inv.family, inv.inSeries, stashFilter, inv.brand].filter(Boolean).length;
  const panel = <Filters inv={inv} stitching={stitching} />;
  const list = (
    <section className={s.screen} data-testid={`stash-page-${kind}`}>
      <SearchField size="lg" label={tc(kind === "thread" ? "searchFor.floss" : "searchFor.beads")} value={query} onChange={setQuery} testId="thread-search" />
      <div className={s.viewRow}>
        <ButtonGroup size="lg" label={t("view")} value={shownView} testId="stash-view"
          onChange={(v: "gallery" | "compact" | "shopping") => { setView(v); if (v === "shopping" && !stashFilter) setStashFilter("buy"); else if (v !== "shopping" && stashFilter === "buy") setStashFilter(null); }}
          options={views.map((v) => ({ value: v, label: tm(v === "gallery" ? "view_gallery" : v === "compact" ? "view_stash" : "view_shopping") }))} />
        {!tablet && <Button size="lg" onClick={() => setFilters(true)} testId="stash-filters">{tm("filters")}{active > 0 && <Tag>{active}</Tag>}</Button>}
      </div>
      <Async data={threads || failed ? shown : null} failed={false} skeleton={<RowsSkeleton rows={8} thumb={26} height={64} lines={1} />}
        isEmpty={(l) => !l.length} empty={<EmptyState testId="list-empty" title={t("noMatch")} hint={t("noMatchHint")}><Button size="lg" onClick={inv.clearFilters}>{t("clearFilters")}</Button></EmptyState>}>
        {(items) => (
          <>
            <ul className={s.stashRows} data-testid="thread-list">
              {items.slice(0, limit).map((i) => <Row key={i.entry.id} kind={kind} entry={i.entry} view={shownView} inv={inv} />)}
            </ul>
            {items.length > limit && <Button size="lg" onClick={() => setLimit((n) => n + PAGE)} testId="show-more">{tm("showMore")}</Button>}
          </>
        )}
      </Async>
      {failed && <Button size="lg" onClick={reload}>{tc("tryAgain")}</Button>}
      {!tablet && filters && <Sheet title={tm("filtersTitle")} onClose={() => setFilters(false)} buttons={[{ label: tm("filtersDone"), primary: true }]}>{panel}</Sheet>}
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

type Inv = InventoryPage;

/** Brand, series, colour family and the stash's filters. */
function Filters({ inv, stitching }: { inv: Inv; stitching: boolean }) {
  const t = useTranslations("threadsPage");
  const ts = useTranslations("stash");
  const tm = useTranslations("mobile");
  return (
    <div className={s.filters} data-testid="stash-filter-panel">
      <Select size="lg" label={tm("brandLabel")} value={inv.brand ?? ""} onChange={(v: string) => { inv.pickBrand(v || null); }} testId="filter-brand"
        options={[{ value: "", label: t("allBrands") }, ...inv.brands.map(([b, n]) => ({ value: b, label: `${b} (${n})` }))]} />
      {inv.branches.length > 0 && (
        <Select size="lg" label={t("series")} value={inv.inSeries ?? ""} onChange={(v: string) => inv.setSeries(v || null)}
          options={[{ value: "", label: t("allSeries") }, ...inv.branches.map(([x, c]) => ({ value: x, label: `${x} (${c})` }))]} />
      )}
      <div className={s.chips} role="group" aria-label={t("families")}>
        {FAMILIES.map((f) => <Chip key={f} size="lg" pressed={inv.family === f} onClick={() => inv.setFamily(inv.family === f ? null : f)} aria-label={t(`family_${f}`)}><i className={s.dot} style={{ background: FAMILY_HEX[f] }} />{t(`family_${f}`)}</Chip>)}
      </div>
      {stitching && (
        <div className={s.chips} role="group" aria-label={ts("filtersTitle")}>
          {STASH_FILTERS.filter((f) => f === "in" || inv.stash.level !== "none").map((f) => <Chip key={f} size="lg" pressed={inv.stashFilter === f} onClick={() => inv.setStashFilter(inv.stashFilter === f ? null : f)} testId={`stash-${f}`}>{ts(`filter_${f}`)}</Chip>)}
        </div>
      )}
      <Button size="lg" variant="ghost" onClick={inv.clearFilters}>{t("clearFilters")}</Button>
    </div>
  );
}

/** One colour: the swatch and name, and what the view does with it. */
function Row({ kind, entry, view, inv }: { kind: "thread" | "bead"; entry: ColorEntry; view: string; inv: Inv }) {
  const locale = useLocale();
  const ts = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const tm = useTranslations("mobile");
  const step = useStashStep(), get = useGetColour(), receive = useReceive();
  const items = inv.stashByRef.get(entry.id) ?? NONE;
  const item = items.find((x) => x.what === kind) as ThreadStash | BeadStash | undefined;
  const canEdit = inv.stash.level === "use";
  const label = `${entry.brand} ${entry.code}`;
  const name = entry.name !== entry.code ? entry.name : undefined;
  const cell = <ColourCell hex={entry.hex} label={label} name={name} round={kind === "bead"} />;
  if (view === "compact" && inv.stitching && inv.stash.items) {
    const st = stepOf(item, entry, kind);
    return (
      <li className={s.stashRow} data-colour={entry.id} data-testid="stash-row">
        {cell}
        <Stepper value={st.value} step={st.by} min={0} locale={locale} disabled={!canEdit} onStep={(d) => void step(entry, kind, item, d > 0 ? 1 : -1)} label={label}
          labels={{ dec: ts("takeFrom", { code: label, what: "" }).trim(), inc: ts("addTo", { code: label, what: "" }).trim() }} testId={`stepper-${entry.id}`} />
      </li>
    );
  }
  if (view === "shopping" && inv.stitching && inv.stash.items) {
    const b = inv.buyByRef.get(entry.id);
    const unit = wantUnitOf(kind, entry);
    const need = unit === "skeins" ? b?.skeins ?? 0 : unit === "packs" ? b?.packs ?? 0 : unit === "loose" ? Math.ceil((b?.beads ?? 0) / 10) * 10 : Math.ceil((b?.beads ?? 0) / 5) * 5;
    const coming = items.find((x) => x.what === kind && x.ordered);
    return (
      <li className={s.shopRow} data-colour={entry.id} data-testid="shop-row">
        {cell}
        {coming ? (
          <span className={s.shopActions}><Tag tone="accent">{tm("coming")}</Tag>{canEdit && <Button size="lg" onClick={() => void receive([coming.id])} testId="received">{tp("received")}</Button>}</span>
        ) : need > 0 && canEdit ? (
          <span className={s.shopActions}>
            <small className={s.toBuy}>{tm("toBuyN", { n: tp(`unit_${unit}`, { n: need }) })}</small>
            <Button size="lg" onClick={() => void get("order", entry, kind, need)} testId="order">{tp("orderIt")}</Button>
            <Button size="lg" variant="primary" onClick={() => void get("buy", entry, kind, need)} testId="bought">{tp("bought")}</Button>
          </span>
        ) : null}
      </li>
    );
  }
  return <li className={s.stashRow} data-colour={entry.id}>{cell}</li>;
}
