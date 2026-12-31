"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { SamePatternChoice, UnmatchedChoice } from "@/editor/store/editorStore";
import { Modal, ui } from "../../common/widgets";
import { Card, Check, Choices } from "../../kit";
import s from "./fileQuestions.module.css";
import { useDropChoice, useFileChoice, useLargePhoto } from "./useSimpleDialogs";

/* The questions asked about a file: a dropped picture, a very large one, a pattern one already has, unknown colours, what to save. */

type Close = { onClose: () => void };

export function DropChoiceDialog({ file, onClose }: Close & { file: File }) {
  const t = useTranslations("dialogs");
  const { pdf, go } = useDropChoice(file, onClose);
  return (
    // the ways as rows (each with what it means): four buttons in a row didn't fit, in Ukrainian above all
    <Modal icon="image" title={t("dropChoiceTitle")} help="import#drop" onClose={onClose} buttons={[{ label: t("cancel") }]}>
      <p className={ui.hint}>“{file.name}”</p>
      <Choices label={t("dropChoiceTitle")} testId="drop-choices" items={[
        ...(pdf ? [] : [{ key: "pattern", icon: "grid" as const, title: t("turnIntoPattern"), hint: t("turnIntoPatternHint"), testId: "drop-pattern", onClick: go("image.open") }]),
        { key: "behind", icon: "layers" as const, title: t("putBehind"), hint: t("putBehindHint"), testId: "drop-behind", onClick: go("underlay.open") },
        { key: "reference", icon: "image" as const, title: t("openAsReference"), hint: t("openAsReferenceHint"), testId: "drop-reference", onClick: go("reference.open") },
      ]} />
    </Modal>
  );
}

/** A very large photo (SPEC §15.33): kept at full quality, after a word that the app may pause with it. */
export function LargePhotoDialog({ w, h, answer, onClose }: Close & { w: number; h: number; answer: (use: boolean) => void }) {
  const t = useTranslations("dialogs");
  const { noAsk, setNoAsk, close, use } = useLargePhoto(answer, onClose);
  return (
    <Modal icon="image" tone="warn" title={t("largePhotoTitle")} onClose={close} buttons={[{ label: t("cancel") }, { label: t("largePhotoUse"), primary: true, onClick: use }]}>
      <p>{t("largePhotoBody", { w, h, mp: Math.round((w * h) / 1e6) })}</p>
      <Check onChange={(v) => setNoAsk(v)} checked={noAsk} labelTestId="large-photo-no-ask">{t("largePhotoNoAsk")}</Check>
    </Modal>
  );
}

/** A .xbird of a pattern one already has (SPEC §15.43): replace one's own (kept in Versions), add as new, or not. */
export function SamePatternDialog({ name, age, answer, onClose }: Close & { name: string; age: "older" | "newer" | "other"; answer: (choice: SamePatternChoice) => void }) {
  const t = useTranslations("dialogs");
  // closing any other way (Esc, outside, Cancel) loads nothing
  const close = () => {
    answer(null);
    onClose();
  };
  const choose = (choice: SamePatternChoice) => () => {
    answer(choice);
    onClose();
    return false;
  };
  return (
    <Modal icon="duplicate" title={t("samePatternTitle")} help="import#xbird-duplicate" onClose={close} buttons={[{ label: t("cancel") }, { label: t("samePatternReplace"), onClick: choose({ kind: "replace" }) }, { label: t("samePatternNew"), primary: true, onClick: choose({ kind: "new", name: t("samePatternNewName", { name }) }) }]}>
      <p data-testid="same-pattern">{t(`samePattern_${age}`, { name })}</p>
      <p className={ui.hint}>{t("samePatternKept")}</p>
    </Modal>
  );
}

/**
 * An .oxs with colours no brand here has (SPEC §15.52): put them in the project's own palette, or keep them as your own
 * threads — a row each, saying what it means.
 */
export function UnmatchedColoursDialog({ count, answer, onClose }: Close & { count: number; answer: (choice: UnmatchedChoice) => void }) {
  const t = useTranslations("dialogs");
  // closing any other way (Esc, outside, Cancel) opens nothing
  const close = () => {
    answer(null);
    onClose();
  };
  const choose = (choice: UnmatchedChoice) => () => {
    answer(choice);
    onClose();
  };
  return (
    <Modal icon="spool" title={t("unmatchedTitle")} help="import#unknown-colours" onClose={close} buttons={[{ label: t("cancel") }]}>
      <p data-testid="unmatched-colours">{t("unmatchedBody", { count })}</p>
      <Choices label={t("unmatchedTitle")} testId="unmatched-choices" items={[
        { key: "project", icon: "grid", title: t("unmatchedProject"), hint: t("unmatchedProjectHint"), onClick: choose("project") },
        { key: "own", icon: "box", title: t("unmatchedOwn"), hint: t("unmatchedOwnHint"), onClick: choose("own") },
      ]} />
    </Modal>
  );
}

/**
 * Before a work file is saved (SPEC §15.45): what it is and what the .oxs is — the two are easy to mix up — and where
 * the files to print or stitch from are. The work file is the main button. (Export ▸ .oxs saves straight away: picked
 * there, it's meant.)
 */
export function FileChoiceDialog({ onClose }: Close) {
  const t = useTranslations("dialogs");
  const { save } = useFileChoice(onClose);
  const b = (c: ReactNode) => <b>{c}</b>;
  const xbird = { label: t("fileChoiceXbird"), primary: true, onClick: save("pattern") };
  const oxs = { label: t("fileChoiceOxs"), onClick: save("oxs") };
  return (
    <Modal icon="file" title={t("fileChoiceTitle")} help="export#share" onClose={onClose} buttons={[{ label: t("cancel") }, oxs, xbird]}>
      <div className={s.files} data-testid="file-choice">
        <Card block><p>{t.rich("fileChoiceXbirdText", { b })}</p></Card>
        <Card block><p>{t.rich("fileChoiceOxsText", { b })}</p></Card>
        <p className={ui.hint}>{t.rich("fileChoicePrint", { b })}</p>
      </div>
    </Modal>
  );
}
