import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Nunito } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { ACCOUNT_BOOT_SCRIPT } from "@/ui/account/accountHint";
import { FORM_BOOT_SCRIPT } from "@/ui/hooks/formBoot";
import { MarksSync } from "@/ui/account/MarksSync";
import { MODE_BOOT_SCRIPT } from "@/ui/account/modeBoot";
import { BeadWordSync } from "@/ui/i18n/BeadWordSync";
import { INSTALL_BOOT_SCRIPT } from "@/ui/install/install";
import { OfflineStart } from "@/ui/install/OfflineStart";
import { THEME_BOOT_SCRIPT } from "@/ui/theme/appTheme";
import { MIGRATE_KEYS_BOOT_SCRIPT } from "@/ui/storageBoot";
import { ThemeSync } from "@/ui/theme/ThemeSync";
import "../globals.css";

const dmSans = DM_Sans({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], variable: "--font-serif" });
// the app name is Ukrainian, so the brand font needs Cyrillic
const nunito = Nunito({ subsets: ["cyrillic", "latin"], weight: ["800"], variable: "--font-brand" });

/** The phone's screen to its edges (the safe areas keep content clear), and the keyboard shrinks the page instead of covering a field. */
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content" };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "app" });
  // the installed app (SPEC §15.50): its manifest in this language; Safari's Add to Dock names it from appleWebApp
  return { title: t("title"), description: t("description"), manifest: `/${locale}/manifest.webmanifest`, appleWebApp: { title: "пташечка" } };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} className={`${dmSans.variable} ${fraunces.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        {/* first: keys under the app's old name moved to `xbird.*` before anything reads one (B68 R2) */}
        <script dangerouslySetInnerHTML={{ __html: MIGRATE_KEYS_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INSTALL_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: ACCOUNT_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: FORM_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: MODE_BOOT_SCRIPT }} />
      </head>
      <body>
        <ThemeSync />
        <MarksSync />
        <OfflineStart />
        <NextIntlClientProvider>
          <BeadWordSync />
          {children}
        </NextIntlClientProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
