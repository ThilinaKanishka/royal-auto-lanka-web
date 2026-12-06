import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getSpecCatalog } from "@/lib/data/specs";
import { tr } from "@/lib/i18n-content";
import { generationLabel, yearRange } from "@/lib/specs";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import ModelCatalog, { type CatalogGroup } from "@/components/tools/ModelCatalog";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/grade-comparison">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "gradeComparison") : {};
}

export default async function GradeComparisonIndex({ params }: PageProps<"/[locale]/tools/grade-comparison">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools.grade" });
  const ts = await getTranslations({ locale, namespace: "tools.specs" });
  const catalog = await getSpecCatalog().catch(() => []);

  const groups: CatalogGroup[] = catalog.map((b) => ({
    brand: b.name,
    slug: b.slug,
    models: b.models.map((m) => {
      const starts = m.generations.map((g) => g.start).filter((y): y is number => !!y);
      const stillMade = m.generations.some((g) => g.start && !g.end);
      const ends = m.generations.map((g) => g.end).filter((y): y is number => !!y);
      const years = starts.length ? yearRange(Math.min(...starts), stillMade ? null : Math.max(...ends, ...starts), ts("present")) : "";
      return {
        name: m.name,
        slug: m.slug,
        tagline: tr(m.tagline, locale),
        cover: m.cover,
        info: [t("generationCount", { count: m.generations.length }), years].filter(Boolean).join(" · "),
        search: [b.name, m.name, ...m.generations.flatMap((g) => [g.code, g.localName ?? "", ...g.chassisCodes, generationLabel(g)])].join(" "),
      };
    }),
  }));

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "gradeComparison")} />
      <ToolHero tool="gradeComparison" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        {catalog.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{t("none")}</p>
        ) : (
          <ModelCatalog groups={groups} />
        )}
      </div>
    </>
  );
}
