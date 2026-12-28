"use client";

import { MirrorFromView } from "./MirrorFromView";
import { useMirrorFromCentre } from "./useSimpleDialogs";

export function MirrorFromCentreDialog({ onClose }: { onClose: () => void }) {
  return <MirrorFromView {...useMirrorFromCentre()} onClose={onClose} />;
}
