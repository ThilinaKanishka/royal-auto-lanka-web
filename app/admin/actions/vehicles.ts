"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { storagePathFromUrl } from "@/lib/admin/storage";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { VEHICLES_TAG } from "@/lib/data/vehicles";
import { FUELS, TRANSMISSIONS, slugify } from "@/lib/vehicles";
import { notifyVehicleChange } from "@/lib/alerts";

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
};

const thisYear = new Date().getFullYear();

const localized = (required: boolean, label: string) =>
  z.object({
    en: required ? z.string().trim().min(1, `${label} (English) is required`) : z.string().trim(),
    si: z.string().trim(),
    ta: z.string().trim(),
  });

const optionalInt = (min: number, max: number) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(/[,\s]/g, ""))),
    z.number().int().min(min).max(max).nullable(),
  );

const requiredInt = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : Number(String(v).replace(/[,\s]/g, ""))), z.number(msg).int(msg).min(min, msg).max(max, msg));

const vehicleSchema = z
  .object({
    brand: z.string().trim().min(1, "Brand is required").max(60),
    model: z.string().trim().min(1, "Model is required").max(80),
    slug: z.string().trim().max(80),
    manufacture_year: requiredInt(1950, thisYear + 1, "Enter a valid year"),
    registration_year: optionalInt(1950, thisYear + 1),
    mileage_km: requiredInt(0, 2_000_000, "Enter the mileage in km"),
    engine_cc: optionalInt(1, 20_000),
    fuel_economy_kmpl: z.preprocess(
      (v) => (v === "" || v == null ? null : Number(String(v).replace(",", "."))),
      z.number("Enter km per litre, e.g. 18.5").positive("Enter km per litre, e.g. 18.5").max(199, "Enter km per litre, e.g. 18.5").nullable(),
    ),
    fuel: z.enum(FUELS as [string, ...string[]], "Choose a fuel type"),
    transmission: z.enum(TRANSMISSIONS as [string, ...string[]], "Choose a transmission"),
    colour: localized(true, "Colour"),
    owners: requiredInt(0, 20, "Enter the number of owners"),
    price: requiredInt(0, 10_000_000_000, "Enter the price in LKR"),
    negotiable: z.boolean(),
    sold: z.boolean(),
    featured: z.boolean(),
    published: z.boolean(),
    added_date: z.iso.date("Choose the arrival date"),
    images: z.array(z.url()).max(40, "Up to 40 photos"),
    description: localized(true, "Description"),
    condition_notes: localized(false, "Condition notes"),
  })
  .superRefine((v, ctx) => {
    if (v.published && v.images.length === 0) {
      ctx.addIssue({ code: "custom", path: ["images"], message: "Add at least one photo before publishing" });
    }
    if (v.fuel !== "electric" && v.engine_cc === null) {
      ctx.addIssue({ code: "custom", path: ["engine_cc"], message: "Enter the engine capacity (cc)" });
    }
  });

function readForm(fd: FormData) {
  const s = (k: string) => String(fd.get(k) ?? "");
  const loc = (k: string) => ({ en: s(`${k}.en`), si: s(`${k}.si`), ta: s(`${k}.ta`) });
  let images: unknown = [];
  try {
    images = JSON.parse(s("images") || "[]");
  } catch {}
  return {
    brand: s("brand"),
    model: s("model"),
    slug: s("slug"),
    manufacture_year: s("manufacture_year"),
    registration_year: s("registration_year"),
    mileage_km: s("mileage_km"),
    engine_cc: s("engine_cc"),
    fuel_economy_kmpl: s("fuel_economy_kmpl"),
    fuel: s("fuel"),
    transmission: s("transmission"),
    colour: loc("colour"),
    owners: s("owners"),
    price: s("price"),
    negotiable: fd.get("negotiable") === "on",
    sold: fd.get("sold") === "on",
    featured: fd.get("featured") === "on",
    published: fd.get("published") === "on",
    added_date: s("added_date"),
    images,
    description: loc("description"),
    condition_notes: loc("condition_notes"),
  };
}

/** Deletes storage files that are no longer used by a vehicle. */
async function removeImages(urls: string[]) {
  const paths = urls.map(storagePathFromUrl).filter((p): p is string => Boolean(p));
  if (paths.length === 0) return;
  const supabase = await createSessionClient();
  await supabase.storage.from(MEDIA_BUCKET).remove(paths);
}

