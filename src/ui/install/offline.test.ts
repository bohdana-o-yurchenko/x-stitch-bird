import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { heard, worksOffline, type OfflineCopy } from "./offline";

const none: OfflineCopy = { phase: "none", update: false, done: 0, total: 0 };

describe("the app saved for offline, as the page hears it (quick wins QW7)", () => {
  it("saving n of all, then saved — the first time or a new version", () => {
    const a = heard(none, { type: "sw-progress", update: false, done: 3, total: 40 });
    expect(a).toEqual({ phase: "saving", update: false, done: 3, total: 40 });
    expect(heard(a, { type: "sw-saved", update: false, done: 40, total: 40 })).toEqual({ phase: "saved", update: false, done: 40, total: 40 });
    expect(heard(none, { type: "sw-progress", update: true, done: 1, total: 40 }).update).toBe(true);
  });

  it("failed is kept, with how far it got; anything else said changes nothing", () => {
    expect(heard(none, { type: "sw-failed", update: false, done: 12, total: 40 })).toMatchObject({ phase: "failed", done: 12 });
    expect(heard(none, { type: "skip-waiting" })).toBe(none);
  });

  it("which build is being saved is kept", () => {
    expect(heard(none, { type: "sw-saved", update: true, done: 40, total: 40, version: "b2" })).toMatchObject({ phase: "saved", version: "b2" });
  });
});

describe("a new version is one only when its build isn't this page's (C6)", () => {
  /** A worker: its script, and the build it says it is when asked. */
  const worker = (script: string, version?: string) => ({
    scriptURL: `https://x.app${script}`,
    postMessage: (m: { type: string }, ports?: MessagePort[]) => void (m.type === "which-version" && version && ports?.[0]?.postMessage({ version })),
  });
  type Worker = ReturnType<typeof worker>;
  class Registration extends EventTarget {
    installing: (EventTarget & { state: string }) | null = null;
    waiting: Worker | null = null;
    active: Worker | null = null;
    update = async () => {};
    /** Another one saved: it waits. */
    found(w: Worker) {
      this.installing = Object.assign(new EventTarget(), { state: "installing" });
      this.dispatchEvent(new Event("updatefound"));
      this.waiting = w;
      this.installing.state = "installed";
      this.installing.dispatchEvent(new Event("statechange"));
    }
  }
  class Container extends EventTarget {
    reg = new Registration();
    controller: Worker | null = null;
    register = async () => this.reg;
    getRegistration = async () => this.reg;
    takeOver(w: Worker) {
      this.controller = this.reg.active = w;
      this.reg.waiting = null;
      this.dispatchEvent(new Event("controllerchange"));
    }
  }
  const settle = () => new Promise((r) => setTimeout(r, 30));
  let sw: Container;

  /** A window of the installed app, of build b1, served by `controller`. */
  async function open(controller: Worker | null, waiting: Worker | null = null) {
    sw = new Container();
    sw.controller = sw.reg.active = controller;
    sw.reg.waiting = waiting;
    vi.stubGlobal("navigator", { serviceWorker: sw });
    const page = await import("./offline");
    page.startOffline();
    await settle();
    return page;
  }

  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers({ toFake: ["setInterval"] });
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_BUILD_ID", "b1");
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("document", new EventTarget());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("the full worker taking over from the tiny one is the install, not an update", async () => {
    const page = await open(worker("/sw.js"));
    const full = worker("/sw-app.js", "b1");
    sw.reg.found(full);
    sw.takeOver(full);
    await settle();
    expect(page.updateReady()).toBe(false);
  });

  it("the same build saved again isn't an update: waiting, or taking over", async () => {
    const page = await open(worker("/sw-app.js", "b1"));
    const again = worker("/sw-app.js", "b1");
    sw.reg.found(again);
    await settle();
    expect(page.updateReady()).toBe(false);
    sw.takeOver(again);
    await settle();
    expect(page.updateReady()).toBe(false);
  });

  it("another build is, told once: as it waits, not again as it takes over", async () => {
    const page = await open(worker("/sw-app.js", "b1"));
    const changed = vi.fn();
    page.watchUpdate(changed);
    const next = worker("/sw-app.js", "b2");
    sw.reg.found(next);
    await vi.waitFor(() => expect(page.updateReady()).toBe(true));
    sw.takeOver(next);
    await settle();
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("another build found waiting as the page opens, or brought by another window", async () => {
    const page = await open(worker("/sw-app.js", "b1"), worker("/sw-app.js", "b2"));
    await vi.waitFor(() => expect(page.updateReady()).toBe(true));
    vi.resetModules();
    const other = await open(worker("/sw-app.js", "b1"));
    sw.takeOver(worker("/sw-app.js", "b2"));
    await vi.waitFor(() => expect(other.updateReady()).toBe(true));
  });

  it("the tiny worker back (the app uninstalled) isn't one", async () => {
    const page = await open(worker("/sw-app.js", "b1"));
    sw.takeOver(worker("/sw.js"));
    await settle();
    expect(page.updateReady()).toBe(false);
  });
});

describe("\"works offline\" is said once both the app and the account's things are here (C6)", () => {
  const saved: OfflineCopy = { phase: "saved", update: false, done: 40, total: 40, version: "b1" };
  const found: OfflineCopy = { phase: "saved", update: false, done: 0, total: 0 };

  it("nothing to download (a tab, signed out): as the app is saved; not when it was saved before", () => {
    expect(worksOffline(saved, null)).toBe(true);
    expect(worksOffline({ ...saved, phase: "saving" }, null)).toBe(false);
    expect(worksOffline(found, null)).toBe(false);
  });

  it("waits for the download, and the download for the app", () => {
    expect(worksOffline(saved, { phase: "running" })).toBe(false);
    expect(worksOffline(saved, { phase: "done", first: false })).toBe(true);
    expect(worksOffline({ ...saved, phase: "saving" }, { phase: "done", first: true })).toBe(false);
    expect(worksOffline(saved, { phase: "done", first: true })).toBe(true);
  });

  it("the app saved on an earlier visit: as the first download ends — not after a later catch-up, nor a new version", () => {
    expect(worksOffline(found, { phase: "done", first: true })).toBe(true);
    expect(worksOffline(found, { phase: "done", first: false })).toBe(false);
    expect(worksOffline({ ...saved, update: true }, { phase: "done", first: false })).toBe(false);
  });
});
