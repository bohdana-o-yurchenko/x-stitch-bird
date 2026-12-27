"use client";

import { boldNumbers } from "../../common/Facts";
import { ListRow, NowRow } from "../../common/ListRow";
import { ProjectLine } from "../../common/ProjectLine";
import { MoreMenu } from "../../kit";
import type { Pose } from "../poses";
import { NIGHT, PICTURE } from "../samples";
import { Posed, SampleBoard } from "../StateBoard";

const LONG = "Дуже довга назва вишивки — лелеки над озером";
const more = (name: string) => <MoreMenu label={`Дії з «${name}»`} of={name} items={[{ label: "Вище в черзі", icon: "up", onClick: () => {} }, "-", { label: "Видалити…", icon: "trash", danger: true, onClick: () => {} }]} />;

function Project({ n = 1, name = "Лелеки над озером", src = PICTURE, maker = "VDV", lacks = 4, share = 0.95, days, moving, testId }: { n?: number; name?: string; src?: string | null; maker?: string; lacks?: number; share?: number; days?: string; moving?: boolean; testId?: string }) {
  const need = lacks ? `бракує ${lacks}` : null, all = lacks ? null : "усе є";
  return <ListRow href="/projects" name={name} label={`Відкрити «${name}»`} src={src} place={n} line={<ProjectLine need={need} rest={[maker, all]} />} who={<ProjectLine rest={[maker]} />}
    cells={[{ of: "need", value: <ProjectLine need={need} rest={[all]} /> }]} share={share} days={days && <ProjectLine rest={[days]} />} grip="Перетягніть, щоб змінити, хто перший" moving={moving} actions={more(name)} testId={testId} />;
}

function Design({ name, src, who, size, colours, crosses, changed }: { name: string; src: string | null; who?: string; size: string; colours: string; crosses: string; changed: string }) {
  return <ListRow href="/patterns" name={name} label={`Відкрити «${name}»`} src={src} line={<ProjectLine rest={[who, size, colours, crosses, changed]} />} who={who && <ProjectLine rest={[who]} />}
    cells={[{ of: "size", value: boldNumbers(size) }, { of: "colours", value: boldNumbers(colours) }, { of: "crosses", value: boldNumbers(crosses) }, { of: "changed", value: changed }]} actions={more(name)} />;
}

const Touch = ({ as, name = "Лелеки над озером", on }: { as: Pose[]; name?: string; on?: boolean }) => (
  <Posed as={as} on={as.length ? "[data-testid=touch-row] > div" : undefined}><ListRow size="lg" on={on} href="/projects" name={name} label={`Відкрити «${name}»`} src={PICTURE} line={<ProjectLine need="бракує 4" rest={["95 %"]} />} actions={more(name)} testId="touch-row" /></Posed>
);
const Held = ({ as, on, children }: { as: Pose[]; on: string; children: React.ReactNode }) => <Posed as={as} on={on}>{children}</Posed>;

export function ListRowExample() {
  return (
    <SampleBoard items={[
      { name: "Normal", width: 680, draw: <Project testId="row" /> },
      { name: "Hover: the grip appears", width: 680, draw: <Held as={["hover"]} on=":scope > div > div"><Project n={2} name={LONG} src={NIGHT} maker="Dimensions" lacks={5} share={0} /></Held> },
      { name: "Focus", width: 680, draw: <Held as={["focus"]} on="a"><Project n={3} name="Sampler 2" src={null} maker="Чарівна Мить" lacks={5} share={0} /></Held> },
      { name: "Being moved", width: 680, draw: <Project n={4} name="Sampler 3" src={null} share={0.4} moving /> },
      { name: "Touch", width: 380, draw: <Touch as={[]} /> },
      { name: "Touch, pressed", width: 380, draw: <Touch as={["hover", "press"]} name={LONG} /> },
      { name: "The one open beside the list", width: 380, draw: <Touch as={[]} on /> },
      { name: "Wide, from 700: the facts stand in columns, in the same place in every row", width: 1060, draw: <div data-testid="wide">
        <Project n={4} name="Зимова сова" src={NIGHT} lacks={2} share={0.08} days="≈ 24 дні" />
        <Project n={5} name="Човен і лелека" lacks={0} share={0} />
      </div> },
      { name: "Wide, a design, from 820", width: 1060, draw: <div>
        <Design name="Лелеки над озером" src={PICTURE} who="VDV" size="Ш 120 × В 160 стібків" colours="24 кольори" crosses="4 100 стібків" changed="змінено 2 дні тому" />
        <Design name="Зимова сова" src={NIGHT} size="Ш 80 × В 100 стібків" colours="14 кольорів" crosses="5 120 стібків" changed="змінено тиждень тому" />
      </div> },
      { name: "Being stitched now, in the statistics", width: 680, draw: <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        <li><NowRow href="/projects" name="Лелеки над озером" label="Відкрити «Лелеки над озером»" src={PICTURE} share={0.95} /></li>
        <li><NowRow href="/projects" name="Sampler 2" label="Відкрити «Sampler 2»" src={null} share={0} /></li>
      </ul> },
    ]} />
  );
}
