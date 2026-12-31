"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { BEAD_CATALOGUES, THREAD_CATALOGUES, byNumber } from "@/core/catalog/catalog";
import { seriesChoices, seriesOf } from "@/core/catalog/colourInfo";
import { makerSeries, topPick } from "@/core/catalog/pick";
import type { ColorEntry } from "@/core/color/colorEntry";
import { BUILT_IN_BEAD_BRANDS, BUILT_IN_THREAD_BRANDS, ORGANIZER, canRemoveBeadBrand, canRemoveBrand, materials, usedBeadBrands, usedThreadBrands, materialsOf, nextOrganizerCode, organizerCodeTaken } from "@/core/pattern/brands";
import { resolveColor } from "@/core/pattern/resolve";
import { addCustomColour, updateCustomColour } from "@/editor/actions/keyEntries";
import { useColourCatalogue } from "../../common/useColourCatalogue";
import { useCommand, useEditor, useEditorState } from "../../hooks/editor";
import { formSeries, savedSeries } from "@/core/catalog/ownColour";
import type { ThreadFields } from "../../threads/ThreadForm";

/** The thread form: closed, adding one, or changing your own thread `id`. */
type FormState = { mode: "closed" } | { mode: "add" } | { mode: "edit"; id: string } | { mode: "copy"; id: string; from: { brand: string; name: string; hex: string; series?: string } };

export interface KeyColourPick {
  kind: "thread" | "bead";
  selected: string;
  onPick: (id: string) => void;
}

