import { keepNeeded, MAX_CHECKLIST, type CheckItem, type Needs, type Project } from "../projects/projects";
import { change } from "./change";

/*
 * A project's checklist changes (premobile §2): each touches one item, by id — two devices changing different items
 * both keep theirs when redone on the server's copy (a `project.patch` of the array would let the last one win).
 */
const RELATIVE = { checklist: "relative" } as const;

/** An item added (at the end, or at `at`: Undo of a removal puts it back in place). Already there: nothing. */
export const checklistAdd = change({
  kind: "project",
  writes: RELATIVE,
  run(item: Project | null, add: CheckItem, at?: number) {
    const list = item?.checklist ?? [];
    if (!item || list.some((x) => x.id === add.id) || list.length >= MAX_CHECKLIST) return "nothing";
    const next = [...list];
    next.splice(at !== undefined && at >= 0 && at <= next.length ? at : next.length, 0, { ...add });
    return { item: { ...item, checklist: next } };
  },
});

/** One item's text and marks: `done: true` takes `ordered` off; `false` takes the mark away. A missing id: nothing. */
export const checklistSet = change({
  kind: "project",
  writes: RELATIVE,
  run(item: Project | null, id: string, fields: { text?: string; done?: boolean; ordered?: boolean }) {
    const at = item?.checklist?.findIndex((x) => x.id === id) ?? -1;
    if (!item || at < 0) return "nothing";
    const next: CheckItem = { ...item.checklist![at]! };
    if (fields.text !== undefined && fields.text.trim()) next.text = fields.text.trim();
    if (fields.done === true) {
      next.done = true;
      delete next.ordered;
    } else if (fields.done === false) delete next.done;
    if (fields.ordered === true) next.ordered = true;
    else if (fields.ordered === false) delete next.ordered;
    return { item: { ...item, checklist: item.checklist!.map((x, i) => (i === at ? next : x)) } };
  },
});

/** One item taken out. */
export const checklistRemove = change({
  kind: "project",
  writes: RELATIVE,
  run(item: Project | null, id: string) {
    if (!item?.checklist?.some((x) => x.id === id)) return "nothing";
    const rest = item.checklist.filter((x) => x.id !== id);
    if (!rest.length) {
      const { checklist: _, ...none } = item;
      void _;
      return { item: none };
    }
    return { item: { ...item, checklist: rest } };
  },
});

/**
 * Its needs read again from its pattern as it was at `at` (its last change, ms) — what it keeps per colour (own
 * switches, pins, equivalents) only for colours still in it. A device that read an older pattern doesn't win over a
 * newer read; finished and typed-by-hand projects aren't read again.
 */
export const needsRead = change({
  kind: "project",
  writes: { needs: "derived", needsAt: "derived", overrides: "derived", extra: "derived", pins: "derived", subs: "derived" },
  run(item: Project | null, needs: Needs, at: number) {
    if (!item || item.status === "done" || item.needs?.manual || (item.needsAt ?? 0) > at) return "nothing";
    return { item: keepNeeded({ ...item, needs, needsAt: at }) };
  },
});

export const PROJECT_CHANGES = {
  "project.needsRead": needsRead,
  "project.checklistAdd": checklistAdd,
  "project.checklistSet": checklistSet,
  "project.checklistRemove": checklistRemove,
} as const;
