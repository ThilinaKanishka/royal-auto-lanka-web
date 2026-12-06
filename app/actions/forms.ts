"use server";

import { after } from "next/server";
import { hasLocale } from "next-intl";
import { routing, type AppLocale } from "@/i18n/routing";
import { createServiceClient } from "@/lib/supabase/service";
import { checkHuman } from "@/lib/forms/guard";
import { notifyAdminOfRequest, emailTestDriveStatus } from "@/lib/notify";
import { getAllVehicles } from "@/lib/data/vehicles";
import { getTestDriveSettings } from "@/lib/data/calculators";
import { availableSlots } from "@/lib/test-drive";
import { formatNumber, FUELS, vehicleName } from "@/lib/vehicles";
import { recordLead } from "@/lib/leads";
import {
  isValidEmail,
  isValidPhone,
  MAX_PHOTOS,
  VEHICLE_CONDITIONS,
  type FormErrorCode,
  type PublicFormState,
  type RequestType,
} from "@/lib/requests";

const REQUESTS_BUCKET = "requests";
const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const thisYear = () => new Date().getFullYear();

/** Small helper that reads and checks fields, collecting error codes. */
function reader(fd: FormData) {
  const errors: Record<string, FormErrorCode> = {};
  const raw = (k: string) => String(fd.get(k) ?? "").trim();
  const api = {
    errors,
    text(k: string, { required = false, max = 120 } = {}) {
      const v = raw(k);
      if (required && !v) errors[k] = "required";
      else if (v.length > max) errors[k] = "tooLong";
      return v;
    },
    /** Whole number; commas and spaces are ignored. null when empty. */
    int(k: string, { required = false, min = 0, max = Number.MAX_SAFE_INTEGER, code = "number" as FormErrorCode } = {}) {
      const v = raw(k).replace(/[,\s]/g, "");
      if (!v) {
        if (required) errors[k] = "required";
        return null;
      }
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) {
        errors[k] = code;
        return null;
      }
      return n;
    },
    phone() {
      const v = raw("phone");
      if (!v) errors.phone = "required";
      else if (!isValidPhone(v)) errors.phone = "phone";
      return v;
    },
    email({ required = false } = {}) {
      const v = raw("email").toLowerCase();
      if (!v) {
        if (required) errors.email = "required";
        return null;
      }
      if (!isValidEmail(v)) errors.email = "email";
      return v;
    },
    oneOf<T extends string>(k: string, list: readonly T[], { required = false } = {}): T | null {
      const v = raw(k);
      if (!v) {
        if (required) errors[k] = "required";
        return null;
      }
      if (!list.includes(v as T)) {
        errors[k] = "required";
        return null;
      }
      return v as T;
    },
    locale(): AppLocale {
      const v = raw("locale");
      return hasLocale(routing.locales, v) ? v : routing.defaultLocale;
    },
  };
  return api;
}

function photosFrom(fd: FormData, type: keyof typeof MAX_PHOTOS, required: boolean, errors: Record<string, FormErrorCode>) {
  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (required && files.length === 0) errors.photos = "photosRequired";
  else if (files.length > MAX_PHOTOS[type]) errors.photos = "photosTooMany";
  else if (files.some((f) => !PHOTO_TYPES[f.type] || f.size > MAX_PHOTO_BYTES)) errors.photos = "photoInvalid";
  return files;
}

/** Uploads to the private bucket; returns the storage paths. */
async function uploadPhotos(requestId: string, files: File[]) {
  if (files.length === 0) return [];
  const storage = createServiceClient().storage.from(REQUESTS_BUCKET);
  const paths: string[] = [];
  for (const [i, file] of files.entries()) {
    const path = `${requestId}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.${PHOTO_TYPES[file.type]}`;
    const { error } = await storage.upload(path, file, { contentType: file.type, upsert: false });
    if (error) {
      if (paths.length) await storage.remove(paths);
      throw new Error(`Photo upload failed: ${error.message}`);
    }
    paths.push(path);
  }
  return paths;
}

/** At most 3 requests of one kind from the same phone number in 15 minutes. */
async function tooMany(type: RequestType, phone: string) {
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await createServiceClient()
    .from("requests")
    .select("id", { count: "exact", head: true })
    .eq("type", type)
    .eq("phone", phone)
    .gte("created_at", since);
  return (count ?? 0) >= 3;
}

type Insert = {
  type: RequestType;
  name: string;
  phone: string;
  email?: string | null;
  locale: AppLocale;
  vehicle_id?: string | null;
  details: Record<string, string | number | null>;
  booking_date?: string;
  booking_time?: string;
  booking_status?: "pending";
};