/** The key form's colour picker: the pattern's brands as tabs (or its organizer), their colours, and your own made here. */
export function useKeyColourPicker({ kind, selected, onPick }: KeyColourPick) {
  const t = useTranslations("picker");
  const ed = useEditor();
  const run = useCommand();
  // brands and your own threads live in the pattern: redraw when it changes
  const revision = useEditorState((st) => st.keyRevision);
  const doc = useEditorState((st) => st.doc);
  const inventory = useEditorState((st) => st.inventory);
  // threads: the pattern's brands; beads: the built-in bead brands, then your own
  // the pattern's brands for this kind (SPEC §15.31); just one brand: nothing to choose it from, one's own go into it
  const m = materials(doc), { brands, single } = kind === "thread" ? m.threads : m.beads;
  // the brand shown: that of what's picked, else the first
  const [tab, setTab] = useState<string>(() => resolveColor(doc, selected)?.brand ?? brands[0] ?? "");
  const brand = brands.includes(tab) ? tab : (brands[0] ?? "");
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;

  // your own: the pattern's, and (signed in) the rest of your inventory
  const mine = [...Object.values(doc.customs), ...(inventory ?? []).filter((c) => !doc.customs[c.id] && c.brand !== ORGANIZER)].filter((c) => c.kind === kind);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const own = useMemo(() => mine, [kind, mine.length, doc.customs, revision, inventory]);
  const { all: everything, brands: counts, items: found, series, setSeries, query, setQuery } = useColourCatalogue({ kind, own, tab: brand });
  const all = found.map((i) => i.entry);
  const items = kind === "thread" ? all.sort(byNumber) : all;

  // each brand's series (Mill Hill's, Preciosa's finishes, DMC's lines), when it has several
  const names = brands.join("\n");
  const seriesBy = useMemo(() => new Map(names.split("\n").map((b) => [b, makerSeries(everything, b)])), [everything, names]);

  const [form, setForm] = useState<FormState>({ mode: "closed" });
  // signed out, the first time a thread or bead of your own is being made: where it's kept, and what an account adds
  const signedIn = useEditorState((st) => !!st.account);
  useEffect(() => {
    if (form.mode === "add" && !signedIn) ed.store.setState({ pendingTip: "ownColours" });
  }, [ed, form.mode, signedIn]);
  const list = useRef<HTMLDivElement>(null);

  /** Picking one of your inventory's threads: the pattern takes a copy first. */
  const take = (id: string) => {
    if (id.startsWith("custom:") && !doc.customs[id]) {
      ed.inventory.useIn(doc, id);
      ed.changed({ keys: true });
    }
  };
  const pick = (id: string) => {
    take(id);
    onPick(id);
  };

  useEffect(() => {
    if (query) return;
    const on = list.current?.querySelector("[data-on='true']");
    if (on) on.scrollIntoView({ block: "nearest" });
    // another brand or series without it: from its beginning
    else list.current?.scrollTo({ top: 0 });
  }, [query, selected, brand, series]);

  const otherBrands = [...new Set([...(kind === "thread" ? BUILT_IN_THREAD_BRANDS : BUILT_IN_BEAD_BRANDS), ...[...Object.values(doc.customs), ...(inventory ?? [])].filter((c) => c.kind === kind).map((c) => c.brand)])].filter((b) => b !== ORGANIZER && !brands.includes(b));
  // the numbered organizer is a mode of its own, instead of brands: just numbers, kept in this pattern, nothing else moved in
  const inOrganizer = brand === ORGANIZER;
  const formBrands = inOrganizer ? [ORGANIZER] : (single ? [brand] : [brand, ...brands, ...otherBrands]).filter((b) => b !== ORGANIZER);
  // an empty organizer: straight to the form for its first number, until the form is closed once
  const [dismissed, setDismissed] = useState<string | null>(null);
  const emptyOrganizer = inOrganizer && !mine.some((c) => c.brand === ORGANIZER);
  const shown: FormState = form.mode === "closed" && emptyOrganizer && dismissed !== kind ? { mode: "add" } : form;
  const closeForm = () => {
    setForm({ mode: "closed" });
    setDismissed(kind);
  };
  const codeTaken = (f: ThreadFields) => (f.brand === ORGANIZER && organizerCodeTaken(doc, kind, f.code, form.mode === "edit" ? form.id : undefined) ? t("organizerCodeTaken") : null);
  // the picker only shows tabs when it's not "only one": what it changes stays "several"
  const setBrands = (list: string[]) => run("pattern.setMaterials", { ...materialsOf(doc), ...(kind === "thread" ? { brands: list, onlyBrand: false } : { beadBrands: list, onlyBeadBrand: false }) });
  /** A brand, all of it or one of its series; what was typed is about the one before. */
  const showBrand = (b: string, x: string | null = null) => {
    setTab(b);
    setSeries(x);
    setQuery("");
  };
  const addBrand = (b: string) => {
    const name = b.trim();
    if (!name) return;
    showBrand(name);
    if (!brands.includes(name)) setBrands([...brands, name]);
    // a brand with nothing of yours in it yet, and no catalogue: straight to the form for its first one
    if (!catalogues[name]) setForm({ mode: "add" });
  };
  const removeBrand = (b: string) => {
    setBrands(brands.filter((x) => x !== b));
    if (tab === b) setTab(brands.find((x) => x !== b) ?? "DMC");
  };

  const save = (f: ThreadFields) => {
    // an organizer's colour is its number alone: no name, no "Custom" label
    const name = f.brand === ORGANIZER ? "" : f.name || t("customDefault");
    if (form.mode === "edit") {
      updateCustomColour(ed, form.id, { brand: f.brand, code: f.code, name, hex: f.hex, series: savedSeries(kind, f) });
    } else {
      const id = addCustomColour(ed, { kind, brand: f.brand, code: f.code, name, hex: f.hex, series: savedSeries(kind, f) });
      onPick(id);
    }
    showBrand(f.brand);
    setForm({ mode: "closed" });
  };
  const editing = form.mode === "edit" ? doc.customs[form.id] : null;
  // a copy (of one's own or a catalogue colour): the same brand, name and colour, a code of its own to type (the
  // organizer's next number)
  const source = form.mode === "copy" ? form.from : null;
  // a new one goes into the series being looked at; a copy keeps its colour's (DMC's line, Mill Hill's series)
  const initial = editing ? { brand: editing.brand, code: editing.code, name: editing.name, hex: editing.hex, series: formSeries(editing.series) }
    : source ? { brand: source.brand, code: source.brand === ORGANIZER ? nextOrganizerCode(doc, kind) : "", name: source.name, hex: source.hex, series: source.brand === ORGANIZER ? "" : formSeries(source.series) }
    : { brand, code: inOrganizer ? nextOrganizerCode(doc, kind) : "", name: "", hex: "#7A9CC6", series: series ?? "" };

  const inKey = kind === "thread" ? usedThreadBrands(doc) : usedBeadBrands(doc);

  return {
    kind, selected, single, brand, inOrganizer, otherBrands, items, list, query, setQuery, series,
    /** The design's brands; one the key uses, or the last, can't leave. */
    brands: brands.map((b) => ({ brand: b, count: counts.find(([x]) => x === b)?.[1] ?? 0, series: seriesBy.get(b) ?? [], inKey: inKey.has(b), removable: kind === "thread" ? canRemoveBrand(doc, b) : canRemoveBeadBrand(doc, b) })),
    /** The brand has a catalogue built in. */
    builtIn: !!catalogues[brand]?.length,
    showBrand, addBrand, removeBrand, pick,
    /** Enter in the search: the exact number, else the first shown. False: nothing to pick. */
    pickTop: () => {
      const top = topPick(items, query);
      if (!top) return false;
      pick(top.id);
      setQuery("");
      return true;
    },
    addOwn: () => setForm({ mode: "add" }),
    editOwn: (id: string) => {
      take(id);
      setForm({ mode: "edit", id });
    },
    copy: (e: ColorEntry) => setForm({ mode: "copy", id: e.id, from: { brand: e.brand, name: e.name, hex: e.hex, series: seriesOf(e) ?? undefined } }),
    /** The form for one of your own was asked for: it takes the key form's place (an empty organizer's doesn't). */
    full: form.mode !== "closed",
    /** The form for one of your own. */
    form: {
      mode: shown.mode,
      key: shown.mode === "edit" || shown.mode === "copy" ? `${shown.mode}:${shown.id}` : "add",
      brands: formBrands,
      fixedBrand: single || inOrganizer,
      seriesOf: (b: string) => seriesChoices(kind, b, [...Object.values(doc.customs), ...(inventory ?? [])]),
      check: codeTaken,
      initial, save, close: closeForm,
    },
  };
}

export type KeyColourPickerVM = ReturnType<typeof useKeyColourPicker>;
