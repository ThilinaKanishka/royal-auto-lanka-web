/** Digital service book: shared types and helpers (safe for client and server). */

export const BOOK_LANGS = ["en", "si", "ta"] as const;
export type BookLang = (typeof BOOK_LANGS)[number];

export const REMINDER_KINDS = ["licence", "insurance", "service"] as const;
export type ReminderKind = (typeof REMINDER_KINDS)[number];

/** Reminders start this many days before the date */
export const REMINDER_LEAD_DAYS = 14;
/** Overdue reminders stay in the admin list this long */
export const OVERDUE_DAYS_SHOWN = 30;

export type ServiceBook = {
  id: string;
  token: string;
  vehicleId: string | null;
  vehicleName: string;
  vehicleYear: number | null;
  vehicleImage: string | null;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string | null;
  language: BookLang;
  saleDate: string;
  licenceExpiry: string | null;
  insuranceExpiry: string | null;
  nextServiceDate: string | null;
  nextServiceKm: number | null;
  remindersEnabled: boolean;
  createdAt: string;
};

export type ServiceRecord = {
  id: string;
  bookId: string;
  serviceDate: string;
  km: number | null;
  workDone: string;
  cost: number | null;
  garage: string;
};

export const BOOK_COLUMNS =
  "id, token, vehicle_id, vehicle_name, vehicle_year, vehicle_image, buyer_name, buyer_phone, buyer_email, language, sale_date, licence_expiry, insurance_expiry, next_service_date, next_service_km, reminders_enabled, created_at";
export const RECORD_COLUMNS = "id, book_id, service_date, km, work_done, cost, garage";

export type BookRow = {
  id: string;
  token: string;
  vehicle_id: string | null;
  vehicle_name: string;
  vehicle_year: number | null;
  vehicle_image: string | null;
  buyer_name: string;
  buyer_phone: string;
  buyer_email: string | null;
  language: string;
  sale_date: string;
  licence_expiry: string | null;
  insurance_expiry: string | null;
  next_service_date: string | null;
  next_service_km: number | null;
  reminders_enabled: boolean;
  created_at: string;
};

export type RecordRow = {
  id: string;
  book_id: string;
  service_date: string;
  km: number | null;
  work_done: string;
  cost: number | string | null;
  garage: string;
};

export function rowToBook(r: BookRow): ServiceBook {
  return {
    id: r.id,
    token: r.token,
    vehicleId: r.vehicle_id,
    vehicleName: r.vehicle_name,
    vehicleYear: r.vehicle_year,
    vehicleImage: r.vehicle_image,
    buyerName: r.buyer_name,
    buyerPhone: r.buyer_phone,
    buyerEmail: r.buyer_email,
    language: (BOOK_LANGS as readonly string[]).includes(r.language) ? (r.language as BookLang) : "en",
    saleDate: r.sale_date,
    licenceExpiry: r.licence_expiry,
    insuranceExpiry: r.insurance_expiry,
    nextServiceDate: r.next_service_date,
    nextServiceKm: r.next_service_km,
    remindersEnabled: r.reminders_enabled,
    createdAt: r.created_at,
  };
}

export function rowToRecord(r: RecordRow): ServiceRecord {
  return {
    id: r.id,
    bookId: r.book_id,
    serviceDate: r.service_date,
    km: r.km,
    workDone: r.work_done,
    cost: r.cost === null ? null : Number(r.cost),
    garage: r.garage,
  };
}

/** Whole days from `from` to `to` (both YYYY-MM-DD) */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export type UpcomingDate = { kind: ReminderKind; date: string; daysLeft: number };

/** The book's three dates, soonest first (missing ones left out) */
export function upcomingDates(b: Pick<ServiceBook, "licenceExpiry" | "insuranceExpiry" | "nextServiceDate">, today: string): UpcomingDate[] {
  const list: UpcomingDate[] = [];
  const add = (kind: ReminderKind, date: string | null) => date && list.push({ kind, date, daysLeft: daysBetween(today, date) });
  add("licence", b.licenceExpiry);
  add("insurance", b.insuranceExpiry);
  add("service", b.nextServiceDate);
  return list.sort((a, c) => a.date.localeCompare(c.date));
}

/** Dates that need a reminder now: from 14 days before to `overdueDays` after */
export function dueReminders(b: ServiceBook, today: string, overdueDays = 0): UpcomingDate[] {
  if (!b.remindersEnabled) return [];
  return upcomingDates(b, today).filter((d) => d.daysLeft <= REMINDER_LEAD_DAYS && d.daysLeft >= -overdueDays);
}

/** "077 123 4567" -> "94771234567" for wa.me links */
export function whatsappPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("94")) return digits;
  if (digits.startsWith("0") && digits.length === 10) return `94${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith("7")) return `94${digits}`;
  return digits;
}

/** Path of the buyer's private page */
export function serviceBookPath(token: string, lang: BookLang) {
  return `/${lang}/service-book/${token}`;
}

/** Long secret for the private link: 32 random bytes, base64url (43 characters) */
export function newBookToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function isBookToken(token: string) {
  return /^[A-Za-z0-9_-]{24,100}$/.test(token);
}
