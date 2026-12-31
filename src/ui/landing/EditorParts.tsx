"use client";

import { useLocale, useTranslations } from "next-intl";
import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../common/KeyIcon";
import { KeyRow } from "../common/KeyRow";
import { ToolBarView } from "../header/ToolBarView";
import { buttonClass, formatNumber, Icon, IconButton, Logo, Swatch } from "../kit";
import { CurrentToolView } from "../side/CurrentToolView";
import { COUNT, LAKE_H, LAKE_W, OF_FLOSS } from "./scene/flock";
import s from "./editorPicture.module.css";

const none = () => {};
const ICONS = { autofill: "autofill", pencil: "pencil", eraser: "eraser", line: "line", rect: "rect", filledRect: "filledRect", fill: "fill", partial: "partial", picker: "picker", pan: "pan", select: "select", magicWand: "wand" } as const;
/** The stork's key, in its order; metres and skeins as the calculator has them. */
const KEY = [
  { code: "310", name: "Black", hex: "#161616", ink: "#fff", sym: "sym:square", n: OF_FLOSS[0]!, metres: 8.4, skeins: 2 },
  { code: "321", name: "Red", hex: "#c72b3b", ink: "#fff", sym: "sym:heart", n: OF_FLOSS[1]!, metres: 1.2, skeins: 1 },
  { code: "739", name: "Tan Ultra Very Light", hex: "#dccfae", ink: "#000", sym: "sym:diamond", n: OF_FLOSS[3]!, metres: 3.7, skeins: 1 },
  { code: "3846", name: "Bright Turquoise Light", hex: "#17b9c4", ink: "#fff", sym: "sym:circle", n: OF_FLOSS[2]!, metres: 2.2, skeins: 1 },
];
const slotOf = (k: (typeof KEY)[number]): PaletteSlot => ({ hex: k.hex, ink: k.ink, sym: k.sym, t: "thread", st: "full", n: 2 });
const SLOTS = KEY.map(slotOf);
const sign = (slot: PaletteSlot, size: number) => <KeyIconView slot={slot} size={size} view="both" theme={defaultCanvasTheme} fabric="#f8f5ec" />;

export function EditorParts() {
  const t = useTranslations(), locale = useLocale(), number = (n: number) => formatNumber(n, locale);
  const strands = t("label.strands", { n: 2 }), name = (key: string) => t(key).replace(" ▾", "");
  return (
    <>
      <div className={s.head} data-place="one">
        <Logo size={34} />
        <span className={buttonClass({ variant: "bare" })}>{name("fileMenu.label")}<Icon name="down" size="sm" /></span>
        <b className={s.name}>{t("app.startDesign")}</b>
        <span className={s.space} />
        <ToolBarView
          keys={{ undo: "", redo: "", alt: "", copy: "" }} tool="pencil" shown="pencil" brush={1} special={false} turn={0} noPartials={false} override mirror="off" partialKind="quarter"
          canUndo canRedo={false} usesBrush hideShapes={false} wait={null} waits={() => false} icon={(id) => ICONS[id as keyof typeof ICONS]} shortcut={() => ""}
          select={none} setBrush={none} setPartial={none} turnBy={none} undo={none} redo={none} toggleOverride={none} cycleMirror={none}
        />
        <span className={s.sep} />
        <span className={buttonClass({ variant: "bare" })}>{name("header.transform")}<Icon name="down" size="sm" /></span>
        <span className={s.space} />
        <IconButton icon="cloud" label="" />
        <span className={s.me}>{locale === "uk" ? "Б" : "B"}</span>
      </div>
      <div className={s.side}>
        <CurrentToolView
          icon="pencil" name={t("toolNames.pencil")} shortcut="P" hold={false} notes={[t("current.brush", { n: 1 })]} usesEntry slot={SLOTS[0]!}
          entry={{ title: `DMC ${KEY[0]!.code}`, sub: `${KEY[0]!.name} · ${strands}, ${t("stitches.full")}` }} edit={none} sign={(size) => sign(SLOTS[0]!, size)}
        />
        <div className={s.keyHead}>
          <b>{t("key.heading")}</b> <span className={s.quiet}>{KEY.length}</span>
          <span className={s.space} />
          <span className={buttonClass({ variant: "primary" })}>{t("landing.picture.add")}</span>
        </div>
        <div className={s.key}>
          {KEY.map((k, i) => <KeyRow key={k.code} icon={sign(SLOTS[i]!, 36)} title={`DMC ${k.code}`} sub={`${k.name} · ${strands}`} on={i === 0} count={number(k.n)} nth={i + 1} onPick={none} />)}
        </div>
        <div className={s.group}>
          <b>{t("landing.picture.totals")}</b>
          <span className={s.full}>{t.rich("totals.full", { count: number(COUNT), n: COUNT, b: (c) => <b>{c}</b> })}</span>
          <span className={s.quiet}>{t("landing.picture.size", { w: LAKE_W, h: LAKE_H, n: KEY.length })}</span>
        </div>
        <div className={s.group}>
          <b>{t("totals.toBuyTitle")}</b>
          <div className={s.buy}>
            <div><b>{t("totals.floss")}</b><span>{t("totals.stitches")}</span><span>{t("totals.metres")}</span><span>{t("totals.skeins")}</span></div>
            {KEY.map((k) => <div key={k.code}><b><Swatch size="sm" hex={k.hex} />{k.code}</b><span>{number(k.n)}</span><span>{number(k.metres)}</span><b>{k.skeins}</b></div>)}
          </div>
        </div>
      </div>
      <div className={s.status}>
        <span>{t("status.size", { w: LAKE_W, h: LAKE_H })}</span>
        <span className={s.space} />
        <Icon name="check" size="sm" />{t("status.savedAccount")}
      </div>
    </>
  );
}
