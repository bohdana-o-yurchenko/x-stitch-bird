"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { seriesOf } from "@/core/catalog/colourInfo";
import { articleName, fabricEntry, type Fabric } from "@/core/fabrics/fabrics";
import { newOwnFabricId } from "@/core/fabrics/own";
import { ownFabrics } from "@/editor/fabrics";
import { showError, showToast } from "../common/PageToast";
import { type FabricFields } from "./FabricDialog";

import type { FabricList } from "./useFabricList";
import type { FabricPanelState } from "./useFabricPanel";

/** Editing one's own fabrics: add, change, copy, delete. */
export function useOwnFabricEdits(list: FabricList, panel: FabricPanelState) {
  const { tc, setOwn, setMaker, setArticle, maker, inArticle, kept } = list;
  const { picked, setPicked } = panel;
  const t = useTranslations("fabricsPage");
  const [editing, setEditing] = useState<{ fabric?: Fabric; copyOf?: Fabric } | null>(null);
  const save = async (fields: FabricFields) => {
    const f: Fabric = { ...fields, id: editing?.fabric?.id ?? newOwnFabricId(), checked: false, own: true };
    if (!(await ownFabrics.save(f))) return void showError(tc("notSaved"));
    setOwn((list) => [...(list ?? []).filter((x) => x.id !== f.id), f]);
    setEditing(null);
    setMaker(f.maker);
    setArticle(seriesOf(fabricEntry(f)));
    setPicked(f.id);
  };
  const remove = async (f: Fabric) => {
    if (!(await ownFabrics.remove(f.id))) {
      showError(tc("notSaved"));
      return false;
    }
    setOwn((list) => (list ?? []).filter((x) => x.id !== f.id));
    if (picked === f.id) setPicked(null);
    // no question asked: the toast takes it back
    showToast(t("deletedToast", { name: articleName(f) }), async () => {
      if (!(await ownFabrics.save(f))) return showError(tc("notSaved"));
      setOwn((list) => [...(list ?? []).filter((x) => x.id !== f.id), f]);
    });
  };
  const fieldsOf = (f: Fabric): FabricFields => ({ maker: f.maker, line: f.line, type: f.type, count: f.count, code: f.code, colourName: f.colourName, look: f.look });
  // a new one: in the maker being looked at — and in its article, when one is open (a colour of its own to fill in)
  const inThis = inArticle ? kept.find((i) => i.fabric.maker === maker && seriesOf(i.entry) === inArticle)?.fabric : undefined;
  const blank: FabricFields = inThis ? { ...fieldsOf(inThis), code: "", colourName: "", look: null }
    : { maker: maker ?? "", line: "", type: "aida", count: 14, code: "", colourName: "", look: null };

  return { editing, setEditing, save, remove, fieldsOf, inThis, blank };
}

/** The edits, as the page's sections take them. */
export type FabricEdits = ReturnType<typeof useOwnFabricEdits>;

/** What the Fabrics page reads: the list, the fabric looked at and the edits of one's own, together. */
export type FabricsPage = FabricList & FabricPanelState & FabricEdits;
