"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { storagePathFromUrl } from "@/lib/admin/storage";
import { isUuid, zodErrors, type FormState } from "@/lib/admin/forms";
import { SPECS_TAG } from "@/lib/data/specs";
import { slugify } from "@/lib/vehicles";
import { todayInColombo } from "@/lib/format";
import {
  BODY_TYPES,
  DATA_STATUSES,
  featureKey,
  autoVariantName,
  IMAGE_CATEGORIES,
  VARIANT_FIELDS,
  SPEC_FEATURE_SECTIONS,
  type DataStatus,
  type DriveType,
  type GradeFieldKey,
  type SpecFuel,
  type SpecTransmission,
} from "@/lib/specs";

type Result = FormState & { id?: string };
const fail = (message: string): Result => ({ ok: false, message });
const done = (message?: string, id?: string): Result => {
  updateTag(SPECS_TAG);
  return { ok: true, message, id };
};
const dbError = (e: { code?: string; message: string }, duplicate = "This name is already used.") =>
  fail(e.code === "23505" ? duplicate : `Could not save: ${e.message}`);

/** Deletes photo files from storage once no spec image uses them any more. */
async function removeUnusedImages(urls: string[]) {
  if (!urls.length) return;
  const db = await createSessionClient();
  const { data } = await db.from("car_spec_images").select("url").in("url", urls);
  const used = new Set((data ?? []).map((r) => r.url));
  const paths = urls
    .filter((u) => !used.has(u))
    .map(storagePathFromUrl)
    .filter((p): p is string => Boolean(p && p.startsWith("specs/")));
  if (paths.length) await db.storage.from(MEDIA_BUCKET).remove(paths);
}

/** URLs of every photo under a brand, model, generation or grade (before deleting it). */
async function imageUrlsUnder(kind: "brand" | "model" | "generation" | "grade", id: string): Promise<string[]> {
  const db = await createSessionClient();
  let modelIds: string[] = [];
  let genIds: string[] = [];
  let gradeIds: string[] = [];
  if (kind === "grade") gradeIds = [id];
  else {
    if (kind === "brand") modelIds = ((await db.from("car_models").select("id").eq("brand_id", id)).data ?? []).map((m) => m.id);
    if (kind === "model") modelIds = [id];
    genIds = kind === "generation" ? [id] : modelIds.length ? ((await db.from("car_generations").select("id").in("model_id", modelIds)).data ?? []).map((g) => g.id) : [];
    gradeIds = genIds.length ? ((await db.from("car_grades").select("id").in("generation_id", genIds)).data ?? []).map((g) => g.id) : [];
  }
  const parts = [genIds.length ? `generation_id.in.(${genIds.join(",")})` : "", gradeIds.length ? `grade_id.in.(${gradeIds.join(",")})` : ""].filter(Boolean);
  if (!parts.length) return [];
  const { data } = await db.from("car_spec_images").select("url").or(parts.join(","));
  return [...new Set((data ?? []).map((r) => r.url))];
}

// ---------------------------------------------------------------------------
// Brands
// ---------------------------------------------------------------------------

export async function saveBrand(id: string | null, name: string): Promise<Result> {
  await requireAdmin();
  const clean = String(name ?? "").trim().slice(0, 60);
  const slug = slugify(clean);
  if (!clean || !slug) return fail("Enter the brand name");
  const db = await createSessionClient();
  let error;
  if (id) ({ error } = await db.from("car_brands").update({ name: clean, slug }).eq("id", id));
  else {
    const { count } = await db.from("car_brands").select("id", { count: "exact", head: true });
    ({ error } = await db.from("car_brands").insert({ name: clean, slug, sort_order: (count ?? 0) + 1 }));
  }
  if (error) return dbError(error, "This brand already exists.");
  return done();
}

export async function deleteBrand(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid brand");
  const urls = await imageUrlsUnder("brand", id);
  const db = await createSessionClient();
  const { error } = await db.from("car_brands").delete().eq("id", id);
  if (error) return fail(error.message);
  await removeUnusedImages(urls);
  return done();
}

// ---------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------

const statusField = z.enum(DATA_STATUSES);
const loc = z.object({ en: z.string().trim().max(200), si: z.string().trim().max(200).default(""), ta: z.string().trim().max(200).default("") });

