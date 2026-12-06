import { useTranslations } from "next-intl";
import { whatsappLink } from "@/config/site";
import { WhatsApp } from "@/components/ui/icons";

/** Floating WhatsApp button, bottom-right on every page. */
export default function WhatsAppFloat() {
  const t = useTranslations("whatsapp");
  return (
    <a
      href={whatsappLink(t("general"))}
      target="_blank"
      rel="noopener noreferrer"
      data-lead="floating_button"
      aria-label={t("float")}
      title={t("float")}
      className="group fixed right-4 bottom-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,0.55)] transition-transform duration-500 ease-lux hover:scale-110 sm:right-6 sm:bottom-6 sm:h-16 sm:w-16"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-whatsapp/40 [animation-duration:3s] motion-reduce:hidden" aria-hidden />
      <WhatsApp width={30} height={30} className="relative" />
    </a>
  );
}
