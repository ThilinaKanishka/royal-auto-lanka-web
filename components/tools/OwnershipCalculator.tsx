"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { formatNumber, type Fuel, type Vehicle } from "@/lib/vehicles";
import { BODY_TYPES, type BodyType } from "@/lib/specs";
import type { FuelPrices } from "@/lib/calculators";
import { stockMatches, type FinderCandidate } from "@/lib/car-finder";
import {
  COST_KEYS,
  DEFAULT_RIM,
  RIM_SIZES,
  YEARS,
  ownershipCost,
  type OwnershipInput,
  type OwnershipRates,
  type OwnershipResult,
  type RimSize,
} from "@/lib/ownership-cost";

/** Chart colours: validated categorical slots for the dark panel (#1a2126). Order is fixed. */
const SEGMENTS = [
  { key: "fuel", color: "#338ced" },
  { key: "licence", color: "#e76624" },
  { key: "insurance", color: "#00a888" },
  { key: "service", color: "#d28e05" },
  { key: "tyres", color: "#e24d8b" },
  { key: "depreciation", color: "#0aac23" },
] as const;

type Slot = {
  pick: string;
  name: string;
  value: string;
  fuel: Fuel;
  kmpl: string;
  cc: string;
  body: BodyType;
  rim: RimSize;
};

const EMPTY_SLOT: Slot = { pick: "", name: "", value: "", fuel: "petrol", kmpl: "", cc: "", body: "hatchback", rim: 15 };
const FUELS: Fuel[] = ["petrol", "hybrid", "diesel", "electric"];

const toNumber = (s: string) => {
  const n = Number(s.replace(/[,\s]/g, ""));
  return s.trim() && Number.isFinite(n) ? n : null;
};

function slotInput(s: Slot): OwnershipInput | null {
  const value = toNumber(s.value);
  const kmpl = toNumber(s.kmpl);
  if (!value || value <= 0) return null;
  if (s.fuel !== "electric" && (!kmpl || kmpl <= 0)) return null;
  return { value, fuel: s.fuel, kmpl, engineCc: toNumber(s.cc), bodyType: s.body, rim: s.rim };
}

type Props = {
  candidates: FinderCandidate[];
  vehicles: Vehicle[];
  rates: OwnershipRates;
  fuelPrices: FuelPrices;
  ratesUpdated: string | null;
  fuelUpdated: string | null;
};

