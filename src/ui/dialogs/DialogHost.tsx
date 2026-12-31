"use client";

import { RoomDialog } from "../common/RoomDialog";
import { useEditor, useEditorState } from "../hooks/editor";
import { ImageImportDialog } from "./ImageImportDialog";
import { ChangelogDialog } from "./ChangelogDialog";
import { StraightenDialog } from "./StraightenDialog";
import { KeepPatternDialog } from "./KeepPatternDialog";
import { LiveConflictDialog } from "./LiveConflictDialog";
import { PdfPageDialog } from "./PdfPageDialog";
import { PdfChartDialog } from "./PdfChartDialog";
import { NewPatternDialog } from "./NewPatternDialog";
import { ReplaceKeyDialog } from "./ReplaceKeyDialog";
import { PrintDialog } from "./PrintDialog";
import { SpecialDrawDialog } from "./SpecialDrawDialog";
import { DeleteEntryDialog } from "./simple/DeleteEntryDialog";
import { ResizeDialog } from "./simple/ResizeDialog";
import { GoToCellDialog } from "./simple/GoToCellDialog";
import { MirrorFromCentreDialog } from "./simple/MirrorFromCentreDialog";
import { ExtendCanvasDialog } from "./simple/ExtendCanvasDialog";
import { DropChoiceDialog, FileChoiceDialog, LargePhotoDialog, SamePatternDialog, UnmatchedColoursDialog } from "./simple/fileQuestions";
import { PatternKeeperDialog, PdfPatternIntroDialog, PdfUnreadableDialog, TextFallbackDialog } from "./simple/pdfNotices";

/** Renders whichever dialog the editor asked for. */
export function DialogHost() {
  const ed = useEditor();
  const d = useEditorState((st) => st.dialog);
  if (!d) return null;
  // only this dialog: a button may have opened the next one already (the question before replacing a pattern)
  const close = () => ed.state.dialog === d && ed.closeDialog();
  switch (d.type) {
    case "deleteEntry": return <DeleteEntryDialog index={d.index} count={d.count} onClose={close} />;
    case "newPattern": return <NewPatternDialog onClose={close} />;
    case "resize": return <ResizeDialog onClose={close} />;
    case "changelog": return <ChangelogDialog since={d.since} onClose={close} />;
    case "straighten": return <StraightenDialog onClose={close} />;
    case "imageImport": return <ImageImportDialog image={d.image} onClose={close} />;
    case "goToCell": return <GoToCellDialog onClose={close} />;
    case "mirrorFromCentre": return <MirrorFromCentreDialog onClose={close} />;
    case "extendCanvas": return <ExtendCanvasDialog onClose={close} />;
    case "replaceKey": return <ReplaceKeyDialog onClose={close} />;
    case "print": return <PrintDialog onClose={close} />;
    case "specials": return <SpecialDrawDialog onClose={close} />;
    case "dropChoice": return <DropChoiceDialog file={d.file} onClose={close} />;
    case "patternKeeper": return <PatternKeeperDialog issues={d.issues} onClose={close} />;
    case "textFallback": return <TextFallbackDialog ext={d.ext} text={d.text} onClose={close} />;
    case "room": return <RoomDialog check={d.check} local={d.local} onClose={close} />;
    case "largePhoto": return <LargePhotoDialog w={d.w} h={d.h} answer={d.answer} onClose={close} />;
    case "pdfPage": return <PdfPageDialog source={d.source} pages={d.pages} name={d.name} to={d.to} answer={d.answer} onClose={close} />;
    case "pdfChart": return <PdfChartDialog file={d.file} content={d.content} read={d.read} onClose={close} />;
    case "pdfPatternIntro": return <PdfPatternIntroDialog onClose={close} />;
    case "pdfUnreadable": return <PdfUnreadableDialog file={d.file} onClose={close} />;
    case "fileChoice": return <FileChoiceDialog onClose={close} />;
    case "samePattern": return <SamePatternDialog name={d.name} age={d.age} answer={d.answer} onClose={close} />;
    case "unmatchedColours": return <UnmatchedColoursDialog count={d.count} answer={d.answer} onClose={close} />;
    case "liveConflict": return <LiveConflictDialog theirs={d.theirs} mineAt={d.mineAt} />;
    case "keepPattern": return <KeepPatternDialog then={d.then} onClose={close} />;
  }
}
