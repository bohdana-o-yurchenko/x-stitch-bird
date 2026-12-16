import { describe, expect, it } from "vitest";
import { newProject, type CheckItem, type Needs, type Project } from "../projects/projects";
import type { ChangeDef, Outcome } from "./change";
import { CHANGES } from "./registry";
import { checklistAdd, checklistRemove, checklistSet, needsRead } from "./projects";

/* premobile §5.1: a project's checklist changes — pure, one item each, both devices' items kept when redone. */

const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === "object") for (const v of Object.values(o)) deepFreeze(v);
  return Object.freeze(o);
};
const it1: CheckItem = { id: "chk:aaaaaaaa", text: "frame" }, it2: CheckItem = { id: "chk:bbbbbbbb", text: "charm" };
const proj = (checklist?: CheckItem[]): Project => ({ ...newProject("p", "Bird", 1), ...(checklist ? { checklist } : {}) });
const itemOf = (o: Outcome<Project>) => (o === "nothing" ? undefined : o.item);
const SAMPLES: [string, Project | null, unknown[]][] = [
  ["project.checklistAdd", proj(), [it1]],
  ["project.checklistAdd", proj([it1]), [it2, 0]],
  ["project.checklistSet", proj([it1]), [it1.id, { text: " new ", done: true }]],
  ["project.checklistSet", proj([{ ...it1, ordered: true }]), [it1.id, { ordered: false }]],
  ["project.checklistRemove", proj([it1, it2]), [it2.id]],
];

describe("checklist changes", () => {
  it.each(SAMPLES)("%s is pure: the input (frozen) untouched, the same output twice", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<Project, unknown[]>;
    const frozen = item && deepFreeze(structuredClone(item)), a = def.run(frozen, ...deepFreeze(structuredClone(args))), b = def.run(item, ...args);
    expect(a).toEqual(b);
    expect(a).not.toBe("nothing");
  });
  it.each(SAMPLES)("%s writes only the checklist", (name, item, args) => {
    const def = CHANGES[name] as unknown as ChangeDef<Project, unknown[]>;
    expect(def.writes).toEqual({ checklist: "relative" });
    const out = itemOf(def.run(item, ...args))!;
    const keys = new Set([...Object.keys(item!), ...Object.keys(out)]);
    expect([...keys].filter((k) => JSON.stringify((item as never)[k]) !== JSON.stringify((out as never)[k]))).toEqual(["checklist"]);
  });

  it("add: at the end, or in place (Undo of a removal); twice is once; no project: nothing", () => {
    const once = itemOf(checklistAdd.run(proj(), it1))!;
    expect(once.checklist).toEqual([it1]);
    expect(checklistAdd.run(once, it1)).toBe("nothing");
    expect(itemOf(checklistAdd.run(proj([it1]), it2, 0))!.checklist).toEqual([it2, it1]);
    expect(checklistAdd.run(null, it1)).toBe("nothing");
  });
  it("set: that item only; done takes ordered off; false takes a mark away; text trimmed, never emptied; a missing id: nothing", () => {
    const p = proj([it1, it2]);
    expect(itemOf(checklistSet.run(p, it1.id, { done: true, ordered: true }))!.checklist![0]).toEqual({ ...it1, done: true, ordered: true });
    expect(itemOf(checklistSet.run(proj([{ ...it1, ordered: true }]), it1.id, { done: true }))!.checklist).toEqual([{ ...it1, done: true }]);
    expect(itemOf(checklistSet.run(proj([{ ...it1, done: true }]), it1.id, { done: false, ordered: true }))!.checklist).toEqual([{ ...it1, ordered: true }]);
    expect(itemOf(checklistSet.run(p, it2.id, { text: "  bow " }))!.checklist).toEqual([it1, { ...it2, text: "bow" }]);
    expect(itemOf(checklistSet.run(p, it2.id, { text: "  " }))!.checklist).toEqual([it1, it2]);
    expect(checklistSet.run(p, "chk:zzzzzzzz", { done: true })).toBe("nothing");
  });
  it("remove: that item only; the last one takes the field away; a missing id: nothing", () => {
    expect(itemOf(checklistRemove.run(proj([it1, it2]), it1.id))!.checklist).toEqual([it2]);
    expect(itemOf(checklistRemove.run(proj([it1]), it1.id))).not.toHaveProperty("checklist");
    expect(checklistRemove.run(proj([it1]), it2.id)).toBe("nothing");
    expect(checklistRemove.run(proj(), it2.id)).toBe("nothing");
  });

  it("two devices: A ticks item 1, B removes item 2 offline — redone on the server's copy, both applied", () => {
    const server = proj([it1, it2]);
    const mine = itemOf(checklistSet.run(server, it1.id, { done: true }))!; // A's, already on the server
    const theirs = itemOf(checklistRemove.run(mine, it2.id))!; // B's, redone on it
    expect(theirs.checklist).toEqual([{ ...it1, done: true }]);
    // the other order gives the same
    const other = itemOf(checklistSet.run(itemOf(checklistRemove.run(server, it2.id))!, it1.id, { done: true }))!;
    expect(other.checklist).toEqual(theirs.checklist);
  });
  it("two devices adding: both items stay; the same item removed twice: the second finds nothing", () => {
    const a = itemOf(checklistAdd.run(proj(), it1))!, both = itemOf(checklistAdd.run(a, it2))!;
    expect(both.checklist!.map((i) => i.id)).toEqual([it1.id, it2.id]);
    const gone = itemOf(checklistRemove.run(both, it1.id))!;
    expect(checklistRemove.run(gone, it1.id)).toBe("nothing");
  });
});

describe("needs read again (project.needsRead)", () => {
  const thread = (ref: string) => ({ ref, brand: "DMC", code: ref.slice(4), name: "", hex: "#000000", metres: 2 });
  const needs = (...refs: string[]): Needs => ({ threads: refs.map(thread), beads: [], fabric: { base: "fabric", count: 14, w: 10, h: 10 } });
  const base: Project = { ...newProject("p", "Bird", 1), needs: needs("dmc:310", "dmc:666"), needsAt: 100, subs: { "dmc:310": "dmc:3371", "dmc:666": "dmc:321" } };

  it("keeps an equivalent while its colour is still in the pattern, drops it once the colour is gone", () => {
    const out = itemOf(needsRead.run(base, needs("dmc:310", "dmc:700"), 200));
    expect(out).toMatchObject({ needsAt: 200, subs: { "dmc:310": "dmc:3371" } });
    expect(out?.subs).not.toHaveProperty("dmc:666");
  });

  it("an older read never wins over a newer one", () => {
    expect(needsRead.run(base, needs("dmc:1"), 50)).toBe("nothing");
  });

  it("leaves finished and typed-by-hand projects alone", () => {
    expect(needsRead.run({ ...base, status: "done" }, needs("dmc:1"), 200)).toBe("nothing");
    expect(needsRead.run({ ...base, needs: { ...base.needs!, manual: true } }, needs("dmc:1"), 200)).toBe("nothing");
  });
});
