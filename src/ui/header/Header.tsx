"use client";

import { IconButton } from "../kit";
import { HeaderView } from "./HeaderView";
import { useHeader, usePanelToggle } from "./useHeader";

function PanelToggle() {
  const { label, open, toggle } = usePanelToggle();
  return (
    <IconButton icon="panel" label={label} pressed={open} testId="panel-toggle" data-guide="panel-toggle" onClick={toggle} />
  );
}

export function Header() {
  const vm = useHeader();
  return <HeaderView {...vm} panelToggle={<PanelToggle />} />;
}
