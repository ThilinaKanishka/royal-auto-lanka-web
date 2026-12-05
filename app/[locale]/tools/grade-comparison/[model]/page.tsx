import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/config/site";
import { tr } from "@/lib/i18n-content";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { FEATURE_SECTIONS, modelName } from "@/lib/tools";
import { getCarModels, getGradeComparison } from "@/lib/data/tools";
import { JsonLd } from "@/lib/tool-seo";
import PageHero from "@/components/ui/PageHero";
import GradeGrid, { type GridSection } from "@/components/tools/GradeGrid";
import ModelSwitcher from "@/components/tools/ModelSwitcher";
import { ArrowLeft, WhatsApp } from "@/components/ui/icons";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getCarModels()).filter((m) => m.gradeCount > 0).map((m) => ({ model: m.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]">): Promise<Metadata> {
  const { locale, model } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const data = await getGradeComparison(model);
  if (!data) return {};
  const t = await getTranslations({ locale, namespace: "tools.grade" });
  const name = modelName(data.model);
  const title = t("metaTitle", { model: name });
  const description = t("metaDescription", { model: name, grades: data.grades.map((g) => g.name).join(", ") });
  const path = `/tools/grade-comparison/${data.model.slug}`;
  return {
    title,
    description,
    alternates: localeAlternates(locale, path),
    openGraph: {
      title,
      description,
      url: `/${locale}${path}`,
      locale: ogLocale[locale],
      images: data.model.image ? [{ url: data.model.image, alt: name }] : [defaultOgImage],
    },
  };
}

export default async function GradeComparisonPage({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]">) {
  const { locale, model } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const data = await getGradeComparison(model);
  if (!data || data.grades.length === 0) notFound();
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "tools" });
  const name = modelName(data.model);
  const sections: GridSection[] = FEATURE_SECTIONS.map((s) => ({
    key: s,
    label: t(`grade.sections.${s}`),
    rows: data.features
      .filter((f) => f.section === s)
      .map((f) => ({
        id: f.id,
        label: tr(f.label, locale),
        cells: data.grades.map((g) => {
          const v = data.values[`${f.id}:${g.id}`];
          return v ? { kind: v.kind, text: tr(v.text, locale) } : null;
        }),
      })),
  })).filter((s) => s.rows.length > 0);

  const others = (await getCarModels()).filter((m) => m.gradeCount > 0).map((m) => ({ slug: m.slug, name: modelName(m) }));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t("grade.metaTitle", { model: name }),
          itemListElement: data.grades.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: `${name} ${g.name}` })),
        }}
      />
      <PageHero eyebrow={t("items.gradeComparison.title")} heading={t("grade.heading", { model: name })} intro={<p>{t("items.gradeComparison.intro")}</p>}>
        <div className="flex flex-wrap items-center gap-4">
          <a href={whatsappLink(t("grade.wa", { model: name }))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
            <WhatsApp width={20} height={20} />
            <span className="btn-label">{t("askUs")}</span>
          </a>
          <Link href="/tools/grade-comparison" className="group inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
            <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
            {t("grade.allModels")}
          </Link>
        </div>
      </PageHero>
      <div className="mx-auto max-w-[1400px] px-5 py-12 sm:px-8 sm:py-16">
        <ModelSwitcher current={data.model.slug} models={others} logTerm={name} />
        <GradeGrid grades={data.grades} sections={sections} modelName={name} />
      </div>
    </>
  );
}
