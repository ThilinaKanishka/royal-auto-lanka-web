import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { INSPECTION_COLUMNS, VEHICLE_COLUMNS, type VehicleRow } from "@/lib/data/vehicles";
import { emptyInspection, rowToInspection, type Inspection } from "@/lib/inspection";
import { BATTERY_COLUMNS, rowToBattery, type BatteryCheck, type BatteryRow } from "@/lib/battery";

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

/** The vehicle's inspection (complete or not), or an empty one to start from. */
export async function getInspectionForAdmin(vehicleId: string): Promise<Inspection> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("vehicle_inspections").select(INSPECTION_COLUMNS).eq("vehicle_id", vehicleId).maybeSingle();
  return data ? rowToInspection(data) : emptyInspection(vehicleId);
}

/** Whole days since the vehicle arrived (or until it was sold). */
export function daysInStock(v: Pick<VehicleRow, "added_date" | "sold" | "sold_at">) {
  const start = new Date(v.added_date + "T00:00:00").getTime();
  const end = v.sold && v.sold_at ? new Date(v.sold_at).getTime() : Date.now();
  return Math.max(0, Math.floor((end - start) / 86_400_000));
}

/** The vehicle's battery health check, or null when there is none yet. */
export async function getBatteryCheckForAdmin(vehicleId: string): Promise<BatteryCheck | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.from("vehicle_battery_checks").select(BATTERY_COLUMNS).eq("vehicle_id", vehicleId).maybeSingle();
  return data ? rowToBattery(data as BatteryRow) : null;
}
