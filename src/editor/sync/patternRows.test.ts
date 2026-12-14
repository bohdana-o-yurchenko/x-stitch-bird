import { describe, expect, it } from "vitest";
import { goneFromAccount } from "./patternRows";

describe("patterns the account no longer lists (mobile 1.9)", () => {
  it("those taken from it (a revision known) and absent from its list; ones never sent stay", () => {
    const known = { owl: { rev: 3 }, bird: { rev: 1 }, fresh: { rev: null }, gone: { rev: 2 } };
    expect(goneFromAccount(known, new Set(["owl", "bird"]))).toEqual([{ id: "gone", rev: 2 }]);
    expect(goneFromAccount({}, new Set())).toEqual([]);
  });
});
