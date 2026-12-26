"use client";

import { Tag } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function TagExample() {
  return (
    <SampleBoard items={[
      { name: "Default", draw: <Tag icon="flag">Заплановано</Tag> },
      { name: "Active", draw: <Tag tone="accent" icon="needle">Вишиваю</Tag> },
      { name: "Done", draw: <Tag tone="success" icon="done">Завершено</Tag> },
      { name: "Danger", draw: <Tag tone="danger">2 проблеми</Tag> },
      { name: "Draft", draw: <Tag>Чернетка</Tag> },
    ]} />
  );
}
