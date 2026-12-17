/**
 * Seasonal themes: shared types and date rules (server, admin and browser).
 * All dates are calendar days in Sri Lanka time (Asia/Colombo).
 */
import type { Localized } from "@/lib/i18n-content";
import { toLocalized } from "@/lib/i18n-content";

export const THEME_KINDS = ["christmas", "newyear", "avurudu", "vesak", "poson", "banner"] as const;
export type ThemeKind = (typeof THEME_KINDS)[number];

export const KIND_LABELS: Record<ThemeKind, string> = {
  christmas: "Christmas (snow, Santa sleigh, Santa hat)",
  newyear: "New Year (fireworks, confetti, countdown to midnight)",
  avurudu: "Sinhala and Tamil New Year (koha bird, erabadu flowers, nakath)",
  vesak: "Vesak (lanterns, oil lamps, golden glow)",
  poson: "Poson (full moon, Mihintale, oil lamps, dansala)",
  banner: "Banner only (no animation)",
};

export const INTENSITIES = ["low", "medium", "high"] as const;
export type Intensity = (typeof INTENSITIES)[number];
export const PLACEMENTS = ["all", "home"] as const;
export type Placement = (typeof PLACEMENTS)[number];

/** An auspicious time. `at` is Sri Lanka local time, "YYYY-MM-DDTHH:mm". */
export type Nakath = { name: Localized; at: string };
/** Poson dansala details. Date "YYYY-MM-DD", times "HH:mm" (to is optional). */
export type Dansala = { place: Localized; date: string; from: string; to: string };

/** What the public website needs to show a theme. */
export type PublicTheme = {
  id: string;
  kind: ThemeKind;
  start: string;
  end: string;
  repeatYearly: boolean;
  bannerText: Localized;
  bannerLink: string | null;
  placement: Placement;
  intensity: Intensity;
  nakath: Nakath[];
  dansala: Dansala | null;
};

/** Religious festivals: calm only, no sound, greetings only (no offers). */
export const isReligious = (kind: ThemeKind) => kind === "vesak" || kind === "poson";

/** Words that suggest an offer or discount (not allowed in Vesak / Poson banners). */
export const OFFER_WORDS = /\b(offer|offers|discount|discounts|sale|sales|deal|deals|promo|promotion|cashback|% ?off|off\s+\d|free\s+service)\b|%|රු\.|වට්ටම්|දීමනා|தள்ளுபடி|சலுகை/i;

// ---------------------------------------------------------------------------
// Dates (YYYY-MM-DD strings, compared as text or as day numbers)
// ---------------------------------------------------------------------------

/** Today's date in Sri Lanka. */
export function sriLankaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

const dayNo = (d: string) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000;
const fromDayNo = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => fromDayNo(dayNo(d) + n);

/** The theme's start date moved to `year` (29 Feb becomes 28 Feb in other years). */
function inYear(date: string, year: number) {
  const md = date.slice(5);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return `${year}-${md === "02-29" && !leap ? "02-28" : md}`;
}

type Dated = { start: string; end: string; repeatYearly: boolean };

/** The run of the theme that includes `today`, or null when it is not in season. */
export function currentRun(t: Dated, today: string): { start: string; end: string } | null {
  if (!t.repeatYearly) return t.start <= today && today <= t.end ? { start: t.start, end: t.end } : null;
  const length = dayNo(t.end) - dayNo(t.start);
  const year = +today.slice(0, 4);
  for (const y of [year, year - 1]) {
    const start = inYear(t.start, y);
    const end = addDays(start, length);
    if (start <= today && today <= end) return { start, end };
  }
  return null;
}

/** The next run that has not ended yet (for the admin list), or null if it is over for good. */
export function upcomingRun(t: Dated, today: string): { start: string; end: string } | null {
  const now = currentRun(t, today);
  if (now) return now;
  if (!t.repeatYearly) return t.start > today ? { start: t.start, end: t.end } : null;
  const length = dayNo(t.end) - dayNo(t.start);
  const year = +today.slice(0, 4);
  for (const y of [year, year + 1]) {
    const start = inYear(t.start, y);
    if (start > today) return { start, end: addDays(start, length) };
  }
  return null;
}

