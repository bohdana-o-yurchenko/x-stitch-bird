"use client";

import { SignInView } from "./SignInView";
import { useSignIn, type SignInProps } from "./useSignIn";

/**
 * Sign in (SPEC §15.23, §15.39) the way most apps do it: one column, the main action right under its field, full
 * width; no buttons at the bottom — ✕ (or Esc, or a click outside) closes. Step 1: Continue with Google, or an email
 * and Continue with email. Step 2: the code from the email — it signs in by itself once all its digits are in; the
 * email can be changed, a new code asked for after a while. The first sign-in makes the account.
 */
export function SignInDialog(props: SignInProps) {
  const vm = useSignIn(props);
  return <SignInView {...vm} onClose={props.onClose} />;
}
