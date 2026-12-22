"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CHART_GROUPS, groupsIn } from "@/core/pattern/groups";
import type { ChartView } from "@/render/chart";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { ChartCanvas } from "./ChartCanvas";
import { LiveBar } from "./LiveBar";
import s from "./stage.module.css";
import { HelpLink } from "../common/HelpLink";
import { Button, ButtonGroup, Checkbox, Popover } from "../kit";
import { local } from "@/core/storageKey";
import { isEditingPhoto } from "@/core/underlay/underlay";

/** Colour / Both / Symbols — how the chart is drawn; sits with the zoom. */
function ViewSwitch() {
  const t = useTranslations("view");
  const run = useCommand();
  const view = useEditorState((st) => st.view);
  return (
    <ButtonGroup look="tray" mode="pressed" label={t("label")} value={view} onChange={(v) => run("view.set", v)} data={{ "data-guide": "views" }}
      options={(["color", "both", "symbols"] as ChartView[]).map((v) => ({ value: v, label: t(v) }))} />
  );
}

/**
 * Show / hide whole kinds of stitches (SPEC §15.16): a button by the zoom opens five ticks. View only — the picker and
 * eraser leave hidden ones alone. The button is marked while something is hidden.
 */
function GroupsToggle() {
  const t = useTranslations("view");
  const run = useCommand();
  const hidden = useEditorState((st) => st.hiddenGroups);
  const ed = useEditor();
  // only the kinds the design has — and any hidden one, so it can be shown again; looked at once editing pauses
  const revision = useEditorState((st) => st.settledRevision);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the doc changes in place; the settled revision says when
  const present = useMemo(() => ed.derived.of(groupsIn), [ed, revision]);
  const listed = CHART_GROUPS.filter((g) => present.includes(g) || hidden.includes(g));
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const label = hidden.length ? t("groupsSome", { n: hidden.length }) : t("groups");
  if (!listed.length) return null;
  return (
    <div className={s.groupsWrap}>
      <button ref={button} type="button" className={cx(s.iconBtn, hidden.length > 0 && s.on)} title={label} aria-label={label} aria-expanded={open} data-testid="groups-toggle" data-guide="groups" onClick={() => setOpen(!open)}>
        <Icon name="layers" size={17} />
      </button>
      <Popover anchor={button} open={open} onClose={close} label={t("groups")} className={s.groupsPop} testId="groups-pop">
          {/* a fixed header: "Show all" is always there, greyed out while nothing is hidden — the list never moves */}
          <div className={s.groupsHead}>
            <b className={s.groupsTitle}>{t("show")}</b>
            <button type="button" className={s.groupsAll} disabled={!hidden.length} onClick={() => run("view.showAll")}>{t("showAll")}</button>
          </div>
          {listed.map((g) => (
            <Checkbox onChange={() => run("view.toggleGroup", g)} checked={!hidden.includes(g)} testId={`group-${g}`} key={g}>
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
function UnderlayEditToggle() {
  const t = useTranslations("underlay");
  const run = useCommand();
  const has = useEditorState((st) => !!st.underlay);
  const editing = useEditorState((st) => isEditingPhoto(st.underlay));
  if (!has) return null;
  const label = editing ? t("editOff") : t("editOn");
  return (
    <button type="button" className={cx(s.iconBtn, s.editToggle, editing && s.on)} title={label} aria-label={label} aria-pressed={editing} data-testid="underlay-edit" data-guide="underlay-edit" onClick={() => run("underlay.toggleBehind")}>
      <Icon name="underlayEdit" size={17} />
    </button>
  );
}

function ZoomControls() {
  const t = useTranslations("tools");
  const run = useCommand();
  const zoom = useEditorState((st) => st.viewport.zoom);
  return (
    <div className={s.zoom}>
      <ViewSwitch />
      <div className={s.zoomRow}>
        {/* on the far side from "fit", so the two aren't mixed up */}
        <UnderlayEditToggle />
        <GroupsToggle />
        <div className={s.zoomGroup}>
          <button type="button" title={t("zoomOut")} aria-label={t("zoomOut")} onClick={() => run("view.zoomOut")}>−</button>
          <span>{Math.round((zoom / 12) * 100)}%</span>
          <button type="button" title={t("zoomIn")} aria-label={t("zoomIn")} onClick={() => run("view.zoomIn")}>+</button>
        </div>
        <button type="button" className={s.iconBtn} title={t("fit")} aria-label={t("fit")} onClick={() => run("view.fit")}>
          <Icon name="fit" size={16} />
        </button>
      </div>
    </div>
  );
}

function SelectionActions() {
  const t = useTranslations("selection");
  const run = useCommand();
  const floating = useEditorState((st) => !!st.floating);
  return (
    <div className={s.selectionBar}>
      <Button size="sm" title={t("flipH")} onClick={() => run("selection.flipH")}><Icon name="flipH" size={16} /></Button>
      <Button size="sm" title={t("flipV")} onClick={() => run("selection.flipV")}><Icon name="flipV" size={16} /></Button>
      <Button size="sm" title={t("rotate")} onClick={() => run("selection.rotate")}><Icon name="rotate" size={16} /></Button>
      {floating ? (
        <>
          <Button size="sm" variant="primary" onClick={() => run("floating.commit")}>{t("commit")}</Button>
          <Button size="sm" onClick={() => run("floating.cancel")}>{t("cancel")}</Button>
        </>
      ) : (
        <>
          <Button size="sm" title={t("clearHint")} onClick={() => run("selection.clear")}>{t("clear")}</Button>
          <Button size="sm" onClick={() => run("selection.requestReplaceKey")}>{t("replaceKey")}</Button>
          <Button size="sm" onClick={() => run("selection.crop")}>{t("crop")}</Button>
          <span className={s.barSep} />
          <Button size="sm" title={t("deselectHint")} testId="deselect" onClick={() => run("selection.none")}>
            <Icon name="deselect" size={15} /> {t("deselect")}
          </Button>
          <HelpLink to="draw#replace-in-selection" className={s.barHelp} />
        </>
      )}
    </div>
  );
}

const MATCH_VIEW_KEY = "autofillView";
const loadMatchView = (): "both" | "symbols" | null => {
  try {
    const v = local.get(MATCH_VIEW_KEY);
    return v === "both" || v === "symbols" ? v : null;
  } catch {
    return null;
  }
};
const saveMatchView = (v: "both" | "symbols") => {
  try {
    local.set(MATCH_VIEW_KEY, v);
  } catch {
    // private mode: just not remembered
  }
};

/**
 * Autofill (SPEC §15.11): a hint while picking a block (or that the tool waits while the image is edited); once a
 * block is read, Accept and Decline just above it (below it when the block is at the top of the view). Pointing at
 * Decline brings up a tip: more hand stitching makes the next try better. The proposals have their own view (colour +
 * symbols, or symbols only — one click; first as the main view, then as last chosen) and can be hidden while a
 * button is held, to see the photo under them.
 */
function MatchBar() {
  const t = useTranslations("match");
  const run = useCommand();
  const ed = useEditor();
  const m = useEditorState((st) => st.match);
  const paused = useEditorState((st) => !!st.underlay && !st.underlay.behind);
  const [tip, setTip] = useState(false);
  // the bar follows the block across the screen only while one is being reviewed: otherwise panning and zooming
  // don't redraw it at all
  useEditorState((st) => (st.match?.phase === "review" ? st.viewport : null));
  const held = useEditorState((st) => !!st.momentaryTool);
  const view = useEditorState((st) => st.matchView ?? (st.view === "symbols" ? "symbols" : "both"));
  const peek = useEditorState((st) => st.matchPeek);
  useEffect(() => {
    // the preview's own view, as last chosen in this browser
    const v = loadMatchView();
    if (v) ed.store.setState({ matchView: v });
  }, [ed]);
  const toggleView = () => {
    const next = view === "symbols" ? "both" : "symbols";
    ed.store.setState({ matchView: next });
    saveMatchView(next);
  };
  const setPeek = (on: boolean) => ed.state.matchPeek !== on && ed.store.setState({ matchPeek: on });
  // centred on the block, but always whole inside the chart area — never under the side panel
  const bar = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    const want = Number(el.dataset.x), half = el.offsetWidth / 2, edge = 8;
    el.style.left = `${Math.max(half + edge, Math.min(ed.viewport.width - half - edge, want))}px`;
  });
  // while another tool is held (Alt: picker), Autofill steps aside
  if (!m || held) return null;
  if (m.phase === "pick")
    return (
      <div className={s.selectionBar} data-testid="match-bar">
        <span className={s.barText}>{paused ? t("paused") : t("pick")}</span>
        <HelpLink to="import#autofill" className={s.barHelp} />
      </div>
    );
  const a = ed.viewport.toScreen({ x: m.block.x + m.block.w / 2, y: m.block.y }), below = ed.viewport.toScreen({ x: 0, y: m.block.y + m.block.h }).y;
  const above = a.y > 70;
  const showTip = { onMouseEnter: () => setTip(true), onMouseLeave: () => setTip(false), onFocus: () => setTip(true), onBlur: () => setTip(false) };
  return (
    <div ref={bar} data-x={a.x} className={cx(s.selectionBar, s.matchBar)} data-testid="match-bar" data-guide="match-bar" style={{ left: a.x, top: above ? a.y - 8 : below + 8, transform: `translate(-50%, ${above ? "-100%" : "0"})` }}>
      <span className={s.barText} data-testid="match-count">{t("found", { n: m.proposals.length })}{m.unsure ? ` · ${t("unsure", { n: m.unsure })}` : ""}</span>
      <Button variant="primary" size="sm" disabled={!m.proposals.length} testId="match-accept" onClick={() => { setTip(false); run("match.accept"); }}>{t("accept")}</Button>
      <span className={s.declineWrap}>
        <Button size="sm" testId="match-decline" {...showTip} onClick={() => { setTip(false); run("match.decline"); }}>{t("decline")}</Button>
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

export function Stage() {
  const hasSelection = useEditorState((st) => !!st.selection || !!st.floating);
  const matching = useEditorState((st) => !!st.match);
  return (
    <>
      <ChartCanvas />
      {hasSelection && !matching && <SelectionActions />}
      <LiveBar />
      <MatchBar />
      <ZoomControls />
    </>
  );
}
