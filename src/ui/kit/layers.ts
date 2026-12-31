"use client";

import { useEffect, useRef } from "react";

/*
 * What is open over the page, the last on top: dialogs, sheets, pop-ups, menus, lists. One listener for all, so Escape
 * closes only the top one — the ones under it don't see that press, also when the top one is gone at once.
 */

interface Layer {
  escape: () => void;
}
const layers: Layer[] = [];

function onKey(e: KeyboardEvent) {
  if (e.key === "Escape") layers[layers.length - 1]?.escape();
}

/** Puts a layer on top; returns what takes it off. */
export function pushLayer(escape: () => void): () => void {
  if (!layers.length) window.addEventListener("keydown", onKey);
  const layer = { escape };
  layers.push(layer);
  return () => {
    const at = layers.indexOf(layer);
    if (at < 0) return;
    layers.splice(at, 1);
    if (!layers.length) window.removeEventListener("keydown", onKey);
  };
}

/** While `open`, Escape is this thing's (and nobody's under it). `escape` is read as it is when the key is pressed. */
export function useLayer(open: boolean, escape: () => void) {
  const latest = useRef(escape);
  useEffect(() => {
    latest.current = escape;
  });
  useEffect(() => {
    if (!open) return;
    return pushLayer(() => latest.current());
  }, [open]);
}
