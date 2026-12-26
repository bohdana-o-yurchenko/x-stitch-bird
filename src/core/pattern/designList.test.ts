import { describe, expect, it } from "vitest";
import { byDesigner, searchDesigns, sortDesigns, workedOnLast } from "./designList";

const d = (name: string, updatedAt: number, designer?: string) => ({ name, updatedAt, ...(designer !== undefined && { designer }) });
const list = [d("Wren", 1, "VDV"), d("owl", 3), d("Stork", 2, " VDV "), d("Bird", 4, "Alisena")];
const names = (l: { name: string }[]) => l.map((p) => p.name);

describe("My designs' list", () => {
  it("searches the name and the designer, whatever the case", () => {
    expect(names(searchDesigns(list, "  OW "))).toEqual(["owl"]);
    expect(names(searchDesigns(list, "vdv"))).toEqual(["Wren", "Stork"]);
    expect(names(searchDesigns(list, " "))).toEqual(names(list));
    expect(searchDesigns(list, "heron")).toEqual([]);
  });

  it("sorts by name, else the latest first; the list stays as it was", () => {
    expect(names(sortDesigns(list, "name"))).toEqual(["Bird", "owl", "Stork", "Wren"]);
    expect(names(sortDesigns(list, "recent"))).toEqual(["Bird", "owl", "Stork", "Wren"]);
    expect(names(sortDesigns(list, "designer"))).toEqual(["Bird", "owl", "Stork", "Wren"]);
    expect(names(sortDesigns([d("b", 1), d("a", 2), d("c", 3)], "recent"))).toEqual(["c", "a", "b"]);
    expect(names(list)).toEqual(["Wren", "owl", "Stork", "Bird"]);
  });

  it("the three to go on with: the one open in the editor, then the latest changed (redesign L4)", () => {
    const all = [d("a", 1), d("b", 4), d("c", 3), d("e", 2), d("f", 5)].map((x) => ({ ...x, id: x.name }));
    expect(names(workedOnLast(all, null))).toEqual(["f", "b", "c"]);
    // opened last, though others were changed later
    expect(names(workedOnLast(all, "a"))).toEqual(["a", "f", "b"]);
    expect(names(workedOnLast(all, "b"))).toEqual(["b", "f", "c"]);
    // gone from the list, or fewer than three
    expect(names(workedOnLast(all, "gone"))).toEqual(["f", "b", "c"]);
    expect(names(workedOnLast(all.slice(0, 2), "a"))).toEqual(["a", "b"]);
    expect(workedOnLast([], "a")).toEqual([]);
    expect(names(all)).toEqual(["a", "b", "c", "e", "f"]);
  });

  it("groups by designer A–Z, the ones with none last", () => {
    const groups = byDesigner(list, "No designer");
    expect(groups.map((g) => [g.key, g.title, names(g.items)])).toEqual([
      ["Alisena", "Alisena", ["Bird"]],
      ["VDV", "VDV", ["Wren", "Stork"]],
      ["—", "No designer", ["owl"]],
    ]);
  });
});
