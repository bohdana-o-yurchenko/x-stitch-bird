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
  it("two quick changes both land: each applies to the latest; only what changed goes up, its needs too", async () => {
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
    // needs: synced with the project (§7.4); an older read doesn't win over a newer one
    const needs = (w: number) => ({ threads: [], beads: [], fabric: { base: "fabric", count: 14, w, h: 10 } }) as Project["needs"];
    await projectsStore.applyMany([{ id: p.id, change: "project.needsRead", args: [needs(10), 5] }]);
    await projectsStore.applyMany([{ id: p.id, change: "project.needsRead", args: [needs(20), 3] }]);
    await sync();
    expect(memoryServer.items("project").get(p.id)).toMatchObject({ needs: needs(10), needsAt: 5 });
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
