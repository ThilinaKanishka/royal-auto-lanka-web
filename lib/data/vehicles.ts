import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized } from "@/lib/i18n-content";
import type { Fuel, Transmission, Vehicle } from "@/lib/vehicles";
import { rowToInspection, type Inspection } from "@/lib/inspection";
import { BATTERY_COLUMNS, rowToBattery, type BatteryCheck, type BatteryRow } from "@/lib/battery";

/** Cache tag for every public vehicle query. Admin saves call updateTag(VEHICLES_TAG). */
export const VEHICLES_TAG = "vehicles";

export type VehicleRow = {
  id: string;
  slug: string;
  brand: string;
  model: string;
  manufacture_year: number;
  registration_year: number | null;
  mileage_km: number;
  engine_cc: number | null;
  fuel_economy_kmpl: number | string | null;
  fuel: Fuel;
  transmission: Transmission;
  colour: unknown;
  owners: number;
  price: number;
  negotiable: boolean;
  sold: boolean;
  sold_at: string | null;
  featured: boolean;
  certified: boolean;
  published: boolean;
  added_date: string;
  images: string[];
  condition_notes: unknown;
  description: unknown;
  created_at: string;
  updated_at: string;
};

export const VEHICLE_COLUMNS =
  "id, slug, brand, model, manufacture_year, registration_year, mileage_km, engine_cc, fuel_economy_kmpl, fuel, transmission, colour, owners, price, negotiable, sold, sold_at, featured, certified, published, added_date, images, condition_notes, description, created_at, updated_at";

export function rowToVehicle(r: VehicleRow): Vehicle {
  return {
    id: r.id,
    slug: r.slug,
    brand: r.brand,
    model: r.model,
    manufactureYear: r.manufacture_year,
    registrationYear: r.registration_year,
    mileageKm: r.mileage_km,
    engineCc: r.engine_cc,
    fuelEconomyKmpl: r.fuel_economy_kmpl === null ? null : Number(r.fuel_economy_kmpl),
    fuel: r.fuel,
    transmission: r.transmission,
    colour: toLocalized(r.colour),
    owners: r.owners,
    price: Number(r.price),
    negotiable: r.negotiable,
    sold: r.sold,
    featured: r.featured,
    certified: r.certified ?? false,
    addedDate: r.added_date,
    images: r.images ?? [],
    conditionNotes: toLocalized(r.condition_notes),
    description: toLocalized(r.description),
    updatedAt: r.updated_at,
  };
}

/**
 * All published vehicles, newest arrivals first. Cached and shared between
 * visitors; refreshed immediately when the admin saves (on-demand revalidation).
 */
export const getAllVehicles = unstable_cache(
  async (): Promise<Vehicle[]> => {
    const { data, error } = await createPublicClient()
      .from("vehicles")
      .select(VEHICLE_COLUMNS)
      .eq("published", true)
      .order("added_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Could not load vehicles: ${error.message}`);
    return (data as VehicleRow[]).map(rowToVehicle);
  },
  ["vehicles:all"],
  { tags: [VEHICLES_TAG], revalidate: 3600 },
);

export async function getVehicle(slug: string): Promise<Vehicle | undefined> {
  return (await getAllVehicles()).find((v) => v.slug === slug);
}

/** Featured first, then newest arrivals; available vehicles before sold ones. */
export async function getLatestVehicles(limit = 6): Promise<Vehicle[]> {
  return [...(await getAllVehicles())]
    .sort((a, b) => Number(a.sold) - Number(b.sold) || Number(b.featured) - Number(a.featured))
    .slice(0, limit);
}

export async function getRelatedVehicles(current: Vehicle, limit = 3): Promise<Vehicle[]> {
  return (await getAllVehicles())
    .filter((v) => v.slug !== current.slug && !v.sold)
    .sort((a, b) => Math.abs(a.price - current.price) - Math.abs(b.price - current.price))
    .slice(0, limit);
}

/** Cache tag for public inspection reports. The admin's inspection save calls updateTag(INSPECTIONS_TAG). */
export const INSPECTIONS_TAG = "inspections";

export const INSPECTION_COLUMNS = "vehicle_id, inspector_name, inspected_on, items, paint, tyres, documents, complete, updated_at";

/** The complete inspection report of a published vehicle (RLS hides the rest). */
export const getInspection = unstable_cache(
  async (vehicleId: string): Promise<Inspection | null> => {
    const { data, error } = await createPublicClient()
      .from("vehicle_inspections")
      .select(INSPECTION_COLUMNS)
      .eq("vehicle_id", vehicleId)
      .eq("complete", true)
      .maybeSingle();
    if (error) throw new Error(`Could not load the inspection: ${error.message}`);
    return data ? rowToInspection(data) : null;
  },
  ["inspections:one"],
  { tags: [INSPECTIONS_TAG, VEHICLES_TAG], revalidate: 3600 },
);

/** Cache tag for battery health checks. The admin's battery save calls updateTag(BATTERY_TAG). */
export const BATTERY_TAG = "battery-checks";

/** The battery health check of a published hybrid or electric vehicle, if there is one. */
export const getBatteryCheck = unstable_cache(
  async (vehicleId: string): Promise<BatteryCheck | null> => {
    const { data, error } = await createPublicClient()
      .from("vehicle_battery_checks")
      .select(BATTERY_COLUMNS)
      .eq("vehicle_id", vehicleId)
      .maybeSingle();
    if (error) throw new Error(`Could not load the battery check: ${error.message}`);
    return data ? rowToBattery(data as BatteryRow) : null;
  },
  ["battery:one"],
  { tags: [BATTERY_TAG, VEHICLES_TAG], revalidate: 3600 },
);
