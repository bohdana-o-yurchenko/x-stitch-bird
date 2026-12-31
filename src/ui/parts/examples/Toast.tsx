"use client";

import { PageToast } from "../../common/PageToast";
import { Button, Toast } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";
import { useToastDemo } from "./useToastDemo";

const close = () => {};
const undo = { label: "Повернути", onClick: close };
const done = <Toast action={undo} onClose={close}>DMC 310: тепер 4 мотки</Toast>;

function Live() {
  const { n, add, fail } = useToastDemo();
  return (
    <>
      <Button onClick={add}>Додати моток</Button>{" "}
      <Button onClick={fail}>Зберегти без мережі</Button>{" "}
      <output data-testid="toast-n">{n}</output>
      <PageToast />
    </>
  );
}

export function ToastExample() {
  return (
    <SampleBoard items={[
      { name: "Done, with Undo", width: 400, draw: done },
      { name: "Undo hovered", width: 400, draw: <Posed as={["hover"]} on="button">{done}</Posed> },
      { name: "Undo focused", width: 400, draw: <Posed as={["focus"]} on="button">{done}</Posed> },
      { name: "Failed", width: 400, draw: <Toast bad action={{ label: "Спробувати ще раз", onClick: close }} onClose={close}>Не вдалося зберегти</Toast> },
      { name: "Only words", width: 400, draw: <Toast onClose={close}>Скопійовано</Toast> },
      { name: "Make one", draw: <Live /> },
    ]} />
  );
}
