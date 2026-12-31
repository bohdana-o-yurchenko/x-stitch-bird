"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ChartView } from "@/render/chart";
import { HelpLink } from "../common/HelpLink";
import { Button, Check, cx, IconButton, Popover, Tabs } from "../kit";
import { Zoom } from "../common/Zoom";
import s from "./stage.module.css";
import type { GroupsToggleVM } from "./useGroupsToggle";
import type { MatchBarVM } from "./useMatchBar";
import type { SelectionActionsVM } from "./useSelectionActions";
import type { useUnderlayEditToggle, useViewSwitch, useZoomControls } from "./useZoomControls";

/** Colour / Both / Symbols — how the chart is drawn; sits with the zoom. */
export function ViewSwitchView({ view, set }: ReturnType<typeof useViewSwitch>) {
  const t = useTranslations("view");
  return (
    <Tabs soft size="sm" wide mode="pressed" label={t("label")} value={view} onChange={set} data={{ "data-guide": "views" }}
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
      <IconButton ref={button} icon="layers" size="sm" label={label} pressed={hidden.length > 0} aria-expanded={open} testId="groups-toggle" data-guide="groups" onClick={toggle} />
      <Popover anchor={button} open={open} onClose={close} label={t("groups")} className={s.groupsPop} testId="groups-pop">
          {/* a fixed header: "Show all" is always there, greyed out while nothing is hidden — the list never moves */}
          <div className={s.groupsHead}>
            <b className={s.groupsTitle}>{t("show")}</b>
            <Button size="sm" disabled={!hidden.length} onClick={showAll}>{t("showAll")}</Button>
          </div>
          {listed.map((g) => (
            <Check onChange={() => toggleGroup(g)} checked={!hidden.includes(g)} testId={`group-${g}`} key={g}>
              {t(`group.${g}`)}
            </Check>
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
    <IconButton icon="underlayEdit" size="sm" label={label} pressed={editing} testId="underlay-edit" data-guide="underlay-edit" onClick={toggle} />
  );
}

export function ZoomControlsView({ zoom, zoomOut, zoomIn, fit, viewSwitch, editToggle, groups }: ReturnType<typeof useZoomControls> & { viewSwitch: ReactNode; editToggle: ReactNode; groups: ReactNode }) {
  return (
    <div className={s.zoom}>
      {viewSwitch}
      <div className={s.zoomRow}>
        {/* on the far side from "fit", so the two aren't mixed up */}
        {editToggle}
        {groups}
        <Zoom keys className={s.zoomSteps} percent={(zoom / 12) * 100} onOut={zoomOut} onIn={zoomIn} onFit={fit} />
      </div>
    </div>
  );
}

export function SelectionActionsView({ floating, bar, x, top, above, flipH, flipV, rotate, commit, cancel, clear, replaceKey, crop, deselect }: SelectionActionsVM) {
  const t = useTranslations("selection");
  return (
    <div ref={bar} data-x={x} className={cx(s.bar, s.near, above && s.above)} data-testid="selection-bar" style={{ left: x, top }}>
      <IconButton icon="mirror" label={t("flipH")} size="sm" onClick={flipH} />
      <IconButton icon="mirrorV" label={t("flipV")} size="sm" onClick={flipV} />
      <IconButton icon="rotr" label={t("rotate")} size="sm" onClick={rotate} />
      <span className={s.barSep} />
      {floating ? (
        <>
          <Button size="sm" variant="primary" onClick={commit}>{t("commit")}</Button>
          <Button size="sm" onClick={cancel}>{t("cancel")}</Button>
        </>
      ) : (
        <>
          <Button size="sm" title={t("clearHint")} onClick={clear}>{t("clear")}</Button>
          <Button size="sm" onClick={replaceKey}>{t("replaceKey")}</Button>
          <span className={s.barSep} />
          <Button size="sm" title={t("deselectHint")} testId="deselect" onClick={deselect}>
            {t("deselect")}
          </Button>
          <span className={s.barSep} />
          {/* last and apart: it cuts the chart */}
          <Button size="sm" onClick={crop}>{t("crop")}</Button>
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
      <div className={cx(s.bar, s.top)} data-testid="match-bar">
        <span className={s.barText}>{paused ? t("paused") : t("pick")}</span>
        <HelpLink to="import#autofill" className={s.barHelp} />
      </div>
    );
  }
  const { bar, x, top, above, found, unsure, tip, setTip, view, toggleView, peek, setPeek, accept, decline } = vm;
  const showTip = { onMouseEnter: () => setTip(true), onMouseLeave: () => setTip(false), onFocus: () => setTip(true), onBlur: () => setTip(false) };
  return (
    <div ref={bar} data-x={x} className={cx(s.bar, s.near, above && s.above)} data-testid="match-bar" data-guide="match-bar" style={{ left: x, top }}>
      <span className={s.barText} data-testid="match-count"><b>{t("found", { n: found })}</b>{unsure ? `, ${t("unsure", { n: unsure })}` : ""}</span>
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
      <Button size="sm" pressed={view === "symbols"} title={t("symbolsOnlyHint")} testId="match-view" data-guide="match-view" onClick={toggleView}>{t("symbolsOnly")}</Button>
      <IconButton icon="eye" size="sm" pressed={peek} title={t("peekHint")} label={t("peek")} testId="match-peek" data-guide="match-peek"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPeek(true); }} onPointerUp={() => setPeek(false)} onPointerCancel={() => setPeek(false)} onLostPointerCapture={() => setPeek(false)} />
      <HelpLink to="import#autofill" className={s.barHelp} />
    </div>
  );
}