/** Saves a request (with photos), notifies the admin and records the lead. */
async function saveRequest(row: Insert, files: File[], adminRows: [string, string][], page: string) {
  const id = crypto.randomUUID();
  let photos: string[] = [];
  try {
    photos = await uploadPhotos(id, files);
  } catch (err) {
    console.error(err);
    return { error: "server" as const };
  }
  const { data, error } = await createServiceClient()
    .from("requests")
    .insert({ id, ...row, photos })
    .select("token")
    .single();
  if (error) {
    if (photos.length) await createServiceClient().storage.from(REQUESTS_BUCKET).remove(photos);
    if (error.code === "23505") return { error: "slotTaken" as const };
    console.error("Could not save request", error);
    return { error: "server" as const };
  }
  after(async () => {
    await notifyAdminOfRequest({ id, type: row.type, name: row.name, phone: row.phone, email: row.email, rows: adminRows, photoCount: photos.length });
    // Lead tracking: which form, which vehicle, which page (no personal data)
    await recordLead({ kind: "form", source: row.type, vehicleId: row.vehicle_id ?? null, page });
  });
  return { token: data.token as string };
}

async function guard(fd: FormData): Promise<PublicFormState | null> {
  const human = await checkHuman(fd);
  // Bots get a normal-looking success so they don't retry
  if (human === "bot") return { ok: true };
  if (human === "captcha") return { error: "captcha" };
  return null;
}

// ---------------------------------------------------------------------------
// Find me a vehicle
// ---------------------------------------------------------------------------
export async function submitFindVehicle(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  const r = reader(fd);
  const brand = r.text("brand", { required: true, max: 60 });
  const model = r.text("model", { max: 80 });
  const yearFrom = r.int("yearFrom", { min: 1980, max: thisYear() + 1, code: "year" });
  const yearTo = r.int("yearTo", { min: 1980, max: thisYear() + 1, code: "year" });
  const budgetMin = r.int("budgetMin", { max: 1_000_000_000 });
  const budgetMax = r.int("budgetMax", { required: true, min: 100_000, max: 1_000_000_000 });
  const fuel = r.oneOf("fuel", FUELS);
  const colour = r.text("colour", { max: 60 });
  const notes = r.text("notes", { max: 1000 });
  const name = r.text("name", { required: true, max: 80 });
  const phone = r.phone();
  const locale = r.locale();
  if (yearFrom && yearTo && yearFrom > yearTo) r.errors.yearTo = "yearRange";
  if (budgetMin && budgetMax && budgetMin > budgetMax) r.errors.budgetMax = "budgetRange";
  if (Object.keys(r.errors).length) return { errors: r.errors };

  const blocked = await guard(fd);
  if (blocked) return blocked;
  if (await tooMany("find_vehicle", phone)) return { error: "tooMany" };

  const res = await saveRequest(
    { type: "find_vehicle", name, phone, locale, details: { brand, model, yearFrom, yearTo, budgetMin, budgetMax, fuel, colour, notes } },
    [],
    [
      ["Vehicle", `${brand} ${model}`.trim()],
      ["Year", [yearFrom, yearTo].filter(Boolean).join(" – ")],
      ["Budget (LKR)", [budgetMin, budgetMax].filter((n) => n !== null).map((n) => formatNumber(n!)).join(" – ")],
      ["Fuel", fuel ?? "Any"],
      ["Colour", colour],
      ["Notes", notes],
    ],
    "/find-a-vehicle",
  );
  return "error" in res ? { error: res.error } : { ok: true };
}

