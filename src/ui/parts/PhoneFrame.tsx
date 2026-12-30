"use client";

import { useEffect, useRef, useState } from "react";
import s from "./parts.module.css";
import { viewAddress, type PartsView } from "./view";

/** What the page tells its frame to show, and the frame's word that it listens. */
type Said = { parts: Pick<PartsView, "part" | "look"> } | { parts: "ready" };

/** The page in a phone's window. It is loaded once: another part or look is told to it, not loaded again. */
export function PhoneFrame({ view }: { view: PartsView }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => viewAddress({ ...view, touch: false, bare: true, play: true }));
  const { part, look } = view;
  useEffect(() => {
    const tell = () => frame.current?.contentWindow?.postMessage({ parts: { part, look } } satisfies Said, window.location.origin);
    const ready = (e: MessageEvent<Said>) => {
      if (e.source === frame.current?.contentWindow && e.data?.parts === "ready") tell();
    };
    tell();
    window.addEventListener("message", ready);
    return () => window.removeEventListener("message", ready);
  }, [part, look]);
  return <iframe ref={frame} className={s.phone} title="Touch" src={src} data-testid="parts-touch" />;
}

/** The frame's side: it shows what the page round it says. */
export function useFramedView(bare: boolean, show: (next: (now: PartsView) => PartsView) => void) {
  useEffect(() => {
    if (!bare || window.parent === window) return;
    const said = (e: MessageEvent<Said>) => {
      const next = e.source === window.parent && e.origin === window.location.origin ? e.data?.parts : null;
      if (!next || next === "ready") return;
      show((now) => {
        if (now.part !== next.part) window.scrollTo({ top: 0, behavior: "instant" });
        return { ...now, ...next };
      });
    };
    window.addEventListener("message", said);
    window.parent.postMessage({ parts: "ready" } satisfies Said, window.location.origin);
    return () => window.removeEventListener("message", said);
  }, [bare, show]);
}
