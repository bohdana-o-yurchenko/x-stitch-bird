import { describe, expect, it, vi } from "vitest";
import { newProject, type Project } from "@/core/projects/projects";

const saved: Project[] = [];
const h = vi.hoisted(() => ({ release: [] as (() => void)[] }));
vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountPictureApi: {},
  accountItems: () => ({
    list: async () => [],
    // each save waits until the test lets it through: two changes are in flight at once
    save: (p: Project) => new Promise<boolean>((done) => h.release.push(() => {
      saved.push(structuredClone(p));
      done(true);
    })),
    remove: async () => true,
  }),
}));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

await import("../../tests/support/memoryAccount");
const { projectsStore } = await import("./projects");

describe("changing a project (SPEC §15.71)", () => {
  it("two quick changes both land: each applies to the latest, and the saves go in order with the latest", async () => {
    projectsStore.load("u1");
    await vi.waitFor(() => expect(projectsStore.get().items).not.toBeNull());
    const p = newProject("pat", "Bird");
    const made = projectsStore.put(p);
    await vi.waitFor(() => expect(h.release).toHaveLength(1));
    h.release.shift()!();
    await made;
    const a = projectsStore.update(p.id, { status: "active" });
    const b = projectsStore.update(p.id, (q) => ({ ...q, sources: { ...q.sources, floss: "stash" } }));
    expect(projectsStore.get().items!.get(p.id)).toMatchObject({ status: "active", sources: { floss: "stash" } });
    await vi.waitFor(() => expect(h.release).toHaveLength(1));
    h.release.shift()!();
    await a;
    await vi.waitFor(() => expect(h.release).toHaveLength(1));
    h.release.shift()!();
    await b;
    expect(saved.at(-1)).toMatchObject({ status: "active", sources: { floss: "stash" } });
  });
});
