"use client";

import type { ReactNode } from "react";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import type { PatternSummary } from "@/editor/types";
import { CopyCode } from "../../common/CopyCode";
import { EmptyPanel, MaterialMore, MaterialPanel } from "../../common/MaterialPanel";
import { OrderButton } from "../../common/OrderButton";
import { OwnStock } from "../../common/OwnStock";
import { InUseRow, usesListClass } from "../../common/InUseRow";
import { ProjectLine } from "../../common/ProjectLine";
import { SpecialDiagram } from "../../common/SpecialDiagram";
import { UsesList } from "../../common/UsesList";
import { Button, TextArea, type MenuItem } from "../../kit";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const none = () => {};
const smyrna = BUILT_IN_SPECIALS.find((d) => d.id === "smyrna1")!;
const menu: MenuItem[] = [{ label: "Змінити…", icon: "edit", onClick: none }, { label: "Дублювати", icon: "copy", onClick: none }, { label: "Видалити…", icon: "trash", danger: true, onClick: none }];
const step = (id: string, label: string) => ({ id, label, title: label, onClick: none });
const STEPS = [step("skein", "моток"), step("metre", "1 м"), step("half", "0,5 м")], PACKS = [step("pack", "пакет"), step("scrap", "30 шт")];
const buy = (amount: string) => <div style={{ display: "grid", gap: 8 }}><Button wide icon="list">Додати до списку</Button><OrderButton wide amount={amount} onPress={none} /></div>;
const note = <TextArea aria-label="Нотатка" placeholder="Нотатка" rows={3} value="" onChange={none} />;
const uses = (
  <UsesList title="У моїх проєктах" items={[]} empty="" preview={async () => null} testId="panel-uses" instead={
    <ul className={usesListClass}><InUseRow href="/projects" name="Лелеки над озером" src={PICTURE} line={<ProjectLine status="active" rest={["відкладено 20 м"]} />} /></ul>
  } />
);
const designs = <UsesList title="У моїх дизайнах" items={[] as PatternSummary[]} empty="Поки немає в жодному моєму дизайні." preview={async () => null} testId="panel-designs" />;
const more = <MaterialMore title="Відповідники й схожі кольори" testId="live-more"><p style={{ margin: 0 }}>Anchor 403</p></MaterialMore>;
const at = (height: number, panel: ReactNode) => <div style={{ height, display: "flex", justifyContent: "flex-end" }}>{panel}</div>;
const base = { sheet: false, onClose: none, menu };

export function MaterialPanelExample() {
  return (
    <SampleBoard items={[
      { name: "A colour", width: 344, draw: at(830, <MaterialPanel {...base} label="DMC 310" bodyKey="310" testId="live-panel" hex="#000000" code="DMC 310" name="Black" facts={<><CopyCode text="#000000" />, чорні й сірі</>}
        stash={<><OwnStock amount="3 мотки" meter={{ parts: { have: 20, coming: 0, missing: 0 }, label: "Треба 20 м" }} less={STEPS} more={STEPS} />{buy("1 моток")}{note}</>} more={more} uses={uses} />) },
      { name: "A stitch, a built-in one", width: 344, draw: at(620, <MaterialPanel {...base} menu={[]} label="Смирнський хрестик на 1 клітинку" bodyKey="s" testId="live-stitch" picture={<SpecialDiagram w={smyrna.w} h={smyrna.h} lines={smyrna.lines} size="lg" />}
        facts="1 × 1 клітинка, 4 стібки, через 2" act={<Button wide icon="duplicate">Зробити свій з нього</Button>} uses={uses} />) },
      { name: "A bead", width: 344, draw: at(740, <MaterialPanel {...base} label="Mill Hill 00557" bodyKey="b" testId="bead" hex="#B98A34" code="Mill Hill 00557" name="Old Gold" facts="#B98A34, жовті, Glass Seed, 165 в упаковці" stash={<><OwnStock amount="3 пакети" less={PACKS} more={PACKS} />{buy("1 пакет")}{note}</>} more={more} uses={designs} />) },
      { name: "A fabric, its colour not known, one’s own", width: 344, draw: at(560, <MaterialPanel {...base} label="Zweigart Aida 14 ct" bodyKey="f" testId="fabric" unknown code="Zweigart Aida 14 ct" name={<>Ecru, <CopyCode text="3706" show="арт. 3706" /></>} facts="Аїда, 14 ct (5,5 на см)" tags={[{ text: "ваша" }, { text: "Знято з виробництва" }]} stash={<OwnStock cuts={[{ w: 25, h: 35 }, { w: 35, h: 50 }, { w: 50, h: 70 }]} onAdd={none} />} uses={designs} />) },
      { name: "Nothing chosen", width: 344, draw: at(300, <EmptyPanel />) },
    ]} />
  );
}
