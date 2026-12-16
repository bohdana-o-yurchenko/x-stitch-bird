/*
 * What the Projects page and a project's page share (SPEC §15.71): its picture, what it lacks, its ⋯ menu, its ★.
 * The logic is in the hooks (useProjectPicture, useFreshNeeds, useProjectMenu, useFocus), the looks in the *View files;
 * this file keeps the names the pages import.
 */
export { useProjectPicture } from "./useProjectPicture";
export { useFreshNeeds } from "./useFreshNeeds";
export { pickProjectPhoto, keepProjectPhoto } from "./projectPhoto";
export { ProjectMenuSection as ProjectMenu } from "./ProjectMenuSection";
export { ProjectChipsSection as ProjectChips } from "./ProjectChipsSection";
export { NeedsDotView as NeedsDot } from "./NeedsDotView";
export { StarButtonSection as StarButton } from "./StarButtonSection";

export { projectHref } from "./projectHref";
