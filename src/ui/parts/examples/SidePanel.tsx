"use client";

import type { ReactNode } from "react";
import { Facts } from "../../common/Facts";
import { Figures } from "../../common/Figures";
import { PanelPart, PanelParts, PanelTitle, SidePanel } from "../../common/SidePanel";
import { StatusSelect } from "../../common/StatusSelect";
import { IconButton, Placeholder, Preview, Tree } from "../../kit";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const at = (height: number, side: "flex-start" | "flex-end", panel: ReactNode) => <div style={{ height, display: "flex", justifyContent: side }}>{panel}</div>;
const facts = <Facts rows={[{ icon: "grid", label: "Дизайн", value: "не в пташечці" }, { icon: "stitch", label: "Обсяг", value: "6 кольорів, 4 100 стібків" }, { icon: "cal", label: "Почато", value: "22 жовтня 2026" }]} />;
const project = (
  <>
    <PanelPart ground><Preview src={PICTURE} ratio="4 / 3" /></PanelPart>
    <PanelPart ground><StatusSelect ground say place={1} value="active" onChange={() => {}}><IconButton icon="star" variant="accent" label="У фокусі" pressed /></StatusSelect></PanelPart>
    <PanelPart>{facts}</PanelPart>
    <PanelPart ground><Facts sum rows={[{ icon: "cart", label: "Купити", value: "≈ 184 ₴" }, { icon: "spool", label: "Усі матеріали", value: "≈ 642 ₴" }]} /></PanelPart>
  </>
);
const BRANDS = [{ id: null, label: "Усі бренди", count: 2431 }, { id: "DMC", label: "DMC", count: 615 }, { id: "Anchor", label: "Anchor", count: 445 }, { id: "Madeira", label: "Madeira", count: 369 }];

export function SidePanelExample() {
  return (
    <SampleBoard items={[
      { name: "A project: 312 to 372", width: 400, draw: at(760, "flex-start", <SidePanel label="Проєкт" stack testId="live-left">{project}</SidePanel>) },
      { name: "A list to choose from: 276", width: 310, draw: at(300, "flex-start", <SidePanel label="Муліне" size="slim" testId="live-slim"><PanelPart><Figures look="list" rows={[{ icon: "stitch", value: "18 814", label: "хрестиків" }, { icon: "done", value: "3", label: "завершено" }]} /></PanelPart><PanelPart><Tree label="Бренди" nodes={BRANDS.map((b) => ({ key: b.label, label: b.label, count: b.count, current: b.id === "DMC", onSelect: () => {} }))} /></PanelPart></SidePanel>) },
      { name: "On the right: what is chosen", width: 344, draw: at(420, "flex-end", <SidePanel label="DMC 310" side="right" testId="live-right"><PanelPart>{facts}</PanelPart><PanelPart><p style={{ margin: 0 }}>Наступна частина починається після короткої лінії.</p></PanelPart></SidePanel>) },
      { name: "On the right: nothing chosen", width: 344, draw: at(300, "flex-end", <SidePanel label="Нічого не вибрано" side="right"><PanelPart><Placeholder size="sm" art="choose" title="Нічого не вибрано" hint="Виберіть щось у списку — тут будуть подробиці." /></PanelPart></SidePanel>) },
      { name: "On the right: a few of the list, each a part", width: 292, draw: at(220, "flex-end", <SidePanel label="У фокусі" side="right" size="slim" row testId="live-few"><PanelPart><PanelTitle icon="star">У фокусі</PanelTitle><p style={{ margin: 0 }}>Лелеки над озером</p></PanelPart><PanelPart><p style={{ margin: 0 }}>Волове очко</p></PanelPart></SidePanel>) },
      { name: "The same parts in a sheet", width: 340, draw: <PanelParts>{project}</PanelParts> },
    ]} />
  );
}
