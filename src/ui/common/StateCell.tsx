"use client";

import type { ReactNode } from "react";
import type { DotKind } from "@/core/stash/coverage";
import { cx, Icon, motion, useBecame, type IconName } from "../kit";
import s from "./state.module.css";

/** ok: in hand · way: on its way · miss: not enough · free: not needed, or nothing takes it · listed: put on the list by hand. */
export type StateKind = DotKind | "listed";
/** A state's sign, the same wherever it is said. */
export const STATE_SIGN: Record<StateKind, IconName> = { ok: "check", way: "truck", miss: "alert", free: "minus", listed: "list" };

/**
 * What state a material is in: its sign and words, one line. What is missing is bold. The sign of another state grows in, ✓ is
 * drawn. `just`: it has only now come to this (said where the button was).
 */
export function StateCell({ kind, title, just, children, testId }: { kind: StateKind; /** On hover. */ title?: string; just?: boolean; children: ReactNode; testId?: string }) {
  const became = useBecame(kind) || just;
  return (
    <span className={cx(s.state, s[kind])} title={title} data-kind={kind} data-testid={testId}>
      <Icon key={kind} name={STATE_SIGN[kind]} className={became ? (kind === "ok" ? motion.draw : motion.signIn) : undefined} />
      <span>{children}</span>
    </span>
  );
}
