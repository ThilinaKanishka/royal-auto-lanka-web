/** Builds the assistant catalog from data/vehicle-specs/*.json (the same data the import loads). */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Catalog, CatModel, CatFeature } from "../../lib/assistant/parser";

const slugify = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

type Json = {
  brand: string;
  model: string;
  slug?: string;
  generations: {
    code: string;
    slug?: string;
    chassisCodes?: string[];
    localName?: string;
    productionStart?: number;
    productionEnd?: number;
    bodyType?: string;
    features?: { key: string; label: { en: string; si?: string; ta?: string } }[];
    grades?: { name: string }[];
  }[];
};

export function catalogFromFiles(dir = join(process.cwd(), "data", "vehicle-specs")): Catalog {
  const models: CatModel[] = [];
  const features = new Map<string, CatFeature>();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || f === "schema.json") continue;
    const j = JSON.parse(readFileSync(join(dir, f), "utf8")) as Json;
    const slug = j.slug ?? slugify(`${j.brand} ${j.model}`);
    const generations = j.generations
      .filter((g) => g.grades?.length)
      .map((g) => {
        const gslug = g.slug ?? slugify(`${slug} ${g.code}`);
        for (const ft of g.features ?? []) if (!features.has(ft.key)) features.set(ft.key, { key: ft.key, label: ft.label });
        return {
          id: gslug,
          slug: gslug,
          code: g.code,
          chassisCodes: g.chassisCodes ?? [],
          localName: g.localName ?? null,
          start: g.productionStart ?? null,
          end: g.productionEnd ?? null,
          bodyType: g.bodyType ?? null,
          grades: (g.grades ?? []).map((gr) => ({ slug: slugify(gr.name), name: gr.name })),
        };
      })
      .sort((a, b) => (b.start ?? 0) - (a.start ?? 0));
    if (generations.length) models.push({ slug, name: j.model, brand: j.brand, brandSlug: slugify(j.brand), generations });
  }
  return { models, features: [...features.values()] };
}
