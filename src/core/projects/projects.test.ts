import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shoppingList } from "../calculator/shopping";
import { parsePattern } from "../formats/json/parse";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { cleanProject, needsOf, newProject, onFabric } from "./projects";

describe("a project's needs (SPEC §15.71)", () => {
  it("come from the pattern's shopping list — floss in metres, beads, the fabric to cut — and are stored as they are", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const needs = needsOf(pattern, shoppingList(pattern));
    expect(needs.threads.length).toBeGreaterThan(0);
    expect(needs.fabric).toMatchObject({ base: "fabric", count: 14 });
    const p = { ...newProject(pattern.id, "Bird"), needs, needsAt: 5 };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });

  it("on the project's own fabric (SPEC §15.88): another count — smaller, less floss — the pattern untouched", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const fabric = { ref: "fabric:dmc-aida-18/White", name: "DMC Aida 18 ct · White", count: 18 };
    const as = needsOf(pattern, shoppingList(pattern)), p18 = onFabric(pattern, fabric), on = needsOf(p18, shoppingList(p18));
    expect(on.fabric).toMatchObject({ count: 18, ref: fabric.ref, name: fabric.name });
    expect(on.fabric.w).toBeLessThan(as.fabric.w);
    expect(on.threads.reduce((a, t) => a + t.metres, 0)).toBeLessThan(as.threads.reduce((a, t) => a + t.metres, 0));
    expect([pattern.count, on.stitches]).toEqual([14, as.stitches]);
    expect(onFabric(pattern, undefined)).toBe(pattern);
  });

  it("its file and fabric are kept only when well-formed", () => {
    const file = { id: `img:${"a".repeat(32)}`, name: "bird.oxs", size: 1200, w: 60, h: 40 }, fabric = { ref: "fabric:own-abcd", name: "Mine", count: 16 };
    const p = { ...newProject(undefined, "Bird"), file, fabric };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
    for (const bad of [{ ...file, id: "img:x" }, { ...file, size: -1 }, { ...file, name: " " }, "x"]) expect(cleanProject({ ...p, file: bad })).not.toHaveProperty("file");
    for (const bad of [{ ...fabric, ref: "dmc:310" }, { ...fabric, count: 0 }, 5]) expect(cleanProject({ ...p, fabric: bad })).not.toHaveProperty("fabric");
  });
});
