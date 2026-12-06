"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { logToolSearch } from "@/app/actions/tools";
import { tr } from "@/lib/i18n-content";
import { FUELS, formatNumber, type Fuel } from "@/lib/vehicles";
import { AGE_CHOICES, calculateTax, TAX_VEHICLE_TYPES, type TaxComponent, type TaxLine, type TaxSettings, type TaxVehicleType } from "@/lib/calculators";
import { Info } from "@/components/ui/icons";

const parseAmount = (s: string) => {
  const n = Number(s.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const pct = (n: number) => `${Number(n.toFixed(2))}%`;
const lkr = (n: number) => `LKR ${formatNumber(Math.round(n))}`;

export default function TaxCalculator({
  components,
  settings,
  updatedLabel,
}: {
  components: TaxComponent[];
  settings: TaxSettings;
  /** "Rates last updated …", formatted on the server */
  updatedLabel: string | null;
}) {
  const t = useTranslations("tools.tax");
  const tv = useTranslations("vehicle");
  const locale = useLocale() as AppLocale;
  const [vehicleType, setVehicleType] = useState<TaxVehicleType>("car");
  const [fuel, setFuel] = useState<Fuel>("hybrid");
  const [capacity, setCapacity] = useState("");
  const [age, setAge] = useState(1);
  const [currency, setCurrency] = useState<"JPY" | "LKR">("JPY");
  const [cif, setCif] = useState("");

  const electric = fuel === "electric";
  const cifValue = parseAmount(cif);
  const capacityValue = parseAmount(capacity);
  const cifLkr = currency === "JPY" ? cifValue * settings.jpyToLkr : cifValue;
  const ready = cifValue > 0 && capacityValue > 0;

  const result = useMemo(
    () => (ready ? calculateTax({ vehicleType, fuel, capacity: capacityValue, age, cifLkr }, components) : null),
    [ready, vehicleType, fuel, capacityValue, age, cifLkr, components],
  );

  // Count which engines people check (no personal data), once per combination
  const logged = useRef(new Set<string>());
  useEffect(() => {
    if (!ready) return;
    const term = `${fuel} ${capacityValue}${electric ? "kW" : "cc"}`;
    const id = setTimeout(() => {
      if (logged.current.has(term)) return;
      logged.current.add(term);
      void logToolSearch("tax_calculator", term);
    }, 2500);
    return () => clearTimeout(id);
  }, [ready, fuel, capacityValue, electric]);

  const explain = (l: TaxLine) => {
    const { component: c, band: b } = l;
    if (c.kind === "per_unit") {
      const text = t("explain.perUnit", { rate: formatNumber(b.rate), capacity: formatNumber(capacityValue), unit: electric ? "kW" : "cc" });
      return b.minimum > 0 && l.amount === Math.round(b.minimum + b.fixedAmount) ? `${text} · ${t("explain.minimum", { amount: lkr(b.minimum) })}` : text;
    }
    if (c.kind === "fixed") return t("explain.fixed");
    return b.threshold > 0
      ? t("explain.percentAbove", { rate: pct(b.rate), base: lkr(l.base), threshold: lkr(b.threshold) })
      : t("explain.percent", { rate: pct(b.rate), base: lkr(l.base) });
  };

  const chip = (on: boolean) =>
    `min-h-11 rounded-full border px-4 text-sm transition-colors ${on ? "border-gold bg-gold text-ink" : "border-line text-cream/80 hover:border-gold"}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
      {/* Inputs */}
      <div className="space-y-6 rounded-2xl border border-line bg-panel p-5 sm:p-7 lg:self-start">
        <fieldset>
          <legend className="mb-2 text-sm text-cream/85">{t("vehicleType")}</legend>
          <div className="flex flex-wrap gap-2">
            {TAX_VEHICLE_TYPES.map((v) => (
              <button key={v} type="button" aria-pressed={vehicleType === v} onClick={() => setVehicleType(v)} className={chip(vehicleType === v)}>
                {t(`types.${v}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm text-cream/85">{t("fuel")}</legend>
          <div className="flex flex-wrap gap-2">
            {FUELS.map((f) => (
              <button key={f} type="button" aria-pressed={fuel === f} onClick={() => setFuel(f)} className={chip(fuel === f)}>
                {tv(`fuel.${f}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-cream/85">{electric ? t("power") : t("engine")}</span>
            <input value={capacity} onChange={(e) => setCapacity(e.target.value)} inputMode="numeric" placeholder={electric ? "80" : "1500"} className="field" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-cream/85">{t("age")}</span>
            <select value={age} onChange={(e) => setAge(Number(e.target.value))} className="field">
              {AGE_CHOICES.map((a) => (
                <option key={a} value={a}>{t(`ages.${a}`)}</option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <label htmlFor="cif" className="mb-2 block text-sm text-cream/85">{t("cif")}</label>
          <div className="flex gap-2">
            <div className="flex shrink-0 rounded-full border border-line p-1" role="group" aria-label={t("currency")}>
              {(["JPY", "LKR"] as const).map((c) => (
                <button key={c} type="button" aria-pressed={currency === c} onClick={() => setCurrency(c)} className={`min-h-9 rounded-full px-3 text-sm ${currency === c ? "bg-gold text-ink" : "text-cream/75"}`}>
                  {c}
                </button>
              ))}
            </div>
            <input id="cif" value={cif} onChange={(e) => setCif(e.target.value)} inputMode="numeric" placeholder={currency === "JPY" ? "2,500,000" : "5,000,000"} className="field flex-1" />
          </div>
          <p className="mt-2 text-xs text-mist">{t("cifHint")}</p>
          <p className="mt-1 text-xs text-gold-light">
            {t("rate", { rate: settings.jpyToLkr.toFixed(4).replace(/0+$/, "").replace(/\.$/, "") })}
            {settings.effectiveFrom ? ` · ${t("effective", { date: settings.effectiveFrom })}` : ""}
          </p>
        </div>
      </div>

      {/* Breakdown */}
      <div aria-live="polite">
        {!result ? (
          <div className="grid min-h-60 place-items-center rounded-2xl border border-dashed border-line p-8 text-center text-mist">{t("empty")}</div>
        ) : (
          <div className="rounded-2xl border border-line bg-panel">
            <table className="w-full text-sm">
              <caption className="sr-only">{t("breakdown")}</caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-mist">
                  <th className="p-4 font-normal sm:px-6">{t("component")}</th>
                  <th className="p-4 text-right font-normal sm:px-6">{t("amount")}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-line">
                  <th scope="row" className="p-4 text-left font-normal sm:px-6">
                    <span className="text-cream">{t("cifLkr")}</span>
                    {currency === "JPY" && <span className="mt-0.5 block text-xs text-mist">JPY {formatNumber(cifValue)} × {settings.jpyToLkr}</span>}
                  </th>
                  <td className="p-4 text-right whitespace-nowrap tabular-nums sm:px-6">{lkr(cifLkr)}</td>
                </tr>
                {result.lines.map((l) => (
                  <tr key={l.component.id} className="border-b border-line">
                    <th scope="row" className="p-4 text-left font-normal sm:px-6">
                      <span className="text-cream">{tr(l.component.name, locale)}</span>
                      <span className="mt-0.5 block text-xs text-mist">{explain(l)}</span>
                    </th>
                    <td className="p-4 text-right whitespace-nowrap tabular-nums sm:px-6">{lkr(l.amount)}</td>
                  </tr>
                ))}
                <tr className="border-b border-line bg-ink/40">
                  <th scope="row" className="p-4 text-left font-medium sm:px-6">{t("totalTax")}</th>
                  <td className="p-4 text-right font-medium whitespace-nowrap tabular-nums sm:px-6">{lkr(result.totalTax)}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="p-4 text-left font-normal sm:px-6">
                    <span className="eyebrow">{t("total")}</span>
                    <span className="mt-1 block text-xs text-mist">{t("totalHint")}</span>
                  </th>
                  <td className="p-4 text-right font-display text-2xl whitespace-nowrap text-gold-light tabular-nums sm:px-6 sm:text-3xl">{lkr(result.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <div className="mt-5 flex gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm text-cream/80">
          <Info className="mt-0.5 shrink-0 text-gold" />
          <div>
            <p>{t("disclaimer")}</p>
            {updatedLabel && <p className="mt-2 text-xs text-gold-light">{updatedLabel}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
