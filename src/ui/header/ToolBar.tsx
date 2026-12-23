"use client";

import { ToolBarView } from "./ToolBarView";
import { useToolBar } from "./useToolBar";

/** The main drawing toolbar, in the header (SPEC §4.1): history, modes, brush tools + size, shapes, partials, look, select. */
export function ToolBar() {
  const vm = useToolBar();
  return <ToolBarView {...vm} />;
}