// ---------------------------------------------------------------------------
// Sell your vehicle
// ---------------------------------------------------------------------------
export async function submitSellVehicle(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  const r = reader(fd);
  const brand = r.text("brand", { required: true, max: 60 });
  const model = r.text("model", { required: true, max: 80 });
  const year = r.int("year", { required: true, min: 1970, max: thisYear() + 1, code: "year" });
  const mileage = r.int("mileage", { required: true, max: 2_000_000 });
  const registration = r.text("registration", { required: true, max: 20 }).toUpperCase();
  const condition = r.oneOf("condition", VEHICLE_CONDITIONS, { required: true });
  const expectedPrice = r.int("expectedPrice", { required: true, min: 10_000, max: 1_000_000_000 });
  const notes = r.text("notes", { max: 1000 });
  const name = r.text("name", { required: true, max: 80 });
  const phone = r.phone();
  const locale = r.locale();
  const files = photosFrom(fd, "sell_vehicle", false, r.errors);
  if (Object.keys(r.errors).length) return { errors: r.errors };

  const blocked = await guard(fd);
  if (blocked) return blocked;
  if (await tooMany("sell_vehicle", phone)) return { error: "tooMany" };

  const res = await saveRequest(
    { type: "sell_vehicle", name, phone, locale, details: { brand, model, year, mileage, registration, condition, expectedPrice, notes } },
    files,
    [
      ["Vehicle", `${year} ${brand} ${model}`],
      ["Mileage", `${formatNumber(mileage ?? 0)} km`],
      ["Registration", registration],
      ["Condition", condition ?? ""],
      ["Expected price", `LKR ${formatNumber(expectedPrice ?? 0)}`],
      ["Notes", notes],
    ],
    "/sell-your-vehicle",
  );
  return "error" in res ? { error: res.error } : { ok: true };
}

// ---------------------------------------------------------------------------
// Auction sheet translation
// ---------------------------------------------------------------------------
export async function submitAuctionTranslation(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  const r = reader(fd);
  const lotNumber = r.text("lotNumber", { max: 40 });
  const message = r.text("message", { max: 1000 });
  const name = r.text("name", { required: true, max: 80 });
  const phone = r.phone();
  const locale = r.locale();
  const files = photosFrom(fd, "auction_translation", true, r.errors);
  if (Object.keys(r.errors).length) return { errors: r.errors };

  const blocked = await guard(fd);
  if (blocked) return blocked;
  if (await tooMany("auction_translation", phone)) return { error: "tooMany" };

  const res = await saveRequest(
    { type: "auction_translation", name, phone, locale, details: { lotNumber, message } },
    files,
    [
      ["Lot / chassis number", lotNumber],
      ["Message", message],
      ["Reply in", { en: "English", si: "Sinhala", ta: "Tamil" }[locale]],
    ],
    "/tools/auction-sheet",
  );
  return "error" in res ? { error: res.error } : { ok: true };
}

// ---------------------------------------------------------------------------
// Test drives
// ---------------------------------------------------------------------------

/** Free slots on a date (the visitor's date picker calls this). */
export async function getFreeSlots(date: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const settings = await getTestDriveSettings();
  const { data } = await createServiceClient()
    .from("requests")
    .select("booking_time")
    .eq("type", "test_drive")
    .eq("booking_date", date)
    .in("booking_status", ["pending", "confirmed"]);
  const taken = (data ?? []).map((r) => String(r.booking_time).slice(0, 5));
  return availableSlots(date, settings, taken);
}

export async function bookTestDrive(_prev: PublicFormState, fd: FormData): Promise<PublicFormState> {
  const r = reader(fd);
  const vehicleId = r.text("vehicleId", { required: true, max: 40 });
  const date = r.text("date", { max: 10 });
  const time = r.text("time", { max: 5 });
  const notes = r.text("notes", { max: 500 });
  const name = r.text("name", { required: true, max: 80 });
  const phone = r.phone();
  const email = r.email();
  const locale = r.locale();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) r.errors.date = "date";
  if (!/^\d{2}:\d{2}$/.test(time)) r.errors.time = "slot";
  if (Object.keys(r.errors).length) return { errors: r.errors };

  const vehicle = (await getAllVehicles()).find((v) => v.id === vehicleId);
  if (!vehicle || vehicle.sold) return { error: "unavailable" };

  const blocked = await guard(fd);
  if (blocked) return blocked;
  if (await tooMany("test_drive", phone)) return { error: "tooMany" };
  if (!(await getFreeSlots(date)).includes(time)) return { error: "slotTaken" };

  const name_ = `${vehicle.manufactureYear} ${vehicleName(vehicle)}`;
  const res = await saveRequest(
    {
      type: "test_drive",
      name,
      phone,
      email,
      locale,
      vehicle_id: vehicle.id,
      details: { notes, vehicle: name_ },
      booking_date: date,
      booking_time: time,
      booking_status: "pending",
    },
    [],
    [
      ["Vehicle", name_],
      ["Date and time", `${date} ${time}`],
      ["Notes", notes],
    ],
    `/inventory/${vehicle.slug}`,
  );
  if ("error" in res) return { error: res.error };
  if (email) {
    after(() => emailTestDriveStatus({ email, locale, name, vehicle: name_, date, time, token: res.token, status: "pending" }));
  }
  return { ok: true, token: res.token };
}
