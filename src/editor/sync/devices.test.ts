import { describe, expect, it } from "vitest";
import { DEVICE_STALE, shownDevices } from "./engine";

const NOW = 1_800_000_000_000, H = 3600e3;
const dev = (id: string, label: string, ago: number | null, pending = 0) => ({ id, label, at: ago === null ? null : NOW - ago, pending });

describe("the other devices shown", () => {
  it("one per name, the newest; none unseen for 30 days; any with changes waiting stays", () => {
    const shown = shownDevices([
      dev("mac-old", "Mac · Chrome", 20 * H),
      dev("mac-new", "Mac · Chrome", 1 * H),
      dev("phone", "Android · Chrome", 3 * H),
      dev("phone-gone", "iPhone · Safari", DEVICE_STALE + H),
      dev("mac-waiting", "Mac · Chrome", 40 * H, 2),
      dev("gone-waiting", "Windows · Edge", DEVICE_STALE + H, 1),
    ], NOW);
    expect(shown.map((d) => d.id)).toEqual(["mac-new", "phone", "mac-waiting", "gone-waiting"]);
  });

  it("keeps one whose last pull isn't known", () => {
    expect(shownDevices([dev("x", "Mac · Safari", null)], NOW).map((d) => d.id)).toEqual(["x"]);
  });
});
