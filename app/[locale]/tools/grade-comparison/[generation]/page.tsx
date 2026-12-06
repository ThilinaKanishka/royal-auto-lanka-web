import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/config/site";
import { tr } from "@/lib/i18n-content";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { generationLabel, mainImage, pickerBrands, priceRangeText, specRows, SPEC_FEATURE_SECTIONS, yearRange } from "@/lib/specs";
import { getGenerationDetail, getSpecCatalog } from "@/lib/data/specs";
import { JsonLd } from "@/lib/tool-seo";
import PageHero from "@/components/ui/PageHero";
import GradeGrid, { type GridSection } from "@/components/tools/GradeGrid";
import GenerationPicker from "@/components/tools/GenerationPicker";
import SpecGallery from "@/components/tools/SpecGallery";
import { ArrowLeft, Check, Cross, WhatsApp } from "@/components/ui/icons";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getSpecCatalog()).flatMap((b) => b.models.flatMap((m) => m.generations.map((g) => ({ generation: g.slug }))));
  } catch {
    return [];
  }
}

async function load(slug: string) {
  const data = await getGenerationDetail(slug).catch(() => null);
  if (!data || data.grades.length === 0) return null;
  return { data, name: `${data.brand.name} ${data.model.name} ${generationLabel(data.generation)}` };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/grade-comparison/[generation]">): Promise<Metadata> {
  const { locale, generation } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const found = await load(generation);
  if (!found) return {};
  const { data, name } = found;
  const t = await getTranslations({ locale, namespace: "tools.grade" });
  const title = t("metaTitle", { model: name });
  const description = t("metaDescription", { model: name, grades: data.grades.map((g) => g.name).join(", ") });
  const path = `/tools/grade-comparison/${data.generation.slug}`;
  const cover = mainImage("exterior", data.images, data.grades.flatMap((g) => g.images));
  return {
    title,
    description,
    alternates: localeAlternates(locale, path),
    openGraph: { title, description, url: `/${locale}${path}`, locale: ogLocale[locale], images: cover ? [{ url: cover.url, alt: name }] : [defaultOgImage] },
  };
}

export default async function GradeComparisonPage({ params }: PageProps<"/[locale]/tools/grade-comparison/[generation]">) {
  const { locale, generation } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const found = await load(generation);
  if (!found) notFound();
  setRequestLocale(locale);
  const { data, name } = found;
  const gen = data.generation;

  const t = await getTranslations({ locale, namespace: "tools" });
  const ts = await getTranslations({ locale, namespace: "tools.specs" });
  const rows = specRows((k, v) => ts(k as never, v as never));

  // Engine and size rows first, then the feature list. Empty values show "–".
  const specSections: GridSection[] = (["engine", "dimensions"] as const).map((section) => ({
    key: section,
    label: ts(`sections.${section}`),
    rows: rows
      .filter((r) => r.section === section)
      .map((r) => ({
        id: r.key,
        label: r.label,
        cells: data.grades.map((g) => {
          const text = r.value(g.specs);
          return text ? { kind: "text" as const, text } : null;
        }),
      })),
  }));
  const featureSections: GridSection[] = SPEC_FEATURE_SECTIONS.map((s) => ({
    key: s,
    label: ts(`sections.${s}`),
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

  const facts = [
    { label: ts("rows.chassisCodes"), value: gen.chassisCodes.join(", ") },
    { label: ts("rows.localName"), value: gen.localName ?? "" },
    { label: ts("rows.years"), value: yearRange(gen.start, gen.end, ts("present")) },
    { label: ts("rows.bodyType"), value: gen.bodyType ? ts(`body.${gen.bodyType}`) : "" },
  ];
  const price = priceRangeText(gen, (k, v) => ts(k as never, v as never));

  const catalog = await getSpecCatalog().catch(() => []);
  const economyModes = new Set(data.grades.map((g) => g.specs.economyMode).filter(Boolean));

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

      <div className="mx-auto max-w-[1400px] space-y-12 px-5 py-12 sm:px-8 sm:py-16">
        <GenerationPicker brands={pickerBrands(catalog, ts("present"))} current={gen.slug} logTerm={name} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <SpecGallery
            name={name}
            sources={[
              { key: "generation", label: ts("gallery.allGrades", { name: generationLabel(gen) }), images: data.images },
              ...data.grades.map((g) => ({ key: g.id, label: g.name, images: g.images })),
            ]}
          />
          <dl className="h-fit divide-y divide-line rounded-2xl border border-line bg-panel">
            {facts.map((f) => (
              <div key={f.label} className="flex justify-between gap-4 px-5 py-3.5 text-sm">
                <dt className="text-mist">{f.label}</dt>
                <dd className="text-right text-cream">{f.value || "–"}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 px-5 py-3.5 text-sm">
              <dt className="text-mist">{ts("rows.price")}</dt>
              <dd className="text-right text-cream">
                {price ?? "–"}
                {price && gen.priceUpdatedOn && <span className="mt-0.5 block text-xs text-mist">{ts("values.priceUpdated", { date: formatDate(gen.priceUpdatedOn, locale, "medium") })}</span>}
              </dd>
            </div>
          </dl>
        </div>

        <GradeGrid
          grades={data.grades.map((g) => ({ id: g.id, name: g.name, image: mainImage("exterior", g.images, data.images)?.url ?? null }))}
          sections={[...specSections, ...featureSections]}
          modelName={name}
        />
        {economyModes.size > 0 && <p className="text-xs text-mist">{ts("economyNote")}</p>}

        {(gen.pros.length > 0 || gen.cons.length > 0) && (
          <section aria-labelledby="pros-cons" className="space-y-5">
            <h2 id="pros-cons" className="font-display text-2xl text-cream">
              {ts("sections.prosCons")}
            </h2>
            <div className="grid gap-5 md:grid-cols-2">
              {(["pros", "cons"] as const).map((kind) =>
                gen[kind].length ? (
                  <div key={kind} className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
                    <h3 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">{ts(`rows.${kind}`)}</h3>
                    <ul className="space-y-3 text-sm">
                      {gen[kind].map((p, n) => (
                        <li key={n} className="flex gap-2.5">
                          <span className={`mt-0.5 shrink-0 ${kind === "pros" ? "text-emerald-300" : "text-red-300/80"}`} aria-hidden>
                            {kind === "pros" ? <Check width={16} height={16} /> : <Cross width={16} height={16} />}
                          </span>
                          <span className="text-cream">{tr(p, locale)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </div>
          </section>
        )}
        {price && <p className="text-xs text-mist">{ts("priceNote")}</p>}
      </div>
    </>
  );
}
