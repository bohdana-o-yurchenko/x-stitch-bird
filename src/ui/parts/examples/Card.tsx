"use client";

import { Button, Card, TextField } from "../../kit";
import { SampleBoard } from "../StateBoard";

const words = <p>Почато на новій канві, відшито лівий верхній кут.</p>;

export function CardExample() {
  return (
    <SampleBoard items={[
      { name: "On a page", width: 340, draw: <Card title="Проєкти" meta="2" actions={<Button size="sm">Змінити</Button>}>{words}</Card> },
      { name: "Without a name", width: 340, draw: <Card>{words}</Card> },
      { name: "A section of a page", width: 340, draw: <Card section icon="set" title="План">{words}</Card> },
      { name: "A section that deletes", width: 340, draw: <Card section icon="trash" tone="danger" title="Видалити обліковий запис">{words}</Card> },
      { name: "A block of settings", width: 340, draw: <div><Card block icon="grid" title="Сітка"><TextField aria-label="Крок" value="10" onChange={() => {}} /></Card><Card block icon="image" title="Зображення-основа">{words}</Card></div> },
      { name: "A block with buttons", width: 340, draw: <Card block icon="spool" title="Мої запаси"><div style={{ display: "flex", gap: 8 }}><Button>Додати</Button><Button variant="dangerText">Прибрати</Button><Button variant="primary">Зберегти</Button></div></Card> },
      { name: "A block without a name", width: 340, draw: <Card block>{words}</Card> },
      { name: "A long name", width: 340, draw: <Card title="Відповідники та схожі кольори інших виробників" meta="24" actions={<Button size="sm">Показати всі</Button>}>{words}</Card> },
    ]} />
  );
}
