import { useTranslations } from "next-intl";
import { siteConfig } from "@/config/site";

/** Slow, infinite, monochrome strip of the brands we usually stock. */
export default function BrandsMarquee() {
  const t = useTranslations("brands");
  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {siteConfig.brands.map((brand) => (
        <li key={brand} className="flex items-center">
          <span className="px-8 font-[family-name:var(--font-cinzel)] text-2xl tracking-[0.18em] whitespace-nowrap text-cream/35 uppercase transition-colors duration-700 hover:text-cream sm:px-14 sm:text-4xl">
            {brand}
          </span>
          <span className="h-1.5 w-1.5 rotate-45 bg-gold/50" aria-hidden />
        </li>
      ))}
    </ul>
  );

  return (
    <section className="relative border-y border-line bg-ink py-14 sm:py-20" aria-label={t("label")}>
      <p className="eyebrow mb-10 text-center">{t("label")}</p>
      <div className="marquee relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="marquee-track flex w-max">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
