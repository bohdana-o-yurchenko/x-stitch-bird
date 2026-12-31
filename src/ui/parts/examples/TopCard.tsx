"use client";

import { LogButton } from "../../common/LogButton";
import { ProjectLine } from "../../common/ProjectLine";
import { TopCard } from "../../common/Tiles";
import { Button, IconButton, MoreMenu } from "../../kit";
import { NIGHT, PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

const go = () => {};
const LONG = "Дуже довга назва вишивки — лелеки над озером, човен і очерет";
const more = <MoreMenu label="Дії з проєктом" of="Лелеки над озером" items={[{ label: "Видалити…", icon: "trash", danger: true, onClick: go }]} />;

function Touch({ name = "Лелеки над озером", share = 0.95, done = "3 900 з 4 100", main, tall }: { name?: string; share?: number; done?: string; main?: boolean; tall?: boolean }) {
  return <TopCard href="/projects" size="lg" src={PICTURE} title={name} label={`Відкрити «${name}»`} line={<ProjectLine cut need="бракує 4" rest={["≈ 1 день"]} />} share={share} done={done} tall={tall}
    corner={<IconButton icon="star" variant="accent" size="lg" pressed label="У фокусі" onClick={go} />} action={<LogButton main={main} size="lg" onClick={go} />} menu={more} />;
}
const days = <ProjectLine rest={["≈ 1 день"]} />;
/** In the panel at the right (208 wide). */
const Slim = ({ name = "Лелеки над озером", share = 0.95, done = "3 900 з 4 100", need = "бракує 4", src = PICTURE, main, still }: { name?: string; share?: number; done?: string; need?: string | null; src?: string; main?: boolean; still?: boolean }) =>
  <TopCard href="/projects" src={src} title={name} label={`Відкрити «${name}»`} line={<><ProjectLine cut need={need} rest={[!need && "усе є"]} />{days}</>} share={share} done={done} action={!still && <LogButton main={main} onClick={go} />} menu={more} />;

export function TopCardExample() {
  return (
    <SampleBoard items={[
      { name: "Laptop, in the panel", width: 208, draw: <Slim main /> },
      { name: "The second and the third", width: 208, draw: <Slim name={LONG} share={0} done="0 з 4 100" src={NIGHT} /> },
      { name: "Read-only", width: 208, draw: <Slim name="Волове очко" share={0.62} done="3 214 з 5 184" need={null} still /> },
      { name: "My designs, in the panel", width: 208, draw: <TopCard href="/patterns" src={NIGHT} title="Синичка" label="Продовжити «Синичка»" facts={["60 × 60", "змінено вчора"]} action={<Button variant="primary">Продовжити</Button>} menu={more} /> },
      { name: "Touch", width: 400, draw: <Touch main name={LONG} share={0} done="0 з 4 100" /> },
      { name: "Tablet, three in a row", width: 251, draw: <Touch tall /> },
    ]} />
  );
}
