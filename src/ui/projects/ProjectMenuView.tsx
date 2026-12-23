"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Modal, cx, ui, type MenuItem } from "../common/widgets";
import { frame } from "../common/pageFrame";
import { Menu, iconButtonClass } from "../kit";
import { PatternPick } from "./PatternPick";
import s from "./projects.module.css";

/** ⋯ of a project and the dialogs its items open. */
export function ProjectMenuView({ name, items, touch, dialog, lib, patterns, onClose, onLink, onDelete }: {
  name: string;
  items: MenuItem[];
  /** A touch target (phones and tablets): the ⋯ and its items at 48 px. */
  touch?: boolean;
  dialog: "delete" | "link" | null;
  lib: Library;
  patterns: PatternSummary[] | null;
  onClose: () => void;
  onLink: (pattern: PatternSummary) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const t = useTranslations("projectsPage");
  return (
    <>
      <Menu className={cx(iconButtonClass({ kind: "more" }), touch && s.moreTouch)} size={touch ? "lg" : undefined} title={t("moreFor", { name })} label="⋯" items={items} />
      {dialog === "link" && patterns && <LinkPatternDialogView lib={lib} patterns={patterns} onClose={onClose} onPick={onLink} />}
      {dialog === "delete" && (
        <Modal title={t("deleteTitle", { name })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("delete"), danger: true, onClick: onDelete }]}>
          <p>{t("deleteBody")}</p>
        </Modal>
      )}
    </>
  );
}

/** Link a pattern of the account to a project that had none: its needs come from the pattern from then on. */
export function LinkPatternDialogView({ lib, patterns, onPick, onClose }: { lib: Library; patterns: PatternSummary[]; onPick: (p: PatternSummary) => Promise<void>; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [picked, setPicked] = useState<PatternSummary | null>(null);
  const sorted = [...patterns].sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <Modal title={t("linkPattern")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("link"), primary: true, disabled: !picked, onClick: () => picked && onPick(picked) }]}>
      <p className={ui.hint}>{t("linkHint")}</p>
      <div className={cx(frame.grid, s.pickGrid)}>
        {sorted.map((x) => <PatternPick key={x.id} lib={lib} p={x} picked={picked?.id === x.id} onPick={() => setPicked(x)} onOpen={() => void onPick(x).then(onClose)} />)}
      </div>
    </Modal>
  );
}
