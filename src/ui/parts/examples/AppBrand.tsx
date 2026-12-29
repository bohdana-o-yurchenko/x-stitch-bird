"use client";

import { AppBrand } from "../../common/AppBrand";
import { Posed, SampleBoard } from "../StateBoard";

export function AppBrandExample() {
  return (
    <SampleBoard items={[
      { name: "Signed out, or one role", width: 160, draw: <AppBrand /> },
      { name: "Both roles: it goes on into who one is now (PageBar)", width: 280, draw: <AppBrand tail="-" /> },
      { name: "The editor: the stork alone", width: 160, draw: <AppBrand sign /> },
      { name: "Focus", width: 160, draw: <Posed as={["focus"]}><AppBrand /></Posed> },
    ]} />
  );
}
