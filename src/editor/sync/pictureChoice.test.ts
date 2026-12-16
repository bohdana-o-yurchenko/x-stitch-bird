import { describe, expect, it } from "vitest";
import { ASK_OVER, pictureStep } from "./pictureChoice";

/* B69 M8 / D4. */
describe("before the pictures come down", () => {
  const step = (bytes: number, metered = false, choice?: "now" | "wifi" | "opened") => pictureStep({ bytes, metered, choice });

  it("over 200 MB asks; under it doesn't", () => {
    expect(ASK_OVER).toBe(200 * 1024 * 1024);
    expect(step(ASK_OVER + 1)).toBe("ask");
    expect(step(ASK_OVER)).toBe("download");
  });

  it("a metered connection asks whatever the size; nothing to fetch never does", () => {
    expect(step(1000, true)).toBe("ask");
    expect(step(0, true)).toBe("download");
  });

  it("the answer holds: now, on Wi-Fi, only when opened", () => {
    expect(step(ASK_OVER * 2, true, "now")).toBe("download");
    expect(step(1000, true, "wifi")).toBe("wait");
    expect(step(ASK_OVER * 2, false, "wifi")).toBe("download");
    expect(step(1000, false, "opened")).toBe("skip");
  });
});