const modelSchema = z.object({
  brand_id: z.uuid("Choose a brand"),
  name: z.string().trim().min(1, "Enter the model name").max(80),
  slug: z.string().trim().max(80),
  tagline: z.object({ en: z.string().trim().max(120), si: z.string().trim().max(120), ta: z.string().trim().max(120) }),
  data_status: statusField,
});

export async function saveModel(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "");
  const parsed = modelSchema.safeParse({
    brand_id: s("brand_id"),
    name: s("name"),
    slug: s("slug"),
    tagline: { en: s("tagline_en"), si: s("tagline_si"), ta: s("tagline_ta") },
    data_status: s("data_status") || "needs_review",
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const v = parsed.data;
  const db = await createSessionClient();
  let slug = slugify(v.slug);
  if (!slug) {
    const { data: brand } = await db.from("car_brands").select("slug").eq("id", v.brand_id).single();
    slug = slugify(`${brand?.slug ?? ""} ${v.name}`);
  }
  if (!slug) return { ok: false, errors: { slug: "Enter a URL name" } };
  const row = { ...v, slug };
  let newId = id;
  if (id) {
    const { error } = await db.from("car_models").update(row).eq("id", id);
    if (error) return dbError(error, "This brand already has a model with this name, or the URL name is used.");
  } else {
    const { data, error } = await db.from("car_models").insert(row).select("id").single();
    if (error) return dbError(error, "This brand already has a model with this name, or the URL name is used.");
    newId = data.id;
  }
  updateTag(SPECS_TAG);
  redirect(`/admin/tools/models/${newId}?saved=1`);
}

export async function deleteModel(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid model");
  const urls = await imageUrlsUnder("model", id);
  const db = await createSessionClient();
  const { error } = await db.from("car_models").delete().eq("id", id);
  if (error) return fail(error.message);
  await removeUnusedImages(urls);
  return done();
}

// ---------------------------------------------------------------------------
// Generations
// ---------------------------------------------------------------------------

const year = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
  z.number("Enter a year").int("Enter a year").min(1950, "Too early").max(2100, "Too late").nullable(),
);

const lkr = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(/[,\s]|^rs\.?/gi, ""))),
  z.number("Enter the price in rupees").int("Whole rupees").min(1, "Enter the price in rupees").max(999_999_999_999, "Too high").nullable(),
);

const localizedItem = z.object({
  en: z.string().trim().max(200, "At most 200 characters"),
  si: z.string().trim().max(200, "At most 200 characters").default(""),
  ta: z.string().trim().max(200, "At most 200 characters").default(""),
});
/** Pros or cons: empty rows are dropped; a row with only SI / TA needs English. */
const localizedList = z
  .array(localizedItem)
  .transform((items) => items.filter((i) => i.en || i.si || i.ta))
  .refine((items) => items.every((i) => i.en), "Every row needs the English text")
  .refine((items) => items.length <= 20, "At most 20 rows");

const jsonList = (text: string) => {
  try {
    return JSON.parse(text || "[]");
  } catch {
    return null;
  }
};

const generationSchema = z
  .object({
    code: z.string().trim().min(1, "Enter the generation code, e.g. B15").max(40),
    slug: z.string().trim().max(120),
    chassis_codes: z.array(z.string().regex(/^[A-Z0-9-]{1,20}$/, "Chassis codes: letters, numbers and - only")).max(30),
    local_name: z.string().trim().max(60),
    production_start: year,
    production_end: year,
    body_type: z.union([z.enum(BODY_TYPES), z.literal("")]),
    price_min_lkr: lkr,
    price_max_lkr: lkr,
    price_updated_on: z.union([z.iso.date("Enter a date"), z.literal("")]),
    pros: localizedList,
    cons: localizedList,
    data_status: statusField,
  })
  .superRefine((v, ctx) => {
    if (v.production_start && v.production_end && v.production_end < v.production_start)
      ctx.addIssue({ code: "custom", path: ["production_end"], message: "Must be the start year or later" });
    if (v.price_min_lkr && v.price_max_lkr && v.price_max_lkr < v.price_min_lkr)
      ctx.addIssue({ code: "custom", path: ["price_max_lkr"], message: "Must be the lowest price or more" });
    if (v.price_updated_on && v.price_updated_on > todayInColombo())
      ctx.addIssue({ code: "custom", path: ["price_updated_on"], message: "Can't be in the future" });
  });

