"use client";

import { useEffect, useRef } from "react";
import { isTyping, pastedImage } from "@/platform/files";

/**
 * A picture pasted (Ctrl / ⌘ + V) where a page asks for one (B54): `onImage` gets it. Only while `on` — while the
 * place for a picture is shown. A page's (`inDialog` false) not while a dialog is open over it: that one is asked.
 */
export function usePastedImage(onImage: (file: File) => void, { on = true, inDialog = false }: { on?: boolean; inDialog?: boolean } = {}) {
  const latest = useRef(onImage);
  useEffect(() => {
    latest.current = onImage;
  });
  useEffect(() => {
    if (!on) return;
    const paste = (e: ClipboardEvent) => {
      if (!inDialog && document.querySelector('[aria-modal="true"]')) return;
      const file = pastedImage(e.clipboardData, isTyping(e.target));
      if (!file) return;
      e.preventDefault();
      latest.current(file);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [on, inDialog]);
}
