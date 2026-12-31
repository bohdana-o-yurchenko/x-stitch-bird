"use client";

import { AccountMenu } from "../../account/AccountButton";
import { PagesMenu } from "../../header/PagesMenu";
import { Frame, SampleBoard } from "../StateBoard";

const go = () => {};
const who = (email: string, pages?: boolean) => <AccountMenu user={{ email }} signInOpen={false} setSignInOpen={go} pages={pages} reveal={[]} />;

export function AppMenuExample() {
  return (
    <SampleBoard items={[
      { name: "☰: open it", width: 200, draw: <PagesMenu /> },
      { name: "The account", width: 380, draw: <Frame height={280}>{who("oksana@example.com")}</Frame> },
      { name: "The account: a long mail", width: 380, draw: <Frame height={300}>{who("oksana.kovalchuk-shevchenko.vyshyvka@example.com")}</Frame> },
      { name: "The account in the editor: the pages are here", width: 380, draw: <Frame height={460}>{who("oksana@example.com", true)}</Frame> },
      { name: "Signed out", width: 200, draw: <AccountMenu user={null} signInOpen={false} setSignInOpen={go} /> },
    ]} />
  );
}
