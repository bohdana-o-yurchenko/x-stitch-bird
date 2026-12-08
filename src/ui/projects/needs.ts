import type { Needs, Project, ProjectFabric } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectFile } from "@/editor/projects";

/**
 * What a project needs on a fabric (none: as its pattern says), worked out anew (SPEC §15.88): from its pattern, else the
 * file it was made from; typed by hand, only the fabric changes. Null: it can't be read now.
 */
export async function projectNeeds(lib: Library, p: Project, fabric: ProjectFabric | undefined): Promise<Needs | null> {
  if (p.needs?.manual) {
    const f = { ...p.needs.fabric };
    delete f.ref;
    delete f.name;
    return { ...p.needs, fabric: fabric ? { ...f, base: fabric.base ?? "fabric", count: fabric.count, ...(fabric.ref && !fabric.base ? { ref: fabric.ref, name: fabric.name } : {}) } : f };
  }
  const own = p.patternId ? await lib.needsOf(p.patternId, fabric) : null;
  if (own || !p.file) return own;
  const blob = await projectFile(p.file);
  return (blob && (await lib.readFile(blob, p.file.name, fabric))?.needs) ?? null;
}
