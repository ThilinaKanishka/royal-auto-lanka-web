import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized } from "@/lib/i18n-content";
import type { Fuel } from "@/lib/vehicles";
import {
  generationLabel,
  generationPath,
  type BodyType,
  type CatalogBrand,
  type GenerationDetail,
  type GenerationInfo,
  type CatalogGeneration,
  type CatalogModel,
  type GradeSpecs,
  type ImageCategory,
  type SpecCell,
  type SpecFeatureSection,
  type SpecImage,
  type SpecVariant,
} from "@/lib/specs";

/**
 * Every row of a query, 1000 at a time (the API returns at most 1000 rows per
 * request, and there are more grades than that). `make` builds the query and
 * must have a stable order.
 */
export async function selectAll<T>(make: () => { range: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }> }) {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await make().range(from, from + 999);
    if (error) return { data: null, error };
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return { data: out, error: null };
  }
}

/** Cache tag: every admin change to specs calls updateTag(SPECS_TAG). */
export const SPECS_TAG = "vehicle-specs";

export const GRADE_COLUMNS = "id, generation_id, name, slug, description, sort_order, data_status";
export const VARIANT_COLUMNS =
  "id, grade_id, name, engine_code, engine_cc, fuel_type, transmission, drive_type, power_kw, torque_nm, fuel_economy_kmpl, fuel_economy_mode, length_mm, width_mm, height_mm, wheelbase_mm, weight_kg, seats, boot_l, sort_order";
export const GENERATION_COLUMNS =
  "id, model_id, code, slug, chassis_codes, local_name, production_start, production_end, body_type, price_min_lkr, price_max_lkr, price_updated_on, pros, cons, sort_order, data_status";
const IMAGE_COLUMNS = "id, generation_id, grade_id, category, url, credit, license, sort_order";

export type GradeRow = { id: string; generation_id: string; name: string; slug: string; description: unknown; sort_order: number; data_status: string };

export type VariantRow = {
  id: string;
  grade_id: string;
  name: string;
  engine_code: string | null;
  engine_cc: number | null;
  fuel_type: string | null;
  transmission: string | null;
  drive_type: string | null;
  power_kw: number | string | null;
  torque_nm: number | string | null;
  fuel_economy_kmpl: number | string | null;
  fuel_economy_mode: string | null;
  length_mm: number | null;
  width_mm: number | null;
  height_mm: number | null;
  wheelbase_mm: number | null;
  weight_kg: number | null;
  seats: number | null;
  boot_l: number | null;
  sort_order: number;
};

export type GenerationRow = {
  id: string;
  model_id: string;
  code: string;
  slug: string;
  chassis_codes: string[];
  local_name: string | null;
  production_start: number | null;
  production_end: number | null;
  body_type: string | null;
  price_min_lkr: number | string | null;
  price_max_lkr: number | string | null;
  price_updated_on: string | null;
  pros: unknown;
  cons: unknown;
  sort_order: number;
  data_status: string;
};

type ImageRow = { id: string; generation_id: string | null; grade_id: string | null; category: string; url: string; credit: string | null; license: string | null; sort_order: number };

/** jsonb list of { en, si, ta } (pros and cons); anything else is dropped. */
export const toLocalizedList = (v: unknown) => (Array.isArray(v) ? v.map(toLocalized).filter((x) => x.en.trim()) : []);

const num = (v: unknown) => (v === null || v === undefined || v === "" ? null : Number(v));

export function rowToSpecs(r: VariantRow): GradeSpecs {
  return {
    engineCode: r.engine_code,
    engineCc: r.engine_cc,
    fuelType: r.fuel_type as GradeSpecs["fuelType"],
    transmission: r.transmission as GradeSpecs["transmission"],
    driveType: r.drive_type as GradeSpecs["driveType"],
    powerKw: num(r.power_kw),
    torqueNm: num(r.torque_nm),
    economyKmpl: num(r.fuel_economy_kmpl),
    economyMode: r.fuel_economy_mode as GradeSpecs["economyMode"],
    lengthMm: r.length_mm,
    widthMm: r.width_mm,
    heightMm: r.height_mm,
    wheelbaseMm: r.wheelbase_mm,
    weightKg: r.weight_kg,
    seats: r.seats,
    bootL: r.boot_l,
  };
}

export const rowToVariant = (r: VariantRow): SpecVariant => ({ id: r.id, name: r.name, specs: rowToSpecs(r) });

