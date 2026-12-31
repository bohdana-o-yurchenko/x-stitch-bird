"use client";

import { useState, type ComponentProps } from "react";
import { KeyRow } from "../../common/KeyRow";
import { IconButton } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";
import { keySample } from "../slotSamples";

const none = () => {};
const actions = <><IconButton icon="duplicate" size="sm" label="Дублювати елемент" onClick={none} /><IconButton icon="edit" size="sm" label="Редагувати елемент" onClick={none} /><IconButton icon="trash" size="sm" variant="danger" label="Видалити елемент" onClick={none} /></>;
const row = (p: Partial<ComponentProps<typeof KeyRow>> = {}) => <KeyRow icon={keySample("#C72B3B", "sym:star")} title="DMC 321" strands="2 нитки" name="Red" on={false} count="1 240" unit="стібків" onPick={none} {...p} />;
function Live() {
  const [on, setOn] = useState(false);
  return <div data-testid="live-key">{row({ on, onPick: () => setOn(true), nth: 1, actions })}</div>;
}

export function KeyRowExample() {
  return (
    <SampleBoard items={[
      { name: "With its number key", width: 320, draw: <Live /> },
      { name: "Hover: copy, edit, delete", width: 320, draw: <Posed as={["hover"]}>{row({ icon: keySample("#06E3E6", "sym:heart", "#000"), title: "DMC 3846", strands: "2 нитки", name: "Light Bright Turquoise", count: "384", nth: 2, actions })}</Posed> },
      { name: "Focus", width: 320, draw: <Posed as={["focus"]} on="button">{row({ icon: keySample("#000000", "sym:triangle"), title: "DMC 310", strands: "1 нитка", name: "Black", count: "2 016", nth: 3 })}</Posed> },
      { name: "Chosen", width: 320, draw: row({ icon: keySample("#EFE6D0", "sym:circle", "#000"), on: true, title: "Mill Hill 00123", strands: "", name: "Cream", count: "300", unit: "бісер", nth: 4 }) },
      { name: "Parts of a cross too", width: 320, draw: row({ icon: keySample("#1B2853", "sym:triangle"), title: "DMC 939", strands: "2 нитки", name: "Navy Blue Very Dark", count: "73", parts: "+ 4 частин.", nth: 5 }) },
      { name: "Two colours, the tenth in the key", width: 320, draw: row({ icon: keySample("#6B3F22", "sym:circle"), title: "DMC 433 + 801", strands: "2 нитки", name: "Brown Medium + Coffee Brown Dark", count: "36", nth: 10 }) },
      { name: "Not grouped: its type too", width: 320, draw: row({ icon: keySample("#424242", "sym:triangle"), title: "DMC 3799", type: "бекстіч", strands: "1 нитка", name: "Pewter Gray Very Dark", count: "12", nth: 6 }) },
      { name: "Chosen, the tool doesn’t draw with it", width: 320, draw: row({ on: true, idle: true }) },
      { name: "A line of a list that has the keyboard", width: 320, draw: <div role="listbox" aria-label="Замінити" data-testid="live-options">{row({ optionId: "k1", on: true })}{row({ optionId: "k2", title: "DMC 310", name: "Black" })}</div> },
    ]} />
  );
}
