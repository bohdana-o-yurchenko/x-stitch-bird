"use client";

import { BuyButtons } from "../../common/BuyButtons";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};

export function BuyButtonsExample() {
  return (
    <SampleBoard items={[
      { name: "Laptop", width: 310, draw: <BuyButtons what="DMC 321" onOrdered={none} onBought={none} testIds={{ order: "live-ordered", bought: "live-bought" }} /> },
      { name: "Onto the list too", width: 350, draw: <BuyButtons onList={none} onOrdered={none} onBought={none} /> },
      { name: "Hover", width: 310, draw: <Posed as={["hover"]} on="button"><BuyButtons onOrdered={none} onBought={none} /></Posed> },
      { name: "Saving: the other waits", width: 310, draw: <BuyButtons onOrdered={{ press: none, busy: true }} onBought={{ press: none }} testIds={{ order: "live-busy", bought: "live-waits" }} /> },
      { name: "Disabled", width: 310, draw: <BuyButtons disabled onOrdered={none} onBought={none} /> },
      { name: "Phone: the full width", width: 380, draw: <BuyButtons size="lg" wide under onOrdered={none} onBought={none} /> },
    ]} />
  );
}
