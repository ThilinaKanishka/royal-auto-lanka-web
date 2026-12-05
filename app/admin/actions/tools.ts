"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { MODELS_TAG, SHIPPING_TAG } from "@/lib/data/tools";
import { isUuid, localizedText, readLocalized, zodErrors, type FormState } from "@/lib/admin/forms";
import { FEATURE_SECTIONS, SHIPPING_STATUSES } from "@/lib/tools";
import { FUELS, slugify } from "@/lib/vehicles";

const fail = (message: string): FormState => ({ ok: false, message });

// ---------------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------------

export async function saveBrand(id: string | null, name: string): Promise<FormState> {
  await requireAdmin();
  const clean = String(name ?? "").trim().slice(0, 60);
  if (!clean) return fail("Enter the brand name");
  const db = await createSessionClient();
  let error;
  if (id) ({ error } = await db.from("car_brands").update({ name: clean }).eq("id", id));
  else {
    const { count } = await db.from("car_brands").select("id", { count: "exact", head: true });
    ({ error } = await db.from("car_brands").insert({ name: clean, sort_order: (count ?? 0) + 1 }));
  }
  if (error) return fail(error.code === "23505" ? "This brand already exists." : error.message);
  updateTag(MODELS_TAG);
  return { ok: true };
}

export async function deleteBrand(id: string): Promise<FormState> {
  await requireAdmin();
  const db = await createSessionClient();
  const { error } = await db.from("car_brands").delete().eq("id", id);
  if (error) return fail(error.message);
  updateTag(MODELS_TAG);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Models and specs
// ---------------------------------------------------------------------------

const optNum = (max: number, int = true) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(/[,\s]/g, ""))),
    (int ? z.number("Enter a number").int("Enter a whole number") : z.number("Enter a number")).min(0, "Must be 0 or more").max(max, "Too large").nullable(),
  );

const modelSchema = z
  .object({
    brand_id: z.uuid("Choose a brand"),
    name: z.string().trim().min(1, "Enter the model name").max(80),
    slug: z.string().trim().max(80),
    image: z.union([z.url(), z.literal("")]),
    published: z.boolean(),
    price_min: optNum(10_000_000_000),
    price_max: optNum(10_000_000_000),
    engine: localizedText(false, "Engine", 200),
    fuel: z.union([z.enum(FUELS as [string, ...string[]]), z.literal("")]),
    fuel_economy_kmpl: optNum(200, false),
    length_mm: optNum(20_000),
    width_mm: optNum(5_000),
    height_mm: optNum(5_000),
    boot_litres: optNum(10_000),
    seats: optNum(60),
    safety: localizedText(false, "Safety", 3000),
    pros: localizedText(false, "Pros", 3000),
    cons: localizedText(false, "Cons", 3000),
  })
  .superRefine((v, ctx) => {
    if (v.price_min !== null && v.price_max !== null && v.price_max < v.price_min) {
      ctx.addIssue({ code: "custom", path: ["price_max"], message: "Must be at least the lowest price" });
    }
  });

export async function saveModel(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "");
  const parsed = modelSchema.safeParse({
    brand_id: s("brand_id"),
    name: s("name"),
    slug: s("slug"),
    image: s("image"),
    published: fd.get("published") === "on",
    price_min: s("price_min"),
    price_max: s("price_max"),
    engine: readLocalized(fd, "engine"),
    fuel: s("fuel"),
    fuel_economy_kmpl: s("fuel_economy_kmpl"),
    length_mm: s("length_mm"),
    width_mm: s("width_mm"),
    height_mm: s("height_mm"),
    boot_litres: s("boot_litres"),
    seats: s("seats"),
    safety: readLocalized(fd, "safety"),
    pros: readLocalized(fd, "pros"),
    cons: readLocalized(fd, "cons"),
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const v = parsed.data;
  const slug = slugify(v.slug || v.name);
  if (!slug) return { ok: false, errors: { slug: "Enter a URL name" } };
  const row = { ...v, slug, image: v.image || null, fuel: v.fuel || null };

  const db = await createSessionClient();
  let newId = id;
  if (id) {
    const { error } = await db.from("car_models").update(row).eq("id", id);
    if (error) return modelDbError(error);
  } else {
    const { data, error } = await db.from("car_models").insert(row).select("id").single();
    if (error) return modelDbError(error);
    newId = data.id;
  }
  updateTag(MODELS_TAG);
  redirect(`/admin/tools/models/${newId}?saved=1`);
}

function modelDbError(error: { code?: string; message: string }): FormState {
  if (error.code === "23505") return { ok: false, message: "Another model already uses this URL name.", errors: { slug: "Already used — change it (e.g. add the brand)" } };
  return fail(`Could not save: ${error.message}`);
}

export async function deleteModel(id: string): Promise<FormState> {
  await requireAdmin();
  const db = await createSessionClient();
  const { error } = await db.from("car_models").delete().eq("id", id);
  if (error) return fail(error.message);
  updateTag(MODELS_TAG);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Grades (names, photos, order)
// ---------------------------------------------------------------------------

const gradesSchema = z.array(z.object({ id: z.uuid(), name: z.string().trim().min(1, "Every grade needs a name").max(60), image: z.union([z.url(), z.literal(""), z.null()]) })).max(20);

export async function saveGrades(modelId: string, grades: unknown): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(modelId)) return fail("Invalid model");
  const parsed = gradesSchema.safeParse(grades);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the grades");
  const db = await createSessionClient();
  const { data: existing } = await db.from("model_grades").select("id").eq("model_id", modelId);
  const keep = new Set(parsed.data.map((g) => g.id));
  const removed = (existing ?? []).map((g) => g.id).filter((gid) => !keep.has(gid));
  if (removed.length) {
    const { error } = await db.from("model_grades").delete().in("id", removed);
    if (error) return fail(error.message);
  }
  if (parsed.data.length) {
    const { error } = await db
      .from("model_grades")
      .upsert(parsed.data.map((g, i) => ({ id: g.id, model_id: modelId, name: g.name, image: g.image || null, sort_order: i + 1 })));
    if (error) return fail(error.message);
  }
  updateTag(MODELS_TAG);
  return { ok: true, message: "Grades saved." };
}

