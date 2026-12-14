import { describe, expect, it, vi } from "vitest";
import { newProject, type Project } from "@/core/projects/projects";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountPictureApi: {} }));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

const { memoryServer } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { projectsStore } = await import("./projects");
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};

describe("changing a project (SPEC §15.71, on the records engine)", () => {
  it("two quick changes both land: each applies to the latest; only what changed goes up; its needs stay here", async () => {
    projectsStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    const p = newProject("pat", "Bird");
    await projectsStore.put(p);
    const a = projectsStore.update(p.id, { status: "active" });
    const b = projectsStore.update(p.id, (q) => ({ ...q, sources: { ...q.sources, floss: "stash" } }));
    expect(await a).toBe(true);
    expect(await b).toBe(true);
    expect(projectsStore.get().items!.get(p.id)).toMatchObject({ status: "active", sources: { floss: "stash" } });
    await sync();
    expect(memoryServer.items("project").get(p.id)).toMatchObject({ status: "active", sources: { floss: "stash" } });
    // needs: worked out here, never in the outbox
    const needs = { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 10, h: 10 } } as Project["needs"];
    const pending = accountSync.get().engine!.pending();
    await projectsStore.update(p.id, { needs, needsAt: 5 });
    expect(accountSync.get().engine!.pending()).toBe(pending);
    expect(projectsStore.get().items!.get(p.id)).toMatchObject({ needs, needsAt: 5 });
    // a newer copy from the account keeps them
    await projectsStore.update(p.id, { name: "Bird 2" });
    await sync();
    expect(projectsStore.get().items!.get(p.id)).toMatchObject({ name: "Bird 2", needs, needsAt: 5 });
  });
});

describe("a project stored before the fabric rework (premobile §4)", () => {
  it("is read in the new shape, and a change to it is written over it", async () => {
    const { fabric: _, ...old } = newProject("pat3", "Heron");
    void _;
    const legacy = { ...old, sources: { fabric: "stash", floss: "kit", beads: "kit" }, piece: "stash:fabric:x~1", fabric: { ref: "fabric:own-abcd", name: "Mine", count: 16 } };
    memoryServer.push("project", old.id, legacy as never, 0, ["seed-legacy"], "seed");
    projectsStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    await sync();
    await vi.waitFor(() => expect(projectsStore.get().items!.get(old.id)).toBeDefined());
    expect(projectsStore.get().items!.get(old.id)!.fabric).toEqual({ from: "stash", piece: "stash:fabric:x~1", ref: "fabric:own-abcd", name: "Mine", count: 16 });
    expect(await projectsStore.update(old.id, { name: "Heron 2" })).toBe(true);
    await sync();
    // the account's copy, cleaned on the write: the new shape and the mirror for an older tab
    expect(memoryServer.items("project").get(old.id)).toMatchObject({ name: "Heron 2", fabric: { from: "stash", piece: "stash:fabric:x~1" }, piece: "stash:fabric:x~1", sources: { fabric: "stash" } });
  });
});

describe("a project's checklist (premobile §2)", () => {
  it("add → Undo → gone; set → Undo → back; remove → Undo → back in place; saved with the project", async () => {
    const { checklist } = await import("./projects");
    projectsStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    const p = newProject("pat2", "Owl");
    await projectsStore.put(p);
    const list = () => projectsStore.get().items!.get(p.id)!.checklist ?? [];
    expect(await checklist.add(p.id, "   ")).toBeNull();
    const undoAdd = (await checklist.add(p.id, " frame 20 × 25 "))!, second = (await checklist.add(p.id, "charm ×2"))!;
    expect(list().map((i) => i.text)).toEqual(["frame 20 × 25", "charm ×2"]);
    await second();
    expect(list().map((i) => i.text)).toEqual(["frame 20 × 25"]);
    const [first] = list(), undoSet = (await checklist.set(p.id, first!.id, { ordered: true }))!;
    expect(list()[0]).toMatchObject({ ordered: true });
    const undoGot = (await checklist.set(p.id, first!.id, { done: true }))!;
    expect(list()[0]).toMatchObject({ done: true });
    expect(list()[0]).not.toHaveProperty("ordered");
    await undoGot(); // the Ordered comes back
    expect(list()[0]).toMatchObject({ ordered: true });
    expect(list()[0]).not.toHaveProperty("done");
    await undoSet();
    expect(list()[0]).toEqual(first);
    const third = (await checklist.add(p.id, "bow"))!;
    void third;
    const undoRemove = (await checklist.remove(p.id, first!.id))!;
    expect(list().map((i) => i.text)).toEqual(["bow"]);
    await undoRemove();
    expect(list().map((i) => i.text)).toEqual(["frame 20 × 25", "bow"]);
    await undoAdd();
    expect(list().map((i) => i.text)).toEqual(["bow"]);
    expect(await checklist.set(p.id, "chk:nothere0", { done: true })).toBeNull();
    await sync();
    expect(memoryServer.items("project").get(p.id)).toMatchObject({ checklist: [{ text: "bow" }] });
  });
});
