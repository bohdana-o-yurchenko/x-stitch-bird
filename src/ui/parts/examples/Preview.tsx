"use client";

import { Preview } from "../../kit";
import { PICTURE } from "../samples";
import { SampleBoard } from "../StateBoard";

/** 40 × 60, a band at each edge: a picture cut anywhere loses one. */
const TALL = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="60"><path fill="#48688c" d="M0 0h40v60H0z"/><path fill="#d3a63a" d="M0 0h40v6H0zM0 54h40v6H0z"/></svg>')}`;

export function PreviewExample() {
  return (
    <SampleBoard items={[
      { name: "Picture", width: 150, draw: <Preview ratio="1 / 1" src={PICTURE} alt="Схема" /> },
      { name: "A small tall one, grown to its place", width: 150, draw: <Preview ratio="1 / 1" src={TALL} grow alt="Висока схема" /> },
      { name: "Loading", width: 150, draw: <Preview ratio="1 / 1" loading /> },
      { name: "None: cloth", width: 150, draw: <Preview ratio="1 / 1" /> },
      { name: "No photo yet: the place adds one", width: 200, draw: <Preview ratio="4 / 3" add={{ label: "Додати фото…", onClick: () => {} }} /> },
    ]} />
  );
}
