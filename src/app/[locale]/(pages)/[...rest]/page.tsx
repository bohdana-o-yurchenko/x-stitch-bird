import { notFound } from "next/navigation";

/** An address that is no page: the 404 (../not-found.tsx) under the pages' bar, not Next's bare one. */
export default function NoSuchPage() {
  notFound();
}
