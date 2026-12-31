"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { isStarted, type Category } from "@/core/projects/projects";
import { today } from "@/core/projects/progress";
import { NAME } from "@/core/text/limits";
import { SourcePick } from "../common/SourcePick";
import { StatusSelect } from "../common/StatusSelect";
import { BrandField } from "../common/BrandField";
import { CountSelect } from "../common/base";
import { DateField } from "../common/DateField";
import { ui } from "../common/widgets";
import { Button, Card, Choice, Field, formatDate, formatNumber, Icon, Notice, NumberField, TextField, type IconName } from "../kit";
import { ColourRows } from "./ColourRows";
import type { NewProjectVM } from "./useNewProject";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./newProject.module.css";

const ICONS: Record<Category, IconName> = { fabric: "cloth", floss: "spool", beads: "bead" };

type Props = NewProjectVM & {
  makers: readonly string[];
  /** The project's picture, and the real fabric's picker while it's open. */
  picture: ReactNode;
  fabricPicker: ReactNode;
};

/**
 * The picture and its status on the left (finished too — §15.75's "finished before"), started: its dates; on the right
 * what it is, its materials — a line each, *kit | stash* — and another app's progress.
 */
export function NewProjectAboutView({ makers, picture, fabricPicker, picked, attached, imported, setImported, addProgress, name, setName, maker, setMaker, needs, setPicking, notice, sources, setSource, own, status, setStatus, from, setFrom, to, setTo, stitches, setStitches, manual, pickCount, setSize, setThreads, setBeads }: Props) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const dateOf = (d: string) => formatDate(d, "dayLong", locale);
  const appName = imported?.app === "xrestyky" ? "Хрестики" : "Pattern Keeper";
  /** A category's line: its name, kit | stash and what that means; from the stash without a design, what's typed under it. */
  const line = (c: Category, body?: ReactNode) => (
    <div key={c} className={s.npLine} data-testid={`new-card-${c}`}>
      {/* an empty note keeps the line's look */}
      <Choice group first={c === "fabric"} icon={ICONS[c]} label={t(`cat_${c}`)} note={body ? <></> : t(sources[c] === "kit" ? "kitCardHint" : c === "fabric" ? "fabricStashHint" : "stashCardHint")}>
        <SourcePick testId={`new-source-${c}`} what={t(`cat_${c}`)} value={sources[c]} onChange={(v) => setSource(c, v)} />
      </Choice>
      {body}
    </div>
  );
  const typed = (c: Category) => sources[c] === "stash" && manual;

  return (
    <div className={s.np}>
      <aside className={s.npSide}>
        {picture}
        <Field group label={t("status")}>
          <StatusSelect say value={status} onChange={setStatus} testId="new-status" itemTestId="new" />
        </Field>
        {/* started, without a progress file to say when: the dates */}
        {isStarted(status) && !imported && (
          <div className={s.npDates}>
            <Field label={t("startedField")}><DateField value={from} max={(status === "done" ? to : "") || today()} onChange={setFrom} testId="new-started" /></Field>
            {status === "done" && <Field label={t("finishedField")}><DateField value={to} min={from || undefined} max={today()} onChange={setTo} testId="new-finished" /></Field>}
          </div>
        )}
      </aside>

      <div className={s.npMain}>
        <Field label={t("name")} hint={attached && <span data-testid="new-attached">{attached.file.name} · {t("crossesN", { n: formatNumber(attached.read.needs.stitches ?? 0, locale) })}</span>}>
          <TextField autoFocus={manual} maxLength={NAME} placeholder={picked?.name ?? attached?.read.name ?? ""} value={name} onChange={setName} testId="new-project-name" />
        </Field>
        <div className={shared.npPair}>
          <Field label={t("maker")}>
            <BrandField what="maker" brands={makers} placeholder={t(manual ? "makerExampleShort" : "makerExample")} value={maker} onChange={setMaker} testId="new-project-maker" />
          </Field>
          {manual && (
            <Field label={t("stitchesLabel")}>
              <TextField inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={setStitches} testId="new-project-stitches" />
            </Field>
          )}
        </div>
        {notice && <Notice size="sm" alert>{notice}</Notice>}

        <Card block>
          <div>
            {line("fabric", typed("fabric") && (
              <div className={s.npFabric}>
                <CountSelect value={needs.fabric.count} onChange={pickCount} />
                <span className={s.npSize}>
                  <NumberField className={s.extra} min={0} value={needs.fabric.w || ""} testId="new-project-width" label={t("width")} placeholder={t("width")} onChange={(v) => setSize("w", v)} />
                  <span>×</span>
                  <NumberField className={s.extra} min={0} value={needs.fabric.h || ""} testId="new-project-height" label={t("height")} placeholder={t("height")} onChange={(v) => setSize("h", v)} />
                  <span className={ui.hint}>{t("cm")}</span>
                </span>
                <span className={s.npReal}>
                  <Button testId="new-project-fabric" onClick={() => setPicking(true)}>{t("realFabric")}</Button>
                  {needs.fabric.name ? <span className={s.fabricName}>{needs.fabric.name}</span> : null}
                </span>
              </div>
            ))}
            {line("floss", typed("floss") && <ColourRows named kind="floss" items={needs.threads} own={own} onChange={setThreads} />)}
            {line("beads", typed("beads") && <ColourRows named kind="beads" items={needs.beads} own={own} onChange={setBeads} />)}
          </div>
        </Card>
        <p className={ui.hint} data-testid="new-later">{t("materialsLater")}</p>
        {/* another app's progress: rarely, so under the rest */}
        <div className={s.npProgress} data-testid="new-progress">
          {imported ? (
            <>
              <Icon name="check" />
              <span className={s.npImported}>
                <span data-testid="progress-added">{appName}</span>
                <small>{t("importedDone", { n: formatNumber(imported.stitched, locale), days: imported.days.length })}{imported.days.length ? `, ${t("importedSpan", { from: dateOf(imported.days[0]!.day), to: dateOf(imported.days[imported.days.length - 1]!.day) })}` : ""}</small>
              </span>
              <Button icon="trash" testId="new-remove-progress" onClick={() => setImported(null)}>{t("removeIt")}</Button>
            </>
          ) : (
            <Button icon="clock" className={s.npProgressBtn} title={t("progressHint")} onClick={() => void addProgress()} testId="new-add-progress">{t("addProgressLink")}</Button>
          )}
        </div>
      </div>
      {fabricPicker}
    </div>
  );
}
