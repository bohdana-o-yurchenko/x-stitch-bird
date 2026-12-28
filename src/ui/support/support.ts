import { CHANGELOG } from "@/core/release/changelog";
import { CONTACT_EMAIL } from "../privacy/policy";

/** "Something went wrong?" (SPEC §15.49): where to write, what helps, and the terms the app is used on. */
interface Support {
  title: string;
  intro: string;
  write: string;
  helps: string;
  helpList: string[];
  terms: string;
  termsBody: string[];
  privacy: string;
  /** The email's subject, with the app's version. */
  subject: (version: string) => string;
}

export const SUPPORT: Record<"en" | "uk", Support> = {
  en: {
    title: "Something went wrong?",
    intro: `If something doesn’t work as it should, or you’d like the app to do something it doesn’t yet, write to ${CONTACT_EMAIL}. We’ll look into it.`,
    write: "Write to us",
    helps: "It helps to know",
    helpList: [
      "what you did, what you expected, and what happened instead;",
      "a screenshot, if you can;",
      "the app’s version (☰ ▸ What’s new), your browser and device;",
      "for a problem with a design, its work file (Design ▾ ▸ Download work file).",
    ],
    terms: "Using пташечка",
    termsBody: [
      "пташечка is free software, provided as it is, without any warranty (GNU AGPL, version 3 or later). Keep a copy of work that matters to you — the work file can be downloaded at any time.",
      "You are responsible for the designs you make with it. Many charts are protected by copyright: when you copy a chart, respect its designer’s terms — usually, a copy for your own stitching only.",
      "The app has no way to publish or share designs: what you make stays in your browser, or in your own account when you sign in. We don’t look at your designs.",
    ],
    privacy: "What data the app keeps, and where: the privacy policy.",
    subject: (v) => `пташечка ${v}: `,
  },
  uk: {
    title: "Щось пішло не так?",
    intro: `Якщо щось працює не так, як має, або ви хочете, щоб застосунок умів те, чого ще не вміє, напишіть на ${CONTACT_EMAIL}. Ми розберемося.`,
    write: "Написати нам",
    helps: "Допоможе, якщо ви напишете",
    helpList: [
      "що ви робили, чого очікували і що сталося натомість;",
      "знімок екрана, якщо можна;",
      "версію застосунку (☰ ▸ Що нового), ваш браузер і пристрій;",
      "якщо проблема з дизайном — його робочий файл (Дизайн ▾ ▸ Завантажити робочий файл).",
    ],
    terms: "Користування пташечкою",
    termsBody: [
      "пташечка — вільне програмне забезпечення, надане «як є», без жодних гарантій (GNU AGPL, версія 3 чи новіша). Зберігайте копію важливої роботи — робочий файл можна завантажити будь-коли.",
      "Ви відповідаєте за дизайни, які створюєте в застосунку. Багато дизайнів захищені авторським правом: копіюючи дизайн, дотримуйтеся умов його автора — зазвичай це копія лише для власної вишивки.",
      "Застосунок не вміє публікувати чи поширювати дизайни: створене лишається у вашому браузері або, після входу, у вашому власному обліковому записі. Ми не переглядаємо ваших дизайнів.",
    ],
    privacy: "Які дані зберігає застосунок і де — у політиці конфіденційності.",
    subject: (v) => `пташечка ${v}: `,
  },
};

const VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? CHANGELOG[0]!.version;

/** Writing to us: the address, with the app's version in the subject. */
export const supportMail = (locale: string) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(SUPPORT[locale === "uk" ? "uk" : "en"].subject(VERSION))}`;
