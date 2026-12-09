import { describe, expect, it } from "vitest";
import { cleanWant } from "./wants";

describe("the shopping list by hand, as stored (BACKLOG B61)", () => {
  it("keeps a colour in a shop unit and a piece of fabric; refuses the rest", () => {
    expect(cleanWant({ id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 2, at: 1 })).toEqual({ id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 2, at: 1 });
    expect(cleanWant({ id: "want:f~ab", what: "fabric", ref: "f", w: 35, h: 50, at: 1, extra: 1 })).toEqual({ id: "want:f~ab", what: "fabric", ref: "f", w: 35, h: 50, at: 1, extra: 1 }); // a newer app's field is kept (B68 §7.5)
    for (const bad of [null, {}, { id: "stash:x", what: "thread", ref: "x", unit: "skeins", n: 1, at: 1 }, { id: "want:x", what: "thread", ref: "x", unit: "boxes", n: 1, at: 1 }, { id: "want:x", what: "thread", ref: "x", unit: "skeins", n: 0, at: 1 }, { id: "want:x", what: "fabric", ref: "x", w: 35, at: 1 }, { id: "want:x", what: "bead", ref: "x", unit: "packs", n: 1 }])
      expect(cleanWant(bad)).toBeNull();
  });
});
