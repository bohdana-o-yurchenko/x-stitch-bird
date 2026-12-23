"use client";

import { BlendFinderView } from "./BlendFinderView";
import { useBlendFinder, type BlendFinderProps } from "./useBlendFinder";

/** Suggests two DMC threads whose blend matches a colour (SPEC §8); folded away until wanted. */
export function BlendFinder(props: BlendFinderProps) {
  return <BlendFinderView {...useBlendFinder(props)} />;
}
