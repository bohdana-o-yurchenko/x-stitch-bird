"use client";

import { UnderlayPanelView } from "./UnderlayPanelView";
import { useUnderlayPanel } from "./useUnderlayPanel";

/** The chart underlay (SPEC §15.15), in References: its controls — or, when the pattern has none, the way to add one. */
export function UnderlayPanel({ title }: { title: string }) {
  const vm = useUnderlayPanel();
  return <UnderlayPanelView {...vm} title={title} />;
}
