"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { CustomColor } from "@/core/pattern/types";
import { requestStart } from "@/editor/startRequest";
import type { NewPatternOptions } from "@/editor/actions/pattern";
import { PICTURE_ACCEPT } from "@/platform/pictures";
import { EDITOR, useRouter } from "@/i18n/navigation";
import { pickFile } from "@/platform/files";
import { showToast } from "../common/PageToast";
import { ensurePatternRoomNow } from "../common/RoomDialog";

/**
 * Start something new: a blank pattern, from a photo, an .oxs or a PDF chart, or a work file — chosen here (a blank
 * one's settings asked, a PDF chart said first what it is, SPEC §15.46), then on to the editor.
 */
export function useStarts(lib: Library) {
  const router = useRouter();
  const tu = useTranslations("patternUses");
  const [asking, setAsking] = useState<null | "blank" | "pdf">(null);
  const [inventory, setInventory] = useState<CustomColor[] | null>(null);
  const close = () => setAsking(null);
  return {
    asking,
    inventory,
    close,
    create: (options: NewPatternOptions) => {
      requestStart({ kind: "create", options });
      router.push(EDITOR);
    },
    presetSaved: (name: string) => showToast(tu("presetSaved", { name })),
    pickPdf: async () => {
      const f = await pickFile(".pdf,application/pdf");
      if (!f) return;
      requestStart({ kind: "pdf", file: f });
      router.push(EDITOR);
    },
    // a new pattern: only while the account has room for one (QW5) — said before anything is picked
    blank: () => {
      if (!ensurePatternRoomNow()) return;
      // your own brands offered too, as in the editor
      void lib.threads().then(setInventory);
      setAsking("blank");
    },
    pdf: () => ensurePatternRoomNow() && setAsking("pdf"),
    oxs: async () => {
      if (!ensurePatternRoomNow()) return;
      const f = await pickFile(".oxs,.xsd");
      if (!f) return;
      requestStart({ kind: "file", file: f });
      router.push(EDITOR);
    },
    picture: async () => {
      if (!ensurePatternRoomNow()) return;
      const f = await pickFile(PICTURE_ACCEPT);
      if (!f) return;
      requestStart({ kind: "image", file: f });
      router.push(EDITOR);
    },
    // a work file may be a pattern the account has already: the editor asks once it has read which
    file: async () => {
      const f = await pickFile(".xbird");
      if (!f) return;
      requestStart({ kind: "file", file: f });
      router.push(EDITOR);
    },
  };
}

export type StartsVM = ReturnType<typeof useStarts>;
