"use client";

import { SelectionActionsView } from "./StageControlsView";
import { useSelectionActions } from "./useSelectionActions";

export function SelectionActions() {
  const vm = useSelectionActions();
  return <SelectionActionsView {...vm} />;
}
