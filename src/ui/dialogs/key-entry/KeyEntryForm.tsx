"use client";

import { KeyEntryView } from "./KeyEntryView";
import { useKeyEntryForm, type KeyEntryFormProps } from "./useKeyEntryForm";

/**
 * Add or edit a key entry (SPEC §8), docked in the side panel so the chart and reference windows stay in view.
 * Every colour — a single floss, each floss of a blend, the floss and bead of a combo — is one line with its
 * strands; the one searchable list below fills the highlighted line. The rules live in core/pattern/keyEntryDraft.
 */
export function KeyEntryForm(props: KeyEntryFormProps) {
  return <KeyEntryView {...useKeyEntryForm(props)} />;
}
