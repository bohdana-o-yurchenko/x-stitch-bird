"use client";

import type { ReactNode } from "react";
import { EditorContext } from "../hooks/editor";
import { useExampleEditor } from "./useExampleEditor";

/** For a part of the editor: an editor round it (`useExampleEditor`). */
export function InEditor({ children }: { children: ReactNode }) {
  const ed = useExampleEditor();
  return ed && <EditorContext.Provider value={ed}>{children}</EditorContext.Provider>;
}
