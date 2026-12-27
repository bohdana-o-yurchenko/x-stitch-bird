"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectPhotoUrl } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import type { PictureSrc } from "../common/ItemPicture";
import { usePreview } from "../common/Tiles";

export type ProjectPicture = { src: PictureSrc; photo: boolean };

/** A project's picture: its pattern's preview, or its own photo (`photo`: smooth, not pixelated; both whole and centred). */
export function useProjectPicture(lib: Library, p: Project, pattern: PatternSummary | undefined): ProjectPicture {
  const preview = usePreview(lib, pattern);
  const [photo, setPhoto] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!p.image) return;
    let live = true;
    const id = p.image;
    void projectPhotoUrl(id).then((url) => live && setPhoto({ id, url }));
    return () => {
      live = false;
    };
  }, [p.image]);
  if (p.image) return { src: photo?.id === p.image ? photo.url : undefined, photo: true };
  return { src: preview, photo: false };
}
