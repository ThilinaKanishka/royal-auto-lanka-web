"use server";

import { after } from "next/server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "@/lib/data/tools";
import { AUCTION_TAG, TAX_TAG } from "@/lib/data/calculators";
import { AUCTION_CODE_KINDS, FUEL_GRADES, TAX_KINDS, TAX_VEHICLE_TYPES } from "@/lib/calculators";
import { FUELS } from "@/lib/vehicles";
import { parseTestDriveSettings } from "@/lib/test-drive";
import { emailTestDriveStatus } from "@/lib/notify";
import type { AppLocale } from "@/i18n/routing";

type Result = { ok: boolean; message?: string };

const localized = (required: boolean, label: string, max = 300) =>
  z.object({
    en: required ? z.string().trim().min(1, `${label} (English) is required`).max(max) : z.string().trim().max(max),
    si: z.string().trim().max(max).default(""),
    ta: z.string().trim().max(max).default(""),
  });

const firstError = (e: z.ZodError) => {
  const i = e.issues[0];
  return `${i.path.length ? i.path.join(" › ") + ": " : ""}${i.message}`;
};

async function setSetting(key: string, value: unknown) {
  const supabase = await createSessionClient();
  const { error } = await supabase.from("settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) return { ok: false, message: error.message };
  updateTag(SETTINGS_TAG);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Tax calculator
// ---------------------------------------------------------------------------
const taxSettingsSchema = z.object({
  jpyToLkr: z.number("Enter the exchange rate").positive("Enter the exchange rate").max(100),
  effectiveFrom: z.iso.date("Choose the date the rate applies from"),
});

export async function saveTaxSettings(input: { jpyToLkr: number; effectiveFrom: string }): Promise<Result> {
  await requireAdmin();
  const parsed = taxSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  return setSetting("tax_calculator", parsed.data);
}

const optNum = z.number().finite().nullable();
const bandSchema = z.object({
  vehicleTypes: z.array(z.enum(TAX_VEHICLE_TYPES)),
  fuels: z.array(z.enum(FUELS as [string, ...string[]])),
  ageMin: z.number().int().min(0).max(50).nullable(),
  ageMax: z.number().int().min(0).max(50).nullable(),
  capacityFrom: optNum,
  capacityTo: optNum,
  rate: z.number("Rate must be a number").finite().min(0),
  fixedAmount: z.number().finite().min(0),
  threshold: z.number().finite().min(0),
  minimum: z.number().finite().min(0),
});
const componentSchema = z
  .object({
    code: z.string().trim().regex(/^[a-z0-9_]+$/, "Code: lowercase letters, numbers and _ only").max(30),
    name: localized(true, "Name"),
    description: localized(false, "Explanation", 500),
    kind: z.enum(TAX_KINDS),
    baseCif: z.boolean(),
    cifUpliftPercent: z.number().finite().min(0).max(100),
    baseComponents: z.array(z.string()),
    active: z.boolean(),
    bands: z.array(bandSchema).max(100),
  })
  .superRefine((c, ctx) => {
    c.bands.forEach((b, i) => {
      if (b.ageMin !== null && b.ageMax !== null && b.ageMin > b.ageMax) ctx.addIssue({ code: "custom", path: ["bands", i + 1], message: "Age from is more than age to" });
      if (b.capacityFrom !== null && b.capacityTo !== null && b.capacityFrom >= b.capacityTo)
        ctx.addIssue({ code: "custom", path: ["bands", i + 1], message: "Capacity from must be less than capacity to" });
    });
    if (c.baseComponents.includes(c.code)) ctx.addIssue({ code: "custom", path: ["baseComponents"], message: "A component can't include itself" });
  });
export type TaxComponentInput = z.input<typeof componentSchema>;

export async function saveTaxComponent(id: string | null, input: TaxComponentInput): Promise<Result & { id?: string }> {
  await requireAdmin();
  const parsed = componentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const c = parsed.data;
  const supabase = await createSessionClient();

  const row = {
    code: c.code,
    name: c.name,
    description: c.description,
    kind: c.kind,
    base_cif: c.baseCif,
    cif_uplift_percent: c.cifUpliftPercent,
    base_components: c.baseComponents,
    active: c.active,
  };
  let componentId = id;
  if (id) {
    const { error } = await supabase.from("tax_components").update(row).eq("id", id);
    if (error) return { ok: false, message: error.code === "23505" ? "Another component already uses this code." : error.message };
  } else {
    const { data: last } = await supabase.from("tax_components").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await supabase
      .from("tax_components")
      .insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 })
      .select("id")
      .single();
    if (error) return { ok: false, message: error.code === "23505" ? "Another component already uses this code." : error.message };
    componentId = data.id;
  }

  // Replace the bands
  const { error: delError } = await supabase.from("tax_bands").delete().eq("component_id", componentId!);
  if (delError) return { ok: false, message: delError.message };
  if (c.bands.length) {
    const { error } = await supabase.from("tax_bands").insert(
      c.bands.map((b, i) => ({
        component_id: componentId,
        vehicle_types: b.vehicleTypes,
        fuels: b.fuels,
        age_min: b.ageMin,
        age_max: b.ageMax,
        capacity_from: b.capacityFrom,
        capacity_to: b.capacityTo,
        rate: b.rate,
        fixed_amount: b.fixedAmount,
        threshold: b.threshold,
        minimum: b.minimum,
        sort_order: i + 1,
      })),
    );
    if (error) return { ok: false, message: error.message };
  }
  updateTag(TAX_TAG);
  updateTag(SETTINGS_TAG);
  return { ok: true, id: componentId!, message: "Saved." };
}

