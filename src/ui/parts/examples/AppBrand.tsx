"use client";

import { AppBrand } from "../../common/AppBrand";
import { Posed, SampleBoard } from "../StateBoard";

export function AppBrandExample() {
  return (
    <SampleBoard items={[
      { name: "Signed out, or one role", width: 160, draw: <AppBrand /> },
      { name: "Both roles: who one is now", width: 280, draw: <AppBrand role={<>-<span style={{ color: "var(--accent)" }}>вишивальниця</span></>} /> },
      { name: "The editor: the stork alone", width: 160, draw: <AppBrand sign /> },
      { name: "Focus", width: 160, draw: <Posed as={["focus"]}><AppBrand /></Posed> },
    ]} />
  );
}
