import { defineRouting } from "next-intl/routing";

export const locales = ["en", "si", "ta"] as const;

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  // Every URL carries its language: /en, /si, /ta
  localePrefix: "always",
  // Remember the visitor's chosen language for a year
  localeCookie: {
    name: "NEXT_LOCALE",
    maxAge: 60 * 60 * 24 * 365,
  },
});

export type AppLocale = (typeof routing.locales)[number];

/** How each language is written in the language switcher (same in every language). */
export const localeLabels: Record<AppLocale, { short: string; name: string }> = {
  en: { short: "EN", name: "English" },
  si: { short: "සිං", name: "සිංහල" },
  ta: { short: "தமிழ்", name: "தமிழ்" },
};
