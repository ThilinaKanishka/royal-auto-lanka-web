// Client-safe vehicle types and helpers. Database queries live in lib/data/vehicles.ts.
export type { Localized } from "@/lib/i18n-content";
import type { Localized } from "@/lib/i18n-content";

export type Fuel = "petrol" | "diesel" | "hybrid" | "electric";
export type Transmission = "automatic" | "manual";

export const FUELS: Fuel[] = ["petrol", "diesel", "hybrid", "electric"];
export const TRANSMISSIONS: Transmission[] = ["automatic", "manual"];

export type Vehicle = {
  id: string;
  slug: string;
  brand: string;
  model: string;
  manufactureYear: number;
  /** null = not registered yet */
  registrationYear: number | null;
  mileageKm: number;
  /** null for electric vehicles */
  engineCc: number | null;
  /** km per litre, for the fuel cost calculator (optional) */
  fuelEconomyKmpl: number | null;
  fuel: Fuel;
  transmission: Transmission;
  colour: Localized;
  owners: number;
  price: number;
  negotiable: boolean;
  sold: boolean;
  featured: boolean;
  /** "Royal Certified": the inspection report is complete */
  certified: boolean;
  /** YYYY-MM-DD — used for "Latest arrivals" and "Newest" sorting */
  addedDate: string;
  /** First image is the cover photo */
  images: string[];
  conditionNotes: Localized;
  description: Localized;
  updatedAt: string;
};

export type SortKey = "newest" | "priceAsc" | "priceDesc" | "mileage";

export function vehicleName(v: Pick<Vehicle, "brand" | "model">) {
  return `${v.brand} ${v.model}`;
}

export function sortVehicles(list: Vehicle[], sort: SortKey): Vehicle[] {
  const copy = [...list];
  switch (sort) {
    case "priceAsc":
      return copy.sort((a, b) => a.price - b.price);
    case "priceDesc":
      return copy.sort((a, b) => b.price - a.price);
    case "mileage":
      return copy.sort((a, b) => a.mileageKm - b.mileageKm);
    default:
      return copy.sort((a, b) => b.addedDate.localeCompare(a.addedDate));
  }
}

/** 8500000 -> "8,500,000" (Sri Lankan prices use western digit grouping). */
export function formatNumber(n: number) {
  return new Intl.NumberFormat("en-US").format(n);
}

/** Turns "Toyota Axio G 2018" into "toyota-axio-g-2018". */
export function slugify(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
