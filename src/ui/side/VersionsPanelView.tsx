"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { TimeSpent } from "../common/TimeSpent";
import { useFormat } from "../common/useFormat";
import { ui } from "../common/widgets";
import { Button, Preview, RowsSkeleton } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { VersionsPanelVM } from "./useVersionsPanel";

export function VersionsPanelView({ snaps, restore }: VersionsPanelVM) {
  const f = useFormat();
  const t = useTranslations();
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
            <Button size="sm" onClick={() => restore(sn.time)}>{t("dialogs.restore")}</Button>
          </div>
          ))}
        </Async>
      </div>
    </Section>
  );
}