export function rowToGeneration(g: GenerationRow): GenerationInfo {
  return {
    id: g.id,
    code: g.code,
    slug: g.slug,
    chassisCodes: g.chassis_codes ?? [],
    localName: g.local_name,
    start: g.production_start,
    end: g.production_end,
    bodyType: g.body_type as BodyType | null,
    priceMinLkr: num(g.price_min_lkr),
    priceMaxLkr: num(g.price_max_lkr),
    priceUpdatedOn: g.price_updated_on,
    pros: toLocalizedList(g.pros),
    cons: toLocalizedList(g.cons),
  };
}

const toImage = (i: ImageRow): SpecImage => ({ id: i.id, url: i.url, category: i.category as ImageCategory, credit: i.credit, license: i.license });
const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;
const EXTERIOR = ["exterior_front", "exterior_side", "exterior_rear"];
const later = (a: string, b: string) => (a > b ? a : b);

/**
 * Published brands → models → generations (only generations with at least
 * one published grade), newest generation first. Each model's cover is its
 * newest generation's first exterior photo.
 */
export const getSpecCatalog = unstable_cache(
  async (): Promise<CatalogBrand[]> => {
    const db = createPublicClient();
    const [brands, models, gens, grades, images] = await Promise.all([
      db.from("car_brands").select("id, name, slug, sort_order").order("sort_order").order("name"),
      db.from("car_models").select("id, brand_id, name, slug, tagline, sort_order").order("sort_order").order("name"),
      selectAll(() => db.from("car_generations").select(`${GENERATION_COLUMNS}, updated_at`).order("id")),
      selectAll(() => db.from("car_grades").select("id, generation_id, updated_at").order("id")),
      selectAll(() => db.from("car_spec_images").select("generation_id, grade_id, category, url, sort_order").order("sort_order").order("id")),
    ]);
    const error = brands.error ?? models.error ?? gens.error ?? grades.error ?? images.error;
    if (error) throw new Error(`Could not load vehicle specs: ${error.message}`);

    const gradeCount = new Map<string, number>();
    const gradeGen = new Map<string, string>();
    const updated = new Map<string, string>();
    for (const g of grades.data ?? []) {
      gradeCount.set(g.generation_id, (gradeCount.get(g.generation_id) ?? 0) + 1);
      gradeGen.set(g.id, g.generation_id);
      updated.set(g.generation_id, later(updated.get(g.generation_id) ?? "", g.updated_at));
    }
    // Cover: the generation's first exterior photo, else any grade's
    const cover = new Map<string, { url: string; own: boolean }>();
    for (const i of (images.data ?? []).filter((x) => EXTERIOR.includes(x.category))) {
      const gen = i.generation_id ?? gradeGen.get(i.grade_id ?? "");
      if (!gen) continue;
      const own = Boolean(i.generation_id);
      const cur = cover.get(gen);
      if (!cur || (own && !cur.own)) cover.set(gen, { url: i.url, own });
    }

    const genRows = (gens.data ?? []) as (GenerationRow & { updated_at: string })[];
    return (brands.data ?? [])
      .map((b) => ({
        name: b.name,
        slug: b.slug,
        models: (models.data ?? [])
          .filter((m) => m.brand_id === b.id)
          .map((m): CatalogModel => {
            const generations: CatalogGeneration[] = genRows
              .filter((g) => g.model_id === m.id && (gradeCount.get(g.id) ?? 0) > 0)
              .sort((a, c) => (c.production_start ?? 0) - (a.production_start ?? 0) || a.sort_order - c.sort_order)
              .map((g) => ({
                ...rowToGeneration(g),
                gradeCount: gradeCount.get(g.id) ?? 0,
                cover: cover.get(g.id)?.url ?? null,
                updatedAt: later(g.updated_at, updated.get(g.id) ?? ""),
              }));
            return { name: m.name, slug: m.slug, tagline: toLocalized(m.tagline), cover: generations.find((g) => g.cover)?.cover ?? null, generations };
          })
          .filter((m) => m.generations.length > 0),
      }))
      .filter((b) => b.models.length > 0);
  },
  ["specs:catalog"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);

/** Everything about one published generation: grades with variants, features and photos. */
export const getGenerationDetail = unstable_cache(
  async (slug: string): Promise<GenerationDetail | null> => {
    const db = createPublicClient();
    const { data: gen, error } = await db.from("car_generations").select(GENERATION_COLUMNS).eq("slug", slug).maybeSingle();
    if (error) throw new Error(`Could not load generation: ${error.message}`);
    if (!gen) return null;
    const { data: model } = await db.from("car_models").select("id, brand_id, name, slug").eq("id", gen.model_id).maybeSingle();
    if (!model) return null;

    const [brand, grades, features] = await Promise.all([
      db.from("car_brands").select("name, slug").eq("id", model.brand_id).single(),
      db.from("car_grades").select(GRADE_COLUMNS).eq("generation_id", gen.id).order("sort_order").order("name"),
      db.from("car_features").select("id, key, section, label, sort_order").eq("generation_id", gen.id).order("sort_order"),
    ]);
    const e2 = brand.error ?? grades.error ?? features.error;
    if (e2) throw new Error(`Could not load grades: ${e2.message}`);
    const gradeRows = (grades.data ?? []) as GradeRow[];
    const gradeIds = gradeRows.map((g) => g.id);
    const none = Promise.resolve({ data: [], error: null });

    const [variants, cells, images] = await Promise.all([
      gradeIds.length ? db.from("car_grade_variants").select(VARIANT_COLUMNS).in("grade_id", gradeIds).order("sort_order") : none,
      gradeIds.length ? db.from("car_grade_features").select("grade_id, feature_id, kind, text").in("grade_id", gradeIds) : none,
      db
        .from("car_spec_images")
        .select(IMAGE_COLUMNS)
        .or(gradeIds.length ? `generation_id.eq.${gen.id},grade_id.in.(${gradeIds.join(",")})` : `generation_id.eq.${gen.id}`),
    ]);
    const e3 = variants.error ?? cells.error ?? images.error;
    if (e3) throw new Error(`Could not load grade details: ${e3.message}`);

    const imageRows = ((images.data ?? []) as ImageRow[]).sort(bySort);
    const variantRows = (variants.data ?? []) as VariantRow[];
    const values: Record<string, SpecCell> = {};
    for (const c of cells.data ?? []) values[`${c.feature_id}:${c.grade_id}`] = { kind: c.kind as SpecCell["kind"], text: toLocalized(c.text) };

    return {
      brand: brand.data!,
      model: { name: model.name, slug: model.slug },
      generation: rowToGeneration(gen as GenerationRow),
      images: imageRows.filter((i) => i.generation_id === gen.id).map(toImage),
      grades: gradeRows.map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        description: toLocalized(g.description),
        images: imageRows.filter((i) => i.grade_id === g.id).map(toImage),
        variants: variantRows.filter((v) => v.grade_id === g.id).map(rowToVariant),
      })),
      features: (features.data ?? []).map((f) => ({ id: f.id, key: f.key, section: f.section as SpecFeatureSection, label: toLocalized(f.label) })),
      values,
    };
  },
  ["specs:generation"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);

