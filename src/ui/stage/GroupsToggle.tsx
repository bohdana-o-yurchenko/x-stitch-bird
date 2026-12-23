"use client";

import { GroupsToggleView } from "./StageControlsView";
import { useGroupsToggle } from "./useGroupsToggle";

export function GroupsToggle() {
  const vm = useGroupsToggle();
  return vm.listed.length ? <GroupsToggleView {...vm} /> : null;
}
