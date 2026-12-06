// Client-safe test drive slot rules. The same code runs in the browser (to
// show the slots) and on the server (to check a booking).
import { TIME_ZONE, todayInColombo } from "@/lib/format";

export type TestDriveSettings = {
  /** Length of one test drive slot in minutes */
  slotMinutes: number;
  /** How many days ahead people can book */
  daysAhead: number;
  /** Opening hours per weekday (0 = Sunday … 6 = Saturday); null = closed */
  hours: Record<string, [string, string] | null>;
  /** YYYY-MM-DD dates with no test drives (holidays, Poya days …) */
  blockedDates: string[];
};

export const DEFAULT_TEST_DRIVE: TestDriveSettings = {
  slotMinutes: 60,
  daysAhead: 21,
  hours: { "0": null, "1": ["09:00", "17:00"], "2": ["09:00", "17:00"], "3": ["09:00", "17:00"], "4": ["09:00", "17:00"], "5": ["09:00", "17:00"], "6": ["09:00", "13:00"] },
  blockedDates: [],
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the settings stored in the database, filling in anything missing. */
export function parseTestDriveSettings(value: unknown): TestDriveSettings {
  const v = (value ?? {}) as Partial<TestDriveSettings>;
  const hours: TestDriveSettings["hours"] = {};
  for (let d = 0; d < 7; d++) {
    const h = v.hours?.[String(d)];
    hours[String(d)] = Array.isArray(h) && TIME.test(h[0]) && TIME.test(h[1]) && h[0] < h[1] ? [h[0], h[1]] : v.hours ? null : DEFAULT_TEST_DRIVE.hours[String(d)];
  }
  const slot = Number(v.slotMinutes);
  const ahead = Number(v.daysAhead);
  return {
    slotMinutes: Number.isInteger(slot) && slot >= 15 && slot <= 240 ? slot : DEFAULT_TEST_DRIVE.slotMinutes,
    daysAhead: Number.isInteger(ahead) && ahead >= 1 && ahead <= 90 ? ahead : DEFAULT_TEST_DRIVE.daysAhead,
    hours,
    blockedDates: Array.isArray(v.blockedDates) ? v.blockedDates.filter((d) => typeof d === "string" && DATE.test(d)).sort() : [],
  };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** 0 = Sunday … 6 = Saturday, for a YYYY-MM-DD date. */
export function weekday(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Minutes since midnight, now, in Sri Lanka. */
export function minutesNowInColombo(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

/** Every slot start time ("09:00", "10:00" …) on a date, ignoring bookings. */
export function slotsFor(date: string, s: TestDriveSettings): string[] {
  const hours = s.hours[String(weekday(date))];
  if (!hours) return [];
  const out: string[] = [];
  for (let t = toMinutes(hours[0]); t + s.slotMinutes <= toMinutes(hours[1]); t += s.slotMinutes) out.push(toHhmm(t));
  return out;
}

/** Dates that still have a free slot, from today up to daysAhead days ahead. */
export function bookableDates(s: TestDriveSettings, now = new Date()): string[] {
  const today = todayInColombo(now);
  const out: string[] = [];
  for (let i = 0; i <= s.daysAhead; i++) {
    const date = addDays(today, i);
    if (s.blockedDates.includes(date)) continue;
    if (availableSlots(date, s, [], now).length) out.push(date);
  }
  return out;
}

/**
 * Slots that can still be booked on a date: inside opening hours, not taken,
 * and (today) starting at least one hour from now.
 */
export function availableSlots(date: string, s: TestDriveSettings, taken: string[], now = new Date()): string[] {
  const today = todayInColombo(now);
  if (!DATE.test(date) || date < today || date > addDays(today, s.daysAhead) || s.blockedDates.includes(date)) return [];
  const earliest = date === today ? minutesNowInColombo(now) + 60 : 0;
  return slotsFor(date, s).filter((t) => toMinutes(t) >= earliest && !taken.includes(t));
}