// ---------------------------------------------------------------------------
// Feature grid
// ---------------------------------------------------------------------------

const loc = z.object({ en: z.string().trim().max(200), si: z.string().trim().max(200).default(""), ta: z.string().trim().max(200).default("") });
const gridSchema = z.object({
  features: z.array(z.object({ id: z.uuid(), section: z.enum(FEATURE_SECTIONS), label: loc })).max(300),
  values: z.array(z.object({ featureId: z.uuid(), gradeId: z.uuid(), kind: z.enum(["yes", "no", "text"]), text: loc })).max(6000),
});

export async function saveGradeGrid(modelId: string, payload: unknown): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(modelId)) return fail("Invalid model");
  const parsed = gridSchema.safeParse(payload);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the grid");
  const { features, values } = parsed.data;
  const unnamed = features.find((f) => !f.label.en);
  if (unnamed) return fail("Every feature needs an English name (switch the grid to EN to see which one is empty).");

  const db = await createSessionClient();
  const { data: grades } = await db.from("model_grades").select("id").eq("model_id", modelId);
  const gradeIds = new Set((grades ?? []).map((g) => g.id));
  const featureIds = new Set(features.map((f) => f.id));

  const { data: existing } = await db.from("model_features").select("id").eq("model_id", modelId);
  const removed = (existing ?? []).map((f) => f.id).filter((fid) => !featureIds.has(fid));
  if (removed.length) {
    const { error } = await db.from("model_features").delete().in("id", removed);
    if (error) return fail(error.message);
  }
  if (features.length) {
    const order: Record<string, number> = {};
    const { error } = await db.from("model_features").upsert(
      features.map((f) => ({ id: f.id, model_id: modelId, section: f.section, label: f.label, sort_order: (order[f.section] = (order[f.section] ?? 0) + 1) })),
    );
    if (error) return fail(error.message);
  }

  // Replace all cells of this model
  if (gradeIds.size) {
    const { error } = await db.from("grade_feature_values").delete().in("grade_id", [...gradeIds]);
    if (error) return fail(error.message);
  }
  const cells = values
    .filter((v) => featureIds.has(v.featureId) && gradeIds.has(v.gradeId) && (v.kind !== "text" || v.text.en))
    .map((v) => ({ feature_id: v.featureId, grade_id: v.gradeId, kind: v.kind, text: v.kind === "text" ? v.text : { en: "" } }));
  for (let i = 0; i < cells.length; i += 500) {
    const { error } = await db.from("grade_feature_values").insert(cells.slice(i, i + 500));
    if (error) return fail(error.message);
  }
  updateTag(MODELS_TAG);
  return { ok: true, message: "Grid saved. The website is updated." };
}

// ---------------------------------------------------------------------------
// Shipping schedule
// ---------------------------------------------------------------------------

const shippingRow = z.object({
  vessel_name: z.string().trim().min(1, "Enter the vessel name").max(80),
  departure_port: z.string().trim().min(1, "Enter the port").max(40),
  departure_date: z.iso.date("Enter the departure date"),
  eta_colombo: z.union([z.iso.date("Enter a valid arrival date"), z.literal(""), z.null()]),
  status: z.enum(SHIPPING_STATUSES),
  notes: loc.optional(),
});
export type ShippingInput = z.input<typeof shippingRow>;

