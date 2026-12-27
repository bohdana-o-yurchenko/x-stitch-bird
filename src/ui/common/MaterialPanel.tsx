"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cx, Disclosure, exitMs, IconButton, Modal, MoreMenu, motion, Tag, unknownSwatchClass, useDevice, type MenuItem } from "../kit";
import { useChoice } from "../hooks/useChoice";
import { CopyCode } from "./CopyCode";
import { PanelPart, PanelParts, SidePanel } from "./SidePanel";
import s from "./materialPanel.module.css";

/**
 * What's good to know but not the main thing (SPEC §15.79): a colour's equivalents, shades and similar ones (a fabric's
 * look and other colours) — folded under one line, closed at first; open or closed is kept in this browser.
 */
export function MaterialMore({ title, testId, children }: { title: string; testId: string; children: ReactNode }) {
  const [open, setOpen] = useChoice("colourMore", ["closed", "open"] as const, "closed");
  const size = useDevice() === "laptop" ? "md" : "lg";
  return (
    <Disclosure look="bold" icon="replace" size={size} label={title} open={open === "open"} onToggle={(on) => setOpen(on ? "open" : "closed")} testId={testId}>
      <div className={s.more}>{children}</div>
    </Disclosure>
  );
}

/** A group in it, under a quiet name: the same colour in other brands, its shades. */
export const MaterialGroup = ({ title, testId, children }: { title: ReactNode; testId?: string; children: ReactNode }) => <section data-testid={testId}><h4 className={s.group}>{title}</h4>{children}</section>;

/**
 * A chosen colour, bead, fabric or stitch, the same for each: its sample (a stitch's drawing), its code (it copies itself)
 * and ⋯, what is said of it, then on a ground its stash (a stitch's order), what's folded away, and where it is used. A
 * column at the right; `sheet` — a narrow window: over the list, ✕ and Escape close it; on touch a sheet from the bottom.
 */
export function MaterialPanel({ sheet, label, bodyKey, onClose, testId, hex, unknown, picture, code, name, facts, tags = [], menu, act, stash, more, uses }: {
  sheet: boolean;
  /** Its name: the panel's for screen readers, a sheet's title. */
  label: string;
  /** Another thing fades in where the last one was. */
  bodyKey: string;
  onClose: () => void;
  testId: string;
  hex?: string;
  /** Its colour isn't known. */
  unknown?: boolean;
  /** A stitch's drawing, instead of a colour. */
  picture?: ReactNode;
  /** What is copied when the title is pressed ("DMC 310"); none: a stitch, only named. */
  code?: string;
  name?: ReactNode;
  facts?: ReactNode;
  /** Words about it ("yours", "Discontinued"). */
  tags?: readonly { text: string; testId?: string }[];
  menu?: MenuItem[];
  /** The one thing done with it, under its facts. */
  act?: ReactNode;
  stash?: ReactNode;
  more?: ReactNode;
  uses?: ReactNode;
}) {
  const t = useTranslations("threadsPage");
  const touch = useDevice() !== "laptop", over = sheet && !touch;
  const [closing, setClosing] = useState(false);
  const close = () => {
    setClosing(true);
    setTimeout(onClose, exitMs());
  };
  useEffect(() => {
    if (!over) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape" || document.querySelector("[role=dialog], [role=menu]")) return;
      setClosing(true);
      setTimeout(onClose, exitMs());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, onClose]);
  const inSheet = sheet && touch;
  const words = <>{name && <p className={s.name}>{name}</p>}{facts && <p className={s.facts}>{facts}</p>}</>;
  const parts = (
    <>
      <PanelPart ground>
        {picture ? <div className={s.picture}>{picture}</div> : <div className={cx(s.sample, inSheet && s.low, unknown && unknownSwatchClass)} style={unknown ? undefined : { background: hex }} />}
        <div className={s.head}>
          <div className={s.words}>{inSheet ? words : <h2>{code ? <CopyCode text={code} sign="title" /> : label}</h2>}</div>
          <span className={s.tools}>
            {!!menu?.length && <MoreMenu label={t("panelMore")} of={label} items={menu} testId="panel-more" />}
            {over && <IconButton icon="x" label={t("close")} onClick={close} />}
          </span>
        </div>
        {!inSheet && words}
        {tags.length > 0 && <p className={s.tags}>{tags.map((x) => <Tag key={x.text} testId={x.testId}>{x.text}</Tag>)}</p>}
        {act && <div className={s.act}>{act}</div>}
      </PanelPart>
      {stash && <PanelPart ground><div className={s.ground}>{stash}</div></PanelPart>}
      {more && <PanelPart>{more}</PanelPart>}
      {uses && <PanelPart><div className={s.uses}>{uses}</div></PanelPart>}
    </>
  );
  if (inSheet) return <Modal sheet title={label} onClose={onClose} testId={testId}><PanelParts>{parts}</PanelParts></Modal>;
  return (
    <SidePanel side="right" over={over} label={label} testId={testId} className={cx(over && s.over, over && (closing ? motion.sideOut : motion.sideIn))}>
      <div key={bodyKey} className={s.body}>{parts}</div>
    </SidePanel>
  );
}

/** Its column while there's nothing to show: its place stays, so the page keeps its shape. */
export function EmptyPanel({ round }: { round?: boolean }) {
  const t = useTranslations("threadsPage");
  return (
    <SidePanel side="right" label={t("panelEmpty")} testId="panel-empty">
      <PanelPart>
        <div className={cx(s.sample, s.none, round && s.round)} aria-hidden />
        <p className={s.name}><b>{t("panelEmpty")}</b></p>
        <p className={s.facts}>{t("panelEmptyHint")}</p>
      </PanelPart>
    </SidePanel>
  );
}
