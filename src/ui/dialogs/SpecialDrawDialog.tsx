"use client";

import { saveOwnSpecial } from "@/editor/actions/specials";
import { useSpecialName } from "../common/specialName";
import { useEditor } from "../hooks/editor";
import { SpecialEditor } from "./key-entry/SpecialEditor";

/** Draw a special stitch of one's own (`specials.open`): kept in the pattern and in your library (SPEC §15.58). */
export function SpecialDrawDialog({ onClose }: { onClose: () => void }) {
  const ed = useEditor();
  const name = useSpecialName();
  return <SpecialEditor builtInName={name} onSave={(d) => !!saveOwnSpecial(ed, d)} onClose={onClose} />;
}
