"use client";

import { useEditorApp, useEditorShell } from "./useEditorApp";
import { EditorToasts } from "./common/EditorToasts";
import { PageToast } from "./common/PageToast";
import { EditorShellSkeleton } from "./layout/EditorShellSkeleton";
import { DialogHost } from "./dialogs/DialogHost";
import { Header } from "./header/Header";
import { EditorContext } from "./hooks/editor";
import { DropZoneOverlay, EditorLayout } from "./layout/EditorLayout";
import { ReferenceLayer } from "./references/ReferenceLayer";
import { Tooltips } from "./common/Tooltips";
import { WhatsNewOnUpdate } from "./dialogs/ChangelogDialog";
import { Guide } from "./guide/Guide";
import { TipOfTheDay } from "./tips/TipOfTheDay";
import { SidePanel } from "./side/SidePanel";
import { Stage } from "./stage/Stage";
import { StatusBar } from "./status/StatusBar";

function Shell() {
  const { collapsed, dragging, dropText, ready, arriving } = useEditorShell();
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
          {dragging && <DropZoneOverlay text={dropText} />}
        </>
      }
    />
  );
}

export default function EditorApp() {
  const ed = useEditorApp();
  return (
    <EditorContext.Provider value={ed}>
      <Shell />
    </EditorContext.Provider>
  );
}