function checkDates(r: { departure_date: string; eta_colombo?: string | null }) {
  return !r.eta_colombo || r.eta_colombo >= r.departure_date ? null : "Arrival must be after departure";
}

export async function saveShippingRow(id: string | null, input: ShippingInput): Promise<FormState> {
  await requireAdmin();
  const parsed = shippingRow.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the row");
  const bad = checkDates(parsed.data);
  if (bad) return fail(bad);
  const row = { ...parsed.data, eta_colombo: parsed.data.eta_colombo || null, notes: parsed.data.notes ?? { en: "" } };
  const db = await createSessionClient();
  const { error } = id ? await db.from("shipping_schedules").update(row).eq("id", id) : await db.from("shipping_schedules").insert(row);
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true };
}

export async function deleteShippingRows(ids: string[]): Promise<FormState> {
  await requireAdmin();
  const clean = ids.filter(isUuid);
  if (!clean.length) return { ok: true };
  const db = await createSessionClient();
  const { error } = await db.from("shipping_schedules").delete().in("id", clean);
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true };
}

export async function importShippingRows(rows: ShippingInput[]): Promise<FormState> {
  await requireAdmin();
  const parsed = z.array(shippingRow).max(500).safeParse(rows);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the pasted rows");
  const bad = parsed.data.map(checkDates).find(Boolean);
  if (bad) return fail(bad);
  const db = await createSessionClient();
  const { error } = await db
    .from("shipping_schedules")
    .insert(parsed.data.map((r) => ({ ...r, eta_colombo: r.eta_colombo || null, notes: r.notes ?? { en: "" } })));
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true, message: `Added ${parsed.data.length} vessel${parsed.data.length === 1 ? "" : "s"}.` };
}

// ---------------------------------------------------------------------------
// Production ranges (Manufacture Year Check)
// ---------------------------------------------------------------------------

const rangeRow = z
  .object({
    chassis_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/, "Chassis code: letters and numbers only, e.g. KSP210"),
    serial_from: z.number("Serial from must be a number").int().min(0),
    serial_to: z.number("Serial to must be a number").int().min(0),
    year: z.number("Enter the year").int().min(1950, "Check the year").max(2100, "Check the year"),
    month: z.number().int().min(1, "Month is 1–12").max(12, "Month is 1–12").nullable(),
    model_name: z.string().trim().min(1, "Enter the model").max(80),
    grade: z.string().trim().max(60).nullable(),
  })
  .refine((r) => r.serial_to >= r.serial_from, { message: "“Serial to” must be at least “serial from”" });
export type RangeInput = z.input<typeof rangeRow>;

export async function saveRange(id: string | null, input: RangeInput): Promise<FormState> {
  await requireAdmin();
  const parsed = rangeRow.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the row");
  const row = { ...parsed.data, grade: parsed.data.grade || null };
  const db = await createSessionClient();
  const { error } = id ? await db.from("production_ranges").update(row).eq("id", id) : await db.from("production_ranges").insert(row);
  if (error) return fail(error.message);
  return { ok: true };
}

export async function deleteRanges(ids: string[]): Promise<FormState> {
  await requireAdmin();
  const clean = ids.filter(isUuid);
  if (!clean.length) return { ok: true };
  const db = await createSessionClient();
  const { error } = await db.from("production_ranges").delete().in("id", clean);
  if (error) return fail(error.message);
  return { ok: true };
}

/** CSV import. With replace = true, existing ranges for the imported chassis codes are removed first. */
export async function importRanges(rows: RangeInput[], replace: boolean): Promise<FormState> {
  await requireAdmin();
  const parsed = z.array(rangeRow).min(1, "No rows to import").max(20_000).safeParse(rows);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const line = typeof issue?.path[0] === "number" ? ` (row ${issue.path[0] + 1})` : "";
    return fail((issue?.message ?? "Check the file") + line);
  }
  const db = await createSessionClient();
  if (replace) {
    const codes = [...new Set(parsed.data.map((r) => r.chassis_code))];
    for (let i = 0; i < codes.length; i += 200) {
      const { error } = await db.from("production_ranges").delete().in("chassis_code", codes.slice(i, i + 200));
      if (error) return fail(error.message);
    }
  }
  const data = parsed.data.map((r) => ({ ...r, grade: r.grade || null }));
  for (let i = 0; i < data.length; i += 1000) {
    const { error } = await db.from("production_ranges").insert(data.slice(i, i + 1000));
    if (error) return fail(`${error.message} (stopped after ${i} rows)`);
  }
  return { ok: true, message: `Imported ${data.length} range${data.length === 1 ? "" : "s"}.` };
}
