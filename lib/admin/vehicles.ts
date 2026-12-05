import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { VEHICLE_COLUMNS, type VehicleRow } from "@/lib/data/vehicles";

/** Every vehicle, including hidden ones (admins only, enforced by RLS). */
export async function listVehiclesForAdmin(): Promise<VehicleRow[]> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select(VEHICLE_COLUMNS)
    .order("added_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data as VehicleRow[];
}

export async function getVehicleForAdmin(id: string): Promise<VehicleRow | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("vehicles").select(VEHICLE_COLUMNS).eq("id", id).maybeSingle();
  return (data as VehicleRow | null) ?? null;
}

/** Whole days since the vehicle arrived (or until it was sold). */
export function daysInStock(v: Pick<VehicleRow, "added_date" | "sold" | "sold_at">) {
  const start = new Date(v.added_date + "T00:00:00").getTime();
  const end = v.sold && v.sold_at ? new Date(v.sold_at).getTime() : Date.now();
  return Math.max(0, Math.floor((end - start) / 86_400_000));
}
