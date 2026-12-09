import { describe, expect, it, vi } from "vitest";
import { newProject, type Project } from "@/core/projects/projects";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountPictureApi: {}, accountItems: () => ({}) }));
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
