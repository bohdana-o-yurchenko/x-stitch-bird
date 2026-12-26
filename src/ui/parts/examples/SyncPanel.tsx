"use client";

import type { ComponentProps } from "react";
import type { Problem } from "@/core/sync/store";
import { DeviceRow } from "../../common/DeviceRow";
import { OtherDevicesView, SyncPanelView } from "../../common/SyncPanelView";
import { Tag } from "../../kit";
import { SampleBoard } from "../StateBoard";

type Props = ComponentProps<typeof SyncPanelView>;
const go = () => {}, NOW = Date.UTC(2026, 11, 26, 12), DAY = 86_400_000;
const STATUS: Props["status"] = { state: "synced", pending: 0, pendingByKind: {}, problems: 0, lastSynced: Date.UTC(2026, 11, 26, 11, 20), stopped: null, firstPull: false, firstPullFailed: false, loading: null };
const DOWN: Props["down"] = { phase: "idle", done: 0, total: 0, failed: 0, fetched: 0 };
const PANEL: Props["panel"] = { problems: [], update: false, updating: false, reload: go, kinds: [], stuck: false, wake: go, line: () => ({ text: "" }), answer: go, keep: go, retry: go, discardNow: go, report: go, choosePictures: go, resumeDownload: go };
const device = <><DeviceRow heading name="Цей пристрій" note="Mac, Chrome" end={<Tag tone="success">Встановлено</Tag>} /><p style={{ color: "var(--muted)", font: "var(--type-note)" }}>Збережено тут — відкривається без інтернету. Версія 3.0.3</p></>;
const others = <OtherDevicesView now={NOW} devices={[{ id: "a", label: "Android · Chrome", at: NOW - DAY, pending: 0 }, { id: "b", label: "iPad · Safari", at: NOW - 3 * DAY, pending: 2 }]} />;

const problem = (key: number, kind?: "overridden" | "deletedElsewhere" | "deletedChanged") => ({ key, at: NOW, error: "invalid", entry: { kind: "stash", id: `x${key}`, args: [] }, notice: kind && { kind } }) as unknown as Problem;
const LINES: Record<number, ReturnType<Props["panel"]["line"]>> = {
  1: { text: "", now: "«Лелеки над озером» змінено на двох пристроях. Зараз — версія з цього.", keep: "Лишити з цього, 14:20", action: "Узяти з Android, 13:52" },
  2: { text: "DMC 321 прибрано на Android, Chrome — вашу зміну не застосовано", action: "Повернути" },
  3: { text: "Прибрано тут, але «Маки» змінювали на iPad, Safari", action: "Не прибирати" },
  4: { text: "Проєкт «Волове очко»: не збережено — щось пішло не так" },
};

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
