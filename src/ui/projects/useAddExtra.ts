"use client";

import { useState } from "react";
import type { Project } from "@/core/projects/projects";
import { useExtras } from "./useExtras";

/** The add row of a project's "To get": a text and Add (Enter does it). */
export function useAddExtra(p: Project) {
  const ex = useExtras(p);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  return {
    text, setText, busy,
    add: async () => {
      const v = text.trim();
      if (!v || busy) return;
      setBusy(true);
      if (await ex.add(v)) setText("");
      setBusy(false);
    },
  };
}
