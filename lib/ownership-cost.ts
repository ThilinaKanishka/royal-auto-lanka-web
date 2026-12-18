// Client-safe rules for the 5-year cost of ownership calculator. Every rate
// comes from the admin (settings key "ownership_costs"); the values below are
// only starting examples.
import type { Fuel } from "@/lib/vehicles";
import { BODY_TYPES, type BodyType } from "@/lib/specs";
import { defaultGrade, type FuelPrices } from "@/lib/calculators";

export const RIM_SIZES = [13, 14, 15, 16, 17, 18, 19, 20] as const;
export type RimSize = (typeof RIM_SIZES)[number];
export const YEARS = 5;

/** Revenue licence: the first band whose maxCc is at least the engine size (maxCc null = no limit). */
export type LicenceBand = { maxCc: number | null; petrol: number; diesel: number };

export type OwnershipRates = {
  licenceBands: LicenceBand[];
  /** yearly revenue licence for electric vehicles */
  licenceElectric: number;
  /** hybrid: share of the petrol licence, in % */
  licenceHybridPercent: number;
  /** comprehensive insurance per year, % of the vehicle's value that year */
  insurancePercent: number;
  /** service and repairs, LKR per km, by body type */
  servicePerKm: Record<BodyType, number>;
  /** service cost multiplier by fuel, in % (100 = as listed) */
  serviceFuelPercent: Record<Fuel, number>;
  /** price of one tyre, LKR, by rim size */
  tyrePrice: Record<`${RimSize}`, number>;
  /** km a set of tyres lasts */
  tyreLifeKm: number;
  /** value lost over 5 years, %, by body type */
  depreciation5y: Record<BodyType, number>;
  /** added to the body type's depreciation, percentage points, by fuel */
  depreciationFuelAdjust: Record<Fuel, number>;
  /** electric vehicles: energy use and electricity price */
  evKwhPer100Km: number;
  electricityPerKwh: number;
};

export const DEFAULT_OWNERSHIP_RATES: OwnershipRates = {
  licenceBands: [
    { maxCc: 1000, petrol: 3000, diesel: 4500 },
    { maxCc: 1300, petrol: 4500, diesel: 6500 },
    { maxCc: 1600, petrol: 5500, diesel: 8000 },
    { maxCc: 2000, petrol: 8500, diesel: 12000 },
    { maxCc: 3000, petrol: 13000, diesel: 18000 },
    { maxCc: null, petrol: 20000, diesel: 26000 },
  ],
  licenceElectric: 3000,
  licenceHybridPercent: 100,
  insurancePercent: 3,
  servicePerKm: { hatchback: 6, sedan: 7, wagon: 7, suv: 10, minivan: 9, van: 9, pickup: 10, coupe: 9, convertible: 10 },
  serviceFuelPercent: { petrol: 100, diesel: 110, hybrid: 100, electric: 60 },
  tyrePrice: { "13": 14000, "14": 17000, "15": 21000, "16": 26000, "17": 32000, "18": 40000, "19": 48000, "20": 55000 },
  tyreLifeKm: 40000,
  depreciation5y: { hatchback: 35, sedan: 40, wagon: 40, suv: 30, minivan: 35, van: 30, pickup: 25, coupe: 45, convertible: 45 },
  depreciationFuelAdjust: { petrol: 0, diesel: -3, hybrid: -2, electric: 10 },
  evKwhPer100Km: 15,
  electricityPerKwh: 60,
};

const FUEL_KEYS: Fuel[] = ["petrol", "diesel", "hybrid", "electric"];

/** Rates from the database, with the defaults for anything missing or invalid. */
export function toOwnershipRates(value: unknown): OwnershipRates {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const d = DEFAULT_OWNERSHIP_RATES;
  const n = (x: unknown, fallback: number, max = 1e9) => {
    const k = Number(x);
    return Number.isFinite(k) && k >= 0 && k <= max ? k : fallback;
  };
  const rec = <K extends string>(x: unknown, keys: readonly K[], fallback: Record<K, number>, max?: number, min = 0) => {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    return Object.fromEntries(keys.map((k) => {
      const val = Number(o[k]);
      return [k, Number.isFinite(val) && val >= min && val <= (max ?? 1e9) ? val : fallback[k]];
    })) as Record<K, number>;
  };
  const bands = Array.isArray(v.licenceBands)
    ? v.licenceBands
        .map((b) => (b && typeof b === "object" ? (b as Record<string, unknown>) : null))
        .filter((b): b is Record<string, unknown> => b !== null)
        .map((b) => ({ maxCc: b.maxCc === null || b.maxCc === "" ? null : n(b.maxCc, 0), petrol: n(b.petrol, 0), diesel: n(b.diesel, 0) }))
    : d.licenceBands;
  return {
    licenceBands: bands.length ? bands : d.licenceBands,
    licenceElectric: n(v.licenceElectric, d.licenceElectric),
    licenceHybridPercent: n(v.licenceHybridPercent, d.licenceHybridPercent, 500),
    insurancePercent: n(v.insurancePercent, d.insurancePercent, 100),
    servicePerKm: rec(v.servicePerKm, BODY_TYPES, d.servicePerKm),
    serviceFuelPercent: rec(v.serviceFuelPercent, FUEL_KEYS, d.serviceFuelPercent, 1000),
    tyrePrice: rec(v.tyrePrice, RIM_SIZES.map(String) as `${RimSize}`[], d.tyrePrice),
    tyreLifeKm: n(v.tyreLifeKm, d.tyreLifeKm) || d.tyreLifeKm,
    depreciation5y: rec(v.depreciation5y, BODY_TYPES, d.depreciation5y, 100),
    depreciationFuelAdjust: rec(v.depreciationFuelAdjust, FUEL_KEYS, d.depreciationFuelAdjust, 100, -100),
    evKwhPer100Km: n(v.evKwhPer100Km, d.evKwhPer100Km, 200) || d.evKwhPer100Km,
    electricityPerKwh: n(v.electricityPerKwh, d.electricityPerKwh),
  };
}

