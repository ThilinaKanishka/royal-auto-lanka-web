"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "@/lib/data/tools";
import { BODY_TYPES } from "@/lib/specs";
import { RIM_SIZES } from "@/lib/ownership-cost";

export type OwnershipState = { ok?: boolean; message?: string; savedAt?: number };

const FUELS = ["petrol", "diesel", "hybrid", "electric"] as const;
const money = z.number("Enter a number").min(0, "Can't be negative").max(100_000_000);
const pct = z.number("Enter a percentage").min(0).max(100);
const rec = <K extends string>(keys: readonly K[], v: z.ZodNumber) => z.object(Object.fromEntries(keys.map((k) => [k, v])) as Record<K, z.ZodNumber>);

const schema = z.object({
  licenceBands: z
    .array(z.object({ maxCc: z.number().int().min(1).max(20000).nullable(), petrol: money, diesel: money }))
    .min(1, "Add at least one licence band")
    .max(20),
  licenceElectric: money,
  licenceHybridPercent: z.number().min(0).max(500),
  insurancePercent: pct,
  servicePerKm: rec(BODY_TYPES, z.number().min(0).max(1000)),
  serviceFuelPercent: rec(FUELS, z.number().min(0).max(1000)),
  tyrePrice: rec(RIM_SIZES.map(String) as `${(typeof RIM_SIZES)[number]}`[], money),
  tyreLifeKm: z.number().min(1000, "At least 1,000 km").max(500_000),
  depreciation5y: rec(BODY_TYPES, pct),
  depreciationFuelAdjust: rec(FUELS, z.number().min(-100).max(100)),
  evKwhPer100Km: z.number().min(1).max(200),
  electricityPerKwh: money,
});

const num = (fd: FormData, k: string) => {
  const s = String(fd.get(k) ?? "").replace(/[,\s]/g, "");
  return s === "" ? NaN : Number(s);
};

export async function saveOwnershipRates(_prev: OwnershipState, fd: FormData): Promise<OwnershipState> {
  await requireAdmin();
  const bandCount = Math.min(20, Number(fd.get("bandCount") ?? 0));
  const bands = Array.from({ length: bandCount }, (_, i) => {
    const max = String(fd.get(`band.${i}.maxCc`) ?? "").trim();
    return { maxCc: max === "" ? null : Number(max), petrol: num(fd, `band.${i}.petrol`), diesel: num(fd, `band.${i}.diesel`) };
  }).sort((a, b) => (a.maxCc ?? Infinity) - (b.maxCc ?? Infinity));
  const group = (prefix: string, keys: readonly string[]) => Object.fromEntries(keys.map((k) => [k, num(fd, `${prefix}.${k}`)]));

  const parsed = schema.safeParse({
    licenceBands: bands,
    licenceElectric: num(fd, "licenceElectric"),
    licenceHybridPercent: num(fd, "licenceHybridPercent"),
    insurancePercent: num(fd, "insurancePercent"),
    servicePerKm: group("servicePerKm", BODY_TYPES),
    serviceFuelPercent: group("serviceFuelPercent", FUELS),
    tyrePrice: group("tyrePrice", RIM_SIZES.map(String)),
    tyreLifeKm: num(fd, "tyreLifeKm"),
    depreciation5y: group("depreciation5y", BODY_TYPES),
    depreciationFuelAdjust: group("depreciationFuelAdjust", FUELS),
    evKwhPer100Km: num(fd, "evKwhPer100Km"),
    electricityPerKwh: num(fd, "electricityPerKwh"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `Please check ${issue.path.join(" › ")}: ${issue.message}` };
  }
  const supabase = await createSessionClient();
  const { error } = await supabase.from("settings").upsert({ key: "ownership_costs", value: parsed.data, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, savedAt: Date.now() };
}
