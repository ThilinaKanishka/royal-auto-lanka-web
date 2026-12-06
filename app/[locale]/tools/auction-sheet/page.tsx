import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { toolJsonLd, toolMetadata, JsonLd } from "@/lib/tool-seo";
import { getAuctionCodes } from "@/lib/data/calculators";
import { AUCTION_CODE_KINDS } from "@/lib/calculators";
import { tr } from "@/lib/i18n-content";
import ToolHero from "@/components/tools/ToolHero";
import SampleAuctionSheet from "@/components/tools/SampleAuctionSheet";
import AuctionTranslationForm from "@/components/forms/AuctionTranslationForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/tools/auction-sheet">): Promise<Metadata> {
  const { locale } = await params;
  return hasLocale(routing.locales, locale) ? toolMetadata(locale, "auctionSheet") : {};
}

const AREAS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export default async function AuctionSheetPage({ params }: PageProps<"/[locale]/tools/auction-sheet">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools.auction" });
  const codes = await getAuctionCodes();

  return (
    <>
      <JsonLd data={await toolJsonLd(locale, "auctionSheet")} />
      <ToolHero tool="auctionSheet" />
      <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8 sm:py-20">
        {/* Sample sheet with numbered areas */}
        <section aria-labelledby="sample-heading" className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <h2 id="sample-heading" className="display-md caps mb-3">{t("sampleHeading")}</h2>
            <p className="mb-6 text-cream/75">{t("sampleIntro")}</p>
            <div className="lg:sticky lg:top-28">
              <SampleAuctionSheet title={t("sampleAlt")} />
              <p className="mt-2 text-xs text-mist">{t("sampleNote")}</p>
            </div>
          </div>
          <ol className="space-y-5 lg:pt-24">
            {AREAS.map((n) => (
              <li key={n} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold font-semibold text-ink">{n}</span>
                <div>
                  <h3 className="text-lg text-cream">{t(`areas.${n}.title`)}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-cream/70">{t(`areas.${n}.text`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Code tables */}
        <div className="mt-20 grid gap-8 lg:grid-cols-2">
          {AUCTION_CODE_KINDS.map((kind) => {
            const list = codes.filter((c) => c.kind === kind);
            if (!list.length) return null;
            return (
              <section key={kind} aria-labelledby={`codes-${kind}`} className={kind === "damage" ? "lg:row-span-2" : ""}>
                <h2 id={`codes-${kind}`} className="eyebrow mb-2">{t(`tables.${kind}.title`)}</h2>
                <p className="mb-4 text-sm text-mist">{t(`tables.${kind}.intro`)}</p>
                <div className="overflow-hidden rounded-2xl border border-line">
                  <table className="w-full text-sm">
                    <thead className="bg-panel text-left text-xs text-mist">
                      <tr>
                        <th scope="col" className="w-24 p-3 font-normal sm:px-5">{t("code")}</th>
                        <th scope="col" className="p-3 font-normal sm:px-5">{t("meaning")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((c) => (
                        <tr key={c.id} className="border-t border-line">
                          <th scope="row" className="p-3 text-left font-mono text-base text-gold-light sm:px-5">{c.code}</th>
                          <td className="p-3 text-cream/85 sm:px-5" lang={c.meaning[locale]?.trim() ? locale : "en"}>{tr(c.meaning, locale)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>

        {/* Translation request */}
        <section id="translate" aria-labelledby="translate-heading" className="mt-20 grid scroll-mt-28 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-14">
          <div>
            <h2 id="translate-heading" className="display-md caps">{t("requestHeading")}</h2>
            <p className="mt-4 text-cream/75">{t("requestIntro")}</p>
          </div>
          <AuctionTranslationForm />
        </section>
      </div>
    </>
  );
}
