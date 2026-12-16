import { describe, expect, it } from "vitest";
import { extrasOf, newCheckId, stateOf, withBaseState } from "./extras";
import { newProject } from "./projects";

describe("what a project has to get", () => {
  const p = newProject("p", "Bird");
  it("the one-off base first — only from: own —, then the checklist as added", () => {
    const own = { ...p, fabric: { from: "own" as const, base: "wood" as const, label: "heart" }, checklist: [{ id: "chk:aaaaaaaa", text: "frame" }, { id: "chk:bbbbbbbb", text: "charm", ordered: true as const }, { id: "chk:cccccccc", text: "x", done: true as const }] };
    expect(extrasOf(own)).toEqual([
      { kind: "base", id: "base", text: "heart", state: "get" },
      { kind: "item", id: "chk:aaaaaaaa", text: "frame", state: "get" },
      { kind: "item", id: "chk:bbbbbbbb", text: "charm", state: "ordered" },
      { kind: "item", id: "chk:cccccccc", text: "x", state: "got" },
    ]);
    expect(extrasOf({ ...own, fabric: { from: "kit", base: "wood" } }).map((e) => e.kind)).toEqual(["item", "item", "item"]);
    expect(extrasOf(p)).toEqual([]);
  });
  it("states: to get → ordered → got it; the base's is kept on its fabric", () => {
    expect([{}, { ordered: true as const }, { done: true as const }, { done: true as const, ordered: true as const }].map(stateOf)).toEqual(["get", "ordered", "got", "got"]);
    const own = { ...p, fabric: { from: "own" as const, base: "plastic" as const } };
    expect(withBaseState(own, "ordered").fabric.state).toBe("ordered");
    expect(withBaseState(withBaseState(own, "got"), "get").fabric).toEqual(own.fabric);
  });
  it("new ids are chk: and 8 of [a-z0-9]", () => {
    expect(newCheckId()).toMatch(/^chk:[a-z0-9]{8}$/);
    expect(newCheckId()).not.toBe(newCheckId());
  });
});
