"use client";

import { buttonClass, Icon, Menu } from "../kit";
import { usePatternMenu } from "./usePatternMenu";

export function PatternMenu() {
  const { label, items, reveal } = usePatternMenu();
  return (
    <span data-guide="menu">
      <Menu className={buttonClass({ variant: "bare" })} name={label} label={<>{label.replace(" ▾", "")}<Icon name="down" size="sm" /></>} items={items} reveal={reveal} />
    </span>
  );
}
