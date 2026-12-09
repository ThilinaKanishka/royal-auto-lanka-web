import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getLatestVehicles } from "@/lib/data/vehicles";
import VehicleCard from "@/components/vehicles/VehicleCard";
import Reveal from "@/components/ui/Reveal";
import { ArrowRight } from "@/components/ui/icons";

export default async function LatestArrivals() {
  const t = await getTranslations("latest");
  const vehicles = await getLatestVehicles(6);
  if (vehicles.length === 0) return null;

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
      {/* data-season-anchor: seasonal themes can decorate these cards (e.g. Christmas snow) */}
      <div data-season-anchor="home-cards" className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
        {vehicles.map((v) => (
          <VehicleCard key={v.slug} vehicle={v} reveal />
        ))}
      </div>
    </Reveal>
  );
}
