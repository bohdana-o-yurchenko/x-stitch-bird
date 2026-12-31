"use client";

import type { ComponentProps } from "react";
import type { Problem } from "@/core/sync/store";
import { DeviceRow } from "../common/DeviceRow";
import { OtherDevicesView, SyncPanelView } from "../common/SyncPanelView";
import { Tag } from "../kit";

export type Props = ComponentProps<typeof SyncPanelView>;
export const go = () => {}, NOW = Date.UTC(2026, 11, 26, 12), DAY = 86_400_000;
export const STATUS: Props["status"] = { state: "synced", pending: 0, pendingByKind: {}, problems: 0, lastSynced: Date.UTC(2026, 11, 26, 11, 20), stopped: null, firstPull: false, firstPullFailed: false, loading: null };
export const DOWN: Props["down"] = { phase: "idle", done: 0, total: 0, failed: 0, fetched: 0 };
export const PANEL: Props["panel"] = { problems: [], update: false, updating: false, reload: go, kinds: [], stuck: false, wake: go, line: () => ({ text: "" }), answer: go, keep: go, retry: go, discardNow: go, report: go, choosePictures: go, resumeDownload: go };
export const device = <><DeviceRow heading name="Цей пристрій" note="Mac, Chrome" end={<Tag tone="success">Встановлено</Tag>} /><p style={{ color: "var(--muted)", font: "var(--type-note)" }}>Збережено тут — відкривається без інтернету. Версія 3.0.3</p></>;
export const others = <OtherDevicesView now={NOW} devices={[{ id: "a", label: "Android · Chrome", at: NOW - DAY, pending: 0 }, { id: "b", label: "iPad · Safari", at: NOW - 3 * DAY, pending: 2 }]} />;

export const problem = (key: number, kind?: "overridden" | "deletedElsewhere" | "deletedChanged") => ({ key, at: NOW, error: "invalid", entry: { kind: "stash", id: `x${key}`, args: [] }, notice: kind && { kind } }) as unknown as Problem;
export const LINES: Record<number, ReturnType<Props["panel"]["line"]>> = {
  1: { text: "", now: "«Лелеки над озером» змінено на двох пристроях. Зараз — версія з цього.", keep: "Лишити з цього, 14:20", action: "Узяти з Android, 13:52" },
  2: { text: "DMC 321 прибрано на Android, Chrome — вашу зміну не застосовано", action: "Повернути" },
  3: { text: "Прибрано тут, але «Маки» змінювали на iPad, Safari", action: "Не прибирати" },
  4: { text: "Проєкт «Волове очко»: не збережено — щось пішло не так" },
};
