"use client";

import { useState, type ReactNode } from "react";
import { QUEUE_ORDER } from "@/core/projects/projects";
import { SidePanel } from "../../common/SidePanel";
import { StatusSign } from "../../common/StatusSign";
import { Button, GroupNav, type GroupName } from "../../kit";
import { SampleBoard } from "../StateBoard";

const TITLES = ["Вишиваю", "На паузі", "Заплановано", "Зібрано", "Збираю", "Хочу вишити", "Завершено"];
const HINTS = ["першими отримують матеріали", "матеріали лишаються за ними", "наступні на старт", "матеріали відкладені", "матеріали купуються", "нічого не відкладається"];
export const STATUS_NAMES: readonly GroupName[] = QUEUE_ORDER.map((status, i) => ({ key: status, title: TITLES[i]!, hint: HINTS[i], count: [4, 1, 2, 1, 1, 2, 2][i], sign: <StatusSign status={status} /> }));
const DESIGNERS: readonly GroupName[] = ["Dimensions", "VDV", "Bothy Threads", "Design Works", "Heaven and Earth Designs", "Lanarte", "Letistitch", "Luca-S", "Mirabilia", "Nimuë", "Permin", "Thea Gouverneur", "Vervaco", "Абрис Арт", "Чарівна Мить"]
  .map((title, i) => ({ key: title, title, count: (i % 4) + 1 }));

const at = (height: number, nav: ReactNode) => <div style={{ height, display: "flex" }}><SidePanel label="Групи" size="slim" strip>{nav}</SidePanel></div>;
function Statuses({ height, names = STATUS_NAMES, first = "active", dragging, testId }: { height: number; names?: readonly GroupName[]; first?: string | null; dragging?: boolean; testId?: string }) {
  const [current, setCurrent] = useState(first);
  return at(height, <GroupNav label="Статуси" names={names} current={current} dragging={dragging} onPick={setCurrent} testId={testId} />);
}
function Designers() {
  const [current, setCurrent] = useState<string | null>("Dimensions");
  return (<>
    {at(360, <GroupNav label="Дизайнери" names={DESIGNERS} current={current} onPick={setCurrent} testId="live-designers" />)}
    <Button size="sm" testId="live-last" onClick={() => setCurrent("Чарівна Мить")}>Прочитано до кінця</Button>
  </>);
}

export function GroupNavExample() {
  return (
    <SampleBoard items={[
      { name: "Statuses", width: 310, draw: <Statuses height={600} testId="live-statuses" /> },
      { name: "A project is dragged onto one", width: 310, draw: <Statuses height={600} dragging names={STATUS_NAMES.map((n) => ({ ...n, own: n.key === "planned", over: n.key === "wish" }))} /> },
      { name: "Another order, or the list still comes: none chosen", width: 310, draw: <Statuses height={600} first={null} names={STATUS_NAMES.map((n) => ({ ...n, count: undefined }))} /> },
      { name: "A low window", width: 310, draw: <Statuses height={340} testId="live-low" /> },
      { name: "Designers: a long list scrolls by itself", width: 310, draw: <Designers /> },
    ]} />
  );
}
