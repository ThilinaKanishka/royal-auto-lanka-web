"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { storagePathFromUrl } from "@/lib/admin/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { INSPECTIONS_TAG, VEHICLES_TAG } from "@/lib/data/vehicles";
import {
  INSPECTION_ITEMS,
  INSPECTION_STATUSES,
  PAINT_PANELS,
  TYRE_POSITIONS,
  isInspectionComplete,
  type Inspection,
} from "@/lib/inspection";

export type InspectionFormState = {
  ok?: boolean;
  message?: string;
  complete?: boolean;
  savedAt?: number;
};

const thisYear = new Date().getFullYear();
const note = z.object({ en: z.string().trim().max(500), si: z.string().trim().max(500), ta: z.string().trim().max(500) });
const optNum = (min: number, max: number) => z.number().min(min).max(max).nullable();

const schema = z.object({
  inspectorName: z.string().trim().max(80),
  inspectedOn: z.iso.date().nullable(),
  // z.record with enum keys needs every item to be present
  items: z.record(
    z.enum(INSPECTION_ITEMS),
    z.object({
      status: z.enum(INSPECTION_STATUSES).nullable(),
      note,
      photos: z.array(z.url()).max(12),
    }),
  ),
  paint: z.partialRecord(z.enum(PAINT_PANELS), z.number().min(1).max(5000)),
  tyres: z.partialRecord(z.enum(TYRE_POSITIONS), z.object({ treadMm: optNum(0, 30), year: optNum(1990, thisYear + 1) })),
  documents: z.object({
    registration: z.boolean().nullable(),
    owners: optNum(0, 20),
    originalBook: z.boolean().nullable(),
  }),
});

/** Every photo URL used by an inspection. */
function photosOf(items: unknown): string[] {
  if (!items || typeof items !== "object") return [];
  return Object.values(items as Record<string, { photos?: unknown }>).flatMap((it) =>
    Array.isArray(it?.photos) ? it.photos.filter((p): p is string => typeof p === "string") : [],
  );
}

/**
 * Saves a vehicle's inspection (sent from the form as JSON). When every item
 * has a result and the inspector and date are filled in, the inspection is
 * complete and the vehicle becomes "Royal Certified" (database trigger).
 */
export async function saveInspection(vehicleId: string, _prev: InspectionFormState, fd: FormData): Promise<InspectionFormState> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(vehicleId)) return { ok: false, message: "Unknown vehicle." };

  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("inspection") ?? ""));
  } catch {
    return { ok: false, message: "Could not read the form. Please try again." };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `Please check “${issue.path.join(" › ")}”: ${issue.message}` };
  }
  const v = parsed.data as Pick<Inspection, "inspectorName" | "inspectedOn" | "items" | "paint" | "tyres" | "documents">;
  const complete = isInspectionComplete(v);

  const supabase = await createSessionClient();
  const { data: before } = await supabase.from("vehicle_inspections").select("items").eq("vehicle_id", vehicleId).maybeSingle();
  const { error } = await supabase.from("vehicle_inspections").upsert({
    vehicle_id: vehicleId,
    inspector_name: v.inspectorName,
    inspected_on: v.inspectedOn,
    items: v.items,
    paint: v.paint,
    tyres: v.tyres,
    documents: v.documents,
    complete,
  });
  if (error) return { ok: false, message: `Could not save: ${error.message}` };

  // Delete photos that were removed from the report
  const kept = new Set(photosOf(v.items));
  const removed = photosOf(before?.items)
    .filter((u) => !kept.has(u))
    .map(storagePathFromUrl)
    .filter((p): p is string => Boolean(p));
  if (removed.length) await supabase.storage.from(MEDIA_BUCKET).remove(removed);

  updateTag(INSPECTIONS_TAG);
  updateTag(VEHICLES_TAG);
  return { ok: true, complete, savedAt: Date.now() };
}

/** Removes the inspection report and its photos (the badge goes away). */
export async function deleteInspection(vehicleId: string): Promise<InspectionFormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data: before } = await supabase.from("vehicle_inspections").select("items").eq("vehicle_id", vehicleId).maybeSingle();
  const { error } = await supabase.from("vehicle_inspections").delete().eq("vehicle_id", vehicleId);
  if (error) return { ok: false, message: error.message };
  const paths = photosOf(before?.items)
    .map(storagePathFromUrl)
    .filter((p): p is string => Boolean(p));
  if (paths.length) await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  updateTag(INSPECTIONS_TAG);
  updateTag(VEHICLES_TAG);
  return { ok: true, complete: false, savedAt: Date.now() };
}
