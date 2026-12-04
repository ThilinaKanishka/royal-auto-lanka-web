import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { routing, type AppLocale } from "@/i18n/routing";

export const ogLocale: Record<AppLocale, string> = {
  en: "en_LK",
  si: "si_LK",
  ta: "ta_LK",
};

/** Absolute URL for a path inside a locale, e.g. ("si", "/inventory") */
export function localeUrl(locale: AppLocale, path = "") {
  return `${siteConfig.url}/${locale}${path}`;
}

/** canonical + hreflang alternates for the same page in every language */
export function localeAlternates(locale: AppLocale, path = ""): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = localeUrl(l, path);
  languages["x-default"] = localeUrl(routing.defaultLocale, path);
  return { canonical: localeUrl(locale, path), languages };
}

export const defaultOgImage = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: siteConfig.name,
};