/**
 * The single theme to show today: switched on (the caller passes only those)
 * and in season. When several overlap, the latest start date wins.
 */
export function resolveActiveTheme<T extends Dated>(themes: T[], today: string): T | null {
  let best: { theme: T; start: string } | null = null;
  for (const theme of themes) {
    const run = currentRun(theme, today);
    if (run && (!best || run.start > best.start)) best = { theme, start: run.start };
  }
  return best?.theme ?? null;
}

/** A Sri Lanka local "YYYY-MM-DDTHH:mm" as a timestamp. */
export const sriLankaTime = (local: string) => Date.parse(`${local}:00+05:30`);

/**
 * The New Year theme's clock. `year` is the year being welcomed: the coming
 * year in December, the current year from 1 January. `midnight` is the moment
 * the new year starts in Sri Lanka, only while it is still ahead (in
 * December); `countdown` is true on 31 December before midnight.
 */
export function newYearClock(now: number = Date.now()) {
  const today = sriLankaToday(new Date(now));
  const y = +today.slice(0, 4);
  if (today.slice(5, 7) !== "12") return { year: y, midnight: null, countdown: false };
  const midnight = sriLankaTime(`${y + 1}-01-01T00:00`);
  return { year: y + 1, midnight, countdown: today.slice(5) === "12-31" && now < midnight };
}

// ---------------------------------------------------------------------------
// Database rows
// ---------------------------------------------------------------------------

export type ThemeRow = {
  id: string;
  name: string;
  kind: string;
  enabled: boolean;
  start_date: string;
  end_date: string;
  repeat_yearly: boolean;
  banner_text: unknown;
  banner_link: string | null;
  placement: string;
  intensity: string;
  extras: unknown;
  sort_order: number;
  updated_at: string;
};

export const THEME_COLUMNS = "id, name, kind, enabled, start_date, end_date, repeat_yearly, banner_text, banner_link, placement, intensity, extras, sort_order, updated_at";

const pick = <T extends string>(list: readonly T[], v: string, fallback: T): T => ((list as readonly string[]).includes(v) ? (v as T) : fallback);

export function readExtras(extras: unknown): { nakath: Nakath[]; dansala: Dansala | null } {
  const e = (extras && typeof extras === "object" ? extras : {}) as Record<string, unknown>;
  const nakath = Array.isArray(e.nakath)
    ? e.nakath
        .filter((n): n is Record<string, unknown> => !!n && typeof n === "object" && typeof (n as Record<string, unknown>).at === "string")
        .map((n) => ({ name: toLocalized(n.name), at: String(n.at) }))
        .sort((a, b) => a.at.localeCompare(b.at))
    : [];
  const d = e.dansala && typeof e.dansala === "object" ? (e.dansala as Record<string, unknown>) : null;
  const dansala = d ? { place: toLocalized(d.place), date: String(d.date ?? ""), from: String(d.from ?? ""), to: String(d.to ?? "") } : null;
  return { nakath, dansala: dansala && dansala.place.en ? dansala : null };
}

export function toPublicTheme(r: ThemeRow): PublicTheme {
  const kind = pick(THEME_KINDS, r.kind, "banner");
  const { nakath, dansala } = readExtras(r.extras);
  return {
    id: r.id,
    kind,
    start: r.start_date,
    end: r.end_date,
    repeatYearly: r.repeat_yearly,
    bannerText: toLocalized(r.banner_text),
    bannerLink: r.banner_link,
    placement: pick(PLACEMENTS, r.placement, "all"),
    intensity: pick(INTENSITIES, r.intensity, "medium"),
    nakath: kind === "avurudu" ? nakath : [],
    dansala: kind === "poson" ? dansala : null,
  };
}
