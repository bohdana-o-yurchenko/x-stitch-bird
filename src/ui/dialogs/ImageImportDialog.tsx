"use client";

import { ImageImportView } from "./ImageImportView";
import { useImageImport, type ImageImportProps } from "./useImageImport";

/** Image → pattern (SPEC §12.3), recomputed in a worker whenever an option changes. */
export function ImageImportDialog(props: ImageImportProps) {
  return <ImageImportView {...useImageImport(props)} />;
}
