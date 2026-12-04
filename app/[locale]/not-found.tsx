import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  return (
    <section className="relative flex min-h-[80svh] flex-col items-center justify-center gap-6 px-6 pt-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display-lg caps">{t("heading")}</h1>
      <p className="max-w-md text-mist">{t("text")}</p>
      <Link href="/" className="btn btn-gold">
        <span className="btn-label">{t("back")}</span>
      </Link>
    </section>
  );
}
