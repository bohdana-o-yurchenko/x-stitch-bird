"use client";

import { useTranslations } from "next-intl";
import { Modal } from "../common/widgets";
import { Bird, Button, Field, TextField } from "../kit";
import { CodeField } from "./CodeField";
import type { SignInVM } from "./useSignIn";
import s from "./signIn.module.css";

/** The sign-in dialog as drawn (canvas S5-signin-web-parts), with the stork that brings a heart in place of the logo: the title and why, then the step's own fields. */
export function SignInView({ title, why, sent, email, setEmail, code, typeCode, codeLength, running, wait, error, failed, emailInput, codeInput, sendCode, signIn, google, otherEmail, onClose }: SignInVM & { onClose: () => void }) {
  const t = useTranslations("account");
  const busy = running !== null;
  return (
    <Modal narrow stays title={title} hideTitle locked={busy} onClose={onClose} className={s.signIn} testId="sign-in-dialog">
      <div className={s.head}>
        <Bird kind="gift" cross={3.1} className={s.bird} />
        <h2>{title}</h2>
        <p>{sent ? t.rich("codeSent", { email: email.trim(), b: (c) => <b>{c}</b> }) : why}</p>
      </div>
      {!sent ? (
        <>
          <Button size="lg" icon="google" wide busy={running === "google"} disabled={busy} testId="sign-in-google" onClick={() => void google()}>
            {t("google")}
          </Button>
          <div className={s.or}><span>{t("or")}</span></div>
          <form className={s.form} onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
            <div className={s.said}>
              <Field label={t("email")} error={failed === "send" ? error : null}>
                <TextField ref={emailInput} size="lg" type="email" maxLength={254} autoComplete="email" required autoFocus disabled={busy} placeholder={t("emailPlaceholder")} value={email} onChange={setEmail} testId="sign-in-email" />
              </Field>
              {/* Google didn't work: said here too, the address isn't what's wrong */}
              {failed === "google" && <p className={s.error} role="alert">{error}</p>}
            </div>
            <Button type="submit" size="lg" icon="mail" variant="primary" wide busy={running === "send"} disabled={busy || !email.trim()} testId="sign-in-submit">{t("sendCode")}</Button>
          </form>
        </>
      ) : (
        <form className={s.form} onSubmit={(e) => { e.preventDefault(); void signIn(); }}>
          <div className={s.said}>
            <Field label={t("code")} error={failed === "code" ? error : null}>
              <CodeField ref={codeInput} length={codeLength} value={code} onChange={typeCode} testId="sign-in-code" />
            </Field>
            {/* a new code that didn't go: said, the boxes aren't what's wrong */}
            {failed === "send" && <p className={s.error} role="alert">{error}</p>}
          </div>
          <Button type="submit" size="lg" variant="primary" wide busy={running === "code"} disabled={busy || code.length < codeLength} testId="sign-in-code-submit">{t("signInWithCode")}</Button>
          <div className={s.more}>
            <Button disabled={busy} onClick={otherEmail}>{t("otherEmail")}</Button>
            <Button busy={running === "resend"} disabled={wait > 0 || busy} onClick={() => void sendCode()}>{wait ? t("resendIn", { s: wait }) : t("resend")}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
