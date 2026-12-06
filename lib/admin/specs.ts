import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import { GENERATION_COLUMNS, GRADE_COLUMNS, VARIANT_COLUMNS, type GenerationRow, type GradeRow, type VariantRow } from "@/lib/data/specs";
import { generationLabel, type DataStatus, type ImageCategory, type SpecFeatureSection } from "@/lib/specs";

export type AdminSpecImage = { id: string; url: string; category: ImageCategory; credit: string; license: string };

export type AdminModelSummary = {
  id: string;
  name: string;
  slug: string;
  data_status: DataStatus;
  generations: number;
  grades: number;
  needsReview: number;
};
export type AdminSpecBrand = { id: string; name: string; slug: string; models: AdminModelSummary[] };

/** Brands with their models and how much of each is still waiting for review. */
export async function listSpecTree(): Promise<AdminSpecBrand[]> {
  const db = await createSessionClient();
  const [brands, models, gens, grades] = await Promise.all([
    db.from("car_brands").select("id, name, slug").order("sort_order").order("name"),
    db.from("car_models").select("id, brand_id, name, slug, data_status").order("sort_order").order("name"),
    db.from("car_generations").select("id, model_id, data_status"),
    db.from("car_grades").select("generation_id, data_status"),
  ]);
  const error = brands.error ?? models.error ?? gens.error ?? grades.error;
  if (error) throw new Error(error.message);
  const genModel = new Map((gens.data ?? []).map((g) => [g.id, g.model_id]));
  return (brands.data ?? []).map((b) => ({
    ...b,
    models: (models.data ?? [])
      .filter((m) => m.brand_id === b.id)
      .map((m) => {
        const mg = (gens.data ?? []).filter((g) => g.model_id === m.id);
        const mgr = (grades.data ?? []).filter((g) => genModel.get(g.generation_id) === m.id);
        return {
          id: m.id,
          name: m.name,
          slug: m.slug,
          data_status: m.data_status as DataStatus,
          generations: mg.length,
          grades: mgr.length,
          needsReview:
            (m.data_status === "needs_review" ? 1 : 0) +
            mg.filter((g) => g.data_status === "needs_review").length +
            mgr.filter((g) => g.data_status === "needs_review").length,
        };
      }),
  }));
}

/** A grade card in the admin: photo, name, description and status. */
export type AdminGradeCard = { id: string; name: string; description: Localized; data_status: DataStatus; variants: number; photo: string | null };
export type AdminGenerationSummary = GenerationRow & { grades: AdminGradeCard[]; needsReview: number; cover: string | null };

const firstPhoto = (rows: { url: string; category: string }[]) => rows.find((i) => i.category.startsWith("exterior"))?.url ?? rows[0]?.url ?? null;

/** Grade cards of some generations (with the generation photo when a grade has none). */
async function gradeCards(generationIds: string[], covers: Map<string, string | null>) {
  if (!generationIds.length) return new Map<string, AdminGradeCard[]>();
  const db = await createSessionClient();
  const { data: grades } = await db.from("car_grades").select(GRADE_COLUMNS).in("generation_id", generationIds).order("sort_order").order("name");
  const ids = (grades ?? []).map((g) => g.id);
  const [variants, images] = ids.length
    ? await Promise.all([
        db.from("car_grade_variants").select("grade_id").in("grade_id", ids),
        db.from("car_spec_images").select("grade_id, url, category, sort_order").in("grade_id", ids).order("sort_order"),
      ])
    : [{ data: [] as { grade_id: string }[] }, { data: [] as { grade_id: string; url: string; category: string }[] }];
  const out = new Map<string, AdminGradeCard[]>();
  for (const g of (grades ?? []) as GradeRow[]) {
    const list = out.get(g.generation_id) ?? [];
    list.push({
      id: g.id,
      name: g.name,
      description: toLocalized(g.description),
      data_status: g.data_status as DataStatus,
      variants: (variants.data ?? []).filter((v) => v.grade_id === g.id).length,
      photo: firstPhoto((images.data ?? []).filter((i) => i.grade_id === g.id)) ?? covers.get(g.generation_id) ?? null,
    });
    out.set(g.generation_id, list);
  }
  return out;
}

