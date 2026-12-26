"use client";

import { Preview } from "../../kit";
import { SampleBoard } from "../StateBoard";

const PICTURE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30' width='150' height='150'><rect width='30' height='30' fill='#f6efe0'/><path d='M8 20h14v2H8zM11 12h8v8h-8zM13 8h4v4h-4z' fill='#b3202c'/></svg>")}`;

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
