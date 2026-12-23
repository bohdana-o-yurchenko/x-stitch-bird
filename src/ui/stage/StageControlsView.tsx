"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ChartView } from "@/render/chart";
import { HelpLink } from "../common/HelpLink";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { Button, ButtonGroup, Checkbox, Popover } from "../kit";
import s from "./stage.module.css";
import type { GroupsToggleVM } from "./useGroupsToggle";
import type { MatchBarVM } from "./useMatchBar";
import type { SelectionActionsVM } from "./useSelectionActions";
import type { useUnderlayEditToggle, useViewSwitch, useZoomControls } from "./useZoomControls";

/** Colour / Both / Symbols — how the chart is drawn; sits with the zoom. */
export function ViewSwitchView({ view, set }: ReturnType<typeof useViewSwitch>) {
  const t = useTranslations("view");
  return (
    <ButtonGroup look="tray" mode="pressed" label={t("label")} value={view} onChange={set} data={{ "data-guide": "views" }}
      options={(["color", "both", "symbols"] as ChartView[]).map((v) => ({ value: v, label: t(v) }))} />
  );
}

/**
 * Show / hide whole kinds of stitches (SPEC §15.16): a button by the zoom opens five ticks. View only — the picker and
 * eraser leave hidden ones alone. The button is marked while something is hidden.
 */
export function GroupsToggleView({ hidden, listed, open, button, close, toggle, showAll, toggleGroup }: GroupsToggleVM) {
  const t = useTranslations("view");
  const label = hidden.length ? t("groupsSome", { n: hidden.length }) : t("groups");
  return (
    <div className={s.groupsWrap}>
      <button ref={button} type="button" className={cx(s.iconBtn, hidden.length > 0 && s.on)} title={label} aria-label={label} aria-expanded={open} data-testid="groups-toggle" data-guide="groups" onClick={toggle}>
        <Icon name="layers" size={17} />
      </button>
      <Popover anchor={button} open={open} onClose={close} label={t("groups")} className={s.groupsPop} testId="groups-pop">
          {/* a fixed header: "Show all" is always there, greyed out while nothing is hidden — the list never moves */}
          <div className={s.groupsHead}>
            <b className={s.groupsTitle}>{t("show")}</b>
            <button type="button" className={s.groupsAll} disabled={!hidden.length} onClick={showAll}>{t("showAll")}</button>
          </div>
          {listed.map((g) => (
            <Checkbox onChange={() => toggleGroup(g)} checked={!hidden.includes(g)} testId={`group-${g}`} key={g}>
              {t(`group.${g}`)}
            </Checkbox>
          ))}
      </Popover>
    </div>
  );
}

/**
 * Edit mode for the image behind the chart (same as U): shown whenever the pattern has one. When zoomed in, edit
 * mode also draws the small edit frame in the middle of the view (SPEC §15.15).
 */
export function UnderlayEditToggleView({ editing, toggle }: Omit<ReturnType<typeof useUnderlayEditToggle>, "has">) {
  const t = useTranslations("underlay");
  const label = editing ? t("editOff") : t("editOn");
  return (
    <button type="button" className={cx(s.iconBtn, s.editToggle, editing && s.on)} title={label} aria-label={label} aria-pressed={editing} data-testid="underlay-edit" data-guide="underlay-edit" onClick={toggle}>
      <Icon name="underlayEdit" size={17} />
    </button>
  );
}

export function ZoomControlsView({ zoom, zoomOut, zoomIn, fit, viewSwitch, editToggle, groups }: ReturnType<typeof useZoomControls> & { viewSwitch: ReactNode; editToggle: ReactNode; groups: ReactNode }) {
  const t = useTranslations("tools");
  return (
    <div className={s.zoom}>
      {viewSwitch}
      <div className={s.zoomRow}>
        {/* on the far side from "fit", so the two aren't mixed up */}
        {editToggle}
        {groups}
        <div className={s.zoomGroup}>
          <button type="button" title={t("zoomOut")} aria-label={t("zoomOut")} onClick={zoomOut}>−</button>
          <span>{Math.round((zoom / 12) * 100)}%</span>
          <button type="button" title={t("zoomIn")} aria-label={t("zoomIn")} onClick={zoomIn}>+</button>
        </div>
        <button type="button" className={s.iconBtn} title={t("fit")} aria-label={t("fit")} onClick={fit}>
          <Icon name="fit" size={16} />
        </button>
      </div>
    </div>
  );
}

