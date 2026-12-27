"use client";

import { createPortal } from "react-dom";
import type { Project } from "@/core/projects/projects";
import { Button } from "../kit";
import s from "./finishing.module.css";
import type { CelebrationVM } from "./useCelebration";

type Props = Pick<CelebrationVM, "t" | "canvas" | "setSharing" | "setLeftovers" | "fromKit" | "facts"> & { p: Project; picture: { src?: string | null }; onClose: () => void };

export function CelebrationView({ p, picture, onClose, t, canvas, setSharing, setLeftovers, fromKit, facts }: Props) {
  const view = (
    <div className={s.celebrate} role="dialog" aria-modal="true" aria-label={t("celebrateTitle")} data-testid="celebration"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <canvas ref={canvas} className={s.confetti} aria-hidden />
      <div className={s.celebrateCard}>
        <span className={s.celebratePicture}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture.src && <img src={picture.src} alt="" />}
        </span>
        <h2>{t("celebrateTitle")}</h2>
        <p className={s.celebrateName}>{t("celebrateBody", { name: p.name })}</p>
        {facts.length > 0 && <ul className={s.celebrateFacts}>{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
        <div className={s.celebrateButtons}>
          {fromKit && <Button onClick={() => setLeftovers(true)} testId="celebrate-leftovers">{t("leftoversAdd")}</Button>}
          <Button onClick={() => setSharing(true)} testId="celebrate-share">{t("share")}</Button>
          <Button variant="primary" autoFocus onClick={onClose} testId="celebrate-close">{t("celebrateClose")}</Button>
        </div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? view : createPortal(view, document.body);
}
