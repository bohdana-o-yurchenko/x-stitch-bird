import type { Step } from "./tours";

const id = (testId: string) => `[data-testid="${testId}"]`;
/** What it stands in: a field with its sign, a switch of all its views. */
const round = (testId: string) => `:has(> ${id(testId)})`;

/**
 * The guide of the projects (SPEC §15.109), over their list. As the editor's intro (tours.ts), but it points by `data-testid`; what
 * isn't there (no projects yet: no list, no focus) isn't highlighted, the card stands in the middle.
 */
export const PROJECTS_TOUR: Step[] = [
  { id: "projectsWelcome", targets: [] },
  { id: "projectsAdd", targets: ['button[data-testid^="project-add"]'], tip: true },
  { id: "projectsStatuses", targets: [id("status-nav"), id("status-filters")], tip: true },
  { id: "projectsFind", targets: [round("projects-search"), id("projects-group-by"), round("projects-view-gallery")] },
  { id: "projectsFocus", targets: [id("focus")] },
  { id: "projectsOpen", targets: [] },
  { id: "projectsMaterials", targets: [id("tab-threads"), id("tab-beads"), id("tab-fabrics")] },
  { id: "projectsStats", targets: [id("tab-myStats")] },
  { id: "projectsDone", targets: [] },
];
