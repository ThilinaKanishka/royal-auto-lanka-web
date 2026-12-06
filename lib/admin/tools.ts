import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import type { ShippingStatus } from "@/lib/tools";

export type AdminShippingRow = {
  id: string;
  vessel_name: string;
  departure_port: string;
  departure_date: string;
  eta_colombo: string | null;
  status: ShippingStatus;
  notes: Localized;
};

export async function listShippingForAdmin(): Promise<{ rows: AdminShippingRow[]; updatedAt: string | null }> {
  const db = await createSessionClient();
  const [{ data, error }, { data: setting }] = await Promise.all([
    db.from("shipping_schedules").select("id, vessel_name, departure_port, departure_date, eta_colombo, status, notes").order("departure_date", { ascending: false }),
    db.from("settings").select("updated_at").eq("key", "shipping_schedule").maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  return { rows: (data ?? []).map((r) => ({ ...r, notes: toLocalized(r.notes) })), updatedAt: setting?.updated_at ?? null };
}

export type AdminRange = {
  id: string;
  chassis_code: string;
  serial_from: number;
  serial_to: number;
  year: number;
  month: number | null;
  model_name: string;
  grade: string | null;
};

/** Up to 200 ranges, filtered by chassis code or model. */
export async function listRangesForAdmin(q: string): Promise<{ rows: AdminRange[]; total: number }> {
  const db = await createSessionClient();
  let query = db
    .from("production_ranges")
    .select("id, chassis_code, serial_from, serial_to, year, month, model_name, grade", { count: "exact" })
    .order("chassis_code")
    .order("serial_from")
    .limit(200);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term) query = query.or(`chassis_code.ilike.%${term}%,model_name.ilike.%${term}%`);
  const { data, error, count } = await query;
  if (error) throw new Error(error.message);
  return { rows: data ?? [], total: count ?? 0 };
}
