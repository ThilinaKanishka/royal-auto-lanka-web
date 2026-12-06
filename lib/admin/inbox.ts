import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/format";
import { formatNumber } from "@/lib/vehicles";
import { REQUEST_STATUSES, REQUEST_TYPES, type BookingStatus, type RequestStatus, type RequestType } from "@/lib/requests";

export const TYPE_LABEL: Record<RequestType, string> = {
  find_vehicle: "Find a vehicle",
  sell_vehicle: "Sell a vehicle",
  auction_translation: "Auction sheet",
  test_drive: "Test drive",
};
export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In progress",
  done: "Done",
  rejected: "Rejected",
};

type Details = Record<string, string | number | null | undefined>;

type Row = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  name: string;
  phone: string;
  email: string | null;
  locale: string;
  details: Details;
  photos: string[];
  admin_notes: string;
  booking_date: string | null;
  booking_time: string | null;
  booking_status: BookingStatus | null;
  token: string;
  created_at: string;
  vehicles: { slug: string; brand: string; model: string; manufacture_year: number } | null;
};

const lkr = (n: unknown) => (n === null || n === undefined || n === "" ? "" : `LKR ${formatNumber(Number(n))}`);

/** One line describing the request, for the list. */
function summary(r: Row): string {
  const d = r.details ?? {};
  switch (r.type) {
    case "find_vehicle":
      return [
        `${d.brand ?? ""} ${d.model ?? ""}`.trim(),
        [d.yearFrom, d.yearTo].filter(Boolean).join("–"),
        d.budgetMax ? `up to ${lkr(d.budgetMax)}` : "",
      ].filter(Boolean).join(" · ");
    case "sell_vehicle":
      return [`${d.year ?? ""} ${d.brand ?? ""} ${d.model ?? ""}`.trim(), d.registration, lkr(d.expectedPrice)].filter(Boolean).join(" · ");
    case "auction_translation":
      return [d.lotNumber ? `Lot ${d.lotNumber}` : "", `${r.photos.length} photo${r.photos.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
    case "test_drive":
      return [String(d.vehicle ?? ""), r.booking_date ? `${formatDate(r.booking_date, "en", "medium")} ${formatTime(String(r.booking_time).slice(0, 5), "en")}` : ""].filter(Boolean).join(" · ");
  }
}

/** Labelled answers for the detail page. */
function detailRows(r: Row): [string, string][] {
  const d = r.details ?? {};
  const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  switch (r.type) {
    case "find_vehicle":
      return [
        ["Brand", s(d.brand)],
        ["Model", s(d.model)],
        ["Years", [d.yearFrom, d.yearTo].filter(Boolean).join(" – ")],
        ["Budget", [lkr(d.budgetMin), lkr(d.budgetMax)].filter(Boolean).join(" – ")],
        ["Fuel", s(d.fuel) || "Any"],
        ["Colour", s(d.colour)],
        ["Notes", s(d.notes)],
      ];
    case "sell_vehicle":
      return [
        ["Vehicle", `${s(d.year)} ${s(d.brand)} ${s(d.model)}`],
        ["Mileage", d.mileage ? `${formatNumber(Number(d.mileage))} km` : ""],
        ["Registration", s(d.registration)],
        ["Condition", s(d.condition)],
        ["Expected price", lkr(d.expectedPrice)],
        ["Notes", s(d.notes)],
      ];
    case "auction_translation":
      return [
        ["Lot / chassis number", s(d.lotNumber)],
        ["Message", s(d.message)],
      ];
    case "test_drive":
      return [
        ["Vehicle", s(d.vehicle)],
        ["Date", r.booking_date ? formatDate(r.booking_date, "en", "full") : ""],
        ["Time", r.booking_time ? formatTime(String(r.booking_time).slice(0, 5), "en") : ""],
        ["Booking", s(r.booking_status)],
        ["Notes", s(d.notes)],
      ];
  }
}

const SELECT =
  "id, type, status, name, phone, email, locale, details, photos, admin_notes, booking_date, booking_time, booking_status, token, created_at, vehicles(slug, brand, model, manufacture_year)";

export type InboxItem = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  name: string;
  phone: string;
  summary: string;
  createdAt: string;
  hasNotes: boolean;
  bookingStatus: BookingStatus | null;
};

export async function listInbox(filter: { type?: string; status?: string; q?: string }) {
  const supabase = await createSessionClient();
  let query = supabase.from("requests").select(SELECT, { count: "exact" }).order("created_at", { ascending: false }).limit(200);
  if (REQUEST_TYPES.includes(filter.type as RequestType)) query = query.eq("type", filter.type!);
  if (filter.status === "open") query = query.in("status", ["new", "contacted", "in_progress"]);
  else if (REQUEST_STATUSES.includes(filter.status as RequestStatus)) query = query.eq("status", filter.status!);
  const q = filter.q?.trim().replace(/[%,()]/g, "");
  if (q) query = query.or(`name.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);

  const { data: counts } = await supabase.from("requests").select("type, status");
  const byStatus: Record<string, number> = {};
  const newByType: Record<string, number> = {};
  for (const c of counts ?? []) {
    byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
    if (c.status === "new") newByType[c.type] = (newByType[c.type] ?? 0) + 1;
  }

  const items: InboxItem[] = (data as unknown as Row[]).map((r) => ({
    id: r.id,
    type: r.type,
    status: r.status,
    name: r.name,
    phone: r.phone,
    summary: summary(r),
    createdAt: r.created_at,
    hasNotes: Boolean(r.admin_notes.trim()),
    bookingStatus: r.booking_status,
  }));
  return { items, total: count ?? items.length, byStatus, newByType };
}

export type InboxDetail = {
  id: string;
  type: RequestType;
  status: RequestStatus;
  name: string;
  phone: string;
  email: string | null;
  locale: string;
  rows: [string, string][];
  notes: string;
  photos: { path: string; url: string }[];
  createdAt: string;
  bookingStatus: BookingStatus | null;
  token: string;
  vehicle: { slug: string; title: string } | null;
};

export async function getInboxItem(id: string): Promise<InboxDetail | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("requests").select(SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;
  let photos: InboxDetail["photos"] = [];
  if (r.photos.length) {
    // Private bucket: links that work for one hour
    const { data: signed } = await supabase.storage.from("requests").createSignedUrls(r.photos, 3600);
    photos = (signed ?? []).flatMap((s) => (s.signedUrl ? [{ path: s.path ?? "", url: s.signedUrl }] : []));
  }
  return {
    id: r.id,
    type: r.type,
    status: r.status,
    name: r.name,
    phone: r.phone,
    email: r.email,
    locale: r.locale,
    rows: detailRows(r).filter(([, v]) => v && v.trim()),
    notes: r.admin_notes,
    photos,
    createdAt: r.created_at,
    bookingStatus: r.booking_status,
    token: r.token,
    vehicle: r.vehicles ? { slug: r.vehicles.slug, title: `${r.vehicles.manufacture_year} ${r.vehicles.brand} ${r.vehicles.model}` } : null,
  };
}

/** Badge numbers for the admin menu. */
export async function getInboxBadges() {
  const supabase = await createSessionClient();
  const { count } = await supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "new");
  const { count: pending } = await supabase
    .from("requests")
    .select("id", { count: "exact", head: true })
    .eq("type", "test_drive")
    .eq("booking_status", "pending");
  return { "/admin/inbox": count ?? 0, "/admin/test-drives": pending ?? 0 };
}
