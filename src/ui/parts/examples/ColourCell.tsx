"use client";

import { ColourCell } from "../../common/ColourCell";
import { NoteSign } from "../../common/NoteSign";
import { SampleBoard } from "../StateBoard";

export function ColourCellExample() {
  return (
    <SampleBoard items={[
      { name: "In a table", width: 250, draw: <ColourCell hex="#C72B3B" label="DMC 321" name="Red" /> },
      { name: "With a note", width: 250, draw: <ColourCell hex="#C72B3B" label="DMC 321" name="Red" note="вишивається 666" /> },
      { name: "Large", width: 250, draw: <ColourCell size="lg" hex="#C72B3B" label="DMC 321" name="Red" note="Mouliné Spécial" /> },
      { name: "Bead", width: 250, draw: <ColourCell hex="#EFE6D0" round label="Mill Hill 00123" name="Cream" /> },
      { name: "A long name wraps", width: 180, draw: <ColourCell hex="#06E3E6" label="DMC 3846" name="Світло-бірюзовий, дуже яскравий" /> },
      { name: "The code copies itself", width: 250, draw: <span data-testid="live-copy"><ColourCell hex="#C72B3B" label="DMC 321" copy="DMC 321" name="Red" mark={<NoteSign text="коробка 2" />} /></span> },
    ]} />
  );
}
