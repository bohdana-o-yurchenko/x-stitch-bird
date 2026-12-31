import { describe, expect, it } from "vitest";
import { BIRD_LETTERS, BIRDS, birdPath, birdSize } from "./birds";

describe("the storks sewn in crosses", () => {
  it("have only the letters that have a colour, and every one is drawn", () => {
    for (const rows of [...Object.values(BIRDS.md), ...Object.values(BIRDS.sm)]) {
      const letters = [...new Set(rows.join(""))].filter((c) => c !== ".");
      expect(letters.filter((c) => !(BIRD_LETTERS as readonly string[]).includes(c))).toEqual([]);
      const drawn = BIRD_LETTERS.reduce((n, c) => n + (birdPath(rows, c).match(/l\.62 \.62/g)?.length ?? 0), 0);
      expect(drawn).toBe(rows.join("").replaceAll(".", "").length);
    }
  });

  it("are as big as on the board", () => {
    expect(birdSize(BIRDS.md.empty)).toEqual({ across: 72, down: 56 });
    expect(birdSize(BIRDS.md.noMatch)).toEqual({ across: 64, down: 53 });
    expect(birdSize(BIRDS.md.done)).toEqual({ across: 52, down: 63 });
    expect(birdSize(BIRDS.sm.choose)).toEqual({ across: 32, down: 8 });
  });
});
