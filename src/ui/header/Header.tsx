"use client";

import { Icon } from "../common/Icon";
import { IconButton } from "../kit";
import { HeaderView } from "./HeaderView";
import { useHeader, usePanelToggle } from "./useHeader";

function PanelToggle() {
  const { label, open, toggle } = usePanelToggle();
  return (
    <IconButton kind="tool" label={label} pressed={open} testId="panel-toggle" data-guide="panel-toggle" onClick={toggle}>
      <Icon name="panel" size={18} />
    </IconButton>
  );
}

export function Header() {
  const vm = useHeader();
  return <HeaderView {...vm} panelToggle={<PanelToggle />} />;
}
