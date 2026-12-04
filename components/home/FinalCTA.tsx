import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/config/site";
import Reveal from "@/components/ui/Reveal";
import SplitWords from "@/components/ui/SplitWords";
import { ArrowRight, WhatsApp } from "@/components/ui/icons";

export default function FinalCTA() {
  const t = useTranslations("cta");
  const wa = useTranslations("whatsapp");

  return (
    <section className="grain relative flex min-h-svh items-center justify-center overflow-hidden bg-[#0b0f11]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_45%,rgba(181,154,110,0.16),transparent_70%)]" />
      <Image
        src="/images/car-lineart.png"
        alt=""
        width={1380}
        height={444}
        sizes="80vw"
        className="pointer-events-none absolute top-1/2 left-1/2 w-[110vw] max-w-[1300px] -translate-x-1/2 -translate-y-1/2 opacity-[0.05]"
        aria-hidden
      />
      <Reveal className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-5 py-32 text-center sm:px-8" stagger={0.18}>
        <p data-reveal className="eyebrow mb-6">{t("eyebrow")}</p>
        <h2 data-reveal className="display-xl caps">
          <SplitWords text={t("heading")} />
        </h2>
        <p data-reveal className="mt-8 max-w-xl text-lg text-cream/75">{t("text")}</p>
        <div data-reveal className="mt-12 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row">
          <Link href="/inventory" className="btn btn-gold group w-full sm:w-auto">
            <span className="btn-label">{t("browse")}</span>
            <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
          </Link>
          <a
            href={whatsappLink(wa("general"))}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost w-full sm:w-auto"
          >
            <WhatsApp width={20} height={20} className="text-whatsapp" />
            <span className="btn-label">{t("whatsapp")}</span>
          </a>
        </div>
      </Reveal>
    </section>
  );
}
