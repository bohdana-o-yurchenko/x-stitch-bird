"use client";

import { AccountMenu } from "../../account/AccountButton";
import { PagesMenu } from "../../header/PagesMenu";
import { choice, definePlay, flag, text } from "./play";

export const AppMenuPlay = definePlay({
  knobs: { menu: choice<"pages" | "account">({ pages: 1, account: 1 }, "account"), signedIn: flag(true), email: text("oksana@example.com"), pages: flag() },
  draw: ({ menu, signedIn, email, pages }) => (menu === "pages" ? <PagesMenu /> : <AccountMenu user={signedIn ? { email } : null} signInOpen={false} setSignInOpen={() => {}} pages={pages} />),
});
