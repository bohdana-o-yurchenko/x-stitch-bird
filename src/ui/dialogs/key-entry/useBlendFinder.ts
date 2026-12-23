"use client";

import { useState } from "react";
import type { KeyDraft } from "@/core/pattern/keyEntryDraft";
import { runFindBlends, type BlendSuggestionView } from "@/editor/heavy";

export interface BlendFinderProps {
  onPick: (slots: KeyDraft["slots"]) => void;
}

/** The colour to match and the blends found for it. */
export function useBlendFinder({ onPick }: BlendFinderProps) {
  const [target, setTarget] = useState("#8E6FA8");
  const [found, setFound] = useState<BlendSuggestionView[] | null>(null);
  const [busy, setBusy] = useState(false);
  const find = async () => {
    setBusy(true);
    setFound(await runFindBlends(target));
    setBusy(false);
  };
  return { target, setTarget, found, busy, find, onPick };
}

export type BlendFinderVM = ReturnType<typeof useBlendFinder>;