export type ModelPage = {
  brand: { name: string; slug: string };
  model: CatalogModel;
  /** the generation shown (the newest unless one was chosen) */
  current: GenerationDetail;
};

/** A model's page: its published generations and the chosen one in full. `path` is e.g. "xp90". */
export async function getModelPage(modelSlug: string, path?: string): Promise<ModelPage | null> {
  const catalog = await getSpecCatalog();
  for (const b of catalog)
    for (const m of b.models) {
      if (m.slug !== modelSlug) continue;
      const gen = path ? m.generations.find((g) => generationPath(m.slug, g.slug) === path) : m.generations[0];
      if (!gen) return null;
      const current = await getGenerationDetail(gen.slug);
      return current ? { brand: { name: b.name, slug: b.slug }, model: m, current } : null;
    }
  return null;
}

export type EconomyOption = { id: string; label: string; fuel: Fuel | null; kmpl: number | null };

/** Published grade variants with a fuel economy figure, for the Fuel Calculator. */
export const getEconomyOptions = unstable_cache(
  async (): Promise<EconomyOption[]> => {
    const catalog = await getSpecCatalog();
    const db = createPublicClient();
    const [grades, variants] = await Promise.all([
      selectAll(() => db.from("car_grades").select("id, generation_id, name, slug").order("sort_order").order("id")),
      selectAll(() =>
        db
          .from("car_grade_variants")
          .select("id, grade_id, name, fuel_type, fuel_economy_kmpl, fuel_economy_mode")
          .not("fuel_economy_kmpl", "is", null)
          .order("sort_order")
          .order("id"),
      ),
    ]);
    const error = grades.error ?? variants.error;
    if (error) throw new Error(error.message);
    const out: EconomyOption[] = [];
    for (const b of catalog)
      for (const m of b.models)
        for (const g of m.generations)
          for (const gr of (grades.data ?? []).filter((x) => x.generation_id === g.id))
            for (const v of (variants.data ?? []).filter((x) => x.grade_id === gr.id)) {
              const fuel = v.fuel_type === "plugin_hybrid" ? "hybrid" : (v.fuel_type as Fuel | null);
              out.push({
                id: v.id,
                label: `${b.name} ${m.name} ${generationLabel(g)} ${gr.name} – ${v.name}${v.fuel_economy_mode ? ` (${v.fuel_economy_mode})` : ""}`,
                fuel,
                kmpl: Number(v.fuel_economy_kmpl),
              });
            }
    return out;
  },
  ["specs:economy"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);
