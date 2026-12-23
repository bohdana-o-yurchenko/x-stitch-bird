"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { DMC, DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { lookHex, type Fabric, type Look } from "@/core/fabrics/fabrics";
import type { FabricFields } from "./FabricDialog";

const HEX = /^#?[0-9a-f]{6}$/i;
const asHex = (v: string) => `#${v.replace("#", "").toUpperCase()}`;
/** DMC numbers as typed: "ecru" is Ecru, "blanc" is White (as it is saved). */
const dmcCode = (v: string) => {
  const t = v.trim();
  return [...DMC_BY_CODE.keys()].find((c) => c.toLowerCase() === t.toLowerCase()) ?? (t.toLowerCase() === "blanc" ? "White" : t);
};

export type FabricDialogVM = ReturnType<typeof useFabricDialog>;

/** The form's own draft, its checks and the saving. */
export function useFabricDialog({ fabrics, initial, onSave }: { fabrics: readonly Fabric[]; initial: FabricFields; onSave: (f: FabricFields) => void | Promise<void> }) {
  const t = useTranslations("fabricsPage");
  const [v, set] = useState(initial);
  const [mode, setMode] = useState<"dmc" | "hex">(initial.look && "hex" in initial.look ? "hex" : "dmc");
  const [codes, setCodes] = useState<string[]>(initial.look && "dmc" in initial.look ? initial.look.dmc.map(dmcLabel) : [""]);
  const [hex, setHex] = useState(initial.look && "hex" in initial.look ? initial.look.hex : "#F2EEE4");
  const [count, setCount] = useState(String(initial.count));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const dmc = codes.map(dmcCode).filter(Boolean);
  const look: Look | null = mode === "hex" ? (HEX.test(hex) ? { hex: asHex(hex) } : null) : dmc.length && dmc.every((c) => DMC_BY_CODE.has(c)) ? { dmc } : null;
  const n = Number(count.replace(",", "."));
  const errors = {
    maker: v.maker.trim() ? null : t("needMaker"),
    line: v.line.trim() ? null : t("needLine"),
    count: n >= 5 && n <= 60 ? null : t("needCount"),
    look: look ? null : t(mode === "hex" ? "needHex" : "needDmc"),
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : null);
  const submit = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean) || !look) return;
    setBusy(true);
    await onSave({ ...v, maker: v.maker.trim(), line: v.line.trim(), code: v.code.trim(), colourName: v.colourName.trim(), count: n, look });
    setBusy(false);
  };
  const preview = lookHex(look);

  const dmcOptions = DMC.map((d) => ({ value: d.code, hint: d.name }));
  const text = (key: keyof FabricFields) => (x: string) => set({ ...v, [key]: x });
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const lines = [...new Set(fabrics.filter((f) => same(f.maker, v.maker)).map((f) => f.line))];
  /** A fabric of the maker's picked: its type, and its count when it comes in one. */
  const pickLine = (line: string) => {
    const of = fabrics.filter((f) => same(f.maker, v.maker) && same(f.line, line));
    const first = of[0];
    if (!first || same(line, v.line)) return set({ ...v, line });
    const counts = [...new Set(of.map((f) => f.count))];
    set({ ...v, line: first.line, type: first.type });
    if (counts.length === 1) setCount(String(counts[0]));
  };

  return { t, v, set, mode, setMode, codes, setCodes, hex, setHex, count, setCount, busy, err, submit, preview, dmcOptions, text, lines, pickLine };
}