/** A usual rim size for a body type, when the vehicle's own isn't known. */
export const DEFAULT_RIM: Record<BodyType, RimSize> = { hatchback: 15, sedan: 16, wagon: 15, suv: 17, minivan: 16, van: 15, pickup: 17, coupe: 17, convertible: 17 };

export type OwnershipInput = {
  /** today's value / price, LKR */
  value: number;
  fuel: Fuel;
  /** km per litre (not used for electric) */
  kmpl: number | null;
  engineCc: number | null;
  bodyType: BodyType;
  rim: RimSize;
};

export const COST_KEYS = ["fuel", "licence", "insurance", "service", "tyres"] as const;
export type CostKey = (typeof COST_KEYS)[number];

export type OwnershipResult = {
  /** running costs per year (index 0 = year 1) */
  years: Record<CostKey, number>[];
  totals: Record<CostKey, number>;
  running: number;
  resale: number;
  depreciation: number;
  /** running costs + value lost */
  total: number;
};

export function licenceFee(input: Pick<OwnershipInput, "fuel" | "engineCc">, r: OwnershipRates) {
  if (input.fuel === "electric") return r.licenceElectric;
  const cc = input.engineCc ?? 0;
  const band = r.licenceBands.find((b) => b.maxCc === null || cc <= b.maxCc) ?? r.licenceBands[r.licenceBands.length - 1];
  if (!band) return 0;
  if (input.fuel === "diesel") return band.diesel;
  return input.fuel === "hybrid" ? Math.round((band.petrol * r.licenceHybridPercent) / 100) : band.petrol;
}

/** 5-year cost of ownership for one vehicle, driving `kmPerYear`. All amounts in LKR, rounded. */
export function ownershipCost(input: OwnershipInput, kmPerYear: number, r: OwnershipRates, fuelPrices: FuelPrices): OwnershipResult {
  const deprPct = Math.min(95, Math.max(0, r.depreciation5y[input.bodyType] + r.depreciationFuelAdjust[input.fuel]));
  const resale = input.value * (1 - deprPct / 100);
  // The value falls by the same share every year, reaching `resale` after 5 years
  const yearlyKeep = input.value > 0 ? Math.pow(resale / input.value, 1 / YEARS) : 1;

  const fuelPerYear =
    input.fuel === "electric"
      ? (kmPerYear / 100) * r.evKwhPer100Km * r.electricityPerKwh
      : input.kmpl && input.kmpl > 0
        ? (kmPerYear / input.kmpl) * fuelPrices[defaultGrade(input.fuel)]
        : 0;
  const licence = licenceFee(input, r);
  const service = kmPerYear * r.servicePerKm[input.bodyType] * (r.serviceFuelPercent[input.fuel] / 100);
  const tyres = (kmPerYear / r.tyreLifeKm) * 4 * r.tyrePrice[`${input.rim}`];

  const years: Record<CostKey, number>[] = [];
  for (let y = 0; y < YEARS; y++) {
    const valueThisYear = input.value * Math.pow(yearlyKeep, y);
    years.push({
      fuel: Math.round(fuelPerYear),
      licence: Math.round(licence),
      insurance: Math.round((valueThisYear * r.insurancePercent) / 100),
      service: Math.round(service),
      tyres: Math.round(tyres),
    });
  }
  const totals = Object.fromEntries(COST_KEYS.map((k) => [k, years.reduce((n, y) => n + y[k], 0)])) as Record<CostKey, number>;
  const running = COST_KEYS.reduce((n, k) => n + totals[k], 0);
  const depreciation = Math.round(input.value - resale);
  return { years, totals, running, resale: Math.round(resale), depreciation, total: running + depreciation };
}
