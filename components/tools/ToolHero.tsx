import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { whatsappLink } from "@/config/site";
import type { ToolKey } from "@/lib/tools";
import PageHero from "@/components/ui/PageHero";
import { ArrowLeft, WhatsApp } from "@/components/ui/icons";

/** Top of every tool page: title, short explanation and an "Ask us" WhatsApp button. */
export default async function ToolHero({ tool }: { tool: ToolKey }) {
  const t = await getTranslations("tools");
  return (
    <PageHero eyebrow={t("eyebrow")} heading={t(`items.${tool}.title`)} intro={<p>{t(`items.${tool}.intro`)}</p>}>
      <div className="flex flex-wrap items-center gap-4">
        <a href={whatsappLink(t(`items.${tool}.wa`))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
          <WhatsApp width={20} height={20} />
          <span className="btn-label">{t("askUs")}</span>
        </a>
        <Link href="/tools" className="group inline-flex items-center gap-2 text-sm text-mist transition-colors hover:text-gold">
          <ArrowLeft className="transition-transform duration-500 group-hover:-translate-x-1" />
          {t("all")}
        </Link>
      </div>
    </PageHero>
  );
}
