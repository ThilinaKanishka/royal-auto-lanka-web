/**
 * Imports vehicle specs from data/vehicle-specs/*.json (one file per model)
 * into Supabase: brands, models, generations, grades (with their variants),
 * features and photos.
 *
 *   npm run import-specs                      all files
 *   npm run import-specs -- nissan-sunny      only some files (name without .json)
 *   npm run import-specs -- --dry-run         only check the files, change nothing
 *   npm run import-specs -- --no-images       skip downloading photos
 *   npm run import-specs -- --prune           also delete grades and features no longer in a file
 *
 * - Every file is checked against data/vehicle-specs/schema.json first. If any
 *   file has a mistake, nothing is imported.
 * - Safe to run again: rows are matched by name (brand, model, generation code,
 *   grade name, feature key, photo URL) and updated, never duplicated. A
 *   grade's variants are replaced as a set when any of them changed.
 * - New models, generations and grades get the status "Needs review", so
 *   they don't appear on the website until an admin publishes them. Rows that
 *   already exist NEVER change status, even when their values change: a
 *   published row stays published, and the output lists the published rows
 *   whose values (or photos) changed.
 * - Photos are downloaded once, resized (max 1920 px), converted to WebP and
 *   uploaded to Supabase Storage. Wikimedia Commons file pages are supported.
 * - Nothing is deleted unless you pass --prune: then grades and features of
 *   the imported generations that are no longer in the file are deleted.
 *   Photos always stay.
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local
 * or the shell).
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import sharp from "sharp";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  autoVariantName,
  BODY_TYPES,
  DRIVE_TYPES,
  ECONOMY_MODES,
  IMAGE_CATEGORIES,
  SPEC_FEATURE_SECTIONS,
  SPEC_FUELS,
  SPEC_TRANSMISSIONS,
  type DriveType,
  type SpecFuel,
  type SpecTransmission,
} from "../lib/specs";

// ---------------------------------------------------------------------------
// Types of the JSON files (see schema.json)
// ---------------------------------------------------------------------------

type Localized = { en: string; si?: string; ta?: string };
type JsonImage = { url: string; category: string; credit?: string; license?: string };
type JsonFeature = { key: string; section: string; label: string | Localized };
type FeatureValue = boolean | null | string | Localized;
type JsonVariant = {
  name?: string;
  engineCode?: string | null;
  engineCc?: number | null;
  fuelType?: string | null;
  transmission?: string | null;
  driveType?: string | null;
  powerKw?: number | null;
  torqueNm?: number | null;
  fuelEconomy?: { kmpl: number; mode: string } | null;
  dimensions?: { lengthMm?: number | null; widthMm?: number | null; heightMm?: number | null; wheelbaseMm?: number | null } | null;
  weightKg?: number | null;
  seats?: number | null;
  bootL?: number | null;
  modelCodes?: string[];
  tyreFront?: string | null;
  tyreRear?: string | null;
  wheelSize?: number | null;
  wheelSizeRear?: number | null;
};
type JsonColour = { ja: string; en?: string | null; code?: string | null; option?: boolean };
type JsonGrade = {
  name: string;
  description?: string | Localized;
  interior?: { seatMaterial?: string | Localized; colour?: string | Localized };
  colours?: JsonColour[];
  variants: JsonVariant[];
  features?: Record<string, FeatureValue>;
  images?: JsonImage[];
};
type JsonGeneration = {
  code: string;
  slug?: string;
  chassisCodes?: string[];
  localName?: string | null;
  productionStart?: number | null;
  productionEnd?: number | null;
  bodyType?: string | null;
  priceRange?: { minLkr?: number | null; maxLkr?: number | null; updated?: string } | null;
  pros?: (string | Localized)[];
  cons?: (string | Localized)[];
  images?: JsonImage[];
  features?: JsonFeature[];
  grades: JsonGrade[];
};
type SpecFile = { brand: string; model: string; slug?: string; tagline?: string | Localized; generations: JsonGeneration[] };

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const DIR = path.join(process.cwd(), "data", "vehicle-specs");
const BUCKET = "media";
const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const NO_IMAGES = args.includes("--no-images");
const PRUNE = args.includes("--prune");
const only = args.filter((a) => !a.startsWith("--")).map((a) => a.replace(/\.json$/i, "").toLowerCase());

try {
  process.loadEnvFile(".env.local");
} catch {
  // variables may come from the shell instead
}

const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

const loc = (v: string | Localized): Localized => (typeof v === "string" ? { en: v, si: "", ta: "" } : { en: v.en, si: v.si ?? "", ta: v.ta ?? "" });
const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));
const same = (a: unknown, b: unknown) => stable(a) === stable(b);
/** Today in Sri Lanka, "2026-12-06" */
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());

