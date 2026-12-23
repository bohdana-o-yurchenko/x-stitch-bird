import { describe, expect, it } from "vitest";
import { byDesigner, searchDesigns, sortDesigns } from "./designList";

const d = (name: string, updatedAt: number, designer?: string) => ({ name, updatedAt, ...(designer !== undefined && { designer }) });
const list = [d("Wren", 1, "Panna"), d("owl", 3), d("Stork", 2, " Panna "), d("Bird", 4, "Alisena")];
const names = (l: { name: string }[]) => l.map((p) => p.name);

describe("My designs' list", () => {
  it("searches the name and the designer, whatever the case", () => {
    expect(names(searchDesigns(list, "  OW "))).toEqual(["owl"]);
    expect(names(searchDesigns(list, "panna"))).toEqual(["Wren", "Stork"]);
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

  it("groups by designer A–Z, the ones with none last", () => {
    const groups = byDesigner(list, "No designer");
    expect(groups.map((g) => [g.key, g.title, names(g.items)])).toEqual([
      ["Alisena", "Alisena", ["Bird"]],
      ["Panna", "Panna", ["Wren", "Stork"]],
      ["—", "No designer", ["owl"]],
    ]);
  });
});
