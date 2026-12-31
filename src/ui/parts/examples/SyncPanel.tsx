"use client";

import { SyncPanelView } from "../../common/SyncPanelView";
import { SampleBoard } from "../StateBoard";
import { type Props, go, STATUS, DOWN, PANEL, device, others, problem, LINES } from "../syncSamples";

const panel = ({ status, down, panel: p, ...rest }: { status?: Partial<Props["status"]>; down?: Partial<Props["down"]>; panel?: Partial<Props["panel"]> } & Partial<Pick<Props, "device" | "otherDevices">>) =>
  <SyncPanelView status={{ ...STATUS, ...status }} down={{ ...DOWN, ...down }} panel={{ ...PANEL, ...p }} device={device} otherDevices={null} onAsk={go} {...rest} />;

export function SyncPanelExample() {
  return (
    <SampleBoard items={[
      { name: "All is well", width: 432, draw: panel({ otherDevices: others }) },
      { name: "Syncing", width: 432, draw: panel({ status: { state: "syncing" } }) },
      { name: "Offline, changes wait", width: 432, draw: panel({ status: { state: "offline", pending: 3 }, panel: { kinds: [["project", 1], ["progress", 2]] } }) },
      { name: "First time on this device", width: 432, draw: panel({ status: { state: "syncing", lastSynced: null, loading: { done: 1040, total: 2480 } } }) },
      { name: "A new version", width: 432, draw: panel({ panel: { update: true } }) },
      { name: "No room on the device", width: 432, draw: panel({ down: { phase: "done", noRoom: 24 } }) },
      { name: "Everything is being fetched", width: 432, draw: panel({ down: { phase: "running", done: 140, total: 380 } }) },
      { name: "Photos for offline", width: 432, draw: panel({ down: { asking: 340_000_000 } }) },
      { name: "Problems, each with its answer", width: 432, draw: panel({ status: { state: "attention", problems: 4 }, panel: { stuck: true, line: (x) => LINES[x.key!]!, problems: [problem(1, "overridden"), problem(2, "deletedElsewhere"), problem(3, "deletedChanged"), problem(4)] } }) },
    ]} />
  );
}
