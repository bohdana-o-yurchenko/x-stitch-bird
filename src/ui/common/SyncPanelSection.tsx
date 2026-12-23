"use client";

import type { BackfillState } from "@/editor/sync/backfill";
import type { SyncEngine, SyncStatus as Status } from "@/editor/sync/engine";
import { DeviceSection } from "./DeviceSection";
import { OtherDevicesView, SyncPanelView } from "./SyncPanelView";
import { useOtherDevices, useSyncPanel } from "./useSync";

/** The sync panel's content, the account's engine open: what `useSyncPanel` knows, this device and the others. */
export function SyncPanelSection({ engine, status, down, onAsk }: { engine: SyncEngine; status: Status; down: BackfillState; onAsk: (what: "reset" | number) => void }) {
  const panel = useSyncPanel(engine, status);
  return <SyncPanelView status={status} down={down} panel={panel} onAsk={onAsk} device={(footer) => <DeviceSection footer={footer} />} otherDevices={<OtherDevicesSection engine={engine} />} />;
}

function OtherDevicesSection({ engine }: { engine: SyncEngine }) {
  const o = useOtherDevices(engine);
  return <OtherDevicesView devices={o.devices} now={o.now} />;
}
