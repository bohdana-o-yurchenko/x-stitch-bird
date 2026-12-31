"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { entryCount, partialCount } from "@/core/calculator/usage";
import { isPointBead } from "@/core/entryKinds/registry";
import { keyView, LONG_KEY, UNIT, type KeySort } from "@/core/pattern/keyView";
import type { KeyIndex } from "@/core/pattern/types";
import { readStored, writeStored } from "@/core/storedJson";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { showToast } from "../common/PageToast";
import { useEntryLabel, useKeyRowLabels } from "../i18n/labels";
import { useListScroll } from "./useListScroll";
import { useUsage } from "./useUsage";

const VIEW_KEY = "keyView";
const SORTS: readonly KeySort[] = ["added", "number", "used"];

const savedView = (): { sort: KeySort; grouped: boolean } =>
  readStored(VIEW_KEY, (stored) => {
    const v = (stored ?? {}) as { sort?: KeySort; grouped?: boolean };
    return { sort: SORTS.includes(v.sort as KeySort) ? v.sort! : "added", grouped: v.grouped !== false };
  });

/** The key: its entries as shown (searched, sorted, grouped), with what there is of each, and what can be done to them. */
export function useKeyPanel() {
  const run = useCommand();
  const ed = useEditor();
  const t = useTranslations("dialogs");
  const key = useEditorState((st) => st.doc.key);
  useEditorState((st) => st.keyRevision);
  const palette = useEditorState((st) => st.palette);
  // Autofill doesn't draw with the chosen entry: it's shown as chosen but not in use
  const autofill = useEditorState((st) => st.tool === "autofill");
  const active = useEditorState((st) => st.activeEntry);
  const highlight = useEditorState((st) => st.highlight);
  const doc = useEditorState((st) => st.doc);
  const [design, setDesign] = useState({ doc, n: 0 });
  if (design.doc !== doc) setDesign({ doc, n: design.n + 1 });
  const label = useEntryLabel(), rowLabel = useKeyRowLabels();
  const { usage } = useUsage();
  const [query, setQuery] = useState("");
  const [view, setView] = useState(savedView);
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const all = key.flatMap((e, i) => (e && i ? [i] : []));
  const listRef = useListScroll(all.length, active);
  const long = all.length >= LONG_KEY;
  const used = (k: number) => entryCount(usage.perEntry.get(k)) + partialCount(usage.perEntry.get(k));
  // a short key stays a plain list, as added
  const groups = keyView(ed.doc, used, long ? { query, ...view } : { query: "", sort: "added", grouped: false });
  const change = (patch: Partial<typeof view>) => {
    const next = { ...view, ...patch };
    setView(next);
    writeStored(VIEW_KEY, next);
  };
  const toggle = (kind: string) => setClosed((c) => new Set(c.has(kind) ? [...c].filter((k) => k !== kind) : [...c, kind]));
  const row = (i: KeyIndex, grouped: boolean) => {
    const e = key[i]!, u = usage.perEntry.get(i);
    return {
      i, slot: palette[i], ...rowLabel(i, grouped),
      n: entryCount(u), parts: partialCount(u), unit: isPointBead(e) ? "bead" as const : UNIT[e.t],
      /** Its place in the key: the first nine have a shortcut. */
      nth: all.indexOf(i),
      on: i === active, idle: i === active && autofill,
    };
  };
  return {
    listRef, count: all.length,
    /** Which entries there are, and what is looked at: only one more or one less moves the rows, never the order as one stitches. */
    entries: all.join(), shownAs: `${design.n} ${query} ${view.sort} ${view.grouped} ${long}`,
    long, query, setQuery, view, sorts: SORTS, change, highlight,
    groups: groups.map((g) => ({ kind: g.kind, open: g.kind === null || !closed.has(g.kind), entries: g.entries.map((i) => row(i, g.kind !== null)) })),
    toggle,
    select: (i: KeyIndex) => run("key.select", i),
    edit: (i: KeyIndex) => run("key.edit", i),
    duplicate: (i: KeyIndex) => run("key.duplicate", i),
    requestDelete: async (i: KeyIndex) => {
      const doc = ed.doc, entry = doc.key[i];
      if (!entry) return;
      const name = label(i).title;
      ed.usage.count("key.requestDelete", i, "click");
      await ed.commands.run("key.requestDelete", i);
      // gone without a question (it wasn't on the chart): the message brings it back — to this design only
      if (!ed.doc.key[i]) showToast(t("entryRemoved", { name }), async () => void (ed.doc === doc && (await ed.commands.run("key.restore", { i, entry }))));
    },
    add: () => run("key.add"),
    toggleHighlight: () => run("view.toggleHighlight"),
  };
}

export type KeyPanelVM = ReturnType<typeof useKeyPanel>;
