"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "@/lib/data/tools";
import { WEIGHT_KEYS } from "@/lib/car-finder";

export type CarFinderState = { ok?: boolean; message?: string; savedAt?: number };

const weight = z.number("Enter a number from 0 to 10").min(0, "0 to 10").max(10, "0 to 10");
const brands = z.array(z.string().trim().min(1).max(40)).max(40);

const schema = z.object({
  weights: z.object(Object.fromEntries(WEIGHT_KEYS.map((k) => [k, weight])) as Record<(typeof WEIGHT_KEYS)[number], typeof weight>),
  lowMaintenanceBrands: brands,
  strongResaleBrands: brands,
});

const brandList = (s: string) =>
  s
    .split(/[,\n]/)
    .map((b) => b.trim())
    .filter(Boolean);

export async function saveCarFinderSettings(_prev: CarFinderState, fd: FormData): Promise<CarFinderState> {
  await requireAdmin();
  const parsed = schema.safeParse({
    weights: Object.fromEntries(WEIGHT_KEYS.map((k) => [k, Number(String(fd.get(`w_${k}`) ?? "").replace(",", ".") || NaN)])),
    lowMaintenanceBrands: brandList(String(fd.get("lowMaintenanceBrands") ?? "")),
    strongResaleBrands: brandList(String(fd.get("strongResaleBrands") ?? "")),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: `Please check ${issue.path.join(" › ")}: ${issue.message}` };
  }
  if (Object.values(parsed.data.weights).every((w) => w === 0)) return { ok: false, message: "At least one weight must be above 0." };

  const supabase = await createSessionClient();
  const { error } = await supabase.from("settings").upsert({ key: "car_finder", value: parsed.data, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true, savedAt: Date.now() };
}
