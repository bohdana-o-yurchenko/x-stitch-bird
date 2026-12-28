"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Project } from "@/core/projects/projects";
import { Figures } from "../common/Figures";
import { Modal } from "../common/widgets";
import { Button, cx, Icon, motion, Preview, useModalClose } from "../kit";
import s from "./finishing.module.css";
import type { CelebrationVM } from "./useCelebration";
import type { ProjectPicture } from "./useProjectPicture";

type Props = Pick<CelebrationVM, "t" | "touch" | "cloth" | "rain" | "seal" | "done" | "raining" | "hurry" | "setSharing" | "setLeftovers" | "fromKit" | "facts" | "span">
  & { p: Project; picture: ProjectPicture; onClose: () => void };

export function CelebrationView({ p, picture, onClose, t, touch, cloth, rain, seal, done, raining, hurry, setSharing, setLeftovers, fromKit, facts, span }: Props) {
  const closer = useRef<() => void>(null);
  const size = touch ? "lg" : undefined;
  return (
    // a press anywhere goes to the end; after it, one beside the dialog closes
    <div onPointerDownCapture={(e) => {
      if (!done) hurry();
      else if (!(e.target as Element).closest("[role=dialog]")) closer.current?.();
    }}>
      <Modal title={t("celebrateTitle")} hideTitle still mid onClose={onClose} className={s.celebrate} testId="celebration">
        <Closer give={(close) => (closer.current = close)} />
        <div className={cx(s.top, picture.src === null && s.bare)}>
          {picture.src !== null && (
            <span className={cx(s.picture, !done && s.sewing)} data-testid="celebrate-picture">
              <Preview src={picture.src} loading={picture.src === undefined} fit="cover" ratio="28 / 35" pixelated={!picture.photo} />
              <canvas ref={cloth} className={s.cloth} hidden={done} aria-hidden data-testid="celebrate-cloth" />
            </span>
          )}
          <span ref={seal} className={cx(s.seal, done ? motion.signIn : s.unsealed)} data-testid="celebrate-seal"><Icon name="check" /></span>
        </div>
        <div className={s.words}>
          <h2>{t("celebrateTitle")}</h2>
          <p className={s.name}>{t.rich("celebrateBody", { name: p.name, b: (x) => <b>{x}</b> })}</p>
          {facts.length > 0 && <Figures look="row" rows={facts} className={s.facts} testId="celebrate-facts" />}
          {span && <p className={s.span}><Icon name="cal" />{span}</p>}
          <div className={s.buttons}>
            {fromKit && <Button size={size} onClick={() => setLeftovers(true)} testId="celebrate-leftovers">{t("leftoversAdd")}</Button>}
            <Button size={size} icon="share" onClick={() => setSharing(true)} testId="celebrate-share">{t("share")}</Button>
            <Button size={size} variant="primary" autoFocus onClick={() => closer.current?.()} testId="celebrate-close">{t("celebrateClose")}</Button>
          </div>
        </div>
      </Modal>
      {raining && createPortal(<canvas ref={rain} className={s.rain} aria-hidden data-testid="celebrate-rain" />, document.body)}
    </div>
  );
}

/** Inside the dialog: hands out its way of closing, and Escape closes it (a `still` dialog doesn't by itself). */
function Closer({ give }: { give: (close: () => void) => void }) {
  const close = useModalClose();
  useEffect(() => {
    give(close);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return null;
}
