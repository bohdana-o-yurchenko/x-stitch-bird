"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import type { Plan } from "@/core/projects/plan";
import { planNow } from "@/editor/projects";
import type { Undo } from "@/editor/orders";
import { showToast } from "../common/PageToast";

/*
 * Every change that moves the supply says what it moved (SPEC §15.73): the plan before and after are compared; who
 * gained which colours from whom is said in one line with Undo, and the rows that changed flash once. Where the
 * browser can, the page moves to its new state smoothly (rows sliding to their new places).
 */

// ——— the rows that changed, for a moment ———
let flashing: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function flash(keys: Set<string>) {
  flashing = keys;
  listeners.forEach((l) => l());
  setTimeout(() => {
    if (flashing !== keys) return;
    flashing = new Set();
    listeners.forEach((l) => l());
  }, 1400);
}
/** `project|colour` keys flashing now (and `project` for a project whose place changed). */
export const useFlash = () => useSyncExternalStore(subscribe, () => flashing, () => flashing);

type Booked = Map<string, number>;
const bookedOf = (p: Plan): Booked => {
  const m = new Map<string, number>();
  for (const pp of p.projects) for (const l of [...pp.threads, ...pp.beads]) m.set(`${pp.project.id}|${l.need.ref}`, l.booked);
  return m;
};

/** What a change did, as words: places in the queue, colours gained (and from whom), set free. */
export function useDescribe() {
  const t = useTranslations("projectsPage");
  return (before: Plan, after: Plan): { text: string | null; keys: Set<string> } => {
    const a = bookedOf(before), b = bookedOf(after), keys = new Set<string>();
    const name = (id: string) => after.projects.find((p) => p.project.id === id)?.project.name ?? before.projects.find((p) => p.project.id === id)?.project.name ?? "";
    const code = (ref: string) => {
      for (const pp of after.projects) for (const l of [...pp.threads, ...pp.beads]) if (l.need.ref === ref) return `${l.need.brand === "DMC" ? "DMC " : `${l.need.brand} `}${l.need.code}`;
      return ref;
    };
    const gained = new Map<string, string[]>(), lost = new Map<string, string[]>();
    for (const k of new Set([...a.keys(), ...b.keys()])) {
      const d = (b.get(k) ?? 0) - (a.get(k) ?? 0);
      if (Math.abs(d) < 0.05) continue;
      keys.add(k);
      const [project, ref] = k.split("|") as [string, string];
      const into = d > 0 ? gained : lost;
      into.set(project, [...(into.get(project) ?? []), ref]);
    }
    const moved = after.projects.filter((p) => p.place && before.projects.find((q) => q.project.id === p.project.id)?.place !== p.place);
    for (const p of moved) keys.add(p.project.id);
    const parts: string[] = [];
    const first = moved.find((p) => gained.has(p.project.id)) ?? moved[0];
    if (first) parts.push(t("nowPlace", { name: first.project.name, n: first.place! }));
    for (const [project, refs] of gained) {
      const from = [...lost].filter(([, r]) => r.some((x) => refs.includes(x))).map(([id]) => name(id));
      const colours = refs.slice(0, 3).map(code).join(", ") + (refs.length > 3 ? "…" : "");
      parts.push(from.length ? t("gotFrom", { name: name(project), colours, n: refs.length, from: from.map((f) => `«${f}»`).join(", ") }) : t("got", { name: name(project), colours, n: refs.length }));
      if (parts.length >= 2) break;
    }
    if (!gained.size)
      for (const [project, refs] of lost) {
        parts.push(t("freed", { name: name(project), n: refs.length }));
        break;
      }
    return { text: parts.length ? parts.join(" · ") : null, keys };
  };
}

/** Runs a change smoothly (the browser's view transitions, where there are any); done once the change has run. */
export async function smoothly(change: () => void): Promise<void> {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { updateCallbackDone: Promise<void> } };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  // the browser runs the change a moment later (after taking the picture of the page as it was)
  await doc.startViewTransition(change).updateCallbackDone.catch(() => {});
}

/**
 * A change of projects or the stash, said and undoable: `act` makes it and gives its Undo (null: it didn't happen);
 * `say` words it when the plan's comparison wouldn't (an order: what was ordered for whom).
 */
export function useChange() {
  const describe = useDescribe();
  const t = useTranslations("projectsPage");
  return async (act: () => Promise<Undo | null>, say?: (after: Plan | null) => string | null, o: { smooth?: boolean } = {}) => {
    const before = planNow();
    // the stores change at once (the save follows): inside a view transition the rows slide to their new places
    let pending: Promise<Undo | null> = Promise.resolve(null);
    const start = () => flushSync(() => {
      pending = act();
    });
    if (o.smooth) await smoothly(start);
    else start();
    // said at once, as it's shown; the save follows
    const after = planNow();
    const d = before && after ? describe(before, after) : { text: null, keys: new Set<string>() };
    flash(d.keys);
    const text = [say?.(after), d.text].filter(Boolean).join(" · ") || null;
    const saved = pending;
    if (text) showToast(text, async () => {
      const b = planNow();
      await (await saved)?.();
      const a = planNow();
      if (b && a) flash(describe(b, a).keys);
    });
    if (!(await saved)) {
      showToast(t("notSaved"));
      return false;
    }
    return true;
  };
}