export async function getModelAdmin(id: string) {
  const db = await createSessionClient();
  const { data: model } = await db.from("car_models").select("id, brand_id, name, slug, tagline, data_status, updated_at").eq("id", id).maybeSingle();
  if (!model) return null;
  const [brand, gens] = await Promise.all([
    db.from("car_brands").select("id, name").eq("id", model.brand_id).single(),
    db.from("car_generations").select(GENERATION_COLUMNS).eq("model_id", id).order("production_start", { ascending: false, nullsFirst: false }),
  ]);
  const genRows = (gens.data ?? []) as GenerationRow[];
  const ids = genRows.map((g) => g.id);
  const { data: images } = ids.length
    ? await db.from("car_spec_images").select("generation_id, url, category, sort_order").in("generation_id", ids).order("sort_order")
    : { data: [] as { generation_id: string; url: string; category: string }[] };
  const covers = new Map(genRows.map((g) => [g.id, firstPhoto((images ?? []).filter((i) => i.generation_id === g.id))]));
  const cards = await gradeCards(ids, covers);
  const generations: AdminGenerationSummary[] = genRows.map((g) => {
    const grades = cards.get(g.id) ?? [];
    return { ...g, grades, needsReview: grades.filter((x) => x.data_status === "needs_review").length, cover: covers.get(g.id) ?? null };
  });
  return {
    model: { ...model, tagline: toLocalized(model.tagline), data_status: model.data_status as DataStatus },
    brand: brand.data!,
    generations,
  };
}

export type AdminFeature = { id: string; key: string; section: SpecFeatureSection; label: Localized };
export type AdminCell = { featureId: string; gradeId: string; kind: "yes" | "no" | "text"; text: Localized };

async function imagesFor(column: "generation_id" | "grade_id", id: string): Promise<AdminSpecImage[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("car_spec_images").select("id, url, category, credit, license").eq(column, id).order("sort_order");
  if (error) throw new Error(error.message);
  return (data ?? []).map((i) => ({ id: i.id, url: i.url, category: i.category as ImageCategory, credit: i.credit ?? "", license: i.license ?? "" }));
}

export async function getGenerationAdmin(id: string) {
  const db = await createSessionClient();
  const { data: gen } = await db.from("car_generations").select(`${GENERATION_COLUMNS}, updated_at`).eq("id", id).maybeSingle();
  if (!gen) return null;
  const { data: model } = await db.from("car_models").select("id, brand_id, name, slug, data_status").eq("id", gen.model_id).single();
  const [brand, features, images] = await Promise.all([
    db.from("car_brands").select("name").eq("id", model!.brand_id).single(),
    db.from("car_features").select("id, key, section, label").eq("generation_id", id).order("sort_order"),
    imagesFor("generation_id", id),
  ]);
  const cards = (await gradeCards([id], new Map([[id, firstPhoto(images)]]))).get(id) ?? [];
  const gradeIds = cards.map((g) => g.id);
  const { data: cells } = gradeIds.length
    ? await db.from("car_grade_features").select("grade_id, feature_id, kind, text").in("grade_id", gradeIds)
    : { data: [] as { grade_id: string; feature_id: string; kind: string; text: unknown }[] };

  return {
    brand: brand.data!.name,
    model: { ...model!, data_status: model!.data_status as DataStatus },
    generation: { ...(gen as GenerationRow & { updated_at: string }), data_status: gen.data_status as DataStatus },
    title: `${brand.data!.name} ${model!.name} ${generationLabel({ code: gen.code, localName: gen.local_name })}`,
    images,
    grades: cards,
    features: (features.data ?? []).map((f) => ({ id: f.id, key: f.key, section: f.section as SpecFeatureSection, label: toLocalized(f.label) })),
    cells: (cells ?? []).map((c) => ({ featureId: c.feature_id, gradeId: c.grade_id, kind: c.kind as AdminCell["kind"], text: toLocalized(c.text) })),
  };
}