const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

let warnings = 0;
const warn = (msg: string) => {
  warnings++;
  console.warn(`  ! ${msg}`);
};

// ---------------------------------------------------------------------------
// 1. Validate
// ---------------------------------------------------------------------------

async function loadSchema() {
  const schema = JSON.parse(await readFile(path.join(DIR, "schema.json"), "utf8"));
  // The schema's lists must match the website's (lib/specs.ts)
  const d = schema.$defs;
  const lists: [string, unknown[], readonly unknown[]][] = [
    ["image category", d.image.properties.category.enum, IMAGE_CATEGORIES],
    ["feature section", d.feature.properties.section.enum, SPEC_FEATURE_SECTIONS],
    ["fuel type", d.variant.properties.fuelType.enum.filter(Boolean), SPEC_FUELS],
    ["transmission", d.variant.properties.transmission.enum.filter(Boolean), SPEC_TRANSMISSIONS],
    ["drive type", d.variant.properties.driveType.enum.filter(Boolean), DRIVE_TYPES],
    ["economy test", d.variant.properties.fuelEconomy.properties.mode.enum, ECONOMY_MODES],
    ["body type", d.generation.properties.bodyType.enum.filter(Boolean), BODY_TYPES],
  ];
  for (const [name, a, b] of lists) if (!same([...a].sort(), [...b].sort())) throw new Error(`schema.json ${name} list does not match lib/specs.ts`);
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv.compile<SpecFile>(schema);
}

/** Checks the schema can't express: unique names, known feature keys, years. */
function extraChecks(file: SpecFile): string[] {
  const errs: string[] = [];
  const codes = new Set<string>();
  file.generations.forEach((g, gi) => {
    const at = `/generations/${gi}`;
    if (codes.has(g.code.toLowerCase())) errs.push(`${at}/code: "${g.code}" is used twice`);
    codes.add(g.code.toLowerCase());
    if (g.productionStart && g.productionEnd && g.productionEnd < g.productionStart) errs.push(`${at}/productionEnd: before productionStart`);
    const pr = g.priceRange;
    if (pr?.minLkr && pr.maxLkr && pr.maxLkr < pr.minLkr) errs.push(`${at}/priceRange/maxLkr: less than minLkr`);
    if (pr?.updated && pr.updated > today) errs.push(`${at}/priceRange/updated: in the future`);
    const keys = new Set<string>();
    (g.features ?? []).forEach((f, fi) => {
      if (keys.has(f.key)) errs.push(`${at}/features/${fi}/key: "${f.key}" is used twice`);
      keys.add(f.key);
    });
    const names = new Set<string>();
    g.grades.forEach((gr, ri) => {
      if (names.has(gr.name.toLowerCase())) errs.push(`${at}/grades/${ri}/name: "${gr.name}" is used twice`);
      names.add(gr.name.toLowerCase());
      const vnames = new Set<string>();
      gr.variants.forEach((v, vi) => {
        const n = variantName(v).toLowerCase();
        if (vnames.has(n)) errs.push(`${at}/grades/${ri}/variants/${vi}: two variants are both called "${variantName(v)}"; give them a "name"`);
        vnames.add(n);
      });
      // Only the 2WD and 4WD versions of a grade are variants
      if (gr.variants.length === 2 && !(gr.variants.some((v) => v.driveType === "2wd") && gr.variants.some((v) => v.driveType === "4wd")))
        errs.push(`${at}/grades/${ri}/variants: two variants must be the 2WD and the 4WD version; other versions are separate grades`);
      for (const k of Object.keys(gr.features ?? {})) if (!keys.has(k)) errs.push(`${at}/grades/${ri}/features/${k}: not in this generation's "features" list`);
      const urls = (gr.images ?? []).map((i) => i.url);
      if (new Set(urls).size !== urls.length) errs.push(`${at}/grades/${ri}/images: the same URL is listed twice`);
    });
    const urls = (g.images ?? []).map((i) => i.url);
    if (new Set(urls).size !== urls.length) errs.push(`${at}/images: the same URL is listed twice`);
  });
  return errs;
}

