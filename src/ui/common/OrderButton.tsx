"use client";

import { useTranslations } from "next-intl";
import { Button, type ButtonSize, type IconName } from "../kit";

/** A button's action: a function, or one that says while it runs (busy) and when it's just done (✓). */
export type BuyAction = (() => unknown) | { press: () => unknown; busy?: boolean; done?: boolean };

const STEPS = {
  order: { icon: "cart", full: "orderIt", short: "orderShort", amount: "orderAmount", hint: "orderedTitle", testId: "order" },
  got: { icon: "parcel", full: "received", short: "receivedShort", amount: "receivedAmount", hint: undefined, testId: "received" },
  bought: { icon: "bag", full: "bought", short: "boughtShort", amount: "boughtAmount", hint: "boughtTitle", testId: "bought" },
} as const satisfies Record<string, { icon: IconName; [k: string]: string | undefined }>;

/** What a person has done with something to get: "Already ordered" · it came · bought at once — an answer, not a state. Each step has one sign everywhere. */
export function OrderButton({ step = "order", onPress, what, amount, more, half, size, wide, variant, disabled, className, testId }: {
  step?: keyof typeof STEPS;
  onPress: BuyAction;
  /** The thing's name, for screen readers: a list has many of these. */
  what?: string;
  /** How much ("2 skeins"). */
  amount?: string;
  /** Some of it is on its way already. */
  more?: boolean;
  /** One of the two halves of `BuyButtons`: "Already" stands before them. */
  half?: boolean;
  size?: ButtonSize;
  wide?: boolean;
  variant?: "primary";
  disabled?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const t = useTranslations("projectsPage");
  const s = STEPS[step], a = typeof onPress === "function" ? { press: onPress, busy: false, done: false } : onPress;
  const name = what ? t("orderNamed", { what, word: t(s.short) }) : half ? t(s.full) : undefined;
  return (
    <Button icon={a.done ? "check" : s.icon} variant={variant} size={size} wide={wide} tight busy={a.busy} disabled={disabled} className={className} aria-label={name} title={s.hint && t(s.hint)} onClick={() => a.press()} testId={testId ?? s.testId}>
      {half ? t(s.short) : amount ? t(more && step === "order" ? "orderMore" : s.amount, { amount }) : t(s.full)}
    </Button>
  );
}
