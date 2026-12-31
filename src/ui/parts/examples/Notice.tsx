"use client";

import { Button, Notice } from "../../kit";
import { SampleBoard } from "../StateBoard";

const go = () => {};

export function NoticeExample() {
  return (
    <SampleBoard items={[
      { name: "On a page, with its button", width: 760, draw: <Notice action={<Button variant="primary" onClick={go}>Перенести до облікового запису</Button>}>2 дизайни є лише в цьому браузері — перенесіть їх до облікового запису, щоб мати всюди.</Notice> },
      { name: "While it works", width: 760, draw: <Notice action={<Button variant="primary" busy>Перенести до облікового запису</Button>}>Переносимо… 1 з 2</Notice> },
      { name: "It didn’t work: try again", width: 760, draw: <Notice alert action={<Button icon="retry" onClick={go}>Спробувати ще раз</Button>}>Зараз не вдається дістатися перевірок в обліковому записі.</Notice> },
      { name: "Only words", width: 760, draw: <Notice>Обліковий запис уже зберігає 30 перевірок — видаліть непотрібну, щоб зберегти цю.</Notice> },
      { name: "In a panel or a dialog", width: 360, draw: <Notice size="sm">Інша половина вже має стібки. Їх буде замінено.</Notice> },
    ]} />
  );
}