async function readFiles() {
  const names = (await readdir(DIR)).filter((n) => n.endsWith(".json") && n !== "schema.json" && !n.startsWith("_")).sort();
  const picked = only.length ? names.filter((n) => only.includes(n.replace(/\.json$/, "").toLowerCase())) : names;
  for (const o of only) if (!names.some((n) => n.replace(/\.json$/, "").toLowerCase() === o)) throw new Error(`No file data/vehicle-specs/${o}.json`);

  const validate = await loadSchema();
  const files: { name: string; data: SpecFile }[] = [];
  let bad = 0;
  for (const name of picked) {
    let data: unknown;
    try {
      data = JSON.parse(await readFile(path.join(DIR, name), "utf8"));
    } catch (e) {
      console.error(`✗ ${name}: not valid JSON (${(e as Error).message})`);
      bad++;
      continue;
    }
    const errs = validate(data) ? extraChecks(data as SpecFile) : (validate.errors ?? []).map((e) => `${e.instancePath || "/"}: ${e.message}${e.params && "allowedValues" in e.params ? ` (${(e.params.allowedValues as unknown[]).map(String).join(", ")})` : ""}`);
    if (errs.length) {
      bad++;
      console.error(`✗ ${name}`);
      for (const e of [...new Set(errs)].slice(0, 40)) console.error(`    ${e}`);
    } else {
      console.log(`✓ ${name}`);
      files.push({ name, data: data as SpecFile });
    }
  }
  return { files, bad, total: picked.length };
}

// ---------------------------------------------------------------------------
// 2. Import
// ---------------------------------------------------------------------------

type Counts = { created: number; updated: number; unchanged: number };
const stats = {
  models: { created: 0, updated: 0, unchanged: 0 } as Counts,
  generations: { created: 0, updated: 0, unchanged: 0 } as Counts,
  grades: { created: 0, updated: 0, unchanged: 0 } as Counts,
  variants: 0,
  pruned: 0,
  images: { downloaded: 0, existing: 0, failed: 0, skipped: 0 },
  /** Published rows whose values changed (they stay published). */
  publishedChanged: new Set<string>(),
};

/** Notes a published row that the import changed (its status is not touched). */
function notePublished(existing: Record<string, unknown> | null, label: string) {
  if (existing?.data_status === "published") stats.publishedChanged.add(label);
}

