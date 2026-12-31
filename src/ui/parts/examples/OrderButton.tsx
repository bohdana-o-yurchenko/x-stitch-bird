"use client";

import { OrderButton } from "../../common/OrderButton";
import { Posed, SampleBoard } from "../StateBoard";

const none = () => {};

export function OrderButtonExample() {
  return (
    <SampleBoard items={[
      { name: "To order", width: 180, draw: <OrderButton onPress={none} what="DMC 321" testId="live-order" /> },
      { name: "It came", width: 180, draw: <OrderButton step="got" onPress={none} /> },
      { name: "Bought at once", width: 180, draw: <OrderButton step="bought" onPress={none} /> },
      { name: "With the amount", width: 230, draw: <OrderButton amount="2 мотки" onPress={none} /> },
      { name: "Some is on its way already", width: 260, draw: <OrderButton amount="1 моток" more onPress={none} /> },
      { name: "Hover", width: 180, draw: <Posed as={["hover"]}><OrderButton onPress={none} /></Posed> },
      { name: "Focus", width: 180, draw: <Posed as={["focus"]}><OrderButton onPress={none} /></Posed> },
      { name: "Pressed", width: 180, draw: <Posed as={["hover", "press"]}><OrderButton onPress={none} /></Posed> },
      { name: "Saving", width: 180, draw: <OrderButton onPress={{ press: none, busy: true }} testId="live-busy" /> },
      { name: "Done", width: 180, draw: <OrderButton onPress={{ press: none, done: true }} /> },
      { name: "Disabled", width: 180, draw: <OrderButton onPress={none} disabled /> },
      { name: "Touch", width: 200, draw: <OrderButton size="lg" onPress={none} testId="live-lg" /> },
      { name: "The full width of a panel", width: 280, draw: <OrderButton amount="1 моток" wide onPress={none} /> },
    ]} />
  );
}
