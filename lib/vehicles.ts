import data from "@/data/vehicles.json";
import type { AppLocale } from "@/i18n/routing";

export type Localized = Record<AppLocale, string>;
export type Fuel = "petrol" | "diesel" | "hybrid" | "electric";
export type Transmission = "automatic" | "manual";

export type Vehicle = {
  slug: string;
  brand: string;
  model: string;
  manufactureYear: number;
  registrationYear: number;
  mileageKm: number;
  engineCc: number;
  fuel: Fuel;
  transmission: Transmission;
  colour: Localized;
  owners: number;
  price: number;
  negotiable: boolean;
  sold: boolean;
  /** YYYY-MM-DD — used for "Latest arrivals" and "Newest" sorting */
  addedDate: string;
  images: string[];
  conditionNotes: Localized;
  description: Localized;
};

export type SortKey = "newest" | "priceAsc" | "priceDesc" | "mileage";

const vehicles = data as Vehicle[];

export function vehicleName(v: Pick<Vehicle, "brand" | "model">) {
  return `${v.brand} ${v.model}`;
}

/** All vehicles, newest arrivals first. */
export function getAllVehicles(): Vehicle[] {
  return sortVehicles(vehicles, "newest");
}

export function getVehicle(slug: string): Vehicle | undefined {
  return vehicles.find((v) => v.slug === slug);
}

/** Newest arrivals; available vehicles are shown before sold ones. */
export function getLatestVehicles(limit = 6): Vehicle[] {
  return [...getAllVehicles()].sort((a, b) => Number(a.sold) - Number(b.sold)).slice(0, limit);
}

export function getRelatedVehicles(current: Vehicle, limit = 3): Vehicle[] {
  return getAllVehicles()
    .filter((v) => v.slug !== current.slug && !v.sold)
    .sort((a, b) => Math.abs(a.price - current.price) - Math.abs(b.price - current.price))
    .slice(0, limit);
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
