"use client";

import { useState } from "react";
import { InlineName } from "../../common/InlineName";
import { SampleBoard } from "../StateBoard";

function Live() {
  const [kept, setKept] = useState("—");
  return <><InlineName size="md" add="+ Зберегти як набір…" label="Назва набору" onDone={setKept} testId="live-set" /><p data-testid="live-kept">{kept}</p></>;
}

export function InlineNameExample() {
  return (
    <SampleBoard items={[
      { name: "A set: before typing", width: 240, draw: <Live /> },
      { name: "Not possible now", width: 240, draw: <InlineName size="md" disabled add="+ Зберегти як набір…" label="Назва набору" onDone={() => {}} /> },
    ]} />
  );
}
