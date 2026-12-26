import { describe, expect, it } from "vitest";
import { splitKey } from "./Tooltip";

describe("a hint's key stands on a ground of its own", () => {
  it("is taken out of the words, wherever it is", () => {
    expect(splitKey("Pencil (P)")).toEqual({ text: "Pencil", keys: ["P"] });
    expect(splitKey("Undo (⌘Z)")).toEqual({ text: "Undo", keys: ["⌘Z"] });
    expect(splitKey("Redo (Ctrl+Y)")).toEqual({ text: "Redo", keys: ["Ctrl+Y"] });
    expect(splitKey("Eraser (E) — erases crosses")).toEqual({ text: "Eraser — erases crosses", keys: ["E"] });
    expect(splitKey("Turn back a quarter ([)")).toEqual({ text: "Turn back a quarter", keys: ["["] });
  });
  it("what isn't a key stays in the words", () => {
    for (const t of ["Finished (3)", "bead (15/0)", "Magic (a lot)", "DMC 310"]) expect(splitKey(t)).toEqual({ text: t, keys: [] });
  });
});
