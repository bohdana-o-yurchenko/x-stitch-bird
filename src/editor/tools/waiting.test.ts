import { describe, expect, it } from "vitest";
import { newUnderlay } from "@/core/underlay/underlay";
import type { LiveRole } from "../live/LiveSync";
import { toolsWait, toolWaits } from "./waiting";

/* L17: greyed tools are really off, and say why. */
const image = newUnderlay("i", 100, 100, { w: 10, h: 10 });
const state = (role: LiveRole, underlay: typeof image | null = null) => ({ underlay, live: { role, others: 0 } });

describe("the tools wait", () => {
  it("not as one draws, alone or as the window that edits", () => {
    expect(toolsWait(state("off"))).toBeNull();
    expect(toolsWait(state("editing"))).toBeNull();
    expect(toolsWait(state("off", { ...image, behind: true }))).toBeNull();
    expect(toolWaits(null, "pencil")).toBe(false);
  });

  it("while the image behind the chart is edited: every one", () => {
    expect(toolsWait(state("off", { ...image, behind: false }))).toBe("image");
    expect(toolWaits("image", "pencil")).toBe(true);
    expect(toolWaits("image", "pan")).toBe(true);
    expect(toolWaits("image")).toBe(true);
  });

  it("while another window draws: those that change the design; looking around still works", () => {
    expect(toolsWait(state("following"))).toBe("window");
    expect(toolsWait(state("takingOver"))).toBe("window");
    for (const id of ["pencil", "eraser", "fill", "autofill", "partial"] as const) expect(toolWaits("window", id)).toBe(true);
    // undo, the mirror, the brush…: no tool of their own
    expect(toolWaits("window")).toBe(true);
    for (const id of ["pan", "picker", "select", "magicWand"] as const) expect(toolWaits("window", id)).toBe(false);
  });
});
