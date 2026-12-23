"use client";

import { AccessView } from "./AccessView";
import { useAccessPage } from "./useAccessPage";

/**
 * Who may use what (SPEC §15.68), for admins: find an account by email, set its plan (with an end) and its roles (SPEC
 * §15.79: design, stitching). For anyone else there is no such page.
 */
export default function AccessApp() {
  const vm = useAccessPage();
  if (!vm.shown) return null;
  return <AccessView {...vm} />;
}
