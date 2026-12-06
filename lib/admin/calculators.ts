import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { COMPONENT_SELECT, parseTaxSettings, rowToComponent, type ComponentRow } from "@/lib/data/calculators";
import { parseFuelPrices, type AuctionCode, type AuctionCodeKind } from "@/lib/calculators";
import { toLocalized } from "@/lib/i18n-content";
import { parseTestDriveSettings } from "@/lib/test-drive";
import { todayInColombo } from "@/lib/format";
import type { BookingStatus, RequestStatus } from "@/lib/requests";

async function settingsFor(keys: string[]) {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("settings").select("key, value, updated_at").in("key", keys);
  return new Map((data ?? []).map((r) => [r.key as string, { value: r.value as unknown, updatedAt: r.updated_at as string }]));
}

export async function getTaxAdminData() {
  const supabase = await createSessionClient();
  const [{ data, error }, settings] = await Promise.all([
    supabase.from("tax_components").select(COMPONENT_SELECT).order("sort_order"),
    settingsFor(["tax_calculator", "tax_rates"]),
  ]);
  if (error) throw new Error(error.message);
  return {
    components: (data as unknown as ComponentRow[]).map(rowToComponent),
    settings: parseTaxSettings(settings.get("tax_calculator")?.value),
    settingsUpdatedAt: settings.get("tax_calculator")?.updatedAt ?? null,
    ratesUpdatedAt: settings.get("tax_rates")?.updatedAt ?? null,
  };
}

export async function getFuelPricesForAdmin() {
  const s = (await settingsFor(["fuel_prices"])).get("fuel_prices");
  return { prices: parseFuelPrices(s?.value), updatedAt: s?.updatedAt ?? null };
}

export async function listAuctionCodesForAdmin(): Promise<AuctionCode[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("auction_codes").select("id, kind, code, meaning").order("kind").order("sort_order");
  if (error) throw new Error(error.message);
  return (data as { id: string; kind: AuctionCodeKind; code: string; meaning: unknown }[]).map((r) => ({ ...r, meaning: toLocalized(r.meaning) }));
}

export type AdminBooking = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  date: string;
  time: string;
  bookingStatus: BookingStatus;
  status: RequestStatus;
  vehicle: string;
  vehicleSlug: string | null;
  notes: string;
  token: string;
  createdAt: string;
};

/** Test drives from yesterday onwards (upcoming first), plus settings. */
export async function getTestDrivesForAdmin() {
  const supabase = await createSessionClient();
  const today = todayInColombo();
  const [{ data, error }, settings] = await Promise.all([
    supabase
      .from("requests")
      .select("id, name, phone, email, booking_date, booking_time, booking_status, status, details, token, created_at, vehicles(slug)")
      .eq("type", "test_drive")
      .gte("booking_date", today)
      .order("booking_date")
      .order("booking_time")
      .limit(300),
    settingsFor(["test_drive"]),
  ]);
  if (error) throw new Error(error.message);
  const bookings: AdminBooking[] = (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    date: r.booking_date,
    time: String(r.booking_time).slice(0, 5),
    bookingStatus: r.booking_status as BookingStatus,
    status: r.status as RequestStatus,
    vehicle: String((r.details as { vehicle?: string })?.vehicle ?? ""),
    vehicleSlug: (r.vehicles as unknown as { slug: string } | null)?.slug ?? null,
    notes: String((r.details as { notes?: string })?.notes ?? ""),
    token: r.token,
    createdAt: r.created_at,
  }));
  return { bookings, settings: parseTestDriveSettings(settings.get("test_drive")?.value), today };
}
