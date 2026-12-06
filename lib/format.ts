import type { AppLocale } from "@/i18n/routing";

/** The business is in Sri Lanka: show every date and time in Sri Lanka time. */
export const TIME_ZONE = "Asia/Colombo";

const intlLocale = (locale: AppLocale) => `${locale}-LK`;

/** "5 December 2026" in the visitor's language. Accepts "YYYY-MM-DD" or an ISO time. */
export function formatDate(value: string | Date, locale: AppLocale, style: "full" | "long" | "medium" | "short" = "long") {
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + "T12:00:00+05:30") : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: style, timeZone: TIME_ZONE }).format(date);
}

/** "December 2026" */
export function formatMonth(value: string | Date, locale: AppLocale) {
  const date = typeof value === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(value) ? new Date(value.slice(0, 7) + "-15T12:00:00+05:30") : new Date(value);
  return new Intl.DateTimeFormat(intlLocale(locale), { month: "long", year: "numeric", timeZone: TIME_ZONE }).format(date);
}

/** Today's date in Sri Lanka as YYYY-MM-DD. */
export function todayInColombo(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Formats "14:30" as "2.30 PM" (en) or the local equivalent. */
export function formatTime(hhmm: string, locale: AppLocale) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(Date.UTC(2000, 0, 1, h, m));
  return new Intl.DateTimeFormat(intlLocale(locale), { hour: "numeric", minute: "2-digit", timeZone: "UTC" }).format(d);
}
