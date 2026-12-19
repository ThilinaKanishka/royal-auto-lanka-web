import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import { getSpecCatalog, selectAll, SPECS_TAG } from "@/lib/data/specs";
import type { Catalog, CatFeature, ExtraWord, FaqKeywords } from "@/lib/assistant/parser";

/** Cache tag: admin changes to assistant FAQ answers and synonyms call updateTag(ASSISTANT_TAG). */
export const ASSISTANT_TAG = "assistant";

/**
 * What the parser knows: published models, generations, grade names and
 * feature names. Small (names only); full specs are loaded per answer.
 */
export const getAssistantCatalog = unstable_cache(
  async (): Promise<Catalog> => {
    const db = createPublicClient();
    const [brands, grades, features] = await Promise.all([
      getSpecCatalog(),
      selectAll<{ generation_id: string; name: string; slug: string }>(() =>
        db.from("car_grades").select("generation_id, name, slug, sort_order").order("sort_order").order("id"),
      ),
      selectAll<{ key: string; label: unknown }>(() => db.from("car_features").select("key, label").order("id")),
    ]);
    const error = grades.error ?? features.error;
    if (error) throw new Error(`Could not load the assistant catalog: ${error.message}`);

    const byGen = new Map<string, { slug: string; name: string }[]>();
    for (const g of grades.data ?? []) {
      const list = byGen.get(g.generation_id) ?? [];
      list.push({ slug: g.slug, name: g.name });
      byGen.set(g.generation_id, list);
    }
    const feats = new Map<string, CatFeature>();
    for (const f of features.data ?? []) if (!feats.has(f.key)) feats.set(f.key, { key: f.key, label: toLocalized(f.label) });

    return {
      models: brands.flatMap((b) =>
        b.models.map((m) => ({
          slug: m.slug,
          name: m.name,
          brand: b.name,
          brandSlug: b.slug,
          generations: m.generations
            .map((g) => ({
              id: g.id,
              slug: g.slug,
              code: g.code,
              chassisCodes: g.chassisCodes,
              localName: g.localName,
              start: g.start,
              end: g.end,
              bodyType: g.bodyType,
              grades: byGen.get(g.id) ?? [],
            }))
            .filter((g) => g.grades.length),
        })),
      ),
      features: [...feats.values()],
    };
  },
  ["assistant:catalog"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);

export type AssistantFaq = FaqKeywords & { question: Localized; answer: Localized };

/** Admin synonyms and FAQ answers (public, active only). */
export const getAssistantWords = unstable_cache(
  async (): Promise<{ extra: ExtraWord[]; faqs: AssistantFaq[] }> => {
    const db = createPublicClient();
    const [syn, faqs] = await Promise.all([
      db.from("assistant_synonyms").select("kind, target, word").limit(5000),
      db.from("assistant_faqs").select("id, keywords, question, answer").eq("active", true).order("sort_order").limit(500),
    ]);
    // The assistant still works from the built-in words if these tables are missing
    return {
      extra: syn.error ? [] : ((syn.data ?? []) as ExtraWord[]),
      faqs: faqs.error
        ? []
        : (faqs.data ?? []).map((f) => ({ id: f.id, keywords: f.keywords ?? [], question: toLocalized(f.question), answer: toLocalized(f.answer) })),
    };
  },
  ["assistant:words"],
  { tags: [ASSISTANT_TAG], revalidate: 3600 },
);

/** Extra spec fields the public loaders don't need: model codes, tyres, wheels, colours. */
export type GenerationExtras = {
  variants: Record<string, { modelCodes: string[]; tyreFront: string | null; tyreRear: string | null; wheelIn: number | null; wheelRearIn: number | null }>;
  colours: Record<string, { name: string; code?: string; option?: boolean }[]>;
};

export const getGenerationExtras = unstable_cache(
  async (generationId: string): Promise<GenerationExtras> => {
    const db = createPublicClient();
    const { data: grades, error } = await db.from("car_grades").select("id, colours").eq("generation_id", generationId);
    if (error) throw new Error(`Could not load grades: ${error.message}`);
    const ids = (grades ?? []).map((g) => g.id);
    const { data: variants, error: e2 } = ids.length
      ? await db.from("car_grade_variants").select("id, model_codes, tyre_front, tyre_rear, wheel_size_in, wheel_size_rear_in").in("grade_id", ids)
      : { data: [], error: null };
    if (e2) throw new Error(`Could not load variants: ${e2.message}`);
    const out: GenerationExtras = { variants: {}, colours: {} };
    for (const v of variants ?? [])
      out.variants[v.id] = {
        modelCodes: v.model_codes ?? [],
        tyreFront: v.tyre_front,
        tyreRear: v.tyre_rear,
        wheelIn: v.wheel_size_in,
        wheelRearIn: v.wheel_size_rear_in,
      };
    for (const g of grades ?? []) {
      const list = Array.isArray(g.colours) ? (g.colours as { en?: string; ja?: string; code?: string; option?: boolean }[]) : [];
      out.colours[g.id] = list
        .map((c) => ({ name: (c.en || c.ja || "").trim(), ...(c.code ? { code: c.code } : {}), ...(c.option ? { option: true } : {}) }))
        .filter((c) => c.name);
    }
    return out;
  },
  ["assistant:extras"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);
