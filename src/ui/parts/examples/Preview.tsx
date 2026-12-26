"use client";

import { Preview } from "../../kit";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

export function PreviewExample() {
  return (
    <SampleBoard items={[
      { name: "Picture", width: 150, draw: <Preview ratio="1 / 1" src={PICTURE} alt="Схема" /> },
      { name: "Loading", width: 150, draw: <Preview ratio="1 / 1" loading /> },
      { name: "None: cloth", width: 150, draw: <Preview ratio="1 / 1" /> },
      { name: "No photo yet: the place adds one", width: 200, draw: <Preview ratio="4 / 3" add={{ label: "Додати фото…", onClick: () => {} }} /> },
    ]} />
  );
}
