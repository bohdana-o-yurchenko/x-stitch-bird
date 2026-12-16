import { describe, expect, it } from "vitest";
import { createPattern } from "../../pattern/createPattern";
import { addEntry } from "../../pattern/keyEntries";
import { ALL_SYMBOLS } from "../../symbols/symbols";
import { parsePattern } from "./parse";
import { serializePattern } from "./serialize";

/* B69 M10 (as I6 for records): a newer app's fields survive being read and saved by this one. */
const newer = () => {
  const p = createPattern(5, 5, "Bird");
  addEntry(p, { t: "thread", src: "dmc:310", n: 2, st: "full" }, ALL_SYMBOLS);
  const doc = serializePattern(p) as unknown as Record<string, unknown>;
  doc.gradients = [{ from: 1 }];
  doc.pal = [{ ...(doc.pal as object[])[0], glow: true }];
  return doc;
};

describe("a pattern file with fields this app doesn't know", () => {
  it("is written back with them, at the top and in the key", () => {
    const { pattern } = parsePattern(newer(), ALL_SYMBOLS);
    pattern.name = "Edited";
    const out = serializePattern(pattern) as unknown as { gradients: unknown; pal: object[]; name: string };
    expect(out.gradients).toEqual([{ from: 1 }]);
    expect(out.pal[0]).toMatchObject({ glow: true, src: "dmc:310" });
    expect(out.name).toBe("Edited");
  });

  it("without any, nothing is added", () => {
    const doc = serializePattern(createPattern(5, 5, "Plain"));
    expect(parsePattern(doc, ALL_SYMBOLS).pattern.extra).toBeUndefined();
  });
});
