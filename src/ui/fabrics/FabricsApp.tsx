"use client";

import { FabricsAppView } from "./FabricsAppView";
import { useFabricsPage } from "./useFabricsPage";

/** Fabrics, signed in: a layout over `useFabricsPage` — its looks are `FabricsAppView`. */
export default function FabricsApp() {
  const fab = useFabricsPage();
  if (!fab.allowed) return null;
  return <FabricsAppView fab={fab} />;
}