export async function saveGeneration(id: string | null, modelId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(modelId)) return fail("Invalid model");
  const s = (k: string) => String(fd.get(k) ?? "");
  const parsed = generationSchema.safeParse({
    code: s("code"),
    slug: s("slug"),
    chassis_codes: [...new Set(s("chassis_codes").toUpperCase().split(/[\s,;/]+/).filter(Boolean))],
    local_name: s("local_name"),
    production_start: s("production_start"),
    production_end: s("production_end"),
    body_type: s("body_type"),
    price_min_lkr: s("price_min_lkr"),
    price_max_lkr: s("price_max_lkr"),
    price_updated_on: s("price_updated_on"),
    pros: jsonList(s("pros")),
    cons: jsonList(s("cons")),
    data_status: s("data_status") || "needs_review",
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const v = parsed.data;
  const db = await createSessionClient();
  const { data: model } = await db.from("car_models").select("slug").eq("id", modelId).single();
  const slug = slugify(v.slug) || slugify(`${model?.slug ?? ""} ${v.code}`);

  // "Last updated" of the price: today when the price changes and the date
  // was left as it was; empty when there is no price.
  let priceDate: string | null = v.price_updated_on || null;
  const hasPrice = Boolean(v.price_min_lkr || v.price_max_lkr);
  if (!hasPrice) priceDate = null;
  else {
    const { data: old } = id ? await db.from("car_generations").select("price_min_lkr, price_max_lkr, price_updated_on").eq("id", id).single() : { data: null };
    const changed = Number(old?.price_min_lkr ?? 0) !== (v.price_min_lkr ?? 0) || Number(old?.price_max_lkr ?? 0) !== (v.price_max_lkr ?? 0);
    if (!priceDate || (changed && priceDate === (old?.price_updated_on ?? null))) priceDate = todayInColombo();
  }
  const row = { ...v, slug, model_id: modelId, local_name: v.local_name || null, body_type: v.body_type || null, price_updated_on: priceDate };
  let newId = id;
  const dup = "This model already has a generation with this code, or the URL name is used.";
  if (id) {
    const { error } = await db.from("car_generations").update(row).eq("id", id);
    if (error) return dbError(error, dup);
  } else {
    const { data, error } = await db.from("car_generations").insert(row).select("id").single();
    if (error) return dbError(error, dup);
    newId = data.id;
  }
  updateTag(SPECS_TAG);
  redirect(`/admin/tools/generations/${newId}?saved=1`);
}

export async function deleteGeneration(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid generation");
  const urls = await imageUrlsUnder("generation", id);
  const db = await createSessionClient();
  const { data: gen } = await db.from("car_generations").select("model_id").eq("id", id).single();
  const { error } = await db.from("car_generations").delete().eq("id", id);
  if (error) return fail(error.message);
  await removeUnusedImages(urls);
  return done(undefined, gen?.model_id);
}

// ---------------------------------------------------------------------------
// Grades
// ---------------------------------------------------------------------------

/** Validates one variant's spec fields (strings from inputs) into database values. */
function parseVariantFields(input: Record<string, unknown>): { values?: Record<GradeFieldKey, string | number | null>; errors?: Record<string, string> } {
  const values = {} as Record<GradeFieldKey, string | number | null>;
  const errors: Record<string, string> = {};
  for (const f of VARIANT_FIELDS) {
    const raw = input[f.key];
    const text = raw === null || raw === undefined ? "" : String(raw).trim();
    if (!text) {
      values[f.key] = null;
      continue;
    }
    if (f.type === "text") {
      if (text.length > (f.max ?? 80)) errors[f.key] = "Too long";
      values[f.key] = text;
    } else if (f.type === "select") {
      if (!f.options!.includes(text)) errors[f.key] = "Choose from the list";
      values[f.key] = text;
    } else {
      const n = Number(text.replace(/[,\s]/g, ""));
      if (!Number.isFinite(n)) errors[f.key] = "Enter a number";
      else if (f.type === "int" && !Number.isInteger(n)) errors[f.key] = "Whole number";
      else if ((f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) errors[f.key] = `${f.min}–${f.max}`;
      values[f.key] = n;
    }
  }
  if (values.fuel_economy_kmpl !== null && !values.fuel_economy_mode) errors.fuel_economy_mode = "Choose the test (10-15, JC08 or WLTC)";
  return Object.keys(errors).length ? { errors } : { values };
}

/** Adds a grade (e.g. "A15 G Package") to a generation and opens it. */
export async function addGrade(generationId: string, name: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(generationId)) return fail("Invalid generation");
  const clean = String(name ?? "").trim().slice(0, 80);
  if (!clean) return fail("Enter the grade name, e.g. Z or Hybrid G");
  const db = await createSessionClient();
  const { data: siblings } = await db.from("car_grades").select("slug, sort_order").eq("generation_id", generationId);
  const slugs = new Set((siblings ?? []).map((x) => x.slug));
  let slug = slugify(clean) || "grade";
  for (let n = 2; slugs.has(slug); n++) slug = `${slugify(clean) || "grade"}-${n}`;
  const { data, error } = await db
    .from("car_grades")
    .insert({ generation_id: generationId, name: clean, slug, sort_order: Math.max(0, ...(siblings ?? []).map((x) => x.sort_order)) + 1 })
    .select("id")
    .single();
  if (error) return dbError(error, "This generation already has a grade with this name.");
  return done("Grade added.", data.id);
}

const gradeSchema = z.object({
  name: z.string().trim().min(1, "Enter the grade name").max(80),
  description: z.object({ en: z.string().trim().max(160), si: z.string().trim().max(160), ta: z.string().trim().max(160) }),
  data_status: statusField,
  variants: z
    .array(z.object({ id: z.union([z.uuid(), z.literal("")]), name: z.string().trim().max(80), fields: z.record(z.string(), z.union([z.string(), z.number(), z.null()])) }))
    .max(40),
  features: z.array(z.object({ featureId: z.uuid(), kind: z.enum(["yes", "no", "text", ""]), text: loc })).max(400),
});

export type GradeSaveResult = Result & { errors?: Record<string, string> };

/** Saves one grade: name, description, status, all variants and its feature values. */
export async function saveGrade(id: string, payload: unknown): Promise<GradeSaveResult> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid grade");
  const parsed = gradeSchema.safeParse(payload);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[i.path.join(".")] ??= i.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const v = parsed.data;
  const errors: Record<string, string> = {};
  const variants = [];
  const names = new Set<string>();
  for (const [i, row] of v.variants.entries()) {
    const { values, errors: e } = parseVariantFields(row.fields);
    if (e) for (const [k, m] of Object.entries(e)) errors[`variants.${i}.${k}`] = m;
    const name = row.name || (values ? autoVariantName({ engineCc: values.engine_cc as number | null, fuelType: values.fuel_type as SpecFuel | null, transmission: values.transmission as SpecTransmission | null, driveType: values.drive_type as DriveType | null }) : "");
    if (names.has(name.toLowerCase())) errors[`variants.${i}.name`] = "Two variants have this name";
    names.add(name.toLowerCase());
    if (values) variants.push({ ...(row.id ? { id: row.id } : {}), grade_id: id, name, sort_order: i + 1, ...values });
  }
  // Only the 2WD and 4WD versions of a grade are variants; anything else is its own grade
  if (variants.length > 2) errors["variants.2.name"] = "A grade has at most two variants: 2WD and 4WD. Add other versions as separate grades.";
  else if (variants.length === 2 && !(variants.some((x) => x.drive_type === "2wd") && variants.some((x) => x.drive_type === "4wd")))
    errors["variants.1.drive_type"] = "Two variants must be the 2WD and the 4WD version. Add other versions as separate grades.";
  if (Object.keys(errors).length) return { ok: false, message: "Please fix the highlighted fields.", errors };

  const db = await createSessionClient();
  const { data: grade } = await db.from("car_grades").select("generation_id").eq("id", id).single();
  if (!grade) return fail("Grade not found");
  const { error } = await db.from("car_grades").update({ name: v.name, slug: slugify(v.name) || "grade", description: v.description, data_status: v.data_status }).eq("id", id);
  if (error) return dbError(error, "This generation already has a grade with this name.");

  // Variants: remove the ones taken out, then save the rest (new ones get an id)
  const { data: old } = await db.from("car_grade_variants").select("id").eq("grade_id", id);
  const keep = new Set(variants.map((x) => x.id).filter(Boolean));
  const gone = (old ?? []).map((x) => x.id).filter((x) => !keep.has(x));
  if (gone.length) {
    const { error: e } = await db.from("car_grade_variants").delete().in("id", gone);
    if (e) return fail(e.message);
  }
  // Two passes so renaming one variant to another's old name can't clash
  for (const row of variants.filter((x) => x.id)) {
    const { error: e } = await db.from("car_grade_variants").update({ name: `~${row.id}` }).eq("id", row.id!);
    if (e) return fail(e.message);
  }
  for (const row of variants) {
    const { error: e } = row.id ? await db.from("car_grade_variants").update(row).eq("id", row.id) : await db.from("car_grade_variants").insert(row);
    if (e) return dbError(e, "Two variants have the same name.");
  }

  // Feature values of this grade (only features of its generation)
  const { data: feats } = await db.from("car_features").select("id").eq("generation_id", grade.generation_id);
  const valid = new Set((feats ?? []).map((f) => f.id));
  const cells = v.features.filter((f) => valid.has(f.featureId) && f.kind && (f.kind !== "text" || f.text.en));
  const { error: e1 } = await db.from("car_grade_features").delete().eq("grade_id", id);
  if (e1) return fail(e1.message);
  if (cells.length) {
    const { error: e2 } = await db.from("car_grade_features").insert(cells.map((c) => ({ grade_id: id, feature_id: c.featureId, kind: c.kind, text: c.kind === "text" ? c.text : { en: "" } })));
    if (e2) return fail(e2.message);
  }
  return done("Grade saved. The website is updated.");
}

