import { afterEach, describe, expect, it, vi } from "vitest";
import { runFindBlends } from "./heavy";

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
      else this.onmessage?.({ data: [{ a: "dmc:310", b: "dmc:White", deltaE: 1.5 }] } as MessageEvent);
    });
  }
  terminate() {
    this.terminated = true;
  }
}

describe("heavy jobs", () => {
  it("no workers here: on the main thread", async () => {
    vi.stubGlobal("Worker", undefined);
    const out = await runFindBlends("#808080");
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]!.a.brand).toBe("DMC");
  });

  it("a worker: its answer, and the worker ended", async () => {
    FakeWorker.mode = "answer";
    vi.stubGlobal("Worker", FakeWorker);
    expect(await runFindBlends("#808080")).toEqual([expect.objectContaining({ deltaE: 1.5 })]);
    expect(FakeWorker.last!.terminated).toBe(true);
  });

  it("a worker that fails: on the main thread instead", async () => {
    FakeWorker.mode = "fail";
    vi.stubGlobal("Worker", FakeWorker);
    const out = await runFindBlends("#808080");
    expect(FakeWorker.last!.terminated).toBe(true);
    expect(out.length).toBeGreaterThan(1);
  });
});
