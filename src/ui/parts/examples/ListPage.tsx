"use client";

import { Group } from "../../common/Group";
import { ListHead, listOrderClass, listSearchClass, ViewSwitch } from "../../common/ListHead";
import { ListPage } from "../../common/ListPage";
import { LogButton } from "../../common/LogButton";
import { ProjectLine } from "../../common/ProjectLine";
import { SearchField } from "../../common/SearchField";
import { PanelPart, PanelTitle } from "../../common/SidePanel";
import { TopCard } from "../../common/Tiles";
import { Button, GroupNav, Select } from "../../kit";
import { NIGHT, PICTURE, rowActions } from "../samples";
import { SampleBoard } from "../StateBoard";
import { STATUS_NAMES } from "./GroupNav";

const go = () => {};
const FOCUS = [["Лелеки над озером", "бракує 5", 0.95], ["Дуже довга назва вишивки — лелеки над озером, човен і очерет", "бракує 5", 0], ["Волове очко", null, 0.62]] as const;

/** The page's shape with a few samples in it. */
export function SampleListPage({ rows = 9, few = 3 }: { rows?: number; few?: number }) {
  return (
    <ListPage navLabel="Статуси" asideLabel="У фокусі" asideHeight={210} nav={<GroupNav label="Статуси" names={STATUS_NAMES} current="active" onPick={go} />}
      head={
        <ListHead page title="Усі проєкти" count={rows} under={<>
          <SearchField className={listSearchClass} label="Пошук проєктів" value="" onChange={go} />
          <Select className={listOrderClass} label="Групувати" value="status" onChange={go}><option value="status">За статусом</option></Select>
        </>}>
          <ViewSwitch label="Вигляд" labels={{ gallery: "Галерея", list: "Список" }} value="list" onChange={go} testId="page-view" />
          <Button variant="primary" icon="plus">Проєкт</Button>
        </ListHead>
      }
      aside={few ? FOCUS.slice(0, few).map(([name, need, share], i) => (
        <PanelPart key={name} tight>
          {!i && <PanelTitle icon="star">У фокусі</PanelTitle>}
          <TopCard slim href="/projects" src={i % 2 ? NIGHT : PICTURE} title={name} label={`Відкрити «${name}»`} share={share} done={`${share * 1000} з 1 000`} action={<LogButton main={!i} onClick={go} />} menu={rowActions(name)}
            line={<><ProjectLine cut need={need} rest={[!need && "усе є"]} /><ProjectLine rest={["≈ 6 днів"]} /></>} />
        </PanelPart>
      )) : <PanelPart tight><PanelTitle icon="star">У фокусі</PanelTitle></PanelPart>}>
      <div data-testid="live-rows">
        <Group list title="Вишиваю" status="active" count={rows}>{Array.from({ length: rows }, (_, i) => <p key={i} style={{ margin: 0, padding: "32px 0" }}>Проєкт {i + 1}</p>)}</Group>
      </div>
    </ListPage>
  );
}

export function ListPageExample() {
  return (
    <SampleBoard items={[
      { name: "The names, the list, the three at the right", width: 1430, draw: <div data-live-page><div data-page-scroller style={{ display: "flex", flexDirection: "column", height: 700, overflowY: "auto" }}><SampleListPage /></div></div> },
    ]} />
  );
}
