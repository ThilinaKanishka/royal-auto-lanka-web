import type { AppLocale } from "@/i18n/routing";

/** Text entered in the admin panel in up to three languages. Only English is required. */
export type Localized = { en: string; si?: string; ta?: string };

/** The text in the visitor's language, or English when that translation is empty. */
export function tr(value: Localized | null | undefined, locale: AppLocale): string {
  if (!value) return "";
  const text = value[locale];
  return text && text.trim() ? text : value.en ?? "";
}

/** Normalises an unknown JSON value from the database into a Localized object. */
export function toLocalized(value: unknown): Localized {
  if (value && typeof value === "object") {
    const v = value as Record<string, unknown>;
    const str = (x: unknown) => (typeof x === "string" ? x : "");
    return { en: str(v.en), si: str(v.si), ta: str(v.ta) };
  }
  return { en: typeof value === "string" ? value : "" };
}
