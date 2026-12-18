import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { getSpecCatalog, SPECS_TAG } from "@/lib/data/specs";
import { getSetting } from "@/lib/data/tools";
import { generationLabel, generationPath, yearRange, type SpecFuel } from "@/lib/specs";
import { toFinderSettings, type FinderCandidate, type FinderSettings } from "@/lib/car-finder";

type SummaryRow = {
  generation_id: string;
  seats_max: number | null;
  fuels: string[] | null;
  best_kmpl: number | string | null;
  has_4wd: boolean | null;
  max_cc: number | null;
};

/** Every published generation, summed up for the quiz (cached; refreshed when specs change). */
export const getFinderCandidates = unstable_cache(
  async (): Promise<FinderCandidate[]> => {
    const catalog = await getSpecCatalog();
    // The view has one row per generation; read it in pages of 1000 (the API limit)
    const rows: SummaryRow[] = [];
    const db = createPublicClient();
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db
        .from("car_finder_generations")
        .select("generation_id, seats_max, fuels, best_kmpl, has_4wd, max_cc")
        .range(from, from + 999);
      if (error) throw new Error(`Could not load the car finder data: ${error.message}`);
      rows.push(...((data ?? []) as SummaryRow[]));
      if (!data || data.length < 1000) break;
    }
    const byGen = new Map(rows.map((r) => [r.generation_id, r]));

    const out: FinderCandidate[] = [];
    for (const b of catalog)
      for (const m of b.models)
        for (const g of m.generations) {
          const r = byGen.get(g.id);
          out.push({
            brand: b.name,
            model: m.name,
            modelSlug: m.slug,
            href: `/tools/grade-comparison/${m.slug}/${generationPath(m.slug, g.slug)}`,
            label: generationLabel(g),
            years: g.start ? yearRange(g.start, g.end, "") : "",
            start: g.start,
            bodyType: g.bodyType,
            priceMin: g.priceMinLkr,
            priceMax: g.priceMaxLkr,
            seatsMax: r?.seats_max ?? null,
            fuels: (r?.fuels ?? []) as SpecFuel[],
            bestKmpl: r?.best_kmpl == null ? null : Number(r.best_kmpl),
            has4wd: Boolean(r?.has_4wd),
            maxCc: r?.max_cc ?? null,
            cover: g.cover,
          });
        }
    return out;
  },
  ["finder:candidates"],
  { tags: [SPECS_TAG], revalidate: 3600 },
);

export async function getFinderSettings(): Promise<FinderSettings> {
  const s = await getSetting("car_finder").catch(() => null);
  return toFinderSettings(s?.value);
}
