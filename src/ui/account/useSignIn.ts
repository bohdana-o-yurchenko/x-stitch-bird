"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { startsProject } from "@/core/nav/pages";
import { useDevice } from "../kit";
import { authClient } from "./authClient";
import { signInReturn } from "./signInReturn";

/** Digits in the emailed code (Better Auth's default). */
const CODE_LENGTH = 6;
/** Seconds before another code can be asked for. */
const RESEND_AFTER = 30;

export type SignInProps = {
  onClose: () => void;
  onSignedIn?: (email: string) => void;
  /** Where Google leads back to; none: here. */
  returnTo?: string;
  /** Said instead of the usual reason (a session that ended). */
  why?: string;
  /** The address already in the field (who was signed in here). */
  email?: string;
};
/** What runs now: a code being sent (first or again), the code being checked, Google. */
type Running = "send" | "resend" | "code" | "google";
type Failed = "send" | "code" | "google";
/** The service answers no more for a while: neither the address nor the code is what's wrong. */
const TOO_MANY = 429;
/** The status of a refusal: the service's client throws one that holds it, or gives it back as `error`. */
const statusOf = (e: unknown): number | undefined => {
  const at = e as { status?: number; error?: { status?: number } } | null | undefined;
  return at?.error?.status ?? at?.status;
};

/** The sign-in's two steps (email or Google, then the code from the email) and what each asks of the service. */
export function useSignIn({ onClose, onSignedIn, returnTo, why, email: known = "" }: SignInProps) {
  const t = useTranslations("account");
  // a tablet has no designs: there the reason speaks of projects (canvas S5-signin-web-parts)
  const tablet = useDevice() === "tablet";
  // …and so it does for who comes from "Start a project" on the landing (the dialog opens only in the browser)
  const project = typeof window !== "undefined" && startsProject(window.location.search);
  const [email, setEmail] = useState(known);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [running, setRunning] = useState<Running | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);
  const [tooMany, setTooMany] = useState(false);
  const [wait, setWait] = useState(0);
  const emailInput = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const busy = running !== null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);
  // the resend countdown
  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait((w) => Math.max(0, w - 1)), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  /** A request to the sign-in service: did it go? A thrown error is a failure too — never stuck busy. */
  const attempt = async (what: Running, request: () => Promise<{ error?: unknown }>): Promise<boolean> => {
    setRunning(what);
    setFailed(null);
    setTooMany(false);
    try {
      const { error } = await request();
      setTooMany(statusOf(error) === TOO_MANY);
      return !error;
    } catch (e) {
      setTooMany(statusOf(e) === TOO_MANY);
      return false;
    } finally {
      setRunning(null);
    }
  };
  /** Back into a field once it takes the focus again (it was off while its request ran). */
  const focus = (input: React.RefObject<HTMLInputElement | null>) => void setTimeout(() => input.current?.focus(), 0);

  const sendCode = async () => {
    const ok = await attempt(sent ? "resend" : "send", () => authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "sign-in" }));
    if (!ok) {
      setFailed("send");
      return focus(sent ? codeInput : emailInput);
    }
    setSent(true);
    setCode("");
    setWait(RESEND_AFTER);
    focus(codeInput);
  };
  const signIn = async (otp = code) => {
    if (busy) return;
    const ok = await attempt("code", () => authClient.signIn.emailOtp({ email: email.trim(), otp: otp.trim() }));
    if (!ok) {
      setFailed("code");
      setCode("");
      return focus(codeInput);
    }
    onSignedIn?.(email.trim());
    onClose();
  };
  const google = async () => {
    const ok = await attempt("google", () => authClient.signIn.social({ provider: "google", callbackURL: signInReturn(returnTo, window.location.href) }));
    if (!ok) setFailed("google");
  };
  const typeCode = (v: string) => {
    const digits = v.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    // all digits in (typed or pasted): straight in
    if (digits.length === CODE_LENGTH) void signIn(digits);
  };
  const otherEmail = () => {
    setSent(false);
    setCode("");
    setFailed(null);
  };

  return {
    title: sent ? t("checkEmail") : t("title"),
    why: why ?? t(tablet || project ? "whyProjects" : "why"),
    sent, email, setEmail, code, typeCode, codeLength: CODE_LENGTH, running, wait,
    error: failed && t(tooMany ? "tooMany" : `${failed}Failed`),
    failed,
    emailInput, codeInput, sendCode, signIn, google, otherEmail,
  };
}

export type SignInVM = ReturnType<typeof useSignIn>;
