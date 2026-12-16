import { describe, expect, it } from "vitest";
import { decodablePicture, formatByBytes, formatByName, looksLikePicture, pictureFormat, PictureFormatError, PICTURE_ACCEPT } from "./pictures";

const bytes = (...b: (number | string)[]) => new Uint8Array(b.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));
const file = (b: Uint8Array, name: string, type = "") => new File([b as BlobPart], name, { type });

describe("picture formats (quick wins QW3)", () => {
  it("knows a picture by its first bytes", () => {
    expect(formatByBytes(bytes(0x89, "PNG"))).toBe("png");
    expect(formatByBytes(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(formatByBytes(bytes("GIF89a"))).toBe("gif");
    expect(formatByBytes(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBe("webp");
    expect(formatByBytes(bytes("BM"))).toBe("bmp");
    expect(formatByBytes(bytes("II", 0x2a, 0))).toBe("tiff");
    expect(formatByBytes(bytes("MM", 0, 0x2a))).toBe("tiff");
    expect(formatByBytes(bytes(0, 0, 0, 0x18, "ftypavif"))).toBe("avif");
    expect(formatByBytes(bytes(0, 0, 0, 0x18, "ftypheic"))).toBe("heic");
    expect(formatByBytes(bytes('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe("svg");
    expect(formatByBytes(bytes("%PDF-1.7"))).toBeNull();
  });

  it("falls back to the name when the bytes say nothing", async () => {
    expect(formatByName("Scan 1.TIF")).toBe("tiff");
    expect(formatByName("photo.jpeg")).toBe("jpeg");
    expect(formatByName("notes.txt")).toBeNull();
    expect(await pictureFormat(file(bytes("??"), "a.tiff"))).toBe("tiff");
    // the bytes win over a wrong name
    expect(await pictureFormat(file(bytes(0x89, "PNG"), "a.jpg"))).toBe("png");
  });

  it("a .tif with no type from the system is still a picture", () => {
    expect(looksLikePicture({ type: "", name: "scan.tif" })).toBe(true);
    expect(looksLikePicture({ type: "image/tiff", name: "scan" })).toBe(true);
    expect(looksLikePicture({ type: "", name: "pattern.xbird" })).toBe(false);
    expect(PICTURE_ACCEPT).toContain(".tif");
    expect(PICTURE_ACCEPT).toContain(".tiff");
  });

  it("the usual formats pass as they are; one this browser can't read says which it was", async () => {
    const png = file(bytes(0x89, "PNG"), "a.png", "image/png");
    expect(await decodablePicture(png)).toBe(png);
    // no browser drawing here (node): a TIFF can't be read
    const err = await decodablePicture(file(bytes("II", 0x2a, 0), "scan.tif")).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PictureFormatError);
    expect((err as PictureFormatError).format).toBe("tiff");
    const none = await decodablePicture(file(bytes("hello"), "a.txt")).catch((e: unknown) => e);
    expect((none as PictureFormatError).format).toBeNull();
  });
});