export default function OwnershipCalculator({ candidates, vehicles, rates, fuelPrices, ratesUpdated, fuelUpdated }: Props) {
  const t = useTranslations("tools.ownership");
  const tv = useTranslations("vehicle");
  const tb = useTranslations("tools.specs.body");
  const [slots, setSlots] = useState<Slot[]>([EMPTY_SLOT, EMPTY_SLOT]);
  const [km, setKm] = useState("15000");
  const kmPerYear = Math.min(200_000, Math.max(0, toNumber(km) ?? 0));
  const rs = (n: number) => tv("price", { amount: formatNumber(Math.round(n)) });

  const brands = useMemo(() => [...new Set(candidates.map((c) => c.brand))], [candidates]);

  function choose(i: number, pick: string) {
    let next: Slot = { ...EMPTY_SLOT, pick };
    if (pick.startsWith("s:")) {
      const v = vehicles.find((x) => x.slug === pick.slice(2));
      if (v) {
        // Body type from the matching model in our specs, if there is one
        const spec = candidates.find((c) => stockMatches([v], c, 1).length > 0);
        const body = spec?.bodyType ?? "sedan";
        next = {
          pick,
          name: `${v.manufactureYear} ${v.brand} ${v.model}`,
          value: String(v.price),
          fuel: v.fuel,
          kmpl: String(v.fuelEconomyKmpl ?? spec?.bestKmpl ?? ""),
          cc: String(v.engineCc ?? ""),
          body,
          rim: DEFAULT_RIM[body],
        };
      }
    } else if (pick.startsWith("m:")) {
      const c = candidates[Number(pick.slice(2))];
      if (c) {
        const fuel: Fuel = c.fuels.includes("hybrid") || c.fuels.includes("plugin_hybrid") ? "hybrid" : c.fuels.includes("electric") && c.fuels.length === 1 ? "electric" : c.fuels.includes("diesel") && !c.fuels.includes("petrol") ? "diesel" : "petrol";
        const body = c.bodyType ?? "sedan";
        const price = c.priceMin && c.priceMax ? (c.priceMin + c.priceMax) / 2 : (c.priceMin ?? c.priceMax);
        next = {
          pick,
          name: `${c.brand} ${c.model} ${c.label}`,
          value: price ? String(Math.round(price)) : "",
          fuel,
          kmpl: c.bestKmpl ? String(c.bestKmpl) : "",
          cc: c.maxCc ? String(c.maxCc) : "",
          body,
          rim: DEFAULT_RIM[body],
        };
      }
    }
    setSlots((all) => all.map((s, j) => (j === i ? next : s)));
  }

  const update = (i: number, patch: Partial<Slot>) => setSlots((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  const results = slots.map((s) => {
    const input = slotInput(s);
    return input && kmPerYear > 0 ? ownershipCost(input, kmPerYear, rates, fuelPrices) : null;
  });
  const shown = results
    .map((r, i) => ({ r, i, name: slots[i].name || t("vehicleN", { n: i + 1 }) }))
    .filter((x): x is { r: OwnershipResult; i: number; name: string } => x.r !== null);
  const cheapest = shown.length >= 2 ? shown.reduce((a, b) => (b.r.total < a.r.total ? b : a)) : null;
  const maxTotal = Math.max(1, ...shown.map((x) => x.r.total));
  const label = "mb-1.5 block text-xs text-mist";

  return (
    <div className="space-y-10">
      {/* Distance */}
      <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
        <label htmlFor="own-km" className="text-sm text-mist">{t("distance")}</label>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <input id="own-km" inputMode="numeric" value={km} onChange={(e) => setKm(e.target.value)} className="field max-w-[12rem]" />
          <span className="text-sm text-mist">{t("kmPerYear")}</span>
          {[10000, 15000, 20000, 30000].map((n) => (
            <button key={n} type="button" onClick={() => setKm(String(n))} className={`min-h-10 rounded-full border px-3 text-sm ${kmPerYear === n ? "border-gold text-gold-light" : "border-line text-cream/75 hover:border-gold/60"}`}>
              {formatNumber(n)}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicles */}
      <div className="grid gap-5 lg:grid-cols-3">
        {slots.map((s, i) => (
          <fieldset key={i} className="rounded-2xl border border-line bg-panel p-5">
            <legend className="sr-only">{t("vehicleN", { n: i + 1 })}</legend>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="eyebrow">{t("vehicleN", { n: i + 1 })}</p>
              {slots.length > 1 && (
                <button type="button" onClick={() => setSlots((all) => all.filter((_, j) => j !== i))} className="min-h-10 text-xs text-mist hover:text-gold">
                  {t("remove")}
                </button>
              )}
            </div>
            <label className={label} htmlFor={`own-pick-${i}`}>{t("choose")}</label>
            <select id={`own-pick-${i}`} value={s.pick} onChange={(e) => choose(i, e.target.value)} className="field">
              <option value="">{t("choosePlaceholder")}</option>
              {vehicles.length > 0 && (
                <optgroup label={t("ourStock")}>
                  {vehicles.map((v) => (
                    <option key={v.slug} value={`s:${v.slug}`}>{`${v.manufactureYear} ${v.brand} ${v.model} – ${rs(v.price)}`}</option>
                  ))}
                </optgroup>
              )}
              {brands.map((b) => (
                <optgroup key={b} label={b}>
                  {candidates.map((c, idx) =>
                    c.brand === b ? (
                      <option key={idx} value={`m:${idx}`}>{`${c.model} ${c.label}${c.years ? ` (${c.years})` : ""}`}</option>
                    ) : null,
                  )}
                </optgroup>
              ))}
            </select>

            {s.pick && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="col-span-2 block">
                  <span className={label}>{t("value")}</span>
                  <input inputMode="numeric" value={s.value} onChange={(e) => update(i, { value: e.target.value })} className="field" placeholder="e.g. 8500000" />
                </label>
                <label className="block">
                  <span className={label}>{t("fuel")}</span>
                  <select value={s.fuel} onChange={(e) => update(i, { fuel: e.target.value as Fuel })} className="field">
                    {FUELS.map((f) => (
                      <option key={f} value={f}>{tv(`fuel.${f}`)}</option>
                    ))}
                  </select>
                </label>
                {s.fuel !== "electric" ? (
                  <label className="block">
                    <span className={label}>{t("kmpl")}</span>
                    <input inputMode="decimal" value={s.kmpl} onChange={(e) => update(i, { kmpl: e.target.value })} className="field" />
                  </label>
                ) : (
                  <p className="self-end pb-3 text-xs text-mist">{t("evEnergy", { kwh: rates.evKwhPer100Km })}</p>
                )}
                {s.fuel !== "electric" && (
                  <label className="block">
                    <span className={label}>{t("engineCc")}</span>
                    <input inputMode="numeric" value={s.cc} onChange={(e) => update(i, { cc: e.target.value })} className="field" />
                  </label>
                )}
                <label className="block">
                  <span className={label}>{t("body")}</span>
                  <select value={s.body} onChange={(e) => update(i, { body: e.target.value as BodyType })} className="field">
                    {BODY_TYPES.map((b) => (
                      <option key={b} value={b}>{tb(b)}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>{t("rim")}</span>
                  <select value={s.rim} onChange={(e) => update(i, { rim: Number(e.target.value) as RimSize })} className="field">
                    {RIM_SIZES.map((r) => (
                      <option key={r} value={r}>{t("rimInch", { size: r })}</option>
                    ))}
                  </select>
                </label>
                {!slotInput(s) && <p className="col-span-2 text-xs text-gold-light">{t("needMore")}</p>}
              </div>
            )}
          </fieldset>
        ))}
        {slots.length < 3 && (
          <button type="button" onClick={() => setSlots((all) => [...all, EMPTY_SLOT])} className="min-h-32 rounded-2xl border border-dashed border-line text-cream/75 hover:border-gold hover:text-gold">
            + {t("addVehicle")}
          </button>
        )}
      </div>

      {/* Results */}
      {shown.length > 0 && (
        <section aria-labelledby="own-results" className="space-y-8">
          <h2 id="own-results" className="display-md caps">{t("resultsHeading", { years: YEARS })}</h2>

          <div className="grid gap-5 lg:grid-cols-3">
            {shown.map(({ r, i, name }) => (
              <div key={i} className={`rounded-2xl border p-5 ${cheapest?.i === i ? "border-gold bg-gold/10" : "border-line bg-panel"}`}>
                {cheapest?.i === i && <p className="mb-2 inline-block rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">{t("cheapest")}</p>}
                <p className="font-medium">{name}</p>
                <p className="mt-3 text-xs text-mist">{t("totalCost")}</p>
                <p className="font-display text-3xl text-gold-light">{rs(r.total)}</p>
                <dl className="mt-3 space-y-1 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-mist">{t("perYear")}</dt><dd>{rs(r.total / YEARS)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-mist">{t("running")}</dt><dd>{rs(r.running)}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-mist">{t("resale")}</dt><dd>{rs(r.resale)}</dd></div>
                </dl>
              </div>
            ))}
          </div>

          {/* Stacked bars: 5-year cost by category */}
          <div className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
            <p className="mb-4 text-sm text-mist">{t("chartHeading")}</p>
            <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-cream/85">
              {SEGMENTS.map((seg) => (
                <li key={seg.key} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-sm" style={{ background: seg.color }} aria-hidden="true" />
                  {t(`costs.${seg.key}`)}
                </li>
              ))}
            </ul>
            <div className="space-y-5">
              {shown.map(({ r, i, name }) => {
                const values: Record<(typeof SEGMENTS)[number]["key"], number> = { ...r.totals, depreciation: r.depreciation };
                return (
                  <div key={i}>
                    <div className="mb-1.5 flex justify-between gap-3 text-sm">
                      <span>{name}</span>
                      <span className="tabular-nums text-mist">{rs(r.total)}</span>
                    </div>
                    <div className="flex h-7 gap-[2px]" style={{ width: `${(r.total / maxTotal) * 100}%` }} role="img" aria-label={`${name}: ${SEGMENTS.map((seg) => `${t(`costs.${seg.key}`)} ${rs(values[seg.key])}`).join(", ")}`}>
                      {SEGMENTS.filter((seg) => values[seg.key] > 0).map((seg, k, arr) => (
                        <div
                          key={seg.key}
                          title={`${t(`costs.${seg.key}`)}: ${rs(values[seg.key])}`}
                          className={`h-full min-w-[3px] transition-opacity hover:opacity-80 ${k === arr.length - 1 ? "rounded-r" : ""}`}
                          style={{ flexGrow: values[seg.key], flexBasis: 0, background: seg.color }}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Table: yearly and total breakdown */}
          {shown.map(({ r, i, name }) => (
            <div key={i} className="overflow-x-auto rounded-2xl border border-line bg-panel">
              <table className="w-full min-w-[640px] text-sm">
                <caption className="px-5 pt-4 text-left font-medium">{name}</caption>
                <thead>
                  <tr className="text-mist">
                    <th scope="col" className="px-5 py-3 text-left font-normal">{t("cost")}</th>
                    {r.years.map((_, y) => (
                      <th key={y} scope="col" className="px-3 py-3 text-right font-normal">{t("yearN", { n: y + 1 })}</th>
                    ))}
                    <th scope="col" className="px-5 py-3 text-right font-normal">{t("total")}</th>
                  </tr>
                </thead>
                <tbody>
                  {COST_KEYS.map((k) => (
                    <tr key={k} className="border-t border-line">
                      <th scope="row" className="px-5 py-2.5 text-left font-normal text-cream/85">{t(`costs.${k}`)}</th>
                      {r.years.map((y, n) => (
                        <td key={n} className="px-3 py-2.5 text-right tabular-nums">{formatNumber(y[k])}</td>
                      ))}
                      <td className="px-5 py-2.5 text-right tabular-nums">{formatNumber(r.totals[k])}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-line">
                    <th scope="row" className="px-5 py-2.5 text-left font-normal text-cream/85">{t("costs.depreciation")}</th>
                    <td colSpan={YEARS} className="px-3 py-2.5 text-right text-xs text-mist">{t("resaleNote", { amount: rs(r.resale) })}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{formatNumber(r.depreciation)}</td>
                  </tr>
                  <tr className="border-t border-gold/40 font-medium">
                    <th scope="row" className="px-5 py-3 text-left">{t("total")}</th>
                    {r.years.map((y, n) => (
                      <td key={n} className="px-3 py-3 text-right tabular-nums">{formatNumber(COST_KEYS.reduce((sum, k) => sum + y[k], 0))}</td>
                    ))}
                    <td className="px-5 py-3 text-right tabular-nums text-gold-light">{formatNumber(r.total)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      <div className="rounded-2xl border border-gold/40 bg-gold/5 p-5 text-sm text-cream/85">
        <p className="font-medium text-gold-light">{t("estimateTitle")}</p>
        <p className="mt-1">{t("estimateNote")}</p>
        <p className="mt-2 text-xs text-mist">
          {[ratesUpdated && t("ratesUpdated", { date: ratesUpdated }), fuelUpdated && t("fuelUpdated", { date: fuelUpdated })].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
}
