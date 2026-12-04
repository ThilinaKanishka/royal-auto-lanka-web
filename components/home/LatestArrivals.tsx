import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getLatestVehicles } from "@/lib/vehicles";
import VehicleCard from "@/components/vehicles/VehicleCard";
import Reveal from "@/components/ui/Reveal";
import { ArrowRight } from "@/components/ui/icons";

export default function LatestArrivals() {
  const t = useTranslations("latest");
  const vehicles = getLatestVehicles(6);

  return (
    <Reveal as="section" id="latest" className="relative mx-auto max-w-[1400px] scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <div className="mb-14 flex flex-col gap-6 sm:mb-20 md:flex-row md:items-end md:justify-between">
        <div>
          <p data-reveal className="eyebrow mb-4">{t("eyebrow")}</p>
          <h2 data-reveal className="display-lg caps">{t("heading")}</h2>
        </div>
        <Link data-reveal href="/inventory" className="btn btn-ghost group self-start md:self-auto">
          <span className="btn-label">{t("viewAll")}</span>
          <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
        {vehicles.map((v) => (
          <VehicleCard key={v.slug} vehicle={v} reveal />
        ))}
      </div>
    </Reveal>
  );
}
