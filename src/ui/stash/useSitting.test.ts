import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { StashItem } from "@/core/stash/stash";
import { memoryServer } from "../../../tests/support/memoryAccount";

const { accountSync } = await import("@/editor/sync/account");
const { stashStore } = await import("@/editor/stash");
const { forget, record, undoAll, undoLast } = await import("@/editor/stashSitting");
const { focusNext, useSitting } = await import("./useSitting");

const t = (ref: string, skeins: number): StashItem => ({ id: `stash:${ref}`, what: "thread", ref, skeins, metres: 0 });
const skeins = (ref: string) => (stashStore.get().items?.get(`stash:${ref}`) as { skeins?: number } | undefined)?.skeins;
/** How many colours the sitting has changed (what `useSitting` answers). */
function changed() {
  let n = -1;
  renderToString(createElement(() => ((n = useSitting()), null)));
  return n;
}
/** Types an amount as the Stash view does: what was before is recorded, then the new one saved. */
async function type(ref: string, n: number) {
  record(`stash:${ref}`, stashStore.get().items?.get(`stash:${ref}`));
  await stashStore.put(t(ref, n));
  await vi.waitFor(() => expect(skeins(ref)).toBe(n));
}

beforeAll(async () => {
  stashStore.load("u");
  await vi.waitFor(() => expect(accountSync.get().engine).not.toBeNull());
  await accountSync.get().engine!.ready;
  await vi.waitFor(() => expect(stashStore.get().items).not.toBeNull());
});
afterEach(async () => {
  forget();
  for (const id of [...stashStore.get().items!.keys()]) await stashStore.remove(id);
  memoryServer.rows.clear();
  vi.unstubAllGlobals();
});

describe("the Stash view's sitting", () => {
  it("nothing typed: nothing to take back", async () => {
    expect(changed()).toBe(0);
    expect(undoLast()).toBeNull();
    expect(await undoAll()).toBe(true);
  });

  it("undoLast goes back change by change, the last first; a colour not there before is removed", async () => {
    await stashStore.put(t("dmc:310", 1));
    await type("dmc:310", 2);
    await type("dmc:310", 3);
    await type("dmc:321", 5);
    expect(changed()).toBe(2);
    expect(undoLast()).toBe("stash:dmc:321");
    await vi.waitFor(() => expect(skeins("dmc:321")).toBeUndefined());
    expect(changed()).toBe(1);
    expect(undoLast()).toBe("stash:dmc:310");
    await vi.waitFor(() => expect(skeins("dmc:310")).toBe(2));
    expect(changed()).toBe(1);
    expect(undoLast()).toBe("stash:dmc:310");
    await vi.waitFor(() => expect(skeins("dmc:310")).toBe(1));
    expect(changed()).toBe(0);
    expect(undoLast()).toBeNull();
  });

  it("undoAll restores each colour's first value", async () => {
    await stashStore.put(t("dmc:310", 1));
    await type("dmc:310", 2);
    await type("dmc:310", 3);
    await type("dmc:321", 5);
    expect(await undoAll()).toBe(true);
    await vi.waitFor(() => expect([skeins("dmc:310"), skeins("dmc:321")]).toEqual([1, undefined]));
    expect(changed()).toBe(0);
    expect(undoLast()).toBeNull();
  });

  it("forget clears the sitting, leaving the stash as it is", async () => {
    await type("dmc:310", 2);
    forget();
    expect(changed()).toBe(0);
    expect(undoLast()).toBeNull();
    expect(skeins("dmc:310")).toBe(2);
  });

  it("focusNext goes to the field after or before; at an end it stays", () => {
    const fields = [0, 1, 2].map(() => ({ focus: vi.fn(), scrollIntoView: vi.fn() }));
    vi.stubGlobal("document", { querySelectorAll: () => fields });
    const el = (i: number) => fields[i] as unknown as HTMLElement;
    focusNext(el(0), 1);
    expect(fields[1]!.focus).toHaveBeenCalledOnce();
    expect(fields[1]!.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    focusNext(el(2), -1);
    expect(fields[1]!.focus).toHaveBeenCalledTimes(2);
    focusNext(el(2), 1);
    expect(fields.map((f) => f.focus.mock.calls.length)).toEqual([0, 2, 0]);
  });
});
