"use client";

import { Link } from "@/i18n/navigation";
import { tabsClass } from "../kit";
import s from "./landing.module.css";

/** Each language in itself, so it can be found whichever one is on. */
const LANGUAGES: Record<string, { name: string; short: string }> = { uk: { name: "Українська", short: "Укр" }, en: { name: "English", short: "Eng" } };

export function Languages({ locale, label }: { locale: string; label: string }) {
  return (
    <nav className={tabsClass()} aria-label={label} data-l="langs">
      {Object.keys(LANGUAGES).map((l) => (
        <Link key={l} href="/" locale={l} aria-current={l === locale ? "true" : undefined} aria-label={LANGUAGES[l]!.name} lang={l}>
          <span className={s.long}>{LANGUAGES[l]!.name}</span>
          <span className={s.short}>{LANGUAGES[l]!.short}</span>
        </Link>
      ))}
    </nav>
  );
}
