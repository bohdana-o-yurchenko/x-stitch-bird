import { describe, expect, it } from "vitest";
import { fileKind } from "./fileKind";

const file = (bytes: number[] | string, name: string) => new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name);
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];

describe("what a shared file is, by its bytes (mobile 2.8)", () => {
  it("a picture, whatever it is called", async () => {
    expect(await fileKind(file(PNG, "IMG_1.bin"))).toBe("picture");
    expect(await fileKind(file([0xff, 0xd8, 0xff, 0xe0, 0, 0], "photo"))).toBe("picture");
  });

  it("a chart PDF and the pattern files are patterns; a name saying .png over text isn't a picture", async () => {
    expect(await fileKind(file("%PDF-1.7\n", "chart"))).toBe("pattern");
    expect(await fileKind(file("<?xml version='1.0'?><chart><properties/></chart>", "storks.oxs"))).toBe("pattern");
    expect(await fileKind(file("{\"app\":\"stitchwork\",\"id\":\"a\"}", "bird.xbird"))).toBe("pattern");
    expect(await fileKind(file("<chart width='2'>", "download"))).toBe("pattern");
    expect(await fileKind(file("hello", "not.png"))).toBe("unknown");
  });

  it("progress files: gzip (Хрестики) by its bytes, Pattern Keeper's by its name", async () => {
    expect(await fileKind(file([0x1f, 0x8b, 8, 0, 0, 0], "stitching.bin"))).toBe("progress");
    expect(await fileKind(file("PK\u0003\u0004zzz", "storks.pk_progress"))).toBe("progress");
    expect(await fileKind(file("x", "a.opgz"))).toBe("progress");
  });

  it("anything else is unknown, said, nothing more", async () => {
    expect(await fileKind(file("a,b,c", "list.csv"))).toBe("unknown");
    expect(await fileKind(file([], "empty"))).toBe("unknown");
  });
});
