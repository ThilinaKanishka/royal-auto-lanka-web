import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import {
  Cinzel,
  Inter,
  Noto_Sans_Sinhala,
  Noto_Sans_Tamil,
  Noto_Serif_Sinhala,
  Noto_Serif_Tamil,
} from "next/font/google";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import "lenis/dist/lenis.css";

import { routing } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { IntroProvider } from "@/components/intro/IntroContext";
import Splash from "@/components/intro/Splash";
import SmoothScroll from "@/components/layout/SmoothScroll";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import AssistantWidget from "@/components/assistant/AssistantWidget";
import BootScript from "@/components/layout/BootScript";
import CompareBar from "@/components/vehicles/CompareBar";
import LeadTracker from "@/components/layout/LeadTracker";
import SeasonalTheme from "@/components/themes/SeasonalTheme";
import { getSiteThemes } from "@/lib/data/themes";

// --- Fonts -------------------------------------------------------------------
// English: Cinzel (headings) + Inter (body).
// Sinhala / Tamil: Noto Serif (headings) + Noto Sans (body). They are not
// preloaded on every page; the browser only downloads them on si / ta pages.
const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const serifSi = Noto_Serif_Sinhala({ subsets: ["sinhala"], variable: "--font-serif-si", display: "swap", preload: false });
const sansSi = Noto_Sans_Sinhala({ subsets: ["sinhala"], variable: "--font-sans-si", display: "swap", preload: false });
const serifTa = Noto_Serif_Tamil({ subsets: ["tamil"], variable: "--font-serif-ta", display: "swap", preload: false });
const sansTa = Noto_Sans_Tamil({ subsets: ["tamil"], variable: "--font-sans-ta", display: "swap", preload: false });

const fontVars = [cinzel, inter, serifSi, sansSi, serifTa, sansTa].map((f) => f.variable).join(" ");

/**
 * Runs before the first paint:
 *  - decides whether to play the logo intro (first visit of the session, on the
 *    home page, and only if the visitor has not asked for reduced motion)
 *  - flags that JS + motion are available so scroll-reveal elements can start hidden
 */
const bootScript = `(function(){var d=document.documentElement;try{var rm=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(!rm)d.classList.add('js-motion');var seen=sessionStorage.getItem('ral-intro');var home=/^\\/(en|si|ta)\\/?$/.test(location.pathname);d.setAttribute('data-splash',(!seen&&!rm&&home)?'play':'skip');sessionStorage.setItem('ral-intro','1');}catch(e){d.setAttribute('data-splash','skip');}})();`;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#111619",
  colorScheme: "dark",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    metadataBase: new URL(siteConfig.url),
    title: {
      default: t("homeTitle"),
      template: `%s | ${siteConfig.name}`,
    },
    description: t("homeDescription"),
    applicationName: siteConfig.name,
    alternates: localeAlternates(locale),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title: t("homeTitle"),
      description: t("homeDescription"),
      url: `/${locale}`,
      locale: ogLocale[locale],
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => ogLocale[l]),
      images: [defaultOgImage],
    },
    twitter: {
      card: "summary_large_image",
      title: t("homeTitle"),
      description: t("homeDescription"),
      images: [defaultOgImage.url],
    },
    formatDetection: { telephone: false },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  // Enable static rendering for this language
  setRequestLocale(locale);
  const t = await getTranslations("common");
  // Usually an empty list: then no theme code is downloaded at all.
  const themes = await getSiteThemes().catch(() => []);

  return (
    <html lang={locale} className={fontVars} suppressHydrationWarning>
      <head>
        <BootScript code={bootScript} />
      </head>
      {/* Browser extensions (e.g. Grammarly) add attributes to <body> before React loads */}
      <body suppressHydrationWarning>
        <NextIntlClientProvider>
          <IntroProvider>
            <a href="#main" className="skip-link">
              {t("skipToContent")}
            </a>
            <SmoothScroll />
            <Splash />
            <Navbar />
            <SeasonalTheme themes={themes} />
            <main id="main">{children}</main>
            <Footer />
            <CompareBar />
            <LeadTracker />
            <WhatsAppFloat />
            <AssistantWidget />
          </IntroProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
