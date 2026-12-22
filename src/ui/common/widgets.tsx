"use client";

import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { useFormFactor } from "../hooks/useFormFactor";
import { HelpLink } from "./HelpLink";
import { Icon } from "./Icon";
import { cx, IconButton, Modal as KitModal, type MenuItem, type ModalButton } from "../kit";
import s from "./common.module.css";

export { cx };

export type { ModalButton };

/** The one dialog (kit Modal); `help`: a "?" by the title — the help at this question (HelpLink). */
export function Modal({ help, ...props }: Omit<ComponentProps<typeof KitModal>, "titleExtra" | "sheet"> & { help?: string }) {
  // on a phone or tablet every dialog is a sheet (mobile plan 2.4): the same props, the same dialog
  const sheet = useFormFactor() !== "laptop";
  return <KitModal {...props} sheet={sheet} titleExtra={help && <HelpLink to={help} />} />;
}

/** The one delete button everywhere: a red bin. `label` says what it deletes (tooltip and screen readers). */
export function DeleteButton({ label, onClick, size = 17, testId }: { label: string; onClick: () => void; size?: number; testId?: string }) {
  return (
    <IconButton label={label} tone="danger" testId={testId} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <Icon name="trash" size={size} />
    </IconButton>
  );
}

/** Asks before deleting: the title names what goes, the body says what else happens. */
export function ConfirmDelete({ title, confirm, onConfirm, onClose, children }: { title: string; confirm: string; onConfirm: () => unknown; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("dialogs");
  return (
    <Modal title={title} onClose={onClose} buttons={[{ label: t("cancel") }, { label: confirm, danger: true, onClick: onConfirm }]}>
      <div data-testid="confirm-delete" style={{ display: "contents" }}>{children}</div>
    </Modal>
  );
}

/** Colour sample: beads round, blends striped with their mix in the middle, combos thread + bead dot. */
export function Swatch({ entry }: { entry: ColorEntry | undefined }) {
  if (!entry) return <div className={s.swatch} />;
  if (entry.isCombo && entry.thread && entry.bead)
    return (
      <div className={s.swatch} style={{ background: entry.thread.hex }}>
        <div style={{ position: "absolute", inset: "22%", borderRadius: "50%", background: entry.bead.hex, border: "1px solid rgba(0,0,0,.4)" }} />
      </div>
    );
  if (entry.isBlend && entry.parts?.length) {
    const n = entry.parts.length;
    const bg = `linear-gradient(135deg,${entry.parts.map((p, i) => `${p.entry.hex} ${(i / n) * 100}% ${((i + 1) / n) * 100}%`).join(",")})`;
    return (
      <div className={s.swatch} style={{ background: bg }}>
        <div style={{ position: "absolute", inset: "25%", borderRadius: 3, background: entry.hex, border: "1px solid rgba(255,255,255,.6)" }} />
      </div>
    );
  }
  return <div className={cx(s.swatch, entry.kind === "bead" && s.bead)} style={{ background: entry.hex }} />;
}

export type { MenuItem };

export { s as ui };
