import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getModelPage, getSpecCatalog } from "@/lib/data/specs";
import { generationPath } from "@/lib/specs";
import ModelGradePage, { modelPageMetadata } from "@/components/tools/ModelGradePage";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getSpecCatalog()).flatMap((b) => b.models.map((m) => ({ model: m.slug })));
  } catch {
    return [];
  }
}

const load = (slug: string) => getModelPage(slug).catch(() => null);

/** Old links pointed at a generation ("/tools/grade-comparison/toyota-vitz-xp90"). */
async function oldGenerationLink(slug: string) {
  const catalog = await getSpecCatalog().catch(() => []);
  for (const b of catalog)
    for (const m of b.models) {
      const i = m.generations.findIndex((g) => g.slug === slug);
      if (i === 0) return `/tools/grade-comparison/${m.slug}`;
      if (i > 0) return `/tools/grade-comparison/${m.slug}/${generationPath(m.slug, slug)}`;
    }
  return null;
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]">): Promise<Metadata> {
  const { locale, model } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = await load(model);
  return page ? modelPageMetadata(locale, page) : {};
}

export default async function Page({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]">) {
  const { locale, model } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const page = await load(model);
  if (!page || page.current.grades.length === 0) {
    const moved = await oldGenerationLink(model);
    if (moved) permanentRedirect(`/${locale}${moved}`);
    notFound();
  }
  setRequestLocale(locale);
  return <ModelGradePage locale={locale} page={page} />;
}
