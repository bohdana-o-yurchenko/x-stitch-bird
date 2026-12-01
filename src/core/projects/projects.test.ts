import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shoppingList } from "../calculator/shopping";
import { parsePattern } from "../formats/json/parse";
import { ALL_SYMBOLS } from "../symbols/symbols";
import { cleanProject, needsOf, newProject } from "./projects";

describe("a project's needs (SPEC §15.71)", () => {
  it("come from the pattern's shopping list — floss in metres, beads, the fabric to cut — and are stored as they are", () => {
    const { pattern } = parsePattern(JSON.parse(readFileSync(new URL("../../../tests/fixtures/1.json", import.meta.url), "utf8")), ALL_SYMBOLS);
    const needs = needsOf(pattern, shoppingList(pattern));
    expect(needs.threads.length).toBeGreaterThan(0);
    expect(needs.fabric).toMatchObject({ base: "fabric", count: 14 });
    const p = { ...newProject(pattern.id, "Bird"), needs, needsAt: 5 };
    expect(cleanProject(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});
