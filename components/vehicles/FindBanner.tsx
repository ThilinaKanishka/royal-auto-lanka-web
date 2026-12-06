import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowRight, Search } from "@/components/ui/icons";

/** "Can't find what you want? Ask us to find it" */
export default function FindBanner() {
  const t = useTranslations("findVehicle.banner");
  return (
    <aside className="mt-16 flex flex-col gap-6 rounded-3xl border border-gold/30 bg-[radial-gradient(80%_120%_at_100%_0%,rgba(181,154,110,0.16),transparent_70%)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
      <div className="flex gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/50 text-gold">
          <Search />
        </span>
        <div>
          <h2 className="font-display text-2xl text-cream sm:text-3xl">{t("title")}</h2>
          <p className="mt-2 max-w-xl text-cream/75">{t("text")}</p>
        </div>
      </div>
      <Link href="/find-a-vehicle" className="btn btn-gold shrink-0">
        <span className="btn-label">{t("button")}</span>
        <ArrowRight />
      </Link>
    </aside>
  );
}
