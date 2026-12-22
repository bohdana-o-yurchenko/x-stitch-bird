import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";

const picked = vi.hoisted(() => ({ file: null as File | null, accept: "" }));
vi.mock("@/platform/files", async (real) => ({ ...(await real<typeof import("@/platform/files")>()), pickFile: async (accept: string) => ((picked.accept = accept), picked.file) }));

const { pickProgress, PROGRESS_FILES, readProgressFile } = await import("./progressFile");

const XML = `<chart_progress><properties charttitle="Heart" chartwidth="4" chartheight="5"/><fullstitches><stitch x="1" y="1" stitched_time="2026-10-12T10:00:00"/></fullstitches></chart_progress>`;
const file = (bytes: Uint8Array | string, name: string) => new File([bytes as BlobPart], name);
const gz = () => file(gzipSync(XML), "heart.opgz");

afterEach(() => (picked.file = null));

describe("another app's progress file", () => {
  it("a gzip file is Хрестики's, whatever its name", async () => {
    await expect(readProgressFile(file(gzipSync(XML), "x.bin"))).resolves.toMatchObject({ app: "xrestyky", name: "Heart", stitched: 1 });
  });

  it("anything else is read as Pattern Keeper's, and throws when it isn't", async () => {
    await expect(readProgressFile(file("hello", "a.pk_progress"))).rejects.toThrow();
    await expect(readProgressFile(file("", "a.pk_progress"))).rejects.toThrow();
  });

  it("pickProgress: none picked, a readable one, an unreadable one", async () => {
    await expect(pickProgress()).resolves.toBeNull();
    expect(picked.accept).toBe(PROGRESS_FILES);
    picked.file = gz();
    await expect(pickProgress()).resolves.toMatchObject({ app: "xrestyky" });
    picked.file = file("hello", "a.pk_progress");
    await expect(pickProgress()).resolves.toBe("failed");
  });
});
