"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { SHIPPING_TAG } from "@/lib/data/tools";
import { isUuid, type FormState } from "@/lib/admin/forms";
import { SHIPPING_STATUSES } from "@/lib/tools";

const fail = (message: string): FormState => ({ ok: false, message });
const loc = z.object({ en: z.string().trim().max(200), si: z.string().trim().max(200).default(""), ta: z.string().trim().max(200).default("") });

// ---------------------------------------------------------------------------
// Shipping schedule
// ---------------------------------------------------------------------------

const shippingRow = z.object({
  vessel_name: z.string().trim().min(1, "Enter the vessel name").max(80),
  departure_port: z.string().trim().min(1, "Enter the port").max(40),
  departure_date: z.iso.date("Enter the departure date"),
  eta_colombo: z.union([z.iso.date("Enter a valid arrival date"), z.literal(""), z.null()]),
  status: z.enum(SHIPPING_STATUSES),
  notes: loc.optional(),
});
export type ShippingInput = z.input<typeof shippingRow>;

function checkDates(r: { departure_date: string; eta_colombo?: string | null }) {
  return !r.eta_colombo || r.eta_colombo >= r.departure_date ? null : "Arrival must be after departure";
}

export async function saveShippingRow(id: string | null, input: ShippingInput): Promise<FormState> {
  await requireAdmin();
  const parsed = shippingRow.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the row");
  const bad = checkDates(parsed.data);
  if (bad) return fail(bad);
  const row = { ...parsed.data, eta_colombo: parsed.data.eta_colombo || null, notes: parsed.data.notes ?? { en: "" } };
  const db = await createSessionClient();
  const { error } = id ? await db.from("shipping_schedules").update(row).eq("id", id) : await db.from("shipping_schedules").insert(row);
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true };
}

export async function deleteShippingRows(ids: string[]): Promise<FormState> {
  await requireAdmin();
  const clean = ids.filter(isUuid);
  if (!clean.length) return { ok: true };
  const db = await createSessionClient();
  const { error } = await db.from("shipping_schedules").delete().in("id", clean);
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true };
}

export async function importShippingRows(rows: ShippingInput[]): Promise<FormState> {
  await requireAdmin();
  const parsed = z.array(shippingRow).max(500).safeParse(rows);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the pasted rows");
  const bad = parsed.data.map(checkDates).find(Boolean);
  if (bad) return fail(bad);
  const db = await createSessionClient();
  const { error } = await db
    .from("shipping_schedules")
    .insert(parsed.data.map((r) => ({ ...r, eta_colombo: r.eta_colombo || null, notes: r.notes ?? { en: "" } })));
  if (error) return fail(error.message);
  updateTag(SHIPPING_TAG);
  return { ok: true, message: `Added ${parsed.data.length} vessel${parsed.data.length === 1 ? "" : "s"}.` };
}

// ---------------------------------------------------------------------------
// Production ranges (Manufacture Year Check)
// ---------------------------------------------------------------------------

const rangeRow = z
  .object({
    chassis_code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,12}$/, "Chassis code: letters and numbers only, e.g. KSP210"),
    serial_from: z.number("Serial from must be a number").int().min(0),
    serial_to: z.number("Serial to must be a number").int().min(0),
    year: z.number("Enter the year").int().min(1950, "Check the year").max(2100, "Check the year"),
    month: z.number().int().min(1, "Month is 1–12").max(12, "Month is 1–12").nullable(),
    model_name: z.string().trim().min(1, "Enter the model").max(80),
    grade: z.string().trim().max(60).nullable(),
  })
  .refine((r) => r.serial_to >= r.serial_from, { message: "“Serial to” must be at least “serial from”" });
export type RangeInput = z.input<typeof rangeRow>;

export async function saveRange(id: string | null, input: RangeInput): Promise<FormState> {
  await requireAdmin();
  const parsed = rangeRow.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the row");
  const row = { ...parsed.data, grade: parsed.data.grade || null };
  const db = await createSessionClient();
  const { error } = id ? await db.from("production_ranges").update(row).eq("id", id) : await db.from("production_ranges").insert(row);
  if (error) return fail(error.message);
  return { ok: true };
}

export async function deleteRanges(ids: string[]): Promise<FormState> {
  await requireAdmin();
  const clean = ids.filter(isUuid);
  if (!clean.length) return { ok: true };
  const db = await createSessionClient();
  const { error } = await db.from("production_ranges").delete().in("id", clean);
  if (error) return fail(error.message);
  return { ok: true };
}

/** CSV import. With replace = true, existing ranges for the imported chassis codes are removed first. */
export async function importRanges(rows: RangeInput[], replace: boolean): Promise<FormState> {
  await requireAdmin();
  const parsed = z.array(rangeRow).min(1, "No rows to import").max(20_000).safeParse(rows);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const line = typeof issue?.path[0] === "number" ? ` (row ${issue.path[0] + 1})` : "";
    return fail((issue?.message ?? "Check the file") + line);
  }
  const db = await createSessionClient();
  if (replace) {
    const codes = [...new Set(parsed.data.map((r) => r.chassis_code))];
    for (let i = 0; i < codes.length; i += 200) {
      const { error } = await db.from("production_ranges").delete().in("chassis_code", codes.slice(i, i + 200));
      if (error) return fail(error.message);
    }
  }
  const data = parsed.data.map((r) => ({ ...r, grade: r.grade || null }));
  for (let i = 0; i < data.length; i += 1000) {
    const { error } = await db.from("production_ranges").insert(data.slice(i, i + 1000));
    if (error) return fail(`${error.message} (stopped after ${i} rows)`);
  }
  return { ok: true, message: `Imported ${data.length} range${data.length === 1 ? "" : "s"}.` };
}
