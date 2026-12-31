"use client";

import { useTranslations } from "next-intl";
import type { SnapshotSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { TimeSpent } from "../common/TimeSpent";
import { useFormat } from "../common/useFormat";
import { Button, Placeholder, Preview, Waiting } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { VersionsPanelVM } from "./useVersionsPanel";

const yesterday = () => new Date().setDate(new Date().getDate() - 1);

/** The list, newest first, cut where the day changes. */
function byDay(list: SnapshotSummary[]): SnapshotSummary[][] {
  const days: SnapshotSummary[][] = [];
  for (const sn of list) {
    const last = days.at(-1);
    if (last && new Date(last[0]!.time).toDateString() === new Date(sn.time).toDateString()) last.push(sn);
    else days.push([sn]);
  }
  return days;
}

export function VersionsPanelView({ snaps, failed, retry, restore }: VersionsPanelVM) {
  const f = useFormat();
  const t = useTranslations();
  const day = (time: number) => (f.isToday(time) ? t("snapshots.today") : f.isToday(time, yesterday()) ? t("snapshots.yesterday") : f.date(time, "day"));
  return (
    <Section id="versions" testId="versions-panel">
      <Group>
        <TimeSpent />
        <p className={s.note}>{t("dialogs.versionsHint")}</p>
      </Group>
      <Async data={snaps} failed={failed} onRetry={retry} errorTitle={t("dialogs.historyFailed")} waiting={<Waiting size="sm" height={168} />}
        isEmpty={(l) => !l.length} empty={<Placeholder size="sm" title={t("dialogs.noHistory")} />}>
        {(snaps) => byDay(snaps).map((list) => (
          <Group key={list[0]!.time} title={day(list[0]!.time)}>
            {list.map((sn) => (
              <div key={sn.time} className={s.version}>
                <Preview className={s.versionThumb} src={sn.thumb} pixelated />
                <span className={s.reason}>{t(`snapshots.reason.${sn.reason}`)}</span>
                <span className={s.meta}>{t("snapshots.meta", { time: f.date(sn.time, "time"), w: sn.w, h: sn.h })}</span>
                <Button size="sm" className={s.restore} onClick={() => restore(sn.time)}>{t("dialogs.restore")}</Button>
              </div>
            ))}
          </Group>
        ))}
      </Async>
    </Section>
  );
}
