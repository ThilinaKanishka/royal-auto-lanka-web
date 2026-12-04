import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localeUrl } from "@/lib/seo";
import { getAllVehicles } from "@/lib/vehicles";

/** /sitemap.xml — every page in every language, with hreflang alternates */
export default function sitemap(): MetadataRoute.Sitemap {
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
    ...getAllVehicles().flatMap((v) => entry(`/inventory/${v.slug}`, v.sold ? 0.4 : 0.8, v.addedDate)),
  ];
}
