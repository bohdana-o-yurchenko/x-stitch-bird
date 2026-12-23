"use client";

import { UnderlayEditToggleView, ViewSwitchView, ZoomControlsView } from "./StageControlsView";
import { GroupsToggle } from "./GroupsToggle";
import { useUnderlayEditToggle, useViewSwitch, useZoomControls } from "./useZoomControls";

function ViewSwitch() {
  const vm = useViewSwitch();
  return <ViewSwitchView {...vm} />;
}

function UnderlayEditToggle() {
  const { has, ...vm } = useUnderlayEditToggle();
  return has ? <UnderlayEditToggleView {...vm} /> : null;
}

export function ZoomControls() {
  const vm = useZoomControls();
  return <ZoomControlsView {...vm} viewSwitch={<ViewSwitch />} editToggle={<UnderlayEditToggle />} groups={<GroupsToggle />} />;
}
