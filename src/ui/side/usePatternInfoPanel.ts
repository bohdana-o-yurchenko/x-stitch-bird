"use client";

import { useState } from "react";
import type { PatternMeta } from "@/core/pattern/types";
import { useCommand, useEditorState } from "../hooks/editor";

/** Which pattern's info is shown, and saving it. */
export function usePatternInfoPanel() {
  const run = useCommand();
  const id = useEditorState((st) => st.doc.id);
  return { id, save: (m: PatternMeta) => run("pattern.setInfo", m) };
}

/** The form's draft of the pattern's info: saved when a field is left, if something in it changed. */
export function useInfoFields(save: (m: PatternMeta) => void) {
  const meta = useEditorState((st) => st.doc.meta);
  const [m, set] = useState<PatternMeta>({ ...meta });
  const commit = (next: PatternMeta) => JSON.stringify(next) !== JSON.stringify(meta) && save(next);
  return { meta, m, set, commit };
}

export type InfoFieldsVM = ReturnType<typeof useInfoFields>;
