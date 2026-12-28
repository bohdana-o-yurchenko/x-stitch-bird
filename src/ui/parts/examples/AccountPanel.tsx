"use client";

import { AccountPanel } from "../../account/AccountPanel";
import { SampleBoard } from "../StateBoard";

const at = (email: string, name?: string) => <div style={{ height: 420, display: "flex" }}><AccountPanel email={email} name={name} since="14 березня 2026" /></div>;

export function AccountPanelExample() {
  return (
    <SampleBoard items={[
      { name: "372 px", width: 400, draw: at("oksana@example.com", "Оксана") },
      { name: "A long mail, no name", width: 400, draw: at("oksana.vyshyvalnytsia.kovalenko@example.com") },
    ]} />
  );
}
