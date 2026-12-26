"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { isStarted, STATUSES, type Category } from "@/core/projects/projects";
import { today } from "@/core/projects/progress";
import { NAME } from "@/core/text/limits";
import { BrandField } from "../common/BrandField";
import { CountSelect } from "../common/base";
import { DateField } from "../common/DateField";
import { Icon } from "../common/Icon";
import { cx, ui } from "../common/widgets";
import { Button, ButtonGroup, Card, GroupItem, Menu, NumberField, buttonClass, controlClass, fieldClass, formatDate, formatNumber } from "../kit";
import { ColourRows } from "./ColourRows";
import type { NewProjectVM } from "./useNewProject";
import { projectStyles as shared } from "../common/projectStyles";
import s from "./newProject.module.css";

type Props = NewProjectVM & {
  makers: readonly string[];
  /** The project's picture, and the real fabric's picker while it's open. */
  picture: ReactNode;
  fabricPicker: ReactNode;
};

/**
 * As the project's page: the picture and its status on the left (finished too — §15.75's "finished before"), started:
 * its dates, and another app's progress; what it is and its materials, each *kit | stash*, on the right.
 */
export function NewProjectAboutView({ makers, picture, fabricPicker, picked, attached, imported, setImported, addProgress, name, setName, maker, setMaker, needs, setPicking, notice, sources, setSource, own, status, setStatus, from, setFrom, to, setTo, stitches, setStitches, manual, pickCount, setSize, setThreads, setBeads }: Props) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const dateOf = (d: string) => formatDate(d, "dayLong", locale);
  const appName = imported?.app === "xrestyky" ? "Хрестики" : "Pattern Keeper";
  /** A category's card, as on the project's page: its name, kit | stash, what that means (or, typed, its colours). */
  const card = (c: Category, body: ReactNode) => (
    <Card key={c} title={t(`cat_${c}`)} testId={`new-card-${c}`}
      actions={
        <ButtonGroup className={shared.sourceSeg} label={t("sourceOf", { what: t(`cat_${c}`) })}>
          {(["kit", "stash"] as const).map((v) => (
            <GroupItem key={v} on={sources[c] === v} onClick={() => setSource(c, v)} testId={`new-source-${c}-${v}`}>{t(`src_${v}`)}</GroupItem>
          ))}
        </ButtonGroup>
      }>
      {body}
    </Card>
  );
  const hintOf = (c: Category) => <p className={ui.hint}>{t(sources[c] === "kit" ? "kitCardHint" : c === "fabric" ? "fabricStashHint" : "stashCardHint")}</p>;

  return (
    <div className={s.np}>
      <aside className={s.npSide}>
        {picture}
        <div className={shared.statusPick}>
          <Menu className={cx(buttonClass(), shared.statusBtn)} title={t("status")} testId="new-status"
            label={<><span className={shared.statusDot} data-status={status} aria-hidden /><span>{t(`status_${status}`)}</span><span className={shared.statusCaret} aria-hidden>▾</span></>}
            items={STATUSES.map((st) => ({ label: t(`status_${st}`), checked: status === st, testId: `new-${st}`, onClick: () => setStatus(st) }))} />
          <p className={shared.statusHint}>{t(`statusHint_${status}`)}</p>
        </div>
        {/* started, without a progress file to say when: the dates */}
        {isStarted(status) && !imported && (
          <div className={s.npDates}>
            <label className={fieldClass}>{t("startedField")}<DateField value={from} max={(status === "done" ? to : "") || today()} onChange={setFrom} testId="new-started" /></label>
            {status === "done" && <label className={fieldClass}>{t("finishedField")}<DateField value={to} min={from || undefined} max={today()} onChange={setTo} testId="new-finished" /></label>}
          </div>
        )}
        {/* another app's progress: rarely, so quietly */}
        <div className={s.npProgress} data-testid="new-progress">
          {imported ? (
            <>
              <span className={s.chartPicked} data-testid="progress-added">✓ {appName}</span>
              <span className={ui.hint}>{t("importedDone", { n: formatNumber(imported.stitched, locale), days: imported.days.length })}{imported.days.length ? ` · ${t("importedSpan", { from: dateOf(imported.days[0]!.day), to: dateOf(imported.days[imported.days.length - 1]!.day) })}` : ""}</span>
              <Button variant="ghost" size="sm" onClick={() => setImported(null)}>{t("removeIt")}</Button>
            </>
          ) : (
            <Button size="sm" className={s.npProgressBtn} title={t("progressHint")} onClick={() => void addProgress()} testId="new-add-progress">
              <Icon name="history" size={15} />{t("addProgressLink")}
            </Button>
          )}
        </div>
      </aside>

      <div className={s.npMain}>
        <label className={fieldClass}>
          {t("name")}
          <input className={controlClass()} autoFocus={manual} maxLength={NAME} placeholder={picked?.name ?? attached?.read.name ?? ""} value={name} onChange={(e) => setName(e.target.value)} data-testid="new-project-name" />
          {attached && <small className={ui.hint} data-testid="new-attached">{attached.file.name} · {t("crossesN", { n: formatNumber(attached.read.needs.stitches ?? 0, locale) })}</small>}
        </label>
        <div className={shared.npPair}>
          <label className={fieldClass}>
            {t("maker")}
            <BrandField what="maker" size="md" brands={makers} placeholder={t("makerExample")} value={maker} onChange={setMaker} testId="new-project-maker" />
          </label>
          {manual && (
            <label className={fieldClass}>
              {t("stitchesLabel")}
              <input className={controlClass()} inputMode="numeric" placeholder={t("optional")} value={stitches} onChange={(e) => setStitches(e.target.value)} data-testid="new-project-stitches" />
            </label>
          )}
        </div>
        {notice && <p className={ui.warn} role="alert">{notice}</p>}

        <div className={shared.npCards}>
          {card("fabric", sources.fabric === "stash" && manual ? (
            <div className={s.npFabric}>
              <CountSelect value={needs.fabric.count} onChange={pickCount} />
              <span className={s.npSize}>
                <NumberField className={s.extra} min={0} value={needs.fabric.w || ""} label={t("width")} placeholder={t("width")} onChange={(v) => setSize("w", v)} />
                <span>×</span>
                <NumberField className={s.extra} min={0} value={needs.fabric.h || ""} label={t("height")} placeholder={t("height")} onChange={(v) => setSize("h", v)} />
                <span className={ui.hint}>{t("cm")}</span>
              </span>
              {needs.fabric.name ? <span className={s.fabricName}>{needs.fabric.name}</span> : null}
              <Button size="sm" onClick={() => setPicking(true)}>{t("realFabric")}</Button>
            </div>
          ) : hintOf("fabric"))}
          {card("floss", sources.floss === "stash" && manual
            ? <ColourRows kind="floss" items={needs.threads} own={own} onChange={setThreads} />
            : hintOf("floss"))}
          {card("beads", sources.beads === "stash" && manual
            ? <ColourRows kind="beads" items={needs.beads} own={own} onChange={setBeads} />
            : hintOf("beads"))}
        </div>
        <p className={ui.hint} data-testid="new-later">{t("materialsLater")}</p>
      </div>
      {fabricPicker}
    </div>
  );
}
