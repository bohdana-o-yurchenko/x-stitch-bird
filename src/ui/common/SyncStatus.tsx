"use client";

import { DbNoticeView, DiscardDialogView, OtherDevicesView, ResetDialogView, SaveBarView, SyncBadgeView, SyncPanelView } from "./SyncStatusView";
import { useDbState, useOtherDevices, useSyncPanel, useSyncStatus } from "./useSync";

export { useSyncState } from "./useSync";

/*
 * The sync status (B68 §13.2): always in the bar, its slot there from the first paint. The logic is in `useSync.ts`, the
 * looks in `SyncStatusView.tsx`; this connects them. Toasts tell the moments (§13.2).
 */

function DbNotice() {
  return <DbNoticeView db={useDbState()} />;
}

/** `compact`: in the editor's status bar (its header has no room): a smaller button, the same states. */
export function SyncStatus({ compact }: { compact?: boolean } = {}) {
  const b = useSyncStatus(compact);
  const { user, engine, status, anchor, open, setOpen, asking, setAsking, slow, down, copy } = b;
  if (b.guest || !status) {
    return <SyncBadgeView compact={compact} guest state="guest" icon="device" word={null} label={b.label ?? ""} slow={false} open={false} anchor={anchor} disabled={!user}
      notice={<DbNotice />} saveBar={<SaveBarView copy={copy} down={null} />} panel={null} dialogs={null} onToggle={() => {}} onClosePanel={() => {}} />;
  }
  return <SyncBadgeView compact={compact} guest={false} state={b.state} icon={b.icon} word={b.word} label={b.label} slow={slow} open={open} anchor={anchor} disabled={false}
    notice={<DbNotice />} saveBar={<SaveBarView copy={copy} down={down} loading={status.loading} />}
    panel={<SyncPanelSection engine={engine!} status={status} down={down} onAsk={(a) => {
      setOpen(false);
      setAsking(a);
    }} />}
    dialogs={<>
      {asking === "reset" && <ResetDialogView pending={status.pending} onClose={() => setAsking(null)} onConfirm={b.reset} />}
      {typeof asking === "number" && <DiscardDialogView onClose={() => setAsking(null)} onConfirm={() => b.discard(asking)} />}
    </>}
    onToggle={() => setOpen((o) => !o)} onClosePanel={() => setOpen(false)} />;
}

function SyncPanelSection({ engine, status, down, onAsk }: { engine: NonNullable<ReturnType<typeof useSyncStatus>["engine"]>; status: NonNullable<ReturnType<typeof useSyncStatus>["status"]>; down: ReturnType<typeof useSyncStatus>["down"]; onAsk: (what: "reset" | number) => void }) {
  const panel = useSyncPanel(engine, status);
  return <SyncPanelView status={status} down={down} panel={panel} onAsk={onAsk} otherDevices={<OtherDevicesSection engine={engine} />} />;
}

function OtherDevicesSection({ engine }: { engine: NonNullable<ReturnType<typeof useSyncStatus>["engine"]> }) {
  const o = useOtherDevices(engine);
  return <OtherDevicesView devices={o.devices} now={o.now} />;
}
