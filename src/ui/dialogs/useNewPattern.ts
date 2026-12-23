"use client";

import { useEffect, useState } from "react";
import { perInch } from "@/core/pattern/createPattern";
import type { CustomColor, Pattern } from "@/core/pattern/types";
import { NO_LOCKS, brandChoices, locksOf, usesOf } from "@/core/pattern/uses";
import { BUILT_IN_PRESETS, isBuiltInPreset, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import type { NewPatternOptions } from "@/editor/actions/pattern";
import { lastPreset, rememberPreset, savedPresets, syncPresets } from "@/editor/presetsLibrary";
import { everySpecialId } from "@/editor/specialsLibrary";
import { presetOf } from "../threads/presetOf";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

export interface NewPatternProps {
  doc?: Pattern;
  inventory: readonly CustomColor[] | null;
  signedIn: boolean;
  onCreate: (o: NewPatternOptions) => void;
  /** Said by a toast: the editor has its own, the page another. */
  onPresetSaved: (name: string) => void;
  onClose: () => void;
}

/** The form's props in the editor: the open pattern (to start "like" it), the account's colours, and doing it. */
export function useEditorNewPattern(): Omit<NewPatternProps, "onClose"> {
  const ed = useEditor();
  const signedIn = useEditorState((st) => !!st.account);
  const run = useCommand();
  const doc = useEditorState((st) => st.doc);
  const inventory = useEditorState((st) => st.inventory);
  return { doc, inventory, signedIn, onCreate: (o) => run("file.create", o), onPresetSaved: (name) => ed.toast("patternUses.presetSaved", { name }) };
}

/** The New pattern form: name, size, the preset picked and what the pattern will use. */
export function useNewPattern({ doc, inventory, signedIn, onCreate, onPresetSaved }: NewPatternProps) {
  const [o, set] = useState({ name: "Untitled pattern", w: 80, h: 80, keepKey: false });
  const [mine, setMine] = useState<UsesPreset[]>(savedPresets);
  const [uses, setUses] = useState<PatternUses>(() => {
    const id = lastPreset();
    return (id && isBuiltInPreset(id) ? BUILT_IN_PRESETS[id] : savedPresets().find((p) => p.id === id)?.uses) ?? BUILT_IN_PRESETS.simple;
  });
  // signed in: the account's presets, as saved on another device
  useEffect(() => {
    if (signedIn) void syncPresets().then(setMine);
  }, [signedIn]);
  const like = doc ? usesOf(doc) : null;
  const picked = presetOf(uses, mine, o.keepKey);
  const pick = (id: string) => {
    if (id === "like" && doc && like) {
      set({ ...o, keepKey: true });
      return setUses(like);
    }
    set({ ...o, keepKey: false });
    setUses(isBuiltInPreset(id) ? BUILT_IN_PRESETS[id] : mine.find((p) => p.id === id)?.uses ?? uses);
  };
  const choices = brandChoices(doc ?? { customs: {} }, inventory);
  /** Threads per inch of the fabric chosen, for the finished size. */
  const ct = perInch(uses.fabric.count) || 14;
  const create = () => {
    // the next new pattern opens on it (not on Like this pattern: that's this one's)
    if (picked && picked !== "like") rememberPreset(picked);
    onCreate({
      ...o,
      count: uses.fabric.count,
      base: uses.fabric.base,
      fabric: uses.fabric.colour,
      materials: uses.materials,
      partials: uses.partials,
      knots: uses.knots,
      back: uses.back,
      // on: all of them — or, like this pattern, the ones it has on
      specials: uses.specials ? (o.keepKey && doc?.specialsOn ? doc.specialsOn : everySpecialId()) : null,
    });
  };
  const saved = (p: UsesPreset, list: UsesPreset[]) => {
    setMine(list);
    onPresetSaved(p.name);
  };
  return { o, set, mine, setMine, saved, uses, setUses, likeOffered: !!doc, picked, pick, choices, locks: o.keepKey && doc ? locksOf(doc) : NO_LOCKS, ct, create, signedIn };
}

export type NewPatternVM = ReturnType<typeof useNewPattern>;
