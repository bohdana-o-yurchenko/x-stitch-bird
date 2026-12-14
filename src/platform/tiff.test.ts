import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeTiff } from "./tiff";

/* The app's own TIFF reading (QW3): whatever decoder is behind it must give these pixels. */
describe("decodeTiff", () => {
  it("reads a TIFF's picture as RGBA pixels", async () => {
    const file = readFileSync("tests/fixtures/tiny-2x2.tif");
    const p = await decodeTiff(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    expect([p.width, p.height]).toEqual([2, 2]);
    expect([...p.rgba]).toEqual([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255]);
  });

  it("refuses what isn't a TIFF it can read", async () => {
    await expect(decodeTiff(new Uint8Array([0x49, 0x49, 0x2a, 0, 0, 0, 0, 0]).buffer)).rejects.toThrow();
  });
});
