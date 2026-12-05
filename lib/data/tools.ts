import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized } from "@/lib/i18n-content";
import type { Fuel } from "@/lib/vehicles";
import type { CarModel, FeatureSection, GradeCell, GradeComparison, ShippingRow, ShippingStatus } from "@/lib/tools";

/** Cache tags. Admin saves call updateTag() with these. */
export const MODELS_TAG = "car-models";
export const SHIPPING_TAG = "shipping";
export const SETTINGS_TAG = "settings";

export const MODEL_COLUMNS =
  "id, brand_id, name, slug, image, published, sort_order, price_min, price_max, engine, fuel, fuel_economy_kmpl, length_mm, width_mm, height_mm, boot_litres, seats, safety, pros, cons, updated_at";

export type ModelRow = {
  id: string;
  brand_id: string;
  name: string;
  slug: string;
  image: string | null;
  published: boolean;
  sort_order: number;
  price_min: number | null;
  price_max: number | null;
  engine: unknown;
  fuel: Fuel | null;
  fuel_economy_kmpl: number | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  boot_litres: number | null;
  seats: number | null;
  safety: unknown;
  pros: unknown;
  cons: unknown;
  updated_at: string;
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export function rowToModel(r: ModelRow, brand: string, gradeCount = 0): CarModel {
  return {
    id: r.id,
    brandId: r.brand_id,
    brand,
    name: r.name,
    slug: r.slug,
    image: r.image,
    priceMin: num(r.price_min),
    priceMax: num(r.price_max),
    engine: toLocalized(r.engine),
    fuel: r.fuel,
    fuelEconomyKmpl: num(r.fuel_economy_kmpl),
    lengthMm: r.length_mm,
    widthMm: r.width_mm,
    heightMm: r.height_mm,
    bootLitres: r.boot_litres,
    seats: r.seats,
    safety: toLocalized(r.safety),
    pros: toLocalized(r.pros),
    cons: toLocalized(r.cons),
    gradeCount,
  };
}

/** Published models with their brand, in brand then model order. */
export const getCarModels = unstable_cache(
  async (): Promise<CarModel[]> => {
    const db = createPublicClient();
    const [{ data: brands, error: e1 }, { data: models, error: e2 }, { data: grades, error: e3 }] = await Promise.all([
      db.from("car_brands").select("id, name, sort_order").order("sort_order").order("name"),
      db.from("car_models").select(MODEL_COLUMNS).eq("published", true).order("sort_order").order("name"),
      db.from("model_grades").select("model_id"),
    ]);
    const error = e1 ?? e2 ?? e3;
    if (error || !brands || !models || !grades) throw new Error(`Could not load models: ${error?.message}`);
    const brandOrder = new Map(brands.map((b, i) => [b.id, i]));
    const brandName = new Map(brands.map((b) => [b.id, b.name]));
    return (models as ModelRow[])
      .sort((a, b) => (brandOrder.get(a.brand_id) ?? 0) - (brandOrder.get(b.brand_id) ?? 0))
      .map((m) => rowToModel(m, brandName.get(m.brand_id) ?? "", grades.filter((g) => g.model_id === m.id).length));
  },
  ["tools:models"],
  { tags: [MODELS_TAG], revalidate: 3600 },
);

/** Grades, features and the grid for one model. */
export const getGradeComparison = unstable_cache(
  async (slug: string): Promise<GradeComparison | null> => {
    const model = (await getCarModels()).find((m) => m.slug === slug);
    if (!model) return null;
    const db = createPublicClient();
    const [{ data: grades, error: e1 }, { data: features, error: e2 }] = await Promise.all([
      db.from("model_grades").select("id, name, image, sort_order").eq("model_id", model.id).order("sort_order").order("created_at"),
      db.from("model_features").select("id, section, label, sort_order").eq("model_id", model.id).order("sort_order"),
    ]);
    if (e1 || e2 || !grades || !features) throw new Error(`Could not load grades: ${(e1 ?? e2)?.message}`);
    const featureIds = features.map((f) => f.id);
    const { data: cells, error: e3 } = featureIds.length
      ? await db.from("grade_feature_values").select("grade_id, feature_id, kind, text").in("feature_id", featureIds)
      : { data: [], error: null };
    if (e3) throw new Error(`Could not load grade values: ${e3.message}`);

    const values: Record<string, GradeCell> = {};
    for (const c of cells ?? []) values[`${c.feature_id}:${c.grade_id}`] = { kind: c.kind, text: toLocalized(c.text) };
    return {
      model,
      grades: grades.map((g) => ({ id: g.id, name: g.name, image: g.image })),
      features: features.map((f) => ({ id: f.id, section: f.section as FeatureSection, label: toLocalized(f.label) })),
      values,
    };
  },
  ["tools:grades"],
  { tags: [MODELS_TAG], revalidate: 3600 },
);

/** Vessels from 45 days ago onwards, soonest first. */
export const getShippingSchedule = unstable_cache(
  async (): Promise<{ rows: ShippingRow[]; updatedAt: string | null }> => {
    const db = createPublicClient();
    const since = new Date(Date.now() - 45 * 86_400_000).toISOString().slice(0, 10);
    const [{ data, error }, { data: setting }] = await Promise.all([
      db.from("shipping_schedules").select("id, vessel_name, departure_port, departure_date, eta_colombo, status, notes").gte("departure_date", since).order("departure_date").order("vessel_name"),
      db.from("settings").select("updated_at").eq("key", "shipping_schedule").maybeSingle(),
    ]);
    if (error || !data) throw new Error(`Could not load the shipping schedule: ${error?.message}`);
    return {
      rows: data.map((r) => ({
        id: r.id,
        vessel: r.vessel_name,
        port: r.departure_port,
        departure: r.departure_date,
        eta: r.eta_colombo,
        status: r.status as ShippingStatus,
        notes: toLocalized(r.notes),
      })),
      updatedAt: setting?.updated_at ?? null,
    };
  },
  ["tools:shipping"],
  { tags: [SHIPPING_TAG], revalidate: 3600 },
);

/** A public setting (JSON) by key, with its last change time. */
export const getSetting = unstable_cache(
  async (key: string): Promise<{ value: Record<string, unknown>; updatedAt: string } | null> => {
    const { data, error } = await createPublicClient().from("settings").select("value, updated_at").eq("key", key).maybeSingle();
    if (error) throw new Error(`Could not load settings: ${error.message}`);
    return data ? { value: (data.value ?? {}) as Record<string, unknown>, updatedAt: data.updated_at } : null;
  },
  ["settings"],
  { tags: [SETTINGS_TAG], revalidate: 3600 },
);
