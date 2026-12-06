import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { toLocalized } from "@/lib/i18n-content";
import { getSetting } from "@/lib/data/tools";
import { parseFuelPrices, type AuctionCode, type AuctionCodeKind, type TaxBand, type TaxComponent, type TaxKind, type TaxSettings } from "@/lib/calculators";
import { parseTestDriveSettings } from "@/lib/test-drive";

/** Cache tags. Admin saves call updateTag(). */
export const TAX_TAG = "tax-rates";
export const AUCTION_TAG = "auction-codes";

type BandRow = {
  id: string;
  component_id: string;
  vehicle_types: string[];
  fuels: string[];
  age_min: number | null;
  age_max: number | null;
  capacity_from: number | string | null;
  capacity_to: number | string | null;
  rate: number | string;
  fixed_amount: number | string;
  threshold: number | string;
  minimum: number | string;
  sort_order: number;
};
export type ComponentRow = {
  id: string;
  code: string;
  name: unknown;
  description: unknown;
  kind: TaxKind;
  base_cif: boolean;
  cif_uplift_percent: number | string;
  base_components: string[];
  active: boolean;
  tax_bands: BandRow[];
};

const num = (v: number | string | null) => (v === null ? null : Number(v));

export function rowToBand(b: BandRow): TaxBand {
  return {
    id: b.id,
    vehicleTypes: b.vehicle_types ?? [],
    fuels: b.fuels ?? [],
    ageMin: b.age_min,
    ageMax: b.age_max,
    capacityFrom: num(b.capacity_from),
    capacityTo: num(b.capacity_to),
    rate: Number(b.rate),
    fixedAmount: Number(b.fixed_amount),
    threshold: Number(b.threshold),
    minimum: Number(b.minimum),
  };
}

export function rowToComponent(r: ComponentRow): TaxComponent {
  return {
    id: r.id,
    code: r.code,
    name: toLocalized(r.name),
    description: toLocalized(r.description),
    kind: r.kind,
    baseCif: r.base_cif,
    cifUpliftPercent: Number(r.cif_uplift_percent),
    baseComponents: r.base_components ?? [],
    active: r.active,
    bands: [...(r.tax_bands ?? [])].sort((a, b) => a.sort_order - b.sort_order).map(rowToBand),
  };
}

export const COMPONENT_SELECT =
  "id, code, name, description, kind, base_cif, cif_uplift_percent, base_components, active, sort_order, tax_bands(id, component_id, vehicle_types, fuels, age_min, age_max, capacity_from, capacity_to, rate, fixed_amount, threshold, minimum, sort_order)";

export const getTaxComponents = unstable_cache(
  async (): Promise<TaxComponent[]> => {
    const { data, error } = await createPublicClient().from("tax_components").select(COMPONENT_SELECT).order("sort_order");
    if (error) throw new Error(`Could not load tax rates: ${error.message}`);
    return (data as unknown as ComponentRow[]).map(rowToComponent);
  },
  ["tax-components"],
  { tags: [TAX_TAG], revalidate: 3600 },
);

export function parseTaxSettings(value: unknown): TaxSettings {
  const v = (value ?? {}) as Record<string, unknown>;
  const rate = Number(v.jpyToLkr);
  return {
    jpyToLkr: Number.isFinite(rate) && rate > 0 ? rate : 2,
    effectiveFrom: typeof v.effectiveFrom === "string" ? v.effectiveFrom : "",
  };
}

/** Everything the tax calculator page needs. */
export async function getTaxCalculatorData() {
  const [components, settings, touched] = await Promise.all([getTaxComponents(), getSetting("tax_calculator"), getSetting("tax_rates")]);
  const dates = [settings?.updatedAt, touched?.updatedAt].filter((d): d is string => Boolean(d)).sort();
  return {
    components: components.filter((c) => c.active),
    settings: parseTaxSettings(settings?.value),
    updatedAt: dates.at(-1) ?? null,
  };
}

export async function getFuelPrices() {
  const s = await getSetting("fuel_prices");
  return { prices: parseFuelPrices(s?.value), updatedAt: s?.updatedAt ?? null };
}

export async function getTestDriveSettings() {
  return parseTestDriveSettings((await getSetting("test_drive"))?.value);
}

export const getAuctionCodes = unstable_cache(
  async (): Promise<AuctionCode[]> => {
    const { data, error } = await createPublicClient().from("auction_codes").select("id, kind, code, meaning").order("kind").order("sort_order");
    if (error) throw new Error(`Could not load auction codes: ${error.message}`);
    return (data as { id: string; kind: AuctionCodeKind; code: string; meaning: unknown }[]).map((r) => ({ ...r, meaning: toLocalized(r.meaning) }));
  },
  ["auction-codes"],
  { tags: [AUCTION_TAG], revalidate: 3600 },
);
