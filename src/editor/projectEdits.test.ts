import { describe, expect, it, vi } from "vitest";
import type { ProjectPlan } from "@/core/projects/plan";
import { newProject, type Project } from "@/core/projects/projects";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountPictureApi: {} }));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

const { memoryServer } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { planNow, projectsStore } = await import("./projects");
const { stashStore } = await import("./stash");
const { setSource, sourceIs } = await import("./projectEdits");
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};

const thread = (ref: string) => ({ ref, brand: "DMC", code: ref.slice(4), name: "", hex: "#000000", metres: 5 });
const bead = { ref: "bead:00557", brand: "Mill Hill", code: "00557", name: "", hex: "#000000", beads: 50 };
async function kept(o: Partial<Project>): Promise<{ id: string; pp: () => ProjectPlan; now: () => Project }> {
  projectsStore.load("u1");
  stashStore.load("u1");
  await vi.waitFor(() => expect(projectsStore.get().items && stashStore.get().items).toBeTruthy());
  const p: Project = { ...newProject("pat", "Bird"), status: "planned", needs: { threads: [thread("dmc:310"), thread("dmc:321")], beads: [bead], fabric: { base: "fabric", count: 14, w: 30, h: 30 } }, ...o };
  await projectsStore.put(p);
  return { id: p.id, now: () => projectsStore.get().items!.get(p.id)!, pp: () => planNow()!.projects.find((x) => x.project.id === p.id)! };
}

describe("kit / stash for a whole group (redesign L7)", () => {
  it("floss from the stash drops its colours' own sources, the beads' stay; Undo brings all of it back, on the account too", async () => {
    const p = await kept({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash", "bead:00557": "stash" } });
    const undo = await setSource(p.pp(), "floss", "stash");
    expect(p.now()).toMatchObject({ sources: { floss: "stash", beads: "kit" }, overrides: { "bead:00557": "stash" } });
    expect(p.now().overrides).not.toHaveProperty("dmc:321");
    expect(await undo!()).toBe(true);
    expect(p.now()).toMatchObject({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash", "bead:00557": "stash" } });
    await sync();
    expect(memoryServer.items("project").get(p.id)).toMatchObject({ sources: { floss: "kit" }, overrides: { "dmc:321": "stash", "bead:00557": "stash" } });
  });

  it("the fabric from the kit lets its piece go; Undo brings the piece back", async () => {
    const p = await kept({ fabric: { from: "stash", piece: "stash:fabric:x~1", ref: "fabric:x", name: "X" }, needsAt: 7 });
    const undo = await setSource(p.pp(), "fabric", "kit");
    expect(p.now().fabric).not.toHaveProperty("piece");
    await undo!();
    expect(p.now()).toMatchObject({ fabric: { from: "stash", piece: "stash:fabric:x~1" }, needsAt: 7 });
  });

  it("the source it has already changes nothing — unless a single colour has its own", async () => {
    const plain = await kept({ sources: { floss: "kit", beads: "kit" } }), own = await kept({ sources: { floss: "kit", beads: "kit" }, overrides: { "dmc:321": "stash" } });
    expect([sourceIs(plain.pp(), "floss", "kit"), sourceIs(plain.pp(), "floss", "stash"), sourceIs(own.pp(), "floss", "kit"), sourceIs(own.pp(), "beads", "kit")]).toEqual([true, false, false, true]);
    expect([sourceIs(plain.pp(), "fabric", plain.now().fabric.from), sourceIs(plain.pp(), "fabric", "own")]).toEqual([true, false]);
  });
});
