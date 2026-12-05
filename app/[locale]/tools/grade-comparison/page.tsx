import type { Metadata } from "next";
import Image from "next/image";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { getCarModels } from "@/lib/data/tools";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import ToolHero from "@/components/tools/ToolHero";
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
  const models = (await getCarModels().catch(() => [])).filter((m) => m.gradeCount > 0);
  const brands = [...new Set(models.map((m) => m.brand))];

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "gradeComparison")} />
      <ToolHero tool="gradeComparison" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        <h2 className="display-md caps mb-10">{t("chooseModel")}</h2>
        {models.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{t("none")}</p>
        ) : (
          <div className="space-y-12">
            {brands.map((brand) => (
              <section key={brand}>
                <h3 className="eyebrow mb-5">{brand}</h3>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {models
                    .filter((m) => m.brand === brand)
                    .map((m) => (
                      <Link
                        key={m.id}
                        href={`/tools/grade-comparison/${m.slug}`}
                        className="group overflow-hidden rounded-2xl border border-line bg-panel transition-[border-color,transform] duration-700 ease-lux hover:-translate-y-1 hover:border-gold/40"
                      >
                        <div className="relative aspect-[16/10] bg-ink">
                          {m.image && <Image src={m.image} alt="" fill sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />}
                        </div>
                        <div className="flex items-center justify-between gap-3 p-5">
                          <div>
                            <p className="font-display text-xl text-cream">{m.brand} {m.name}</p>
                            <p className="mt-1 text-sm text-mist">{t("gradeCount", { count: m.gradeCount })}</p>
                          </div>
                          <ArrowRight className="shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-1" />
                        </div>
                      </Link>
                    ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
