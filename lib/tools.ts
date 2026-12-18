// Client-safe types and helpers for the vehicle information tools.
import type { Localized } from "@/lib/i18n-content";

/** Every tool page, in menu order. */
export const TOOLS = [
  { key: "carFinder", path: "/tools/car-finder" },
  { key: "gradeComparison", path: "/tools/grade-comparison" },
  { key: "vehicleComparison", path: "/tools/vehicle-comparison" },
  { key: "shippingSchedule", path: "/tools/shipping-schedule" },
  { key: "manufactureYear", path: "/tools/manufacture-year" },
  { key: "taxCalculator", path: "/tools/tax-calculator" },
  { key: "fuelCalculator", path: "/tools/fuel-calculator" },
  { key: "ownershipCost", path: "/tools/ownership-cost" },
  { key: "auctionSheet", path: "/tools/auction-sheet" },
] as const;
export type ToolKey = (typeof TOOLS)[number]["key"];

export const SHIPPING_STATUSES = ["scheduled", "departed", "arrived", "delayed"] as const;
export type ShippingStatus = (typeof SHIPPING_STATUSES)[number];

export type ShippingRow = {
  id: string;
  vessel: string;
  port: string;
  departure: string;
  eta: string | null;
  status: ShippingStatus;
  notes: Localized;
};

// ---------------------------------------------------------------------------
// Chassis numbers
// ---------------------------------------------------------------------------

export type ParsedChassis = { code: string; serial: number; serialText: string };

/**
 * Splits a Japanese chassis (frame) number into its code and serial number:
 *   "KSP210-0012345"      -> KSP210 / 12345
 *   "DBA-KSP210-0012345"  -> KSP210 / 12345 (the emissions prefix is ignored)
 *   "ksp210 0012345"      -> KSP210 / 12345
 *   "KSP2100012345"       -> KSP210 / 12345 (serials are 6–7 digits)
 */
export function parseChassis(input: string): ParsedChassis | null {
  const clean = input
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[‐-―−－_/]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (!clean) return null;

  let code: string | undefined;
  let serialText: string | undefined;
  const parts = clean.split("-");
  if (parts.length >= 2) {
    serialText = parts[parts.length - 1];
    code = parts[parts.length - 2];
  } else {
    const m = clean.match(/^([A-Z0-9]*[A-Z][A-Z0-9]*?)(\d{7}|\d{6})$/);
    if (m) [, code, serialText] = m;
  }
  if (!code || !serialText) return null;
  if (!/^[A-Z0-9]{2,12}$/.test(code) || !/[A-Z]/.test(code) || !/^\d{1,9}$/.test(serialText)) return null;
  return { code, serial: Number(serialText), serialText };
}