export async function deleteTaxComponent(id: string): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("tax_components").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(TAX_TAG);
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Deleted." };
}

/** Saves a new order (ids from first to last). */
export async function reorderTaxComponents(ids: string[]): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase.from("tax_components").update({ sort_order: i + 1 }).eq("id", id);
    if (error) return { ok: false, message: error.message };
  }
  updateTag(TAX_TAG);
  updateTag(SETTINGS_TAG);
  return { ok: true, message: "Order saved." };
}

// ---------------------------------------------------------------------------
// Fuel prices
// ---------------------------------------------------------------------------
export async function saveFuelPrices(input: Record<string, number>): Promise<Result> {
  await requireAdmin();
  const schema = z.object(Object.fromEntries(FUEL_GRADES.map((g) => [g, z.number(`Enter the ${g} price`).positive(`Enter the ${g} price`).max(10_000)])));
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  return setSetting("fuel_prices", parsed.data);
}

// ---------------------------------------------------------------------------
// Auction codes
// ---------------------------------------------------------------------------
const codeSchema = z.object({
  kind: z.enum(AUCTION_CODE_KINDS),
  code: z.string().trim().min(1, "Enter the code").max(12),
  meaning: localized(true, "Meaning", 300),
});
export type AuctionCodeInput = z.input<typeof codeSchema>;

export async function saveAuctionCode(id: string | null, input: AuctionCodeInput): Promise<Result> {
  await requireAdmin();
  const parsed = codeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const supabase = await createSessionClient();
  const row = parsed.data;
  let error;
  if (id) ({ error } = await supabase.from("auction_codes").update(row).eq("id", id));
  else {
    const { data: last } = await supabase.from("auction_codes").select("sort_order").eq("kind", row.kind).order("sort_order", { ascending: false }).limit(1).maybeSingle();
    ({ error } = await supabase.from("auction_codes").insert({ ...row, sort_order: (last?.sort_order ?? 0) + 1 }));
  }
  if (error) return { ok: false, message: error.code === "23505" ? `The code “${row.code}” already exists in this table.` : error.message };
  updateTag(AUCTION_TAG);
  return { ok: true, message: "Saved." };
}

export async function deleteAuctionCode(id: string): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("auction_codes").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(AUCTION_TAG);
  return { ok: true, message: "Deleted." };
}

export async function reorderAuctionCodes(ids: string[]): Promise<Result> {
  await requireAdmin();
  const supabase = await createSessionClient();
  for (const [i, id] of ids.entries()) {
    const { error } = await supabase.from("auction_codes").update({ sort_order: i + 1 }).eq("id", id);
    if (error) return { ok: false, message: error.message };
  }
  updateTag(AUCTION_TAG);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Test drives
// ---------------------------------------------------------------------------
export async function saveTestDriveSettings(input: unknown): Promise<Result> {
  await requireAdmin();
  const v = (input ?? {}) as Record<string, unknown>;
  const s = parseTestDriveSettings(input);
  if (s.slotMinutes !== Number(v.slotMinutes)) return { ok: false, message: "Slot length must be between 15 and 240 minutes." };
  if (s.daysAhead !== Number(v.daysAhead)) return { ok: false, message: "Days ahead must be between 1 and 90." };
  const hours = (v.hours ?? {}) as Record<string, unknown>;
  for (let d = 0; d < 7; d++) {
    if (hours[String(d)] && !s.hours[String(d)]) return { ok: false, message: "Each open day needs an opening time before its closing time." };
  }
  return setSetting("test_drive", s);
}

/** Confirm or cancel a booking; the customer gets an email when they gave one. */
export async function setBookingStatus(id: string, status: "pending" | "confirmed" | "cancelled"): Promise<Result> {
  await requireAdmin();
  if (!["pending", "confirmed", "cancelled"].includes(status)) return { ok: false, message: "Unknown status" };
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("requests")
    .update({ booking_status: status, ...(status === "confirmed" ? { status: "contacted" } : {}) })
    .eq("id", id)
    .eq("type", "test_drive")
    .select("name, email, locale, token, booking_date, booking_time, details")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, message: "Another booking already uses this time slot." };
    return { ok: false, message: error.message };
  }
  if (data.email && status !== "pending") {
    const email = data.email as string;
    after(() =>
      emailTestDriveStatus({
        email,
        locale: data.locale as AppLocale,
        name: data.name,
        vehicle: String((data.details as { vehicle?: string })?.vehicle ?? ""),
        date: data.booking_date,
        time: String(data.booking_time).slice(0, 5),
        token: data.token,
        status,
      }),
    );
  }
  return { ok: true, message: status === "confirmed" ? (data.email ? "Confirmed. The customer was emailed." : "Confirmed. No email given, so call or WhatsApp them.") : status === "cancelled" ? "Cancelled." : "Set back to pending." };
}
