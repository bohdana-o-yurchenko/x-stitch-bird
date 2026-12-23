"use client";

import type { RefWindowData } from "@/editor/types";
import { ReferenceWindowView } from "./ReferenceWindowView";
import { useReferenceWindow } from "./useReferenceWindow";

export function ReferenceWindow({ data }: { data: RefWindowData }) {
  const vm = useReferenceWindow(data);
  return <ReferenceWindowView {...vm} />;
}
