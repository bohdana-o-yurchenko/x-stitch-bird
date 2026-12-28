"use client";

import { useState, useSyncExternalStore } from "react";
import { createEditor } from "@/editor/createEditor";

const never = () => () => {};

/** An editor of its own for the parts that need one round them on /dev/parts; never started. Null until in the browser. */
export function useExampleEditor() {
  const here = useSyncExternalStore(never, () => true, () => false);
  const [ed] = useState(() => (typeof window === "undefined" ? null : createEditor(false)));
  return here ? ed : null;
}
