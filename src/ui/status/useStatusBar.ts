"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cellLabel } from "@/core/grid/numbering";
import { isEditingPhoto } from "@/core/underlay/underlay";
import { useSyncState } from "../common/SyncStatus";
import { useCommand, useEditorState, useKeyNames } from "../hooks/editor";
import { useEntryLabel } from "../i18n/labels";

/** The unsure marks: how many, going through them, and clearing them all after a question. */
export function useAmbiguousStatus() {
  const run = useCommand();
  useEditorState((st) => st.docRevision);
  const count = useEditorState((st) => st.doc.layers.ambiguous.size);
  const [confirm, setConfirm] = useState(false);
  return { count, confirm, setConfirm, next: () => run("ambiguous.next"), clearAll: () => run("ambiguous.clearAll") };
}

/** The active key entry, or nothing chosen. */
export function useCurrentEntry() {
  const active = useEditorState((st) => st.activeEntry);
  const slot = useEditorState((st) => st.palette[st.activeEntry]);
  const autofill = useEditorState((st) => st.tool === "autofill");
  // the side panel says the chosen one in full; hidden, the status bar does
  const full = useEditorState((st) => st.panelCollapsed);
  const label = useEntryLabel();
  return { entry: active && slot ? { slot, ...label(active) } : null, autofill, full };
}

/**
 * Where the work is kept, right now: "Saving…", then the account (signed in) or this browser. Offline is the sync
 * status's word (B68 §13.2): the same state, never a second opinion.
 */
export function useSaveStatus() {
  const signedIn = useEditorState((st) => !!st.account);
  const state = useEditorState((st) => st.saveState);
  const sync = useSyncState();
  // signed out, the draft in this browser is written within a second of every change
  const text = !signedIn ? "savedBrowser" : state === "saving" ? "saving" : state === "full" ? "accountFull" : state === "tooBig" ? "tooBig" : state === "offline" || sync === "offline" ? "offline" : "savedAccount";
  // offline: no word — the sync sign in the top bar says so
  return text === "offline" ? null : text;
}

/** The cell under the pointer (where it is, what's in it) and the pattern's size. */
export function useStatusBar() {
  const t = useTranslations("status");
  const tt = useTranslations("tools");
  const keys = useKeyNames();
  const hover = useEditorState((st) => st.hoverCell);
  useEditorState((st) => st.docRevision);
  const p = useEditorState((st) => st.doc);
  const underlayEditing = useEditorState((st) => isEditingPhoto(st.underlay));
  const label = useEntryLabel();
  const inside = hover && hover.x >= 0 && hover.y >= 0 && hover.x < p.w && hover.y < p.h;
  const i = inside ? hover.y * p.w + hover.x : -1;
  const parts: string[] = [];
  const said = (k: number) => `${label(k).title} ${label(k).sub.replaceAll(" · ", ", ")}`;
  if (inside) {
    const k = p.layers.stitches[i] ?? 0, b = p.layers.beads[i] ?? 0;
    if (p.layers.ambiguous.has(i)) parts.push(t("markedAmbiguous"));
    if (k && p.key[k]) parts.push(said(k));
    for (const ps of p.layers.partials.get(i) ?? []) if (p.key[ps.k]) parts.push(`${label(ps.k).title} (${tt(`partialKind.${ps.kind}`)})`);
    if (b && p.key[b]) parts.push(said(b));
  }
  const size = { w: p.w, h: p.h };
  const position = inside ? { col: cellLabel(p.grid, "x", hover.x, size), row: cellLabel(p.grid, "y", hover.y, size) } : null;
  return { position, parts, underlayEditing, keys, w: p.w, h: p.h };
}

export type StatusBarVM = ReturnType<typeof useStatusBar>;
