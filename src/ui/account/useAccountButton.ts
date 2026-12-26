"use client";

import { useEffect } from "react";
import { useEditor, useEditorState } from "../hooks/editor";
import { useAfterSignIn } from "../nav/useAfterSignIn";
import { useSession } from "./useSession";

/** The editor's account button: who is signed in, told to the editor, and what signing in and out does there. */
export function useAccountButton() {
  const ed = useEditor();
  const { data: session, isPending } = useSession();
  const user = useEditorState((st) => st.account);
  const open = useEditorState((st) => st.signInOpen);
  const reveal = useEditorState((st) => (st.menuReveal?.menu === "pages" ? st.menuReveal.path : null));
  // (by email it stays right here, the design with it: EditorEntry leads a stitcher home)
  const { returnTo } = useAfterSignIn();
  const setOpen = (on: boolean) => ed.store.setState({ signInOpen: on });

  useEffect(() => {
    if (isPending) return;
    const u = session?.user;
    ed.setAccount(u ? { id: u.id, email: u.email, ...(u.name ? { name: u.name } : {}) } : null);
  }, [ed, session, isPending]);

  return {
    isPending,
    menu: {
      user,
      reveal,
      signInOpen: open,
      setSignInOpen: setOpen,
      returnTo,
      onSignedIn: (email: string) => ed.toast("account.signedIn", { email }),
      beforeLeave: () => {
        ed.flush();
      },
      beforeSignOut: () => ed.prepareSignOut(),
      onSignedOut: () => {
        ed.setAccount(null);
        ed.toast("account.signedOut");
      },
    },
  };
}
