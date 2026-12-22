"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { SnapshotSummary } from "@/editor/types";
import { TimeSpent } from "../common/TimeSpent";
import { ui } from "../common/widgets";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { Section } from "./Section";
import s from "./side.module.css";
import { Button, Preview, RowsSkeleton } from "../kit";
import { Async } from "../common/Async";
import { useFormat } from "../common/useFormat";

/** Versions (SPEC §15.7, §15.17, §15.32): the time spent on the pattern, then its automatic copies, newest first, each with Restore. */
export function VersionsPanel() {
  const f = useFormat();
  const t = useTranslations();
  const run = useCommand();
  const ed = useEditor();
  const id = useEditorState((st) => st.doc.id);
  const revision = useEditorState((st) => st.settledRevision);
  const arrived = useEditorState((st) => st.versionsRevision);
  // signed in: the versions from other devices join these (SPEC §15.34)
  useEffect(() => void ed.snapshots.sync(id), [ed, id]);
  const [snaps, setSnaps] = useState<SnapshotSummary[] | null>(null);
  // copies are taken before risky changes: look again once editing pauses, not on every stroke
  useEffect(() => {
    let live = true;
    void ed.snapshots.list().then((list) => live && setSnaps(list));
    return () => {
      live = false;
    };
  }, [ed, id, revision, arrived]);
  return (
    <Section id="versions" title={t("side.versions")} defaultOpen testId="versions-panel">
      <div className={s.section}>
        <TimeSpent />
        <p className={ui.hint} style={{ margin: 0 }}>{t("dialogs.versionsHint")}</p>
        <Async data={snaps} skeleton={<RowsSkeleton rows={3} thumb={44} height={56} />}
          isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{t("dialogs.noHistory")}</p>}>
          {(snaps) => snaps.map((sn) => (
          <div key={sn.time} className={s.version}>
            {sn.thumb && <Preview className={s.versionThumb} src={sn.thumb} pixelated />}
            <span className={ui.hint} style={{ flex: 1 }}>
              {t("snapshots.row", { time: f.date(sn.time, "dateTime"), reason: t(`snapshots.reason.${sn.reason}`), w: sn.w, h: sn.h })}
            </span>
            <Button size="sm" onClick={() => run("snapshot.restore", sn.time)}>{t("dialogs.restore")}</Button>
          </div>
          ))}
        </Async>
      </div>
    </Section>
  );
}