/** Refresh every public page that shows vehicles, immediately. */
function refreshPublicVehicles() {
  updateTag(VEHICLES_TAG);
}

export async function saveVehicle(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = vehicleSchema.safeParse(readForm(fd));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".");
      errors[key] ??= issue.message;
    }
    return { ok: false, message: "Please fix the highlighted fields.", errors };
  }
  const v = parsed.data;
  const slug = slugify(v.slug || `${v.brand} ${v.model} ${v.manufacture_year}`);
  if (!slug) return { ok: false, errors: { slug: "Enter a URL name" } };

  const row = { ...v, slug };
  const supabase = await createSessionClient();

  let previousImages: string[] = [];
  if (id) {
    const { data: before } = await supabase.from("vehicles").select("images, price, sold").eq("id", id).single();
    previousImages = before?.images ?? [];
    const { error } = await supabase.from("vehicles").update(row).eq("id", id);
    if (error) return dbError(error);
    if (before) {
      // Price drop / sold emails to people who asked for alerts
      const name = `${v.manufacture_year} ${v.brand} ${v.model}`;
      after(() => notifyVehicleChange(id, { price: Number(before.price), sold: before.sold }, { price: v.price, sold: v.sold, slug, name }));
    }
  } else {
    const { error } = await supabase.from("vehicles").insert(row);
    if (error) return dbError(error);
  }

  await removeImages(previousImages.filter((u) => !v.images.includes(u)));
  refreshPublicVehicles();
  redirect(`/admin/vehicles?saved=${encodeURIComponent(v.brand + " " + v.model)}`);
}

function dbError(error: { code?: string; message: string }): FormState {
  if (error.code === "23505") {
    return { ok: false, message: "Another vehicle already uses this URL name.", errors: { slug: "Already used — change it" } };
  }
  return { ok: false, message: `Could not save: ${error.message}` };
}

export async function deleteVehicle(id: string): Promise<FormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data: v } = await supabase.from("vehicles").select("images").eq("id", id).single();
  // Inspection photos too (the inspection row is deleted with the vehicle)
  const { data: insp } = await supabase.from("vehicle_inspections").select("items").eq("vehicle_id", id).maybeSingle();
  const inspectionPhotos = Object.values((insp?.items ?? {}) as Record<string, { photos?: unknown }>).flatMap((it) =>
    Array.isArray(it?.photos) ? it.photos.filter((p): p is string => typeof p === "string") : [],
  );
  const { data: battery } = await supabase.from("vehicle_battery_checks").select("photo").eq("vehicle_id", id).maybeSingle();
  const { error } = await supabase.from("vehicles").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await removeImages([...(v?.images ?? []), ...inspectionPhotos, ...(battery?.photo ? [battery.photo] : [])]);
  refreshPublicVehicles();
  return { ok: true };
}

const FLAGS = ["sold", "featured", "published"] as const;
export type VehicleFlag = (typeof FLAGS)[number];

/** One-tap toggles in the vehicle list (mark as sold / featured / visible). */
export async function setVehicleFlag(id: string, flag: VehicleFlag, value: boolean): Promise<FormState> {
  await requireAdmin();
  if (!FLAGS.includes(flag)) return { ok: false, message: "Unknown field" };
  const supabase = await createSessionClient();
  if (flag === "published" && value) {
    const { data } = await supabase.from("vehicles").select("images").eq("id", id).single();
    if (!data?.images?.length) return { ok: false, message: "Add at least one photo before publishing." };
  }
  const { data: before } = await supabase.from("vehicles").select("price, sold").eq("id", id).single();
  const { data: updated, error } = await supabase
    .from("vehicles")
    .update({ [flag]: value })
    .eq("id", id)
    .select("slug, brand, model, manufacture_year, price, sold")
    .single();
  if (error) return { ok: false, message: error.message };
  if (flag === "sold" && before && updated) {
    const name = `${updated.manufacture_year} ${updated.brand} ${updated.model}`;
    after(() => notifyVehicleChange(id, { price: Number(before.price), sold: before.sold }, { price: Number(updated.price), sold: updated.sold, slug: updated.slug, name }));
  }
  refreshPublicVehicles();
  return { ok: true };
}
