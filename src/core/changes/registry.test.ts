import { describe, expect, it } from "vitest";
import { CHANGES, changeOf } from "./registry";

/*
 * Every named change ever shipped (B69 M10): an app updated with changes waiting redoes them by name, so a name that
 * goes would set them aside as broken. Add new ones here; never remove or rename one (.claude/skills/release/RELEASING.md).
 */
const SHIPPED = [
  ...["stash", "want", "note", "price", "project", "progress", "fabric", "floss", "bead", "special", "preset", "check", "tips"].flatMap((k) => [`${k}.put`, `${k}.remove`, `${k}.patch`]),
  "stash.step", "stash.add", "stash.order", "stash.receive", "stash.cancelOrder", "stash.note",
  "tips.merge",
  "project.checklistAdd", "project.checklistSet", "project.checklistRemove", "project.needsRead",
];

describe("named changes", () => {
  it("none of the shipped ones is gone", () => {
    expect(SHIPPED.filter((name) => !changeOf(name))).toEqual([]);
  });
  it("each new one is added to the list", () => {
    expect(Object.keys(CHANGES).filter((name) => !SHIPPED.includes(name))).toEqual([]);
  });
});
