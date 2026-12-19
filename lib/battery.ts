// Client-safe types and helpers for hybrid / EV battery health checks.
import { toLocalized, type Localized } from "@/lib/i18n-content";

export const HYBRID_RESULTS = ["excellent", "good", "fair", "weak"] as const;
export type HybridResult = (typeof HYBRID_RESULTS)[number];

/** Slug of the draft article "How to check the battery of a used Aqua, Prius or Leaf". */
export const BATTERY_ARTICLE_SLUG = "check-used-aqua-prius-leaf-battery";

export type BatteryCheck = {
  vehicleId: string;
  /** YYYY-MM-DD */
  checkedOn: string;
  /** electric: capacity bars out of 12 (Nissan Leaf) */
  capacityBars: number | null;
  /** state of health in percent (electric, or a hybrid tester that gives one) */
  sohPercent: number | null;
  hybridResult: HybridResult | null;
  notes: Localized;
  photo: string | null;
  updatedAt: string | null;
};

export const BATTERY_COLUMNS = "vehicle_id, checked_on, capacity_bars, soh_percent, hybrid_result, notes, photo, updated_at";

export type BatteryRow = {
  vehicle_id: string;
  checked_on: string;
  capacity_bars: number | null;
  soh_percent: number | string | null;
  hybrid_result: string | null;
  notes: unknown;
  photo: string | null;
  updated_at: string | null;
};

export function rowToBattery(r: BatteryRow): BatteryCheck {
  return {
    vehicleId: r.vehicle_id,
    checkedOn: r.checked_on,
    capacityBars: r.capacity_bars,
    sohPercent: r.soh_percent === null ? null : Number(r.soh_percent),
    hybridResult: HYBRID_RESULTS.includes(r.hybrid_result as HybridResult) ? (r.hybrid_result as HybridResult) : null,
    notes: toLocalized(r.notes),
    photo: r.photo,
    updatedAt: r.updated_at,
  };
}

/**
 * One 0–100 value for the gauge: the state of health if known, otherwise the
 * capacity bars (12 bars = 100) or the hybrid result.
 */
export function batteryGaugeValue(b: BatteryCheck): number | null {
  if (b.sohPercent !== null) return b.sohPercent;
  if (b.capacityBars !== null) return Math.round((b.capacityBars / 12) * 100);
  if (b.hybridResult) return { excellent: 95, good: 80, fair: 60, weak: 35 }[b.hybridResult];
  return null;
}