export async function getGradeAdmin(id: string) {
  const db = await createSessionClient();
  const { data: grade } = await db.from("car_grades").select(`${GRADE_COLUMNS}, updated_at`).eq("id", id).maybeSingle();
  if (!grade) return null;
  const { data: gen } = await db.from("car_generations").select("id, model_id, code, slug, local_name, data_status").eq("id", grade.generation_id).single();
  const { data: model } = await db.from("car_models").select("id, brand_id, name, data_status").eq("id", gen!.model_id).single();
  const [{ data: brand }, images, variants, features, cells] = await Promise.all([
    db.from("car_brands").select("name").eq("id", model!.brand_id).single(),
    imagesFor("grade_id", id),
    db.from("car_grade_variants").select(VARIANT_COLUMNS).eq("grade_id", id).order("sort_order"),
    db.from("car_features").select("id, key, section, label").eq("generation_id", gen!.id).order("sort_order"),
    db.from("car_grade_features").select("feature_id, kind, text").eq("grade_id", id),
  ]);
  return {
    grade: { ...(grade as GradeRow & { updated_at: string }), description: toLocalized(grade.description), data_status: grade.data_status as DataStatus },
    generation: gen!,
    model: model!,
    title: `${brand!.name} ${model!.name} ${generationLabel({ code: gen!.code, localName: gen!.local_name })}`,
    images,
    variants: (variants.data ?? []) as VariantRow[],
    features: (features.data ?? []).map((f) => ({ id: f.id, key: f.key, section: f.section as SpecFeatureSection, label: toLocalized(f.label) })),
    cells: (cells.data ?? []).map((c) => ({ featureId: c.feature_id, kind: c.kind as AdminCell["kind"], text: toLocalized(c.text) })),
  };
}

export type ReviewItem = {
  generationId: string;
  title: string;
  modelId: string;
  modelPending: boolean;
  generationPending: boolean;
  gradesPending: number;
  grades: number;
};

/** Everything waiting for review, grouped by generation (plus models without one). */
export async function listNeedsReview(): Promise<{ items: ReviewItem[]; models: { id: string; title: string }[] }> {
  const db = await createSessionClient();
  const [brands, models, gens, grades] = await Promise.all([
    db.from("car_brands").select("id, name"),
    db.from("car_models").select("id, brand_id, name, data_status"),
    db.from("car_generations").select("id, model_id, code, local_name, data_status, production_start"),
    db.from("car_grades").select("generation_id, data_status"),
  ]);
  const error = brands.error ?? models.error ?? gens.error ?? grades.error;
  if (error) throw new Error(error.message);
  const brandName = new Map((brands.data ?? []).map((b) => [b.id, b.name]));
  const modelById = new Map((models.data ?? []).map((m) => [m.id, m]));
  const items: ReviewItem[] = [];
  for (const g of gens.data ?? []) {
    const m = modelById.get(g.model_id);
    if (!m) continue;
    const gr = (grades.data ?? []).filter((x) => x.generation_id === g.id);
    const gradesPending = gr.filter((x) => x.data_status === "needs_review").length;
    const modelPending = m.data_status === "needs_review";
    const generationPending = g.data_status === "needs_review";
    if (!modelPending && !generationPending && !gradesPending) continue;
    items.push({
      generationId: g.id,
      title: `${brandName.get(m.brand_id) ?? ""} ${m.name} ${generationLabel({ code: g.code, localName: g.local_name })}`,
      modelId: m.id,
      modelPending,
      generationPending,
      gradesPending,
      grades: gr.length,
    });
  }
  items.sort((a, b) => a.title.localeCompare(b.title));
  const withGen = new Set((gens.data ?? []).map((g) => g.model_id));
  const lonely = (models.data ?? [])
    .filter((m) => m.data_status === "needs_review" && !withGen.has(m.id))
    .map((m) => ({ id: m.id, title: `${brandName.get(m.brand_id) ?? ""} ${m.name}` }));
  return { items, models: lonely };
}
