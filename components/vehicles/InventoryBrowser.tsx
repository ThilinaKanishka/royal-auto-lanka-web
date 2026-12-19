"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { whatsappLink } from "@/config/site";
import { formatNumber, sortVehicles, FUELS, TRANSMISSIONS, type SortKey, type Vehicle } from "@/lib/vehicles";
import VehicleCard from "./VehicleCard";
import { Filters as FiltersIcon, Search, ShieldCheck, WhatsApp } from "@/components/ui/icons";

const PRICE_STEPS = [2_500_000, 5_000_000, 7_500_000, 10_000_000, 15_000_000, 20_000_000, 30_000_000, 50_000_000];

type FilterState = {
  q: string;
  brand: string;
  min: number;
  max: number;
  year: number;
  fuel: string;
  transmission: string;
  sort: SortKey;
  hideSold: boolean;
  certified: boolean;
};

const EMPTY: FilterState = {
  q: "",
  brand: "",
  min: 0,
  max: 0,
  year: 0,
  fuel: "",
  transmission: "",
  sort: "newest",
  hideSold: false,
  certified: false,
};

export default function InventoryBrowser({ vehicles }: { vehicles: Vehicle[] }) {
  const t = useTranslations("inventory");
  const tv = useTranslations("vehicle");
  const wa = useTranslations("whatsapp");
  const [f, setF] = useState<FilterState>(EMPTY);
  // ?q=Toyota%20Vitz (e.g. from the Vehicle Assistant) fills the search box, read after hydration
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim().slice(0, 80);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial state comes from the URL
    if (q) setF((x) => ({ ...x, q }));
  }, []);
  const [showFilters, setShowFilters] = useState(false);

  const set = <K extends keyof FilterState>(key: K, value: FilterState[K]) => setF((prev) => ({ ...prev, [key]: value }));

  const brands = useMemo(() => [...new Set(vehicles.map((v) => v.brand))].sort(), [vehicles]);
  const years = useMemo(() => [...new Set(vehicles.map((v) => v.manufactureYear))].sort((a, b) => b - a), [vehicles]);
  const fuels = FUELS.filter((fu) => vehicles.some((v) => v.fuel === fu));
  // The filter only appears once at least one vehicle is certified
  const hasCertified = vehicles.some((v) => v.certified);

  const results = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      if (q && !`${v.brand} ${v.model} ${v.manufactureYear}`.toLowerCase().includes(q)) return false;
      if (f.brand && v.brand !== f.brand) return false;
      if (f.min && v.price < f.min) return false;
      if (f.max && v.price > f.max) return false;
      if (f.year && v.manufactureYear < f.year) return false;
      if (f.fuel && v.fuel !== f.fuel) return false;
      if (f.transmission && v.transmission !== f.transmission) return false;
      if (f.hideSold && v.sold) return false;
      if (f.certified && !v.certified) return false;
      return true;
    });
    return sortVehicles(list, f.sort);
  }, [vehicles, f]);

  const activeCount = [f.q, f.brand, f.min, f.max, f.year, f.fuel, f.transmission, f.hideSold, f.certified].filter(Boolean).length;
  const price = (n: number) => tv("price", { amount: formatNumber(n) });
  const label = "mb-2 block text-xs text-mist";

  return (
    <div className="grid gap-10 lg:grid-cols-[300px_1fr] lg:gap-12">
      {/* ---------------- Filters ---------------- */}
      <aside>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          aria-expanded={showFilters}
          aria-controls="inventory-filters"
          className="btn btn-ghost w-full lg:hidden"
        >
          <FiltersIcon />
          <span className="btn-label">{t("filters")}</span>
          {activeCount > 0 && (
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1.5 text-xs text-ink">{activeCount}</span>
          )}
        </button>

        <form
          id="inventory-filters"
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className={`${showFilters ? "mt-6 flex" : "hidden"} flex-col gap-5 rounded-2xl border border-line bg-panel p-5 lg:sticky lg:top-28 lg:mt-0 lg:flex`}
        >
          <div>
            <label htmlFor="f-q" className={label}>{t("searchLabel")}</label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
              <input
                id="f-q"
                type="search"
                value={f.q}
                onChange={(e) => set("q", e.target.value)}
                placeholder={t("search")}
                className="field pl-10"
                autoComplete="off"
              />
            </div>
          </div>

          <div>
            <label htmlFor="f-brand" className={label}>{t("brand")}</label>
            <select id="f-brand" className="field" value={f.brand} onChange={(e) => set("brand", e.target.value)}>
              <option value="">{t("allBrands")}</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="f-min" className={label}>{t("minPrice")}</label>
              <select id="f-min" className="field" value={f.min} onChange={(e) => set("min", Number(e.target.value))}>
                <option value={0}>{t("noMin")}</option>
                {PRICE_STEPS.map((p) => (
                  <option key={p} value={p}>{price(p)}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-max" className={label}>{t("maxPrice")}</label>
              <select id="f-max" className="field" value={f.max} onChange={(e) => set("max", Number(e.target.value))}>
                <option value={0}>{t("noMax")}</option>
                {PRICE_STEPS.map((p) => (
                  <option key={p} value={p}>{price(p)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="f-year" className={label}>{t("year")}</label>
            <select id="f-year" className="field" value={f.year} onChange={(e) => set("year", Number(e.target.value))}>
              <option value={0}>{t("anyYear")}</option>
              {years.map((y) => (
                <option key={y} value={y}>{t("yearFrom", { year: String(y) })}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="f-fuel" className={label}>{t("fuel")}</label>
            <select id="f-fuel" className="field" value={f.fuel} onChange={(e) => set("fuel", e.target.value)}>
              <option value="">{t("allFuels")}</option>
              {fuels.map((fu) => (
                <option key={fu} value={fu}>{tv(`fuel.${fu}`)}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="f-tr" className={label}>{t("transmission")}</label>
            <select id="f-tr" className="field" value={f.transmission} onChange={(e) => set("transmission", e.target.value)}>
              <option value="">{t("allTransmissions")}</option>
              {TRANSMISSIONS.map((tr) => (
                <option key={tr} value={tr}>{tv(`transmission.${tr}`)}</option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-3 text-sm text-cream/85">
            <input
              type="checkbox"
              checked={f.hideSold}
              onChange={(e) => set("hideSold", e.target.checked)}
              className="h-5 w-5 shrink-0 accent-[#b59a6e]"
            />
            {t("hideSold")}
          </label>

          {hasCertified && (
            <label className="flex cursor-pointer items-center gap-3 text-sm text-cream/85">
              <input
                type="checkbox"
                checked={f.certified}
                onChange={(e) => set("certified", e.target.checked)}
                className="h-5 w-5 shrink-0 accent-[#b59a6e]"
              />
              <ShieldCheck width={16} height={16} className="shrink-0 text-gold" aria-hidden="true" />
              {t("certifiedOnly")}
            </label>
          )}

          {activeCount > 0 && (
            <button type="button" onClick={() => setF({ ...EMPTY, sort: f.sort })} className="text-left text-sm text-gold hover:text-gold-light">
              {t("reset")}
            </button>
          )}
        </form>
      </aside>

      {/* ---------------- Results ---------------- */}
      <div>
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-mist" aria-live="polite">
            {t("results", { count: results.length })}
          </p>
          <div className="flex items-center gap-3">
            <label htmlFor="f-sort" className="shrink-0 text-xs text-mist">{t("sort")}</label>
            <select id="f-sort" className="field min-w-[13rem]" value={f.sort} onChange={(e) => set("sort", e.target.value as SortKey)}>
              <option value="newest">{t("sortNewest")}</option>
              <option value="priceAsc">{t("sortPriceAsc")}</option>
              <option value="priceDesc">{t("sortPriceDesc")}</option>
              <option value="mileage">{t("sortMileage")}</option>
            </select>
          </div>
        </div>

        {results.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 2xl:grid-cols-3">
            {results.map((v, i) => (
              <VehicleCard key={v.slug} vehicle={v} priority={i < 2} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-line px-6 py-20 text-center">
            <p className="font-display text-2xl">{t("empty")}</p>
            <p className="max-w-md text-mist">{t("emptyHint")}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => setF(EMPTY)} className="btn btn-ghost">
                <span className="btn-label">{t("reset")}</span>
              </button>
              <a href={whatsappLink(wa("general"))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp">
                <WhatsApp width={20} height={20} />
                <span className="btn-label">{tv("inquire")}</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
