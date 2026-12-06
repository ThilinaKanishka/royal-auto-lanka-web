"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { logToolSearch } from "@/app/actions/tools";
import { defaultGrade, fuelCost, FUEL_GRADES, type FuelGrade, type FuelPrices } from "@/lib/calculators";
import { formatNumber, type Fuel } from "@/lib/vehicles";
import { Info } from "@/components/ui/icons";

export type FuelOption = { id: string; label: string; fuel: Fuel | null; kmpl: number | null };

type Source = "model" | "inventory" | "manual";
type Side = { source: Source; id: string; manualKmpl: string; manualName: string; grade: FuelGrade; gradeTouched: boolean };

const lkr = (n: number) => `LKR ${formatNumber(n)}`;
const blank = (source: Source): Side => ({ source, id: "", manualKmpl: "", manualName: "", grade: "petrol92", gradeTouched: false });

export default function FuelCalculator({
  models,
  vehicles,
  prices,
  updatedLabel,
}: {
  models: FuelOption[];
  vehicles: FuelOption[];
  prices: FuelPrices;
  updatedLabel: string | null;
}) {
  const t = useTranslations("tools.fuel");
  const [sides, setSides] = useState<[Side, Side]>(() => [blank(models.length ? "model" : "manual"), blank(models.length ? "model" : "manual")]);
  const [distance, setDistance] = useState("1500");
  const km = Number(distance.replace(/[,\s]/g, "")) || 0;

  const pick = (s: Side): FuelOption | null => {
    if (s.source === "manual") {
      const kmpl = Number(s.manualKmpl.replace(",", "."));
      return kmpl > 0 ? { id: "manual", label: s.manualName.trim(), fuel: null, kmpl } : null;
    }
    return (s.source === "model" ? models : vehicles).find((o) => o.id === s.id) ?? null;
  };

  const update = (i: 0 | 1, patch: Partial<Side>) =>
    setSides((prev) => {
      const next = [...prev] as [Side, Side];
      const merged = { ...prev[i], ...patch };
      // Choosing a diesel vehicle switches to diesel prices (unless changed by hand)
      if (!merged.gradeTouched && (patch.id !== undefined || patch.source !== undefined)) {
        const opt = merged.source === "manual" ? null : (merged.source === "model" ? models : vehicles).find((o) => o.id === merged.id);
        merged.grade = defaultGrade(opt?.fuel);
      }
      next[i] = merged;
      return next;
    });

  const results = sides.map((s, i) => {
    const opt = pick(s);
    const name = opt?.label || t("vehicleN", { n: i + 1 });
    if (!opt) return { name, cost: null, electric: false, missing: s.source !== "manual" && !!s.id };
    if (opt.fuel === "electric") return { name, cost: null, electric: true, missing: false };
    return { name, cost: opt.kmpl ? fuelCost(km, opt.kmpl, prices[s.grade]) : null, electric: false, missing: !opt.kmpl, kmpl: opt.kmpl };
  });

  // Count which vehicles are compared (no personal data)
  const logged = useRef(new Set<string>());
  const pairKey = sides.map((s) => (s.source === "manual" ? "" : s.id)).join("|");
  useEffect(() => {
    const names = sides
      .map((s) => (s.source === "manual" ? null : (s.source === "model" ? models : vehicles).find((o) => o.id === s.id)?.label))
      .filter((x): x is string => Boolean(x));
    if (!names.length) return;
    const id = setTimeout(() => {
      for (const n of names) {
        if (logged.current.has(n)) continue;
        logged.current.add(n);
        void logToolSearch("fuel_calculator", n);
      }
    }, 2000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the chosen vehicles change
  }, [pairKey]);

  const [a, b] = results;
  const diff = a.cost && b.cost ? a.cost.yearly - b.cost.yearly : null;

  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-2">
        {sides.map((s, i) => {
          const r = results[i];
          const options = s.source === "model" ? models : vehicles;
          return (
            <section key={i} className="rounded-2xl border border-line bg-panel p-5 sm:p-6" aria-labelledby={`fuel-side-${i}`}>
              <h2 id={`fuel-side-${i}`} className="eyebrow mb-4">{t("vehicleN", { n: i + 1 })}</h2>
              <div className="mb-4 flex flex-wrap gap-1 rounded-full border border-line p-1" role="group" aria-label={t("source")}>
                {(["model", "inventory", "manual"] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    aria-pressed={s.source === src}
                    disabled={src === "model" ? !models.length : src === "inventory" ? !vehicles.length : false}
                    onClick={() => update(i as 0 | 1, { source: src, id: "" })}
                    className={`min-h-9 flex-1 rounded-full px-3 text-sm disabled:opacity-40 ${s.source === src ? "bg-gold text-ink" : "text-cream/75"}`}
                  >
                    {t(`sources.${src}`)}
                  </button>
                ))}
              </div>

              {s.source === "manual" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm text-cream/85">{t("name")}</span>
                    <input value={s.manualName} onChange={(e) => update(i as 0 | 1, { manualName: e.target.value })} placeholder={t("namePlaceholder")} className="field" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm text-cream/85">{t("kmpl")}</span>
                    <input value={s.manualKmpl} onChange={(e) => update(i as 0 | 1, { manualKmpl: e.target.value })} inputMode="decimal" placeholder="15" className="field" />
                  </label>
                </div>
              ) : (
                <label className="block">
                  <span className="mb-1.5 block text-sm text-cream/85">{s.source === "model" ? t("chooseModel") : t("chooseVehicle")}</span>
                  <select value={s.id} onChange={(e) => update(i as 0 | 1, { id: e.target.value })} className="field">
                    <option value="">{t("choose")}</option>
                    {options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                        {o.kmpl ? ` · ${o.kmpl} km/l` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="mt-4 block">
                <span className="mb-1.5 block text-sm text-cream/85">{t("grade")}</span>
                <select value={s.grade} onChange={(e) => update(i as 0 | 1, { grade: e.target.value as FuelGrade, gradeTouched: true })} className="field">
                  {FUEL_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {t(`grades.${g}`)} · {lkr(prices[g])}
                    </option>
                  ))}
                </select>
              </label>

              <div className="mt-5 border-t border-line pt-5" aria-live="polite">
                {r.electric ? (
                  <p className="text-sm text-mist">{t("electric")}</p>
                ) : r.missing ? (
                  <p className="text-sm text-gold-light">{t("noEconomy")}</p>
                ) : r.cost ? (
                  <dl className="grid grid-cols-2 gap-4">
                    <div>
                      <dt className="text-xs text-mist">{t("monthly")}</dt>
                      <dd className="mt-1 font-display text-2xl text-cream tabular-nums">{lkr(r.cost.monthly)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-mist">{t("yearly")}</dt>
                      <dd className="mt-1 font-display text-2xl text-gold-light tabular-nums">{lkr(r.cost.yearly)}</dd>
                    </div>
                    <div className="col-span-2 text-xs text-mist">{t("litres", { litres: formatNumber(Math.round(r.cost.litres)), kmpl: r.kmpl ?? 0 })}</div>
                  </dl>
                ) : (
                  <p className="text-sm text-mist">{t("pick")}</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <label className="block rounded-2xl border border-line bg-panel p-5 sm:p-6">
          <span className="mb-1.5 block text-sm text-cream/85">{t("distance")}</span>
          <div className="flex items-center gap-2">
            <input value={distance} onChange={(e) => setDistance(e.target.value)} inputMode="numeric" className="field" />
            <span className="text-sm text-mist">km</span>
          </div>
          <span className="mt-2 block text-xs text-mist">{t("distanceHint")}</span>
        </label>
        <div className="flex flex-col justify-center rounded-2xl border border-gold/40 bg-gold/[0.06] p-5 sm:p-6" aria-live="polite">
          {diff === null ? (
            <p className="text-cream/70">{t("diffPrompt")}</p>
          ) : diff === 0 ? (
            <p className="font-display text-2xl text-cream">{t("same")}</p>
          ) : (
            <>
              <p className="font-display text-2xl leading-snug text-cream sm:text-3xl">
                {t("cheaper", { name: diff > 0 ? b.name : a.name, amount: lkr(Math.abs(diff)) })}
              </p>
              <p className="mt-2 text-sm text-mist">{t("perMonth", { amount: lkr(Math.round(Math.abs(diff) / 12)) })}</p>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 flex gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm text-cream/80">
        <Info className="mt-0.5 shrink-0 text-gold" />
        <div>
          <p>{t("disclaimer")}</p>
          {updatedLabel && <p className="mt-2 text-xs text-gold-light">{updatedLabel}</p>}
        </div>
      </div>
    </div>
  );
}
