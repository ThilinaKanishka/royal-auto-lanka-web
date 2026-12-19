import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localeUrl } from "@/lib/seo";
import { getAllVehicles } from "@/lib/data/vehicles";
import { getArticleSummaries } from "@/lib/data/articles";
import { generationPath } from "@/lib/specs";
import { getSpecCatalog } from "@/lib/data/specs";
import { TOOLS } from "@/lib/tools";

/** /sitemap.xml — every page in every language, with hreflang alternates */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap =>
    routing.locales.map((locale) => ({
      url: localeUrl(locale, path),
      lastModified: lastModified ? new Date(lastModified) : new Date(),
      changeFrequency: "weekly",
      priority,
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, localeUrl(l, path)])),
      },
    }));

  return [
    ...entry("", 1),
    ...entry("/inventory", 0.9),
    ...(await getAllVehicles().catch(() => [])).flatMap((v) => entry(`/inventory/${v.slug}`, v.sold ? 0.4 : 0.8, v.updatedAt)),
    ...entry("/find-a-vehicle", 0.7),
    ...entry("/sell-your-vehicle", 0.7),
    ...entry("/happy-customers", 0.6),
    ...entry("/tools", 0.7),
    ...TOOLS.flatMap((t) => entry(t.path, 0.7)),
    ...(await getSpecCatalog().catch(() => [])).flatMap((b) => b.models.flatMap((m) => m.generations.flatMap((g, i) => entry(i === 0 ? `/tools/grade-comparison/${m.slug}` : `/tools/grade-comparison/${m.slug}/${generationPath(m.slug, g.slug)}`, i === 0 ? 0.6 : 0.5, g.updatedAt)))),
    ...entry("/articles", 0.7),
    ...(await getArticleSummaries().catch(() => [])).flatMap((a) => entry(`/articles/${a.slug}`, 0.6, a.updatedAt)),
    ...entry("/privacy", 0.2),
  ];
}
