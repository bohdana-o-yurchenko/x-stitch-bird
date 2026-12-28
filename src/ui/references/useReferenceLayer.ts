"use client";

import { useEffect, useState } from "react";
import { useEditorState } from "../hooks/editor";

/** The reference windows on the screen (not the hidden ones); drawn again when the browser window changes size, to stay on screen. */
export function useReferenceLayer() {
  const refs = useEditorState((st) => st.references);
  const [, setTick] = useState(0);
  useEffect(() => {
    const onResize = () => setTick((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return refs.filter((r) => !r.hidden);
}