function check<T>(res: { data: T; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
}

/** Insert (as "needs_review"), or update when something differs. An existing row's status is never changed. */
async function upsertRow(
  db: SupabaseClient,
  table: string,
  existing: Record<string, unknown> | null,
  desired: Record<string, unknown>,
  counts: Counts,
  label: string,
  forceChanged = false,
): Promise<{ id: string; changed: boolean }> {
  if (!existing) {
    const row = check(await db.from(table).insert({ ...desired, data_status: "needs_review" }).select("id").single(), `insert ${table}`) as { id: string };
    counts.created++;
    return { id: row.id, changed: true };
  }
  const diff = Object.keys(desired).some((k) => {
    const a = existing[k];
    const b = desired[k];
    return typeof b === "number" || typeof a === "number" ? num(a) !== num(b) : !same(a ?? null, b ?? null);
  });
  if (!diff && !forceChanged) {
    counts.unchanged++;
    return { id: existing.id as string, changed: false };
  }
  check(await db.from(table).update(desired).eq("id", existing.id as string), `update ${table}`);
  notePublished(existing, label);
  counts.updated++;
  return { id: existing.id as string, changed: true };
}

/** Wikimedia Commons file pages → the file itself (at most 1920 px wide). */
function downloadUrl(url: string) {
  const m = url.match(/^https:\/\/commons\.(?:m\.)?wikimedia\.org\/wiki\/(File:.+)$/i);
  return m ? `https://commons.wikimedia.org/wiki/Special:FilePath/${m[1].replace(/^File:/i, "")}?width=1920` : url;
}

async function fetchImage(url: string): Promise<Buffer> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://royalautolanka.lk";
  const res = await fetch(downloadUrl(url), {
    headers: { "User-Agent": `RoyalAutoLankaSpecsImporter/1.0 (${site})`, Accept: "image/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`not an image (${type || "unknown type"})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 30 * 1024 * 1024) throw new Error("larger than 30 MB");
  return buf;
}

async function syncImages(db: SupabaseClient, owner: { column: "generation_id" | "grade_id"; id: string }, images: JsonImage[], label: string): Promise<boolean> {
  if (!images.length) return false;
  const existing = check(
    await db.from("car_spec_images").select("id, source_url, category, credit, license, sort_order").eq(owner.column, owner.id),
    "read photos",
  ) as { id: string; source_url: string | null; category: string; credit: string | null; license: string | null; sort_order: number }[];
  let changed = false;
  for (const [i, img] of images.entries()) {
    const want = { category: img.category, credit: img.credit || null, license: img.license || null, sort_order: i + 1 };
    const found = existing.find((e) => e.source_url === img.url);
    if (found) {
      stats.images.existing++;
      if (!same({ category: found.category, credit: found.credit, license: found.license, sort_order: found.sort_order }, want)) {
        check(await db.from("car_spec_images").update(want).eq("id", found.id), "update photo");
        changed = true;
      }
      continue;
    }
    if (NO_IMAGES) {
      stats.images.skipped++;
      continue;
    }
    try {
      const raw = await fetchImage(img.url);
      const webp = await sharp(raw).rotate().resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
      const file = `specs/import/${createHash("sha1").update(img.url).digest("hex").slice(0, 20)}.webp`;
      const up = await db.storage.from(BUCKET).upload(file, webp, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
      if (up.error) throw new Error(`upload: ${up.error.message}`);
      const publicUrl = db.storage.from(BUCKET).getPublicUrl(file).data.publicUrl;
      check(await db.from("car_spec_images").insert({ [owner.column]: owner.id, url: publicUrl, source_url: img.url, ...want }), "save photo");
      stats.images.downloaded++;
      changed = true;
      await new Promise((r) => setTimeout(r, 300)); // be polite to image hosts
    } catch (e) {
      stats.images.failed++;
      warn(`${label}: photo ${img.url} failed: ${(e as Error).message}`);
    }
  }
  return changed;
}

/** The variant's name, or one made from its specs ("1.5 Hybrid CVT 2WD"). */
function variantName(v: JsonVariant) {
  return (
    v.name?.trim() ||
    autoVariantName({
      engineCc: v.engineCc ?? null,
      fuelType: (v.fuelType as SpecFuel | null) ?? null,
      transmission: (v.transmission as SpecTransmission | null) ?? null,
      driveType: (v.driveType as DriveType | null) ?? null,
    })
  );
}

function variantColumns(g: JsonVariant) {
  return {
    engine_code: g.engineCode ?? null,
    engine_cc: g.engineCc ?? null,
    fuel_type: g.fuelType ?? null,
    transmission: g.transmission ?? null,
    drive_type: g.driveType ?? null,
    power_kw: g.powerKw ?? null,
    torque_nm: g.torqueNm ?? null,
    fuel_economy_kmpl: g.fuelEconomy?.kmpl ?? null,
    fuel_economy_mode: g.fuelEconomy?.mode ?? null,
    length_mm: g.dimensions?.lengthMm ?? null,
    width_mm: g.dimensions?.widthMm ?? null,
    height_mm: g.dimensions?.heightMm ?? null,
    wheelbase_mm: g.dimensions?.wheelbaseMm ?? null,
    weight_kg: g.weightKg ?? null,
    seats: g.seats ?? null,
    boot_l: g.bootL ?? null,
    model_codes: (g.modelCodes ?? []).map((c) => c.trim().toUpperCase()).filter(Boolean),
    tyre_front: g.tyreFront ?? null,
    tyre_rear: g.tyreRear ?? null,
    wheel_size_in: g.wheelSize ?? null,
    wheel_size_rear_in: g.wheelSizeRear ?? null,
  };
}

/** Interior and body colours of a grade; left out of the update when the file doesn't have them, so admin edits stay. */
function gradeExtraColumns(gr: JsonGrade) {
  return {
    ...(gr.interior !== undefined
      ? { seat_material: gr.interior.seatMaterial ? loc(gr.interior.seatMaterial) : null, interior_colour: gr.interior.colour ? loc(gr.interior.colour) : null }
      : {}),
    ...(gr.colours !== undefined
      ? { colours: gr.colours.map((c) => ({ ja: c.ja, ...(c.en ? { en: c.en } : {}), ...(c.code ? { code: c.code.toUpperCase() } : {}), ...(c.option ? { option: true } : {}) })) }
      : {}),
  };
}

const VARIANT_KEYS = Object.keys(variantColumns({}));

function priceColumns(g: JsonGeneration, existing: Record<string, unknown> | null) {
  if (g.priceRange === undefined) return {};
  const min = g.priceRange?.minLkr ?? null;
  const max = g.priceRange?.maxLkr ?? null;
  if (!min && !max) return { price_min_lkr: null, price_max_lkr: null, price_updated_on: null };
  const samePrice = existing && num(existing.price_min_lkr) === min && num(existing.price_max_lkr) === max;
  // Keep the old date when the price didn't change and the file gives none
  const date = g.priceRange?.updated ?? (samePrice ? ((existing.price_updated_on as string | null) ?? today) : today);
  return { price_min_lkr: min, price_max_lkr: max, price_updated_on: date };
}

function cellFor(v: FeatureValue): { kind: "yes" | "no" | "text"; text: Localized } | null {
  if (v === null || v === undefined) return null;
  if (v === true) return { kind: "yes", text: { en: "" } };
  if (v === false) return { kind: "no", text: { en: "" } };
  return { kind: "text", text: loc(v) };
}

async function importFile(db: SupabaseClient, name: string, file: SpecFile) {
  console.log(`\n${name}: ${file.brand} ${file.model}`);

  // Brand (matched by name, case-insensitive)
  const brands = check(await db.from("car_brands").select("id, name, slug"), "read brands") as { id: string; name: string; slug: string }[];
  let brand = brands.find((b) => b.name.toLowerCase() === file.brand.trim().toLowerCase());
  if (!brand) {
    brand = check(
      await db.from("car_brands").insert({ name: file.brand.trim(), slug: slugify(file.brand), sort_order: brands.length + 1 }).select("id, name, slug").single(),
      "insert brand",
    ) as { id: string; name: string; slug: string };
    console.log(`  + brand ${brand.name}`);
  }

  // Model (matched by brand + name)
  const modelSlug = file.slug ?? slugify(`${brand.slug} ${file.model}`);
  const models = check(await db.from("car_models").select("id, brand_id, name, slug, tagline, data_status").eq("brand_id", brand.id), "read models") as {
    id: string;
    brand_id: string;
    name: string;
    slug: string;
    tagline: unknown;
    data_status: string;
  }[];
  const existingModel = models.find((m) => m.name.toLowerCase() === file.model.trim().toLowerCase()) ?? null;
  const model = await upsertRow(
    db,
    "car_models",
    existingModel,
    { brand_id: brand.id, name: file.model.trim(), slug: modelSlug, ...(file.tagline !== undefined ? { tagline: loc(file.tagline) } : {}) },
    stats.models,
    `${file.brand} ${file.model}`,
  );

  const gens = check(await db.from("car_generations").select("*").eq("model_id", model.id), "read generations") as Record<string, unknown>[];
  for (const [gi, g] of file.generations.entries()) {
    const genLabel = `${file.brand} ${file.model} ${g.code}`;
    const existingGen = gens.find((x) => String(x.code).toLowerCase() === g.code.trim().toLowerCase()) ?? null;
    const gen = await upsertRow(
      db,
      "car_generations",
      existingGen,
      {
        model_id: model.id,
        code: g.code.trim(),
        slug: g.slug ?? slugify(`${modelSlug} ${g.code}`),
        chassis_codes: g.chassisCodes ?? [],
        local_name: g.localName ?? null,
        production_start: g.productionStart ?? null,
        production_end: g.productionEnd ?? null,
        body_type: g.bodyType ?? null,
        sort_order: gi + 1,
        // Price, pros and cons are often kept up to date in the admin panel:
        // only change them when the file has them.
        ...priceColumns(g, existingGen),
        ...(g.pros !== undefined ? { pros: g.pros.map(loc) } : {}),
        ...(g.cons !== undefined ? { cons: g.cons.map(loc) } : {}),
      },
      stats.generations,
      genLabel,
    );

    // Features (matched by key)
    const order: Record<string, number> = {};
    const featureRows = (g.features ?? []).map((f) => ({
      generation_id: gen.id,
      key: f.key,
      section: f.section,
      label: loc(f.label),
      sort_order: (order[f.section] = (order[f.section] ?? 0) + 1),
    }));
    const existingFeatures = check(await db.from("car_features").select("id, key, section, label, sort_order").eq("generation_id", gen.id), "read features") as {
      id: string;
      key: string;
      section: string;
      label: unknown;
      sort_order: number;
    }[];
    const featuresChanged = featureRows.some((f) => {
      const e = existingFeatures.find((x) => x.key === f.key);
      return !e || !same({ s: e.section, l: e.label, o: e.sort_order }, { s: f.section, l: f.label, o: f.sort_order });
    });
    const featureIds = new Map(existingFeatures.map((f) => [f.key, f.id]));
    if (featureRows.length && featuresChanged) {
      const saved = check(await db.from("car_features").upsert(featureRows, { onConflict: "generation_id,key" }).select("id, key"), "save features") as { id: string; key: string }[];
      for (const f of saved) featureIds.set(f.key, f.id);
    }

    // Grades (matched by name)
    const grades = check(await db.from("car_grades").select("*").eq("generation_id", gen.id), "read grades") as Record<string, unknown>[];
    const slugs = new Set(grades.map((x) => String(x.slug)));
    for (const [ri, gr] of g.grades.entries()) {
      const existing = grades.find((x) => String(x.name).toLowerCase() === gr.name.trim().toLowerCase()) ?? null;
      let slug = existing ? String(existing.slug) : slugify(gr.name) || "grade";
      if (!existing) {
        for (let n = 2; slugs.has(slug); n++) slug = `${slugify(gr.name) || "grade"}-${n}`;
        slugs.add(slug);
      }

      // Feature values defined in the file for this generation's features
      const wantCells = new Map<string, { kind: string; text: Localized } | null>();
      for (const f of g.features ?? []) wantCells.set(featureIds.get(f.key)!, cellFor(gr.features?.[f.key] ?? null));
      let cellsChanged = false;
      if (existing) {
        const have = check(await db.from("car_grade_features").select("feature_id, kind, text").eq("grade_id", existing.id as string), "read feature values") as {
          feature_id: string;
          kind: string;
          text: Localized;
        }[];
        for (const [fid, want] of wantCells) {
          const h = have.find((x) => x.feature_id === fid);
          const norm = (c: { kind: string; text: Localized } | null | undefined) => (c ? { kind: c.kind, text: c.kind === "text" ? loc(c.text) : null } : null);
          if (!same(norm(h), norm(want))) cellsChanged = true;
        }
      }

      // Variants: compared as a set, by name and specs
      const wantVariants = gr.variants.map((v, vi) => ({ name: variantName(v), ...variantColumns(v), sort_order: vi + 1 }));
      let variantsChanged = !existing;
      if (existing) {
        const have = check(await db.from("car_grade_variants").select(`name, sort_order, ${VARIANT_KEYS.join(", ")}`).eq("grade_id", existing.id as string), "read variants") as unknown as Record<
          string,
          unknown
        >[];
        const key = (r: Record<string, unknown>) => stable(Object.fromEntries(["name", "sort_order", ...VARIANT_KEYS].map((k) => [k, typeof r[k] === "string" && k !== "name" && !isNaN(Number(r[k])) && r[k] !== "" ? Number(r[k]) : (r[k] ?? null)])));
        variantsChanged = have.length !== wantVariants.length || have.map(key).sort().join() !== wantVariants.map(key).sort().join();
      }

      const row = await upsertRow(
        db,
        "car_grades",
        existing,
        { generation_id: gen.id, name: gr.name.trim(), slug, sort_order: ri + 1, ...(gr.description !== undefined ? { description: loc(gr.description) } : {}), ...gradeExtraColumns(gr) },
        stats.grades,
        `${genLabel} ${gr.name.trim()}`,
        cellsChanged || variantsChanged,
      );

      if (variantsChanged) {
        check(await db.from("car_grade_variants").delete().eq("grade_id", row.id), "clear variants");
        check(await db.from("car_grade_variants").insert(wantVariants.map((v) => ({ ...v, grade_id: row.id }))), "save variants");
        stats.variants += wantVariants.length;
      }

      if (row.changed && wantCells.size) {
        const ids = [...wantCells.keys()];
        check(await db.from("car_grade_features").delete().eq("grade_id", row.id).in("feature_id", ids), "clear feature values");
        const cells = [...wantCells.entries()].filter(([, c]) => c).map(([fid, c]) => ({ grade_id: row.id, feature_id: fid, kind: c!.kind, text: c!.text }));
        if (cells.length) check(await db.from("car_grade_features").insert(cells), "save feature values");
      }

      const photosChanged = await syncImages(db, { column: "grade_id", id: row.id }, gr.images ?? [], `${genLabel} ${gr.name}`);
      if (photosChanged) notePublished(existing, `${genLabel} ${gr.name.trim()}`);
    }

    if (PRUNE) {
      const keep = new Set(g.grades.map((x) => x.name.trim().toLowerCase()));
      const gone = grades.filter((x) => !keep.has(String(x.name).toLowerCase()));
      if (gone.length) {
        check(await db.from("car_grades").delete().in("id", gone.map((x) => x.id as string)), "delete old grades");
        stats.pruned += gone.length;
        console.log(`  - ${g.code}: deleted ${gone.length} grade(s) no longer in the file`);
      }
      const keys = new Set((g.features ?? []).map((f) => f.key));
      const oldFeatures = existingFeatures.filter((f) => !keys.has(f.key));
      if (oldFeatures.length) {
        check(await db.from("car_features").delete().in("id", oldFeatures.map((f) => f.id)), "delete old features");
        console.log(`  - ${g.code}: deleted ${oldFeatures.length} feature(s) no longer in the file`);
      }
    }

    const photosChanged = await syncImages(db, { column: "generation_id", id: gen.id }, g.images ?? [], genLabel);
    if (photosChanged || featuresChanged) notePublished(existingGen, genLabel);
    console.log(`  ${g.code}: ${g.grades.length} grades, ${(g.features ?? []).length} features`);
  }
}

// ---------------------------------------------------------------------------

async function main() {
  const { files, bad, total } = await readFiles();
  if (total === 0) {
    console.log("No spec files in data/vehicle-specs/ yet. See data/vehicle-specs/README.md for the format.");
    return;
  }
  if (bad) {
    console.error(`\n${bad} of ${total} file(s) have mistakes. Nothing was imported. Fix them and run again.`);
    process.exit(1);
  }
  if (DRY) {
    console.log(`\nAll ${total} file(s) are valid. Dry run: nothing was imported.`);
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
    process.exit(1);
  }
  const db = createClient(url, key, { auth: { persistSession: false } });
  console.log(`\nImporting ${files.length} file(s) into ${url} …`);
  for (const f of files) {
    try {
      await importFile(db, f.name, f.data);
    } catch (e) {
      warn(`${f.name}: ${(e as Error).message}`);
    }
  }

  const c = (x: Counts) => `${x.created} new, ${x.updated} updated, ${x.unchanged} unchanged`;
  console.log(`\nModels:      ${c(stats.models)}`);
  console.log(`Generations: ${c(stats.generations)}`);
  console.log(`Grades:      ${c(stats.grades)}${stats.pruned ? `, ${stats.pruned} deleted (--prune)` : ""}`);
  console.log(`Variants:    ${stats.variants} written`);
  console.log(
    `Photos:      ${stats.images.downloaded} downloaded, ${stats.images.existing} already there${stats.images.skipped ? `, ${stats.images.skipped} skipped (--no-images)` : ""}${stats.images.failed ? `, ${stats.images.failed} failed` : ""}`,
  );
  const pub = [...stats.publishedChanged];
  if (pub.length) {
    console.log(`\n${pub.length} published item(s) changed and stay published:`);
    for (const p of pub.slice(0, 50)) console.log(`  - ${p}`);
    if (pub.length > 50) console.log(`  … and ${pub.length - 50} more`);
  }
  console.log("\nNew data is in “Needs review”: check it in Admin › Dashboard or Models & grades, then publish. Existing items kept their status.");
  if (warnings) {
    console.warn(`\n${warnings} problem(s) above.`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
