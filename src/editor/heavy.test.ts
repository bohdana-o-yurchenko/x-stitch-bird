import { afterEach, describe, expect, it, vi } from "vitest";
import { runImageToPattern } from "./heavy";

/* Heavy jobs run in a Web Worker, and on the main thread when there is none or it fails. */
afterEach(() => vi.unstubAllGlobals());

class FakeWorker {
  static mode: "answer" | "fail" = "answer";
  static last: FakeWorker | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  constructor() {
    FakeWorker.last = this;
  }
  postMessage() {
    queueMicrotask(() => {
      if (FakeWorker.mode === "fail") this.onerror?.();
      else this.onmessage?.({ data: { w: 1, h: 1, cells: ["dmc:White"], used: 1 } } as MessageEvent);
    });
  }
  terminate() {
    this.terminated = true;
  }
}

/** One black pixel. */
const black = { pixels: { width: 1, height: 1, data: [0, 0, 0, 255] }, maxColours: 5, skipLightest: false, blends: null };

describe("heavy jobs", () => {
  it("no workers here: on the main thread", async () => {
    vi.stubGlobal("Worker", undefined);
    expect((await runImageToPattern(black)).cells).toEqual(["dmc:310"]);
  });

  it("a worker: its answer, and the worker ended", async () => {
    FakeWorker.mode = "answer";
    vi.stubGlobal("Worker", FakeWorker);
    expect((await runImageToPattern(black)).cells).toEqual(["dmc:White"]);
    expect(FakeWorker.last!.terminated).toBe(true);
  });

  it("a worker that fails: on the main thread instead", async () => {
    FakeWorker.mode = "fail";
    vi.stubGlobal("Worker", FakeWorker);
    expect((await runImageToPattern(black)).cells).toEqual(["dmc:310"]);
    expect(FakeWorker.last!.terminated).toBe(true);
  });
});
