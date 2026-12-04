import Image from "next/image";
import { useTranslations } from "next-intl";
import { siteConfig } from "@/config/site";
import Reveal from "@/components/ui/Reveal";
import CountUp from "./CountUp";

export default function AboutSection() {
  const t = useTranslations("about");
  const stats = [
    { value: siteConfig.stats.vehiclesSold, label: t("stats.sold") },
    { value: siteConfig.stats.yearsInBusiness, label: t("stats.years") },
    { value: siteConfig.stats.happyCustomers, label: t("stats.customers") },
  ];

  return (
    <section id="about" className="relative scroll-mt-20 overflow-hidden bg-panel">
      <div className="hairline" />
      {/* faint crest car in the background */}
      <Image
        src="/images/car-lineart.png"
        alt=""
        width={1380}
        height={444}
        sizes="60vw"
        className="pointer-events-none absolute -right-[10%] bottom-10 w-[70vw] max-w-[900px] opacity-[0.04]"
        aria-hidden
      />
      <Reveal className="relative mx-auto grid max-w-[1400px] gap-16 px-5 py-24 sm:px-8 sm:py-36 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-7">
          <p data-reveal className="eyebrow mb-5">{t("eyebrow")}</p>
          <h2 data-reveal className="display-lg caps">{t("heading")}</h2>
          <p data-reveal className="mt-10 max-w-2xl text-lg text-cream/85">{t("body")}</p>
          <p data-reveal className="mt-6 max-w-2xl text-mist">{t("body2")}</p>
        </div>
        <dl className="grid gap-10 self-end sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1 lg:gap-12 lg:pl-12">
          {stats.map((s) => (
            <div key={s.label} data-reveal className="flex flex-col-reverse border-l border-gold/40 pl-6">
              <dt className="mt-2 text-sm text-mist">{s.label}</dt>
              <dd className="font-[family-name:var(--font-cinzel)] text-5xl text-cream sm:text-6xl">
                <CountUp value={s.value} suffix="+" />
              </dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
