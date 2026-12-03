"use client";

import { useLayoutEffect } from "react";
import { restoreAccountMark } from "./accountHint";
import { restoreModeMarks } from "./mode";

/**
 * Keeps the account's and the mode's marks on <html>, as ThemeSync keeps the theme: a re-rendered root layout (another
 * language) drops them, and the 404 page, drawn in the browser, never ran the scripts that set them.
 */
export function MarksSync() {
  useLayoutEffect(() => {
    restoreAccountMark();
    restoreModeMarks();
  });
  return null;
}
