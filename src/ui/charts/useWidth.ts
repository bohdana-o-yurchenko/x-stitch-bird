import { useCallback, useRef, useState } from "react";

/** A chart's width: measured before the first paint, then kept up to date as its box changes. */
export function useWidth() {
  const [w, setW] = useState(640);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!el) return;
    const set = (width: number) => setW(Math.max(260, Math.round(width)));
    set(el.getBoundingClientRect().width);
    observer.current = new ResizeObserver(([e]) => e && set(e.contentRect.width));
    observer.current.observe(el);
  }, []);
  return { ref, w };
}
