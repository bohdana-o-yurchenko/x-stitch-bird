import { describe, expect, it } from "vitest";
import { cleanStashItem } from "../stash/stash";
import { cleanProgress } from "../projects/progress";
import { cleanProject } from "../projects/projects";
import { cleanOwnFabric } from "../fabrics/own";
import { CODE, NAME, NOTE, nameFromFile, readBound, storedText } from "./limits";

/* B68 §12 (I9's store half): every cleaner cuts a new write to its size; what's already stored is read whole. */

const long = (n: number) => "x".repeat(n);

describe("text limits when stored", () => {
  it("storedText: a write is cut, the same stored value kept, a read kept up to the bound", () => {
    expect(storedText(` ${long(60)} `, NAME, {})).toHaveLength(NAME);
    expect(storedText(long(60), NAME, { prev: { name: long(60) } }, "name")).toHaveLength(60);
    expect(storedText(long(61), NAME, { prev: { name: long(60) } }, "name")).toHaveLength(NAME);
    expect(storedText(long(150), NAME)).toHaveLength(150);
    expect(storedText(long(500), NAME)).toHaveLength(readBound(NAME));
  });

  const project = { id: "project:abcd1234", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: 1 };
  const fabric = { id: "fabric:own-abcd1234", type: "aida", count: 14, look: null };
  const cases: [string, (v: unknown, w?: { prev?: Record<string, unknown> | null }) => Record<string, unknown> | null, Record<string, unknown>, string, number][] = [
    ["stash note", cleanStashItem as never, { id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 0 }, "note", NOTE],
    ["progress note", cleanProgress as never, { id: "progress:abcd1234:2026-12-01", project: "project:abcd1234", day: "2026-12-01", stitches: 5 }, "note", NOTE],
    ["project name", cleanProject as never, project, "name", NAME],
    ["project maker", cleanProject as never, { ...project, name: "P" }, "maker", NAME],
    ["project note", cleanProject as never, { ...project, name: "P" }, "note", NOTE],
    ["own fabric maker", cleanOwnFabric as never, { ...fabric, line: "Aida", code: "1", colourName: "" }, "maker", NAME],
    ["own fabric line", cleanOwnFabric as never, { ...fabric, maker: "M", code: "1", colourName: "" }, "line", NAME],
    ["own fabric code", cleanOwnFabric as never, { ...fabric, maker: "M", line: "Aida", colourName: "" }, "code", CODE],
    ["own fabric colour name", cleanOwnFabric as never, { ...fabric, maker: "M", line: "Aida", code: "1" }, "colourName", NAME],
  ];

  it.each(cases)("%s: a new write is cut; an old, longer one is read whole and kept when re-saved unchanged", (_, clean, base, key, max) => {
    const old = long(max + 10);
    expect((clean({ ...base, [key]: old }, { prev: null }) as Record<string, string>)[key]).toHaveLength(max);
    expect((clean({ ...base, [key]: old }) as Record<string, string>)[key]).toHaveLength(max + 10);
    expect((clean({ ...base, [key]: old }, { prev: { [key]: old } }) as Record<string, string>)[key]).toHaveLength(max + 10);
  });

  it("a name read from a file: cut to NAME, the full one given back for the notes", () => {
    expect(nameFromFile("  Owl  ")).toEqual({ name: "Owl" });
    const r = nameFromFile(`A ${long(70)}`);
    expect(r.name).toHaveLength(NAME);
    expect(r.full).toBe(`A ${long(70)}`);
  });
});
