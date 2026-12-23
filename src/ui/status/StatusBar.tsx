"use client";

import { AmbiguousStatusView, CurrentEntryView, SaveStatusView, StatusBarView } from "./StatusBarView";
import { useAmbiguousStatus, useCurrentEntry, useSaveStatus, useStatusBar } from "./useStatusBar";

function AmbiguousStatus() {
  const vm = useAmbiguousStatus();
  return vm.count ? <AmbiguousStatusView {...vm} /> : null;
}

function CurrentEntry() {
  const vm = useCurrentEntry();
  return <CurrentEntryView {...vm} />;
}

function SaveStatus() {
  const text = useSaveStatus();
  return text && <SaveStatusView text={text} />;
}

export function StatusBar() {
  const vm = useStatusBar();
  return <StatusBarView {...vm} current={<CurrentEntry />} ambiguous={<AmbiguousStatus />} saved={<SaveStatus />} />;
}
