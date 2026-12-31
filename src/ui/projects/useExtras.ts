"use client";

import { useTranslations } from "next-intl";
import { withBaseState, type Extra, type ExtraState } from "@/core/projects/extras";
import type { Project } from "@/core/projects/projects";
import { checklist, projectsStore, snapshot } from "@/editor/projects";
import { useConfirmFirst, type RowButton } from "../stash/useConfirmFirst";
import { flash, useChange } from "./changes";

/*
 * What a project has to get besides floss, beads and fabric (premobile §5.3): the checklist and a one-off base. Every
 * action goes through `useChange` — shown at once, saved behind, toast with Undo, "Not saved" on failure — and the row
 * that changed flashes. A mobile screen takes this hook, not the component.
 */

/** The key a row flashes by (`useFlash`). */
export const extraKey = (p: Pick<Project, "id">, e: Pick<Extra, "id">) => `${p.id}|${e.id}`;

export function useExtras(p: Project) {
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  const run = useChange();
  const button = useConfirmFirst();
  /** What a row says: its text; a base without a description: "Wooden blank, 16 ct". */
  const nameOf = (e: Extra) => e.text || t("baseCount", { base: tf(`base_${p.fabric.base ?? "fabric"}`), count: p.fabric.count ?? p.needs?.fabric.count ?? "" });
  /** Flashes the row once the change is made (not when it failed). */
  const done = async (e: Pick<Extra, "id">, ok: Promise<boolean>) => {
    if (await ok) flash(new Set([extraKey(p, e)]));
    return ok;
  };

  /** To get → ordered → got it (and back): a checklist item's marks, or the one-off base's state. */
  const setState = (e: Extra, state: ExtraState) => {
    const say = () => (state === "got" ? t("checkGotToast", { text: nameOf(e) }) : state === "ordered" ? t("checkOrderedToast", { text: nameOf(e) }) : null);
    if (e.kind === "base")
      return done(e, run(async () => {
        const undo = snapshot({ projects: [p.id] });
        return (await projectsStore.update(p.id, (q) => withBaseState(q, state))) ? undo : null;
      }, say));
    const fields = state === "got" ? { done: true } : state === "ordered" ? { done: false, ordered: true } : { done: false, ordered: false };
    return done(e, run(() => checklist.set(p.id, e.id, fields), say));
  };
  return {
    nameOf, setState,
    /** The answers in To buy: the row says it, then goes. */
    buttons: (e: Extra): { bought?: RowButton; order?: RowButton; receive?: RowButton } => (e.state === "ordered"
      ? { receive: button(`receive:${e.id}`, () => setState(e, "got")) }
      : { bought: button(`buy:${e.id}`, () => setState(e, "got")), order: button(`order:${e.id}`, () => setState(e, "ordered")) }),
    add: async (text: string): Promise<boolean> => {
      const ok = await run(() => checklist.add(p.id, text), () => t("checkAdded", { text: text.trim() }), { stays: true });
      return ok;
    },
    rename: (e: Extra, text: string) => done(e, run(() => checklist.set(p.id, e.id, { text }))),
    remove: (e: Extra) => run(() => checklist.remove(p.id, e.id), () => t("checkRemoved", { text: e.text })),
  };
}