export function SelectionActionsView({ floating, flipH, flipV, rotate, commit, cancel, clear, replaceKey, crop, deselect }: SelectionActionsVM) {
  const t = useTranslations("selection");
  return (
    <div className={s.selectionBar}>
      <Button size="sm" title={t("flipH")} onClick={flipH}><Icon name="flipH" size={16} /></Button>
      <Button size="sm" title={t("flipV")} onClick={flipV}><Icon name="flipV" size={16} /></Button>
      <Button size="sm" title={t("rotate")} onClick={rotate}><Icon name="rotate" size={16} /></Button>
      {floating ? (
        <>
          <Button size="sm" variant="primary" onClick={commit}>{t("commit")}</Button>
          <Button size="sm" onClick={cancel}>{t("cancel")}</Button>
        </>
      ) : (
        <>
          <Button size="sm" title={t("clearHint")} onClick={clear}>{t("clear")}</Button>
          <Button size="sm" onClick={replaceKey}>{t("replaceKey")}</Button>
          <Button size="sm" onClick={crop}>{t("crop")}</Button>
          <span className={s.barSep} />
          <Button size="sm" title={t("deselectHint")} testId="deselect" onClick={deselect}>
            <Icon name="deselect" size={15} /> {t("deselect")}
          </Button>
          <HelpLink to="draw#replace-in-selection" className={s.barHelp} />
        </>
      )}
    </div>
  );
}

/** The hint and the review are one component, so the bar stays the same element from one to the other. */
export function MatchBarView(vm: MatchBarVM) {
  const t = useTranslations("match");
  if (vm.phase === "pick") {
    const { paused } = vm;
    return (
      <div className={s.selectionBar} data-testid="match-bar">
        <span className={s.barText}>{paused ? t("paused") : t("pick")}</span>
        <HelpLink to="import#autofill" className={s.barHelp} />
      </div>
    );
  }
  const { bar, x, y, below, found, unsure, tip, setTip, view, toggleView, peek, setPeek, accept, decline } = vm;
  const above = y > 70;
  const showTip = { onMouseEnter: () => setTip(true), onMouseLeave: () => setTip(false), onFocus: () => setTip(true), onBlur: () => setTip(false) };
  return (
    <div ref={bar} data-x={x} className={cx(s.selectionBar, s.matchBar)} data-testid="match-bar" data-guide="match-bar" style={{ left: x, top: above ? y - 8 : below + 8, transform: `translate(-50%, ${above ? "-100%" : "0"})` }}>
      <span className={s.barText} data-testid="match-count">{t("found", { n: found })}{unsure ? ` · ${t("unsure", { n: unsure })}` : ""}</span>
      <Button variant="primary" size="sm" disabled={!found} testId="match-accept" onClick={accept}>{t("accept")}</Button>
      <span className={s.declineWrap}>
        <Button size="sm" testId="match-decline" {...showTip} onClick={decline}>{t("decline")}</Button>
        {tip && (
          <div className={cx(s.declineTip, above ? s.tipBelow : s.tipAbove)} role="status" data-testid="match-tip">
            <b>{t("tipTitle")}</b>
            <ol className={s.tipList}>
              <li>{t("tipAlign")}</li>
              <li>{t("tipStitch")}</li>
            </ol>
          </div>
        )}
      </span>
      <span className={s.barSep} />
      <Button size="sm" aria-pressed={view === "symbols"} title={t("symbolsOnlyHint")} testId="match-view" data-guide="match-view" onClick={toggleView}>{t("symbolsOnly")}</Button>
      <Button size="sm" aria-pressed={peek} title={t("peekHint")} aria-label={t("peek")} testId="match-peek" data-guide="match-peek"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPeek(true); }} onPointerUp={() => setPeek(false)} onPointerCancel={() => setPeek(false)} onLostPointerCapture={() => setPeek(false)}>
        <Icon name="peek" size={16} />
      </Button>
      <HelpLink to="import#autofill" className={s.barHelp} />
    </div>
  );
}

