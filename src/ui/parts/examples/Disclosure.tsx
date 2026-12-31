"use client";

import { Disclosure } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";

const words = <p style={{ margin: 0 }}>Anchor 9046, CXC 321, DMC 304.</p>;

export function DisclosureExample() {
  return (
    <SampleBoard items={[
      { name: "Open", width: 340, draw: <Disclosure defaultOpen label="Відповідники">{words}</Disclosure> },
      { name: "Closed", width: 340, draw: <Disclosure label="Відповідники" testId="live-fold">{words}</Disclosure> },
      { name: "Hover", width: 340, draw: <Posed as={["hover"]} on="button"><Disclosure label="Відповідники">{words}</Disclosure></Posed> },
      { name: "Focus", width: 340, draw: <Posed as={["focus"]} on="button"><Disclosure label="Відповідники">{words}</Disclosure></Posed> },
      { name: "A section, with its sign", width: 340, draw: <Disclosure look="bold" icon="grid" label="Сітка">{words}</Disclosure> },
      { name: "A group on a page", width: 340, draw: <Disclosure defaultOpen look="big" label="Нотатки">{words}</Disclosure> },
      { name: "Touch", width: 340, draw: <Disclosure size="lg" label="Відповідники" note="3">{words}</Disclosure> },
    ]} />
  );
}
