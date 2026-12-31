"use client";

import { useLayoutEffect } from "react";
import { applyLook, savedLook } from "./appTheme";

/**
 * Keeps the saved look on <html>. Switching the language re-renders the root layout, and React then resets the
 * attributes of <html> it doesn't know about (dropping `data-theme`); this puts it back before the browser paints.
 */
export function ThemeSync() {
  useLayoutEffect(() => applyLook(savedLook()));
  return null;
}
