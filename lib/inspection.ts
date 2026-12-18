// Client-safe types and helpers for "Royal Certified" inspection reports.
import type { Localized } from "@/lib/i18n-content";

export const INSPECTION_ITEMS = [
  "paint",
  "body",
  "tyres",
  "engine",
  "gearbox",
  "obd",
  "suspension",
  "brakes",
  "ac",
  "electrics",
  "interior",
  "underbody",
  "documents",
] as const;
export type InspectionItemKey = (typeof INSPECTION_ITEMS)[number];

export const INSPECTION_STATUSES = ["pass", "attention", "fail"] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

/** Panels for the optional paint thickness readings (microns). */
export const PAINT_PANELS = [
  "bonnet",
  "roof",
  "boot",
  "frontBumper",
  "rearBumper",
  "frontLeftFender",
  "frontRightFender",
  "frontLeftDoor",
  "frontRightDoor",
  "rearLeftDoor",
  "rearRightDoor",
  "rearLeftQuarter",
  "rearRightQuarter",
] as const;
export type PaintPanel = (typeof PAINT_PANELS)[number];

export const TYRE_POSITIONS = ["frontLeft", "frontRight", "rearLeft", "rearRight", "spare"] as const;
export type TyrePosition = (typeof TYRE_POSITIONS)[number];

export type InspectionItem = {
  status: InspectionStatus | null;
  note: Localized;
  photos: string[];
};

export type Tyre = { treadMm: number | null; year: number | null };

export type InspectionDocuments = {
  /** registration certificate (CR) checked */
  registration: boolean | null;
  owners: number | null;
  originalBook: boolean | null;
};

export type Inspection = {
  vehicleId: string;
  inspectorName: string;
  /** YYYY-MM-DD */
  inspectedOn: string | null;
  items: Record<InspectionItemKey, InspectionItem>;
  paint: Partial<Record<PaintPanel, number>>;
  tyres: Partial<Record<TyrePosition, Tyre>>;
  documents: InspectionDocuments;
  complete: boolean;
  updatedAt: string | null;
};

const emptyItem = (): InspectionItem => ({ status: null, note: { en: "", si: "", ta: "" }, photos: [] });

export function emptyInspection(vehicleId: string): Inspection {
  return {
    vehicleId,
    inspectorName: "",
    inspectedOn: null,
    items: Object.fromEntries(INSPECTION_ITEMS.map((k) => [k, emptyItem()])) as Inspection["items"],
    paint: {},
    tyres: {},
    documents: { registration: null, owners: null, originalBook: null },
    complete: false,
    updatedAt: null,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const bool = (v: unknown) => (typeof v === "boolean" ? v : null);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Turns a database row (snake_case, jsonb) into an Inspection, ignoring anything unexpected. */
export function rowToInspection(r: {
  vehicle_id: string;
  inspector_name: string | null;
  inspected_on: string | null;
  items: unknown;
  paint: unknown;
  tyres: unknown;
  documents: unknown;
  complete: boolean;
  updated_at?: string | null;
}): Inspection {
  const base = emptyInspection(r.vehicle_id);
  const items = isObj(r.items) ? r.items : {};
  for (const k of INSPECTION_ITEMS) {
    const it = items[k];
    if (!isObj(it)) continue;
    const status = INSPECTION_STATUSES.includes(it.status as InspectionStatus) ? (it.status as InspectionStatus) : null;
    const note = isObj(it.note) ? { en: str(it.note.en), si: str(it.note.si), ta: str(it.note.ta) } : { en: "", si: "", ta: "" };
    const photos = Array.isArray(it.photos) ? it.photos.filter((p): p is string => typeof p === "string") : [];
    base.items[k] = { status, note, photos };
  }
  const paint = isObj(r.paint) ? r.paint : {};
  for (const p of PAINT_PANELS) {
    const n = num(paint[p]);
    if (n !== null) base.paint[p] = n;
  }
  const tyres = isObj(r.tyres) ? r.tyres : {};
  for (const p of TYRE_POSITIONS) {
    const t = tyres[p];
    if (!isObj(t)) continue;
    const tyre = { treadMm: num(t.treadMm), year: num(t.year) };
    if (tyre.treadMm !== null || tyre.year !== null) base.tyres[p] = tyre;
  }
  const d = isObj(r.documents) ? r.documents : {};
  base.documents = { registration: bool(d.registration), owners: num(d.owners), originalBook: bool(d.originalBook) };
  base.inspectorName = r.inspector_name ?? "";
  base.inspectedOn = r.inspected_on;
  base.complete = r.complete;
  base.updatedAt = r.updated_at ?? null;
  return base;
}

/** Complete = every item has a result, and the inspector and date are filled in. */
export function isInspectionComplete(i: Pick<Inspection, "items" | "inspectorName" | "inspectedOn">) {
  return Boolean(i.inspectorName.trim() && i.inspectedOn && INSPECTION_ITEMS.every((k) => i.items[k].status));
}

/**
 * Summary score out of 100: Pass = full marks, Attention = half, Fail = none.
 * Only items with a result count.
 */
export function inspectionScore(items: Inspection["items"]) {
  const counts = { pass: 0, attention: 0, fail: 0 };
  for (const k of INSPECTION_ITEMS) {
    const s = items[k].status;
    if (s) counts[s]++;
  }
  const rated = counts.pass + counts.attention + counts.fail;
  const score = rated ? Math.round(((counts.pass + counts.attention * 0.5) / rated) * 100) : 0;
  return { score, rated, total: INSPECTION_ITEMS.length, ...counts };
}
