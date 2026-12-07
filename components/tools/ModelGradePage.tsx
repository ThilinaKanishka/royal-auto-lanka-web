import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { siteConfig, whatsappLink } from "@/config/site";
import { tr } from "@/lib/i18n-content";
import { defaultOgImage, localeAlternates, ogLocale } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import {
  driveVariants,
  gradeDrives,
  generationLabel,
  generationPath,
  mainImage,
  priceRangeText,
  specRows,
  SPEC_FEATURE_SECTIONS,
  variantValues,
  yearRange,
  type GradeSpecs,
  type SpecGrade,
} from "@/lib/specs";
import type { ModelPage } from "@/lib/data/specs";
import { JsonLd } from "@/lib/tool-seo";
import GradeCompare, { type CompareCell, type CompareSection } from "@/components/tools/GradeCompare";
import SpecGallery from "@/components/tools/SpecGallery";
import { ArrowLeft, Check, Cross, Phone, WhatsApp } from "@/components/ui/icons";

/** "/tools/grade-comparison/toyota-vitz" for the newest generation, ".../toyota-vitz/xp90" for older ones. */
export function modelGenerationHref(page: Pick<ModelPage, "model">, generationSlug: string) {
  const newest = page.model.generations[0]?.slug === generationSlug;
  const base = `/tools/grade-comparison/${page.model.slug}`;
  return newest ? base : `${base}/${generationPath(page.model.slug, generationSlug)}`;
}

const fullName = (p: ModelPage) => `${p.brand.name} ${p.model.name} ${generationLabel(p.current.generation)}`;

export async function modelPageMetadata(locale: AppLocale, page: ModelPage): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "tools.grade" });
  const name = fullName(page);
  const title = t("metaTitle", { model: name });
  // Generations can have 100+ grades: name the first few
  const names = page.current.grades.map((g) => g.name);
  const description = t("metaDescription", { model: name, grades: names.length > 6 ? `${names.slice(0, 6).join(", ")}…` : names.join(", ") });
  const path = modelGenerationHref(page, page.current.generation.slug);
  const cover = mainImage("exterior", page.current.images, page.current.grades.flatMap((g) => g.images));
  return {
    title,
    description,
    alternates: localeAlternates(locale, path),
    openGraph: { title, description, url: `/${locale}${path}`, locale: ogLocale[locale], images: cover ? [{ url: cover.url, alt: name }] : [defaultOgImage] },
  };
}

/**
 * One spec row for one grade: a single value; for a grade sold as 2WD and 4WD
 * one value per drive (the column's switch picks one); otherwise one per
 * variant when they differ.
 */
function specCell(g: SpecGrade, value: (s: GradeSpecs) => string | null): CompareCell {
  const drives = driveVariants(g);
  if (drives) {
    const one = (s: GradeSpecs): CompareCell => {
      const v = value(s);
      return v ? { kind: "text", text: v } : null;
    };
    const two = one(drives["2wd"].specs);
    const four = one(drives["4wd"].specs);
    if (!two && !four) return null;
    return { kind: "text", text: two?.text ?? four?.text ?? "", byDrive: { "2wd": two, "4wd": four } };
  }
  const vals = variantValues(g, value);
  if (vals.length === 1) return vals[0].value ? { kind: "text", text: vals[0].value } : null;
  if (vals.every((v) => !v.value)) return null;
  const parts = vals.map((v) => ({ label: v.label ?? "", value: v.value ?? "–" }));
  return { kind: "text", text: parts.map((p) => `${p.label}: ${p.value}`).join("; "), parts };
}

