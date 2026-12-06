import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/config/site";
import { localeAlternates } from "@/lib/seo";
import PageHero from "@/components/ui/PageHero";

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: localeAlternates(locale, "/privacy") };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "privacy" });
  const sections = t.raw("sections") as { heading: string; body: string[] }[];
  const vars: Record<string, string> = { business: siteConfig.name, phone: siteConfig.phoneDisplay, address: siteConfig.address[locale] };
  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("title")} intro={<p>{fill(t.raw("intro") as string)}</p>} />
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
        <p className="mb-10 text-sm text-mist">{t("updated")}</p>
        <div className="article-body">
          {sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((p) =>
                p.startsWith("- ") ? (
                  <ul key={p}>
                    {p
                      .split("\n")
                      .map((li) => li.replace(/^- /, ""))
                      .map((li) => (
                        <li key={li}>{fill(li)}</li>
                      ))}
                  </ul>
                ) : (
                  <p key={p}>{fill(p)}</p>
                ),
              )}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
