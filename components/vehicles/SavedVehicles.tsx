"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSavedList } from "@/lib/local-list";
import type { Vehicle } from "@/lib/vehicles";
import VehicleCard from "./VehicleCard";
import { Heart } from "@/components/ui/icons";

/** The vehicles saved in this browser, newest saved first. */
export default function SavedVehicles({ vehicles }: { vehicles: Vehicle[] }) {
  const t = useTranslations("saved");
  const { list, clear } = useSavedList();
  const bySlug = new Map(vehicles.map((v) => [v.slug, v]));
  const saved = [...list].reverse().map((s) => bySlug.get(s)).filter((v): v is Vehicle => Boolean(v));
  const missing = list.length - saved.length;

  if (saved.length === 0) {
    return (
      <div className="rounded-3xl border border-line bg-panel p-8 text-center sm:p-14">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-line text-gold">
          <Heart width={26} height={26} />
        </span>
        <p className="mt-5 font-display text-2xl text-cream">{t("empty")}</p>
        <p className="mx-auto mt-3 max-w-md text-cream/70">{t("emptyText")}</p>
        <Link href="/inventory" className="btn btn-gold mt-8">
          <span className="btn-label">{t("browse")}</span>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mist">{t("count", { count: saved.length })}</p>
        <button type="button" onClick={() => confirm(t("clearConfirm")) && clear()} className="text-sm text-mist underline-offset-4 hover:text-cream hover:underline">
          {t("clear")}
        </button>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
        {saved.map((v) => (
          <VehicleCard key={v.slug} vehicle={v} />
        ))}
      </div>
      {missing > 0 && <p className="mt-6 text-sm text-mist">{t("removed", { count: missing })}</p>}
      <p className="mt-10 text-sm text-mist">{t("alertHint")}</p>
    </div>
  );
}
