import type { Metadata } from "next";
import Image from "next/image";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { getSpecCatalog } from "@/lib/data/specs";
import { generationLabel, pickerBrands, yearRange } from "@/lib/specs";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
import GenerationPicker from "@/components/tools/GenerationPicker";
import { ArrowRight } from "@/components/ui/icons";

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

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "gradeComparison")} />
      <ToolHero tool="gradeComparison" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        {catalog.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{t("none")}</p>
        ) : (
          <>
            <h2 className="display-md caps mb-6">{t("chooseModel")}</h2>
            <GenerationPicker brands={pickerBrands(catalog, ts("present"))} />

            <div className="mt-14 space-y-12">
              {catalog.map((brand) => (
                <section key={brand.slug} aria-labelledby={`brand-${brand.slug}`}>
                  <h3 id={`brand-${brand.slug}`} className="eyebrow mb-5">
                    {brand.name}
                  </h3>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {brand.models.map((m) => {
                      const cover = m.generations.find((g) => g.cover)?.cover;
                      return (
                        <article key={m.slug} className="overflow-hidden rounded-2xl border border-line bg-panel">
                          <div className="relative aspect-[16/10] bg-ink">
                            {cover && <Image src={cover} alt="" fill sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />}
                          </div>
                          <div className="p-5">
                            <p className="font-display text-xl text-cream">
                              {brand.name} {m.name}
                            </p>
                            <ul className="mt-3 divide-y divide-line border-t border-line">
                              {m.generations.map((g) => (
                                <li key={g.slug}>
                                  <Link href={`/tools/grade-comparison/${g.slug}`} className="group flex items-center justify-between gap-3 py-2.5 text-sm">
                                    <span>
                                      <span className="text-cream group-hover:text-gold-light">{generationLabel(g)}</span>
                                      <span className="block text-xs text-mist">
                                        {[yearRange(g.start, g.end, ts("present")), t("gradeCount", { count: g.gradeCount })].filter(Boolean).join(" · ")}
                                      </span>
                                    </span>
                                    <ArrowRight width={18} height={18} className="shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-1" />
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
