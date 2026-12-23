"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS, isBuiltInSpecial } from "@/core/specials/specials";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import type { SpecialDraft } from "@/editor/actions/specials";
import { dropFromLibrary, keepInLibrary, onSpecials, saveInLibrary, savedLibrary, syncLibrary } from "@/editor/specialsLibrary";
import { useSession } from "../account/useSession";
import { showToast } from "../common/PageToast";
import { useWide } from "../threads/useWide";

/** What the stitch editor is open for: a new one, one's own to change, or a new one starting from another. */
type Editing = { def?: SpecialDef; asNew?: boolean } | null;

/** The special stitches page: one's own and the built-in ones, the filters, the one picked, and the patterns using each. */
export function useStitchesPage() {
  const t = useTranslations("stitchesPage");
  const ts = useTranslations("specials");
  const lib = useMemo(() => createLibrary(), []);
  const { data: session, isPending } = useSession();
  const u = session?.user;
  const user = u ? { email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const [mine, setMine] = useState<SpecialDef[]>(() => savedLibrary());
  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyUsed, setOnlyUsed] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [uses, setUses] = useState<Map<string, PatternSummary[]> | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  // no question asked: the toast takes it back
  const remove = (d: SpecialDef) => {
    setMine(dropFromLibrary(d.id));
    setPicked(null);
    showToast(t("deletedToast", { name: name(d) }), async () => setMine(keepInLibrary(d)));
  };
  const wide = useWide();
  const name = (d: Pick<SpecialDef, "id" | "name">) => (isBuiltInSpecial(d.id) ? ts(d.id) : d.name || ts("own"));

  // signed in: the account's stitches (ones drawn here signed out go up); then which patterns use each
  useEffect(() => {
    if (isPending) return;
    lib.setSignedIn(!!u);
    void syncLibrary().then(setMine);
    void lib.specialUses().then(setUses);
  }, [isPending, u, lib]);
  // drawn in the editor in another tab (or synced from another device): shown here too
  useEffect(() => onSpecials(() => setMine(savedLibrary())), []);

  const all = [...mine, ...BUILT_IN_SPECIALS];
  const own = (d: SpecialDef) => !onlyMine || !isBuiltInSpecial(d.id);
  const q = query.trim().toLowerCase();
  // In my patterns: only the stitches saved patterns use — in the list and in Only mine's count alike
  const used = (d: SpecialDef) => !onlyUsed || !!uses?.get(d.id)?.length;
  const shown = all.filter((d) => own(d) && used(d) && (!q || name(d).toLowerCase().includes(q)));
  const usedCount = uses ? all.filter((d) => uses.get(d.id)?.length).length : null;
  const current = all.find((d) => d.id === picked) ?? shown[0] ?? null;
  const panelShown = !!current && (wide || sheetOpen);
  const pick = (d: SpecialDef) => {
    setPicked(d.id);
    setSheetOpen(true);
  };

  /** The stitch editor's Save: kept, and picked in the list; false when it couldn't be. */
  const save = (d: SpecialDraft) => {
    const kept = saveInLibrary(d);
    if (!kept) return false;
    setMine(savedLibrary());
    setPicked(kept.id);
    return true;
  };

  return {
    user, wide, mine, onlyMine, setOnlyMine, onlyUsed, setOnlyUsed, query, setQuery, uses, used, usedCount, shown, current, panelShown, pick,
    setSheetOpen, name, remove, editing, setEditing, save, preview: lib.previewUrl,
  };
}

export type StitchesVM = ReturnType<typeof useStitchesPage>;
