import type { Project } from "@/core/projects/projects";

/** A project's page. */
export const projectHref = (p: Project) => `/projects/${p.id.slice("project:".length)}`;
