// Designs changed offline go up after a sync cycle, one run at a time (docs/refactor-audit.md C1).
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PatternRepository } from "@/persistence";

const mock = vi.hoisted(() => ({ account: { signedIn: true }, waiting: 1, catchUp: vi.fn<() => Promise<void>>() }));
vi.mock("@/persistence", () => ({
  account: mock.account,
  patternsReady: async () => {},
  patternsWaiting: () => mock.waiting,
  createPersistence: () => ({ patterns: { catchUp: mock.catchUp } }),
}));
import { sendWaitingPatterns } from "./patternCatchUp";

beforeEach(() => {
  mock.account.signedIn = true;
  mock.waiting = 1;
  mock.catchUp.mockReset().mockResolvedValue();
});
afterEach(() => vi.unstubAllGlobals());

it("sends what waits, once", async () => {
  await sendWaitingPatterns();
  expect(mock.catchUp).toHaveBeenCalledTimes(1);
});

it("does nothing signed out, offline, or with nothing waiting", async () => {
  mock.account.signedIn = false;
  await sendWaitingPatterns();
  mock.account.signedIn = true;
  vi.stubGlobal("navigator", { onLine: false });
  await sendWaitingPatterns();
  vi.unstubAllGlobals();
  mock.waiting = 0;
  await sendWaitingPatterns();
  expect(mock.catchUp).not.toHaveBeenCalled();
});

it("asked while one runs: the same promise, and once more after it — only if something still waits", async () => {
  let end = () => {};
  mock.catchUp.mockImplementationOnce(() => new Promise((r) => (end = r)));
  const first = sendWaitingPatterns();
  await vi.waitFor(() => expect(mock.catchUp).toHaveBeenCalledTimes(1));
  expect(sendWaitingPatterns()).toBe(first);
  expect(sendWaitingPatterns()).toBe(first);
  end();
  await first;
  expect(mock.catchUp).toHaveBeenCalledTimes(2);

  mock.catchUp.mockImplementationOnce(() => new Promise((r) => (end = r)));
  const next = sendWaitingPatterns();
  await vi.waitFor(() => expect(mock.catchUp).toHaveBeenCalledTimes(3));
  void sendWaitingPatterns();
  mock.waiting = 0;
  end();
  await next;
  expect(mock.catchUp).toHaveBeenCalledTimes(3);
});

it("the editor starting: its library's whole catch-up, even with no design waiting (photo windows)", async () => {
  mock.waiting = 0;
  const catchUp = vi.fn(async () => {});
  await sendWaitingPatterns({ catchUp } as unknown as PatternRepository);
  expect(catchUp).toHaveBeenCalledTimes(1);
  expect(mock.catchUp).not.toHaveBeenCalled();
});

it("a run that fails is over: the next one goes", async () => {
  mock.catchUp.mockRejectedValueOnce(new Error("no database"));
  await sendWaitingPatterns();
  await sendWaitingPatterns();
  expect(mock.catchUp).toHaveBeenCalledTimes(2);
});
