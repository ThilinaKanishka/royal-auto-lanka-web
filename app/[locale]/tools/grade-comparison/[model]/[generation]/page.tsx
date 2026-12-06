import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { getModelPage, getSpecCatalog } from "@/lib/data/specs";
import { generationPath } from "@/lib/specs";
import ModelGradePage, { modelPageMetadata } from "@/components/tools/ModelGradePage";

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    return (await getSpecCatalog()).flatMap((b) =>
      b.models.flatMap((m) => m.generations.slice(1).map((g) => ({ model: m.slug, generation: generationPath(m.slug, g.slug) }))),
    );
  } catch {
    return [];
  }
}

const load = (model: string, generation: string) => getModelPage(model, generation).catch(() => null);

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]/[generation]">): Promise<Metadata> {
  const { locale, model, generation } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = await load(model, generation);
  return page ? modelPageMetadata(locale, page) : {};
}

export default async function Page({ params }: PageProps<"/[locale]/tools/grade-comparison/[model]/[generation]">) {
  const { locale, model, generation } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const page = await load(model, generation);
  if (!page || page.current.grades.length === 0) notFound();
  setRequestLocale(locale);
  return <ModelGradePage locale={locale} page={page} />;
}
