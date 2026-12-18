"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { storagePathFromUrl } from "@/lib/admin/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { BATTERY_TAG } from "@/lib/data/vehicles";
import { HYBRID_RESULTS } from "@/lib/battery";

export type BatteryFormState = { ok?: boolean; message?: string; errors?: Record<string, string>; savedAt?: number };

const optNumber = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (v === "" || v == null ? null : Number(String(v).replace(",", "."))), z.number(msg).min(min, msg).max(max, msg).nullable());

const schema = z.object({
  checked_on: z.iso.date("Choose the check date"),
  capacity_bars: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int("Whole bars, 0 to 12").min(0, "0 to 12").max(12, "0 to 12").nullable()),
  soh_percent: optNumber(0, 100, "Enter a percentage from 0 to 100"),
  hybrid_result: z.preprocess((v) => (v === "" || v == null ? null : v), z.enum(HYBRID_RESULTS).nullable()),
  notes: z.object({ en: z.string().trim().max(1000), si: z.string().trim().max(1000), ta: z.string().trim().max(1000) }),
  photo: z.preprocess((v) => (v === "" || v == null ? null : v), z.url().nullable()),
});

async function removePhoto(url: string | null | undefined) {
  const path = url ? storagePathFromUrl(url) : null;
  if (!path) return;
  const supabase = await createSessionClient();
  await supabase.storage.from(MEDIA_BUCKET).remove([path]);
}

export async function saveBatteryCheck(vehicleId: string, _prev: BatteryFormState, fd: FormData): Promise<BatteryFormState> {
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(vehicleId)) return { ok: false, message: "Unknown vehicle." };
  const s = (k: string) => String(fd.get(k) ?? "");
  let photos: unknown = [];
  try {
    photos = JSON.parse(s("photo") || "[]");
  } catch {}
  const parsed = schema.safeParse({
    checked_on: s("checked_on"),
    capacity_bars: s("capacity_bars"),
    soh_percent: s("soh_percent"),
    hybrid_result: s("hybrid_result"),
    notes: { en: s("battery_notes.en"), si: s("battery_notes.si"), ta: s("battery_notes.ta") },
    photo: Array.isArray(photos) ? (photos[0] ?? null) : null,
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[issue.path.join(".")] ??= issue.message;
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const v = parsed.data;

  const supabase = await createSessionClient();
  const { data: vehicle } = await supabase.from("vehicles").select("fuel").eq("id", vehicleId).maybeSingle();
  if (!vehicle) return { ok: false, message: "Unknown vehicle." };
  if (vehicle.fuel !== "hybrid" && vehicle.fuel !== "electric") return { ok: false, message: "Battery checks are for hybrid and electric vehicles. Save the fuel type first." };
  if (vehicle.fuel === "electric" && v.capacity_bars === null && v.soh_percent === null) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: { soh_percent: "Enter the capacity bars or the state of health" } };
  }
  if (vehicle.fuel === "hybrid" && !v.hybrid_result) {
    return { ok: false, message: "Please fix the highlighted fields.", errors: { hybrid_result: "Choose the test result" } };
  }

  const { data: before } = await supabase.from("vehicle_battery_checks").select("photo").eq("vehicle_id", vehicleId).maybeSingle();
  const row =
    vehicle.fuel === "electric"
      ? { ...v, hybrid_result: null }
      : { ...v, capacity_bars: null };
  const { error } = await supabase.from("vehicle_battery_checks").upsert({ vehicle_id: vehicleId, ...row });
  if (error) return { ok: false, message: `Could not save: ${error.message}` };
  if (before?.photo && before.photo !== v.photo) await removePhoto(before.photo);

  updateTag(BATTERY_TAG);
  return { ok: true, savedAt: Date.now() };
}

export async function deleteBatteryCheck(vehicleId: string): Promise<BatteryFormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data: before } = await supabase.from("vehicle_battery_checks").select("photo").eq("vehicle_id", vehicleId).maybeSingle();
  const { error } = await supabase.from("vehicle_battery_checks").delete().eq("vehicle_id", vehicleId);
  if (error) return { ok: false, message: error.message };
  await removePhoto(before?.photo);
  updateTag(BATTERY_TAG);
  return { ok: true, savedAt: Date.now() };
}
