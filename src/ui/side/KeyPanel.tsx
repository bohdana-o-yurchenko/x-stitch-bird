"use client";

import { KeyPanelView } from "./KeyPanelView";
import { useKeyPanel } from "./useKeyPanel";

export function KeyPanel() {
  const vm = useKeyPanel();
  return <KeyPanelView {...vm} />;
}
