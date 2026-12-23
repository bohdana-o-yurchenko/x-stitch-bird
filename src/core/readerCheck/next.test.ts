import { describe, expect, it } from "vitest";
import { marksLeft, nextUnmarked } from "./next";

const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
const ok = { v: "ok" as const };

describe("going through a check", () => {
  it("counts what isn't marked", () => {
    expect(marksLeft(items, {})).toBe(3);
    expect(marksLeft(items, { b: ok, c: { v: "issue" }, gone: ok })).toBe(1);
  });

  it("goes to the next one not marked, from the first after the last", () => {
    expect(nextUnmarked(items, "a", { a: ok })?.id).toBe("b");
    expect(nextUnmarked(items, "a", { a: ok, b: ok })?.id).toBe("c");
    expect(nextUnmarked(items, "c", { c: ok })?.id).toBe("a");
    expect(nextUnmarked(items, "b", { a: ok, b: ok, c: ok })).toBeUndefined();
  });
});
