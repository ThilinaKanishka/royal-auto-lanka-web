// Client-safe types and maths for the tax and fuel calculators.
import type { Localized } from "@/lib/i18n-content";
import type { Fuel } from "@/lib/vehicles";

// ---------------------------------------------------------------------------
// Import tax
// ---------------------------------------------------------------------------
export const TAX_VEHICLE_TYPES = ["car", "suv", "van", "pickup"] as const;
export type TaxVehicleType = (typeof TAX_VEHICLE_TYPES)[number];

export const TAX_KINDS = ["percent", "per_unit", "fixed"] as const;
export type TaxKind = (typeof TAX_KINDS)[number];

/** Vehicle age choices: 0 = less than 1 year … 3 = 3 years or more */
export const AGE_CHOICES = [0, 1, 2, 3] as const;

export type TaxBand = {
  id: string;
  vehicleTypes: string[];
  fuels: string[];
  ageMin: number | null;
  ageMax: number | null;
  capacityFrom: number | null;
  capacityTo: number | null;
  rate: number;
  fixedAmount: number;
  threshold: number;
  minimum: number;
};

export type TaxComponent = {
  id: string;
  code: string;
  name: Localized;
  description: Localized;
  kind: TaxKind;
  baseCif: boolean;
  cifUpliftPercent: number;
  baseComponents: string[];
  active: boolean;
  bands: TaxBand[];
};

export type TaxSettings = { jpyToLkr: number; effectiveFrom: string };

export type TaxInput = {
  vehicleType: TaxVehicleType;
  fuel: Fuel;
  /** engine cc, or motor kW for electric vehicles */
  capacity: number;
  age: number;
  /** CIF value in LKR */
  cifLkr: number;
};

export type TaxLine = { component: TaxComponent; band: TaxBand; base: number; amount: number };

export function bandMatches(b: TaxBand, input: TaxInput) {
  return (
    (b.vehicleTypes.length === 0 || b.vehicleTypes.includes(input.vehicleType)) &&
    (b.fuels.length === 0 || b.fuels.includes(input.fuel)) &&
    (b.ageMin === null || input.age >= b.ageMin) &&
    (b.ageMax === null || input.age <= b.ageMax) &&
    (b.capacityFrom === null || input.capacity > b.capacityFrom) &&
    (b.capacityTo === null || input.capacity <= b.capacityTo)
  );
}

/**
 * Works the taxes out in the admin's order. Each component uses the first
 * band that matches the vehicle; with no matching band it does not apply.
 */
export function calculateTax(input: TaxInput, components: TaxComponent[]) {
  const amounts = new Map<string, number>();
  const lines: TaxLine[] = [];
  for (const c of components) {
    if (!c.active) continue;
    const band = c.bands.find((b) => bandMatches(b, input));
    if (!band) continue;
    let base = c.baseCif ? input.cifLkr * (1 + c.cifUpliftPercent / 100) : 0;
    for (const code of c.baseComponents) base += amounts.get(code) ?? 0;

    let amount =
      c.kind === "percent"
        ? (Math.max(0, base - band.threshold) * band.rate) / 100
        : c.kind === "per_unit"
          ? input.capacity * band.rate
          : 0;
    amount = Math.max(amount, band.minimum) + band.fixedAmount;
    amount = Math.round(amount);
    amounts.set(c.code, amount);
    lines.push({ component: c, band, base: Math.round(base), amount });
  }
  const totalTax = lines.reduce((s, l) => s + l.amount, 0);
  return { lines, totalTax, total: Math.round(input.cifLkr) + totalTax };
}

// ---------------------------------------------------------------------------
// Fuel
// ---------------------------------------------------------------------------
export const FUEL_GRADES = ["petrol92", "petrol95", "autoDiesel", "superDiesel"] as const;
export type FuelGrade = (typeof FUEL_GRADES)[number];
export type FuelPrices = Record<FuelGrade, number>;

export const DEFAULT_FUEL_PRICES: FuelPrices = { petrol92: 299, petrol95: 361, autoDiesel: 277, superDiesel: 313 };

export function parseFuelPrices(value: unknown): FuelPrices {
  const v = (value ?? {}) as Record<string, unknown>;
  const out = { ...DEFAULT_FUEL_PRICES };
  for (const g of FUEL_GRADES) {
    const n = Number(v[g]);
    if (Number.isFinite(n) && n > 0) out[g] = n;
  }
  return out;
}

/** The usual pump fuel for a vehicle's fuel type. */
export function defaultGrade(fuel: Fuel | null | undefined): FuelGrade {
  return fuel === "diesel" ? "autoDiesel" : "petrol92";
}

/** Monthly and yearly fuel cost in LKR. */
export function fuelCost(kmPerMonth: number, kmPerLitre: number, pricePerLitre: number) {
  if (!(kmPerMonth > 0) || !(kmPerLitre > 0)) return null;
  const monthly = (kmPerMonth / kmPerLitre) * pricePerLitre;
  return { litres: kmPerMonth / kmPerLitre, monthly: Math.round(monthly), yearly: Math.round(monthly * 12) };
}

// ---------------------------------------------------------------------------
// Auction sheet codes
// ---------------------------------------------------------------------------
export const AUCTION_CODE_KINDS = ["damage", "grade", "interior"] as const;
export type AuctionCodeKind = (typeof AUCTION_CODE_KINDS)[number];
export type AuctionCode = { id: string; kind: AuctionCodeKind; code: string; meaning: Localized };