/** Copies a grade (description, variants and feature values; not photos) as "… (copy)", waiting for review. */
export async function duplicateGrade(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid grade");
  const db = await createSessionClient();
  const { data: g } = await db.from("car_grades").select("*").eq("id", id).single();
  if (!g) return fail("Grade not found");
  const { data: siblings } = await db.from("car_grades").select("name, slug, sort_order").eq("generation_id", g.generation_id);
  const taken = new Set((siblings ?? []).map((s) => s.name.toLowerCase()));
  let name = `${g.name} (copy)`;
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${g.name} (copy ${n})`;
  const slugs = new Set((siblings ?? []).map((s) => s.slug));
  let slug = slugify(name);
  for (let n = 2; slugs.has(slug); n++) slug = `${slugify(name)}-${n}`;
  const { id: _old, created_at: _c, updated_at: _u, ...rest } = g;
  void _old;
  void _c;
  void _u;
  const { data: copy, error } = await db
    .from("car_grades")
    .insert({ ...rest, name, slug, data_status: "needs_review", sort_order: Math.max(0, ...(siblings ?? []).map((s) => s.sort_order)) + 1 })
    .select("id")
    .single();
  if (error) return dbError(error);
  const [{ data: variants }, { data: cells }] = await Promise.all([
    db.from("car_grade_variants").select("*").eq("grade_id", id),
    db.from("car_grade_features").select("feature_id, kind, text").eq("grade_id", id),
  ]);
  if (variants?.length) {
    const { error: e } = await db.from("car_grade_variants").insert(
      variants.map(({ id: _i, created_at: _a, updated_at: _b, ...v }) => {
        void _i;
        void _a;
        void _b;
        return { ...v, grade_id: copy.id };
      }),
    );
    if (e) return fail(e.message);
  }
  if (cells?.length) {
    const { error: e2 } = await db.from("car_grade_features").insert(cells.map((c) => ({ ...c, grade_id: copy.id })));
    if (e2) return fail(e2.message);
  }
  return done(`Copied as “${name}”.`, copy.id);
}

export async function deleteGrade(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid grade");
  const urls = await imageUrlsUnder("grade", id);
  const db = await createSessionClient();
  const { error } = await db.from("car_grades").delete().eq("id", id);
  if (error) return fail(error.message);
  await removeUnusedImages(urls);
  return done();
}

// ---------------------------------------------------------------------------
// Feature grid
// ---------------------------------------------------------------------------

const featureGridSchema = z.object({
  features: z.array(z.object({ id: z.uuid(), key: z.string().max(60).default(""), section: z.enum(SPEC_FEATURE_SECTIONS), label: loc })).max(300),
  values: z.array(z.object({ featureId: z.uuid(), gradeId: z.uuid(), kind: z.enum(["yes", "no", "text"]), text: loc })).max(10000),
});

export async function saveFeatureGrid(generationId: string, payload: unknown): Promise<Result> {
  await requireAdmin();
  if (!isUuid(generationId)) return fail("Invalid generation");
  const parsed = featureGridSchema.safeParse(payload);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the grid");
  const { features, values } = parsed.data;
  if (features.some((f) => !f.label.en)) return fail("Every feature needs an English name (switch the grid to EN to see which one is empty).");

  // Keys line features up across generations; new features get one from their name
  // (existing keys are kept and reserved first, so they never change)
  const keys = new Set(features.map((f) => featureKey(f.key)).filter(Boolean));
  const rows = features.map((f) => {
    if (f.key && featureKey(f.key) === f.key) return f;
    const base = featureKey(f.label.en) || "feature";
    let key = base;
    for (let n = 2; keys.has(key); n++) key = `${base}_${n}`;
    keys.add(key);
    return { ...f, key };
  });

  const db = await createSessionClient();
  const { data: grades } = await db.from("car_grades").select("id").eq("generation_id", generationId);
  const gradeIds = new Set((grades ?? []).map((g) => g.id));
  const featureIds = new Set(rows.map((f) => f.id));

  const { data: existing } = await db.from("car_features").select("id").eq("generation_id", generationId);
  const removed = (existing ?? []).map((f) => f.id).filter((fid) => !featureIds.has(fid));
  if (removed.length) {
    const { error } = await db.from("car_features").delete().in("id", removed);
    if (error) return fail(error.message);
  }
  if (rows.length) {
    const order: Record<string, number> = {};
    const { error } = await db.from("car_features").upsert(
      rows.map((f) => ({ id: f.id, generation_id: generationId, key: f.key, section: f.section, label: f.label, sort_order: (order[f.section] = (order[f.section] ?? 0) + 1) })),
    );
    if (error) return dbError(error, "Two features have the same key.");
  }

  if (gradeIds.size) {
    const { error } = await db.from("car_grade_features").delete().in("grade_id", [...gradeIds]);
    if (error) return fail(error.message);
  }
  const cells = values
    .filter((v) => featureIds.has(v.featureId) && gradeIds.has(v.gradeId) && (v.kind !== "text" || v.text.en))
    .map((v) => ({ feature_id: v.featureId, grade_id: v.gradeId, kind: v.kind, text: v.kind === "text" ? v.text : { en: "" } }));
  for (let i = 0; i < cells.length; i += 500) {
    const { error } = await db.from("car_grade_features").insert(cells.slice(i, i + 500));
    if (error) return fail(error.message);
  }
  return done("Features saved. The website is updated.");
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

const imagesSchema = z
  .array(
    z.object({
      id: z.uuid().nullable(),
      url: z.url().max(1000),
      category: z.enum(IMAGE_CATEGORIES),
      credit: z.string().trim().max(300),
      license: z.string().trim().max(120),
    }),
  )
  .max(60);

export async function saveSpecImages(owner: { kind: "generation" | "grade"; id: string }, images: unknown): Promise<Result> {
  await requireAdmin();
  if (!isUuid(owner.id) || !["generation", "grade"].includes(owner.kind)) return fail("Invalid owner");
  const parsed = imagesSchema.safeParse(images);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the photos");
  const col = owner.kind === "generation" ? "generation_id" : "grade_id";
  const db = await createSessionClient();
  const { data: existing } = await db.from("car_spec_images").select("id, url").eq(col, owner.id);
  const keep = new Set(parsed.data.map((i) => i.id).filter(Boolean));
  const removed = (existing ?? []).filter((e) => !keep.has(e.id));
  if (removed.length) {
    const { error } = await db.from("car_spec_images").delete().in("id", removed.map((r) => r.id));
    if (error) return fail(error.message);
  }
  const rows = parsed.data.map((i, n) => ({
    id: i.id ?? crypto.randomUUID(),
    [col]: owner.id,
    url: i.url,
    category: i.category,
    credit: i.credit || null,
    license: i.license || null,
    sort_order: n + 1,
  }));
  if (rows.length) {
    const { error } = await db.from("car_spec_images").upsert(rows);
    if (error) return fail(error.message);
  }
  await removeUnusedImages(removed.map((r) => r.url));
  return done("Photos saved. The website is updated.");
}

// ---------------------------------------------------------------------------
// Review status
// ---------------------------------------------------------------------------

const TABLE = { model: "car_models", generation: "car_generations", grade: "car_grades" } as const;

export async function setSpecStatus(kind: keyof typeof TABLE, id: string, status: DataStatus): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id) || !(kind in TABLE) || !DATA_STATUSES.includes(status)) return fail("Invalid request");
  const db = await createSessionClient();
  const { error } = await db.from(TABLE[kind]).update({ data_status: status }).eq("id", id);
  if (error) return fail(error.message);
  return done(status === "published" ? "Published. It is now on the website." : "Moved back to Needs review. It is hidden from the website.");
}

/** Publishes a generation, all its grades, and its model if needed. */
export async function publishGenerationAll(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid generation");
  const db = await createSessionClient();
  const { data: gen } = await db.from("car_generations").select("model_id").eq("id", id).single();
  if (!gen) return fail("Generation not found");
  const results = await Promise.all([
    db.from("car_models").update({ data_status: "published" }).eq("id", gen.model_id),
    db.from("car_generations").update({ data_status: "published" }).eq("id", id),
    db.from("car_grades").update({ data_status: "published" }).eq("generation_id", id),
  ]);
  const error = results.find((r) => r.error)?.error;
  if (error) return fail(error.message);
  return done("Published with all its grades.");
}

/** Publishes a model with all its generations and grades. */
export async function publishModelAll(id: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid model");
  const db = await createSessionClient();
  const { data: gens } = await db.from("car_generations").select("id").eq("model_id", id);
  const genIds = (gens ?? []).map((g) => g.id);
  const results = await Promise.all([
    db.from("car_models").update({ data_status: "published" }).eq("id", id),
    genIds.length ? db.from("car_generations").update({ data_status: "published" }).in("id", genIds) : Promise.resolve({ error: null }),
    genIds.length ? db.from("car_grades").update({ data_status: "published" }).in("generation_id", genIds) : Promise.resolve({ error: null }),
  ]);
  const error = results.find((r) => r.error)?.error;
  if (error) return fail(error.message);
  return done("Published: the model with all its generations and grades.");
}

/** Ids of a brand's models and generations (generations read in pages, so large brands are complete). */
async function brandTree(db: Awaited<ReturnType<typeof createSessionClient>>, brandId: string) {
  const { data: models, error } = await db.from("car_models").select("id").eq("brand_id", brandId);
  if (error) throw new Error(error.message);
  const modelIds = (models ?? []).map((m) => m.id as string);
  const genIds: string[] = [];
  for (let i = 0; i < modelIds.length; i += 100) {
    const { data, error: e } = await db.from("car_generations").select("id").in("model_id", modelIds.slice(i, i + 100));
    if (e) throw new Error(e.message);
    genIds.push(...(data ?? []).map((g) => g.id as string));
  }
  return { modelIds, genIds };
}

const chunks = <T,>(list: T[], size = 100) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

/** How many of a brand's models, generations and grades are not published yet (for the "Publish all" popup). */
export async function brandPublishCount(brandId: string): Promise<Result & { models?: number; generations?: number; grades?: number }> {
  await requireAdmin();
  if (!isUuid(brandId)) return fail("Invalid brand");
  const db = await createSessionClient();
  try {
    const { modelIds, genIds } = await brandTree(db, brandId);
    const count = async (table: string, column: string, ids: string[]) => {
      let n = 0;
      for (const part of chunks(ids)) {
        const { count: c, error } = await db.from(table).select("id", { count: "exact", head: true }).in(column, part).neq("data_status", "published");
        if (error) throw new Error(error.message);
        n += c ?? 0;
      }
      return n;
    };
    const [models, generations, grades] = await Promise.all([count("car_models", "id", modelIds), count("car_generations", "id", genIds), count("car_grades", "generation_id", genIds)]);
    return { ok: true, models, generations, grades };
  } catch (e) {
    return fail((e as Error).message);
  }
}

/** Publishes every model, generation and grade of a brand. */
export async function publishBrandAll(brandId: string): Promise<Result> {
  await requireAdmin();
  if (!isUuid(brandId)) return fail("Invalid brand");
  const db = await createSessionClient();
  try {
    const { modelIds, genIds } = await brandTree(db, brandId);
    const set = { data_status: "published" };
    const results = await Promise.all([
      ...chunks(modelIds).map((ids) => db.from("car_models").update(set).in("id", ids).neq("data_status", "published")),
      ...chunks(genIds).map((ids) => db.from("car_generations").update(set).in("id", ids).neq("data_status", "published")),
      ...chunks(genIds).map((ids) => db.from("car_grades").update(set).in("generation_id", ids).neq("data_status", "published")),
    ]);
    const error = results.find((r) => r.error)?.error;
    if (error) return fail(error.message);
    return done("Published: every model, generation and grade of this brand.");
  } catch (e) {
    return fail((e as Error).message);
  }
}
