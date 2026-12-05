import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { MODEL_COLUMNS, type ModelRow } from "@/lib/data/tools";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import type { FeatureSection, ShippingStatus } from "@/lib/tools";

export type AdminBrand = { id: string; name: string; models: (ModelRow & { grades: number; features: number })[] };

export async function listBrandsWithModels(): Promise<AdminBrand[]> {
  const db = await createSessionClient();
  const [{ data: brands, error }, { data: models }, { data: grades }, { data: features }] = await Promise.all([
    db.from("car_brands").select("id, name").order("sort_order").order("name"),
    db.from("car_models").select(MODEL_COLUMNS).order("sort_order").order("name"),
    db.from("model_grades").select("model_id"),
    db.from("model_features").select("model_id"),
  ]);
  if (error) throw new Error(error.message);
  return (brands ?? []).map((b) => ({
    ...b,
    models: ((models ?? []) as ModelRow[])
      .filter((m) => m.brand_id === b.id)
      .map((m) => ({
        ...m,
        grades: (grades ?? []).filter((g) => g.model_id === m.id).length,
        features: (features ?? []).filter((f) => f.model_id === m.id).length,
      })),
  }));
}

export type AdminGridData = {
  grades: { id: string; name: string; image: string | null }[];
  features: { id: string; section: FeatureSection; label: Localized }[];
  values: { featureId: string; gradeId: string; kind: "yes" | "no" | "text"; text: Localized }[];
};

export async function getModelForAdmin(id: string): Promise<{ model: ModelRow; grid: AdminGridData } | null> {
  const db = await createSessionClient();
  const { data: model } = await db.from("car_models").select(MODEL_COLUMNS).eq("id", id).maybeSingle();
  if (!model) return null;
  const [{ data: grades }, { data: features }] = await Promise.all([
    db.from("model_grades").select("id, name, image").eq("model_id", id).order("sort_order").order("created_at"),
    db.from("model_features").select("id, section, label").eq("model_id", id).order("sort_order"),
  ]);
  const gradeIds = (grades ?? []).map((g) => g.id);
  const { data: values } = gradeIds.length
    ? await db.from("grade_feature_values").select("feature_id, grade_id, kind, text").in("grade_id", gradeIds)
    : { data: [] };
  return {
    model: model as ModelRow,
    grid: {
      grades: grades ?? [],
      features: (features ?? []).map((f) => ({ id: f.id, section: f.section as FeatureSection, label: toLocalized(f.label) })),
      values: (values ?? []).map((v) => ({ featureId: v.feature_id, gradeId: v.grade_id, kind: v.kind, text: toLocalized(v.text) })),
    },
  };
}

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
