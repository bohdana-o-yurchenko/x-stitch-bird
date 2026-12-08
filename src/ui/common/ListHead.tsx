"use client";

import type { ReactNode } from "react";
import { ButtonGroup, cx, GroupItem } from "../kit";
import s from "./listHead.module.css";

/**
 * The head of a main page's list (SPEC §15.83), the same on My designs and Projects: the title and how many · search ·
 * the order · Gallery | List · what's beside · + New. Every control is there from the first paint (disabled until the
 * list comes), so nothing in it moves as it does (B65).
 */
export function ListHead({ title, count, className, children }: { title: ReactNode; /** How many are shown; null while loading (its place kept). */ count: number | null; className?: string; children: ReactNode }) {
  return (
    <div className={cx(s.head, className)} data-list-head>
      <h2>{title}</h2>
      <span className={s.count}>{count ?? ""}</span>
      <span className={s.spacer} />
      {children}
    </div>
  );
}

export type ListView = "gallery" | "list";

/** The view switch's class: it doesn't shrink. */
export const viewSwitchClass = s.fixed;

/** Gallery | List, in the list's head. */
export function ViewSwitch({ value, onChange, label, labels, testId }: { value: ListView; onChange: (v: ListView) => void; label: string; labels: Record<ListView, string>; /** Prefix: `<testId>-gallery`, `<testId>-list`. */ testId: string }) {
  return (
    <ButtonGroup mode="pressed" className={s.fixed} label={label}>
      {(["gallery", "list"] as const).map((v) => (
        <GroupItem key={v} on={value === v} onClick={() => onChange(v)} testId={`${testId}-${v}`}>{labels[v]}</GroupItem>
      ))}
    </ButtonGroup>
  );
}

/** The search box's class in the head: a fixed width (all of it on a phone). */
export const listSearchClass = s.search;
