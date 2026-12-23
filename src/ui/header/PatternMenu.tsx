"use client";

import { buttonClass, Menu } from "../kit";
import { usePatternMenu } from "./usePatternMenu";

export function PatternMenu() {
  const { label, items, reveal } = usePatternMenu();
  return (
    <span data-guide="menu">
      <Menu className={buttonClass({ variant: "ghost" })} label={label} items={items} reveal={reveal} />
    </span>
  );
}
