"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { createEditor, type Editor } from "@/editor/createEditor";
import { takeStartIntent } from "@/editor/startRequest";
import { pastedImage } from "@/platform/files";
import { EditorToasts } from "./common/EditorToasts";
import { PageToast } from "./common/PageToast";
import { EditorShellSkeleton } from "./layout/EditorShellSkeleton";
import { useRouter } from "@/i18n/navigation";
import { DialogHost } from "./dialogs/DialogHost";
import { Header } from "./header/Header";
import { EditorContext, useEditor, useEditorState } from "./hooks/editor";
import { useTranslate } from "./i18n/labels";
import { DropZoneOverlay, EditorLayout } from "./layout/EditorLayout";
import { ReferenceLayer } from "./references/ReferenceLayer";
import { Tooltips } from "./common/Tooltips";
import { WhatsNewOnUpdate } from "./dialogs/ChangelogDialog";
import { Guide } from "./guide/Guide";
import { TipOfTheDay } from "./tips/TipOfTheDay";
import { SidePanel } from "./side/SidePanel";
import { Stage } from "./stage/Stage";
import { StatusBar } from "./status/StatusBar";

/** Typing in a field, or anywhere in a panel that owns the keyboard (the key entry form): no shortcuts. */
const inField = (t: EventTarget | null) => t instanceof HTMLElement && (t.matches("input, select, textarea") || t.isContentEditable || !!t.closest("[data-no-shortcuts]"));

/** Global keyboard, work-time tracking, page-leave flush and drag & drop, all routed to the editor. */
function useGlobalEvents(ed: Editor, setDragging: (on: boolean) => void) {
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes("Files");
    const handlers: [EventTarget, string, (e: never) => void][] = [
      [window, "keydown", (e: KeyboardEvent) => ed.shortcuts.keyDown(Object.assign(e, { inField: inField(e.target) }))],
      [window, "keyup", (e: KeyboardEvent) => ed.shortcuts.keyUp(e)],
      [window, "blur", () => ed.shortcuts.releaseAll()],
      [window, "pagehide", () => ed.flush()],
      // signed in, with changes not in the account yet: they go now, and the browser asks before leaving
      [window, "beforeunload", (e: BeforeUnloadEvent) => {
        if (!ed.state.account || !ed.autosave.pending) return;
        ed.flush();
        e.preventDefault();
      }],
      [document, "visibilitychange", () => document.visibilityState === "hidden" && ed.flush()],
      // a picture pasted (B54): as one dropped; else Ctrl / ⌘ + V's own paste of stitches
      [window, "paste", (e: ClipboardEvent) => {
        if (inField(e.target) || ed.state.dialog) return;
        const image = pastedImage(e.clipboardData, false);
        if (image) e.preventDefault();
        ed.shortcuts.pasted(image);
      }],
      [window, "dragenter", (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); depth++; setDragging(true); } }],
      [window, "dragleave", (e: DragEvent) => { if (hasFiles(e) && --depth <= 0) { depth = 0; setDragging(false); } }],
      [window, "dragover", (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer!.dropEffect = "copy"; } }],
      [window, "drop", (e: DragEvent) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        depth = 0;
        setDragging(false);
        ed.usage.count("file.drop", undefined, "click");
        void ed.commands.run("file.drop", [...(e.dataTransfer?.files ?? [])]);
      }],
    ];
    // anything the user does counts as work time (SPEC §15.17), seen before any panel can stop it; just moving
    // the mouse doesn't
    const work = (e: Event) => (e.type !== "pointermove" || (e as PointerEvent).buttons) && ed.timer.activity();
    const workEvents = ["pointerdown", "pointermove", "wheel", "keydown"];
    const capture = { capture: true, passive: true };
    workEvents.forEach((name) => window.addEventListener(name, work, capture));
    handlers.forEach(([target, name, fn]) => target.addEventListener(name, fn as EventListener));
    return () => {
      workEvents.forEach((name) => window.removeEventListener(name, work, capture));
      handlers.forEach(([target, name, fn]) => target.removeEventListener(name, fn as EventListener));
    };
  }, [ed, setDragging]);
}

function Shell() {
  const ed = useEditor();
  const t = useTranslations("dialogs");
  const collapsed = useEditorState((s) => s.panelCollapsed);
  const [dragging, setDragging] = useState(false);
  useGlobalEvents(ed, setDragging);
  // until the first pattern is in (the one asked for, SPEC §15.37), an empty workspace — never another pattern
  const ready = useEditorState((s) => s.ready);
  // a new pattern started on the patterns page: only its steps, on an empty page, till it's in
  const arriving = useEditorState((s) => s.arriving);
  if (arriving)
    return (
      <div data-testid="editor-arriving">
        <EditorShellSkeleton />
        <DialogHost />
        <EditorToasts />
        <Tooltips />
      </div>
    );
  return (
    <EditorLayout
      collapsed={collapsed}
      header={<Header />}
      stage={ready ? <Stage /> : null}
      side={ready ? <SidePanel /> : null}
      status={<StatusBar />}
      overlays={
        <>
          <ReferenceLayer />
          <DialogHost />
          <EditorToasts />
          {/* the sync's moments (offline, back, a change set aside) — said in the editor as on the pages (mobile 1.5) */}
          <PageToast bottom={92} />
          <Tooltips />
          <WhatsNewOnUpdate />
          <Guide />
          <TipOfTheDay />
          {dragging && <DropZoneOverlay text={t("drop")} />}
        </>
      }
    />
  );
}

export default function EditorApp() {
  const [ed] = useState(() => createEditor(/Mac|iPhone|iPad/.test(navigator.platform)));
  const translate = useTranslate();
  const router = useRouter();
  // a new pattern given up before it was in: back to the patterns page it was started on
  useEffect(() => ed.arrival.onLeave(() => router.replace("/patterns")), [ed, router]);
  useEffect(() => ed.setTranslator(translate), [ed, translate]);
  // debugging / end-to-end test hook: `window.__xbird` is the editor instance
  useEffect(() => void ((window as unknown as { __xbird: Editor }).__xbird = ed), [ed]);
  useEffect(() => {
    // what to open is read once, before anything shows: the address's ?open= / ?new=, or a file picked
    void ed.init(takeStartIntent()).then(() => ed.snapshots.start());
    // left for another page in this tab: the editor stops checking in as the window editing the pattern
    return () => {
      ed.snapshots.stop();
      ed.live.stop();
    };
  }, [ed]);
  return (
    <EditorContext.Provider value={ed}>
      <Shell />
    </EditorContext.Provider>
  );
}
