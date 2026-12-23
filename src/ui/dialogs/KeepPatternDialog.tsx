"use client";

import { KeepPatternView } from "./KeepPatternView";
import { useKeepPattern, type KeepPatternProps } from "./useKeepPattern";

/**
 * Signed out, before another pattern takes the open one's place (SPEC §15.25): it's only in this browser, so keep
 * it — download its work file, or sign in — or let it go.
 */
export function KeepPatternDialog(props: KeepPatternProps) {
  return <KeepPatternView {...useKeepPattern(props)} />;
}