export default async function ModelGradePage({ locale, page }: { locale: AppLocale; page: ModelPage }) {
  const { brand, model, current: data } = page;
  const gen = data.generation;
  const name = fullName(page);
  const modelName = `${brand.name} ${model.name}`;

  const t = await getTranslations({ locale, namespace: "tools" });
  const ts = await getTranslations({ locale, namespace: "tools.specs" });
  const tg = await getTranslations({ locale, namespace: "tools.grade" });
  const rows = specRows((k, v) => ts(k as never, v as never));

  // Engine and size first, then the feature groups. Empty rows are dropped in the table.
  const specSections: CompareSection[] = (["engine", "dimensions"] as const).map((section) => ({
    key: section,
    label: ts(`sections.${section}`),
    rows: rows.filter((r) => r.section === section).map((r) => ({ id: r.key, label: r.label, cells: data.grades.map((g) => specCell(g, r.value)) })),
  }));
  const featureSections: CompareSection[] = SPEC_FEATURE_SECTIONS.map((s) => ({
    key: s,
    label: ts(`sections.${s}`),
    rows: data.features
      .filter((f) => f.section === s)
      .map((f) => ({
        id: f.id,
        label: tr(f.label, locale),
        cells: data.grades.map((g): CompareCell => {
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
  const updatedAt = model.generations.find((g) => g.slug === gen.slug)?.updatedAt;
  const hero = mainImage("exterior", data.images, data.grades.flatMap((g) => g.images));
  const tagline = tr(model.tagline, locale);
  const hasEconomy = data.grades.some((g) => g.variants.some((v) => v.specs.economyKmpl));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: tg("metaTitle", { model: name }),
          itemListElement: data.grades.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: `${name} ${g.name}` })),
        }}
      />

      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_80%_0%,rgba(181,154,110,0.12),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-[1400px] gap-10 px-5 pt-32 pb-12 sm:px-8 sm:pt-40 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-end">
          <div>
            <Link href="/tools/grade-comparison" className="group mb-6 inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
              <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
              {tg("allModels")}
            </Link>
            <p className="eyebrow mb-4">{t("items.gradeComparison.title")}</p>
            <h1 className="display-lg caps">{modelName}</h1>
            {tagline && <p className="mt-4 text-lg text-cream/75">{tagline}</p>}

            {model.generations.length > 0 && (
              <nav aria-label={tg("generation")} className="mt-8">
                <p className="mb-2 text-xs text-mist">{tg("generation")}</p>
                <ul className="flex flex-wrap gap-2">
                  {model.generations.map((g) => {
                    const on = g.slug === gen.slug;
                    return (
                      <li key={g.slug}>
                        <Link
                          href={modelGenerationHref(page, g.slug)}
                          aria-current={on ? "page" : undefined}
                          className={`inline-flex flex-col rounded-xl border px-3.5 py-2 text-sm transition-colors ${on ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/75 hover:border-gold/40 hover:text-cream"}`}
                        >
                          <span>{generationLabel(g)}</span>
                          <span className="text-xs text-mist">{yearRange(g.start, g.end, ts("present"))}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}
            {updatedAt && <p className="mt-6 text-xs text-mist">{tg("lastUpdated", { date: formatDate(updatedAt, locale, "medium") })}</p>}
          </div>
          {hero && (
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-panel">
              <Image src={hero.url} alt={name} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              {hero.credit && <p className="absolute right-0 bottom-0 max-w-full truncate bg-ink/70 px-2 py-1 text-[10px] text-cream/70">{[hero.credit, hero.license].filter(Boolean).join(" · ")}</p>}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] space-y-14 px-5 py-12 sm:px-8 sm:py-16">
        <GradeCompare
          modelName={name}
          grades={data.grades.map((g) => ({
            id: g.id,
            name: g.name,
            description: tr(g.description, locale),
            image: mainImage("exterior", g.images, data.images)?.url ?? null,
            drives: gradeDrives(g),
          }))}
          sections={[...specSections, ...featureSections]}
        />
        {hasEconomy && <p className="-mt-8 text-xs text-mist">{ts("economyNote")}</p>}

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

        <section aria-labelledby="grade-help" className="rounded-2xl border border-gold/30 bg-gold/5 p-6 sm:p-10">
          <h2 id="grade-help" className="font-display text-2xl text-cream sm:text-3xl">
            {tg("helpHeading")}
          </h2>
          <p className="mt-3 max-w-2xl text-cream/75">{tg("helpText")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`tel:${siteConfig.phoneLink}`} className="btn btn-gold">
              <Phone width={20} height={20} />
              <span className="btn-label">{siteConfig.phoneDisplay}</span>
            </a>
            <a href={whatsappLink(tg("wa", { model: name }))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
              <WhatsApp width={20} height={20} />
              <span className="btn-label">{tg("whatsapp")}</span>
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
