"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES } from "@/core/catalog/catalog";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import type { CustomColor } from "@/core/pattern/types";
import { showError, showToast } from "../common/PageToast";
import { savedSeries } from "@/core/catalog/ownColour";
import type { ThreadFields } from "./ThreadForm";
import { local } from "@/core/storageKey";
import type { ColorEntry } from "@/core/color/colorEntry";
import { seriesOf } from "@/core/catalog/colourInfo";
import { revealRow } from "../hooks/useWindowed";

import type { InventoryList } from "./useInventoryList";
import type { ColourPanelState } from "./useColourPanel";

/** The form: a colour of one's own changed, a copy, or a new one — in the brand and series being looked at. */
type Editing = { kind: "thread" | "bead"; thread?: CustomColor; brand?: string; series?: string; copyOf?: CustomColor } | null;

/** A catalogue colour as the start of one of your own (Duplicate). */
// a catalogue colour as one's own: its series too (DMC's line, Mill Hill's series, Preciosa's glass)
export const asCustom = (e: ColorEntry): CustomColor => {
  const series = seriesOf(e);
  return { id: e.id, kind: e.kind === "bead" ? "bead" : "thread", brand: e.brand, code: e.code, name: e.name, hex: e.hex, ...(series ? { series } : {}) };
};

const newId = () => `custom:${Math.random().toString(36).slice(2, 10)}`;

/** Editing one's own colours in Floss and Beads: add, change, copy, delete, and a brand renamed or deleted. */
export function useOwnColourEdits(kind: "thread" | "bead", list: InventoryList, panel: ColourPanelState) {
  const { tc, lib, threads, setThreads, brand, setBrand, mine, pickBrand, clearFilters, setSeries } = list;
  const { picked, setPicked, setSheetOpen } = panel;
  const t = useTranslations("threadsPage");
  const [editing, setEditing] = useState<Editing>(null);
  const [brandAction, setBrandAction] = useState<{ kind: "rename" | "delete"; brand: string } | null>(null);
  const ownOf = (c: CustomColor | null) => c ?? undefined;

  const save = async (f: ThreadFields) => {
    if (!editing) return;
    const c: CustomColor = { ...(editing.thread ?? { id: newId(), kind: editing.kind }), brand: f.brand, code: f.code, name: f.name || f.code, hex: f.hex };
    const series = savedSeries(editing.kind, f);
    if (series) c.series = series;
    else delete c.series;
    if (!(await lib.saveThread(c))) return void showError(tc("notSaved"));
    setThreads((list) => [...(list ?? []).filter((x) => x.id !== c.id), c]);
    setEditing(null);
    // the new colour picked and in view: its brand shown (a new brand too), nothing filtering it out
    if (brand !== null && brand !== c.brand) pickBrand(c.brand);
    if (!editing.thread) clearFilters();
    // …and in its series, when the brand shows its series
    if (!editing.thread || series) setSeries(c.series ?? null);
    setPicked(c.id);
    setSheetOpen(true);
    try {
      local.set(`${kind}sPicked`, c.id);
    } catch {}
    // once the list shows it (filters cleared): scrolled to — drawn first, as the list draws only what's in view
    requestAnimationFrame(() => requestAnimationFrame(() => revealRow(c.id)));
  };
  const remove = async (c: CustomColor) => {
    if (!(await lib.removeThread(c.id))) {
      showError(tc("notSaved"));
      return false;
    }
    setThreads((list) => (list ?? []).filter((x) => x.id !== c.id));
    if (picked === c.id) setPicked(null);
    // no question asked: the toast takes it back
    showToast(t("deletedToast", { what: `${c.brand} ${c.code}` }), async () => {
      if (!(await lib.saveThread(c))) return showError(tc("notSaved"));
      setThreads((list) => [...(list ?? []).filter((x) => x.id !== c.id), c]);
    });
  };
  const renameBrand = async (from: string, to: string) => {
    const name = to.trim();
    if (!name || name === from) return;
    const moved = mine.filter((c) => c.brand === from).map((c) => ({ ...c, brand: name }));
    const saved = await Promise.all(moved.map((c) => lib.saveThread(c)));
    if (saved.some((ok) => !ok)) showError(tc("notSaved"));
    setThreads((list) => (list ?? []).map((c) => (c.kind === kind && c.brand === from ? { ...c, brand: name } : c)));
    if (brand === from) setBrand(name);
  };
  const deleteBrand = async (b: string) => {
    const had = mine.filter((x) => x.brand === b);
    const gone = await Promise.all(had.map((c) => lib.removeThread(c.id)));
    if (gone.some((ok) => !ok)) showError(tc("notSaved"));
    setThreads((list) => (list ?? []).filter((c) => !(c.kind === kind && c.brand === b)));
    if (brand === b) setBrand(null);
    // no question asked: the toast puts every colour of the brand back
    showToast(t("deletedToast", { what: b }), async () => {
      const kept = await Promise.all(had.map((c) => lib.saveThread(c)));
      if (kept.some((ok) => !ok)) showError(tc("notSaved"));
      setThreads((list) => [...(list ?? []).filter((x) => !had.some((c) => c.id === x.id)), ...had]);
    });
  };

  const brandChoices = (k: "thread" | "bead") => [...new Set([...(brand && k === kind ? [brand] : []), ...(k === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES)), ...(threads ?? []).filter((c) => c.kind === k).map((c) => c.brand)])];


  return { editing, setEditing, brandAction, setBrandAction, ownOf, save, remove, renameBrand, deleteBrand, brandChoices };
}

/** What the Floss and Beads page reads: the list, the colour looked at and the edits of one's own colours, together. */
export type InventoryPage = InventoryList & ColourPanelState & ReturnType<typeof useOwnColourEdits>;

/** The edits, as the page's sections take them. */
export type InventoryEdits = ReturnType<typeof useOwnColourEdits>;
