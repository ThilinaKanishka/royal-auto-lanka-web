"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { sendWelcomeEmail } from "@/lib/data/service-books";
import { BOOK_COLUMNS, BOOK_LANGS, REMINDER_KINDS, newBookToken, rowToBook, type BookRow } from "@/lib/service-books";

export type BookFormState = { ok?: boolean; message?: string; errors?: Record<string, string> };
export type ActionResult = { ok: boolean; message?: string };

const optionalDate = z.union([z.literal(""), z.iso.date("Choose a valid date")]).transform((v) => v || null);
const optionalInt = z
  .string()
  .trim()
  .transform((v) => v.replace(/[,\s]/g, ""))
  .pipe(z.union([z.literal(""), z.coerce.number<string>().int("Whole number").min(0, "0 or more").max(2_000_000, "Too large")]))
  .transform((v) => (v === "" ? null : v));

const bookSchema = z.object({
  vehicle_id: z.union([z.literal(""), z.uuid()]).transform((v) => v || null),
  vehicle_name: z.string().trim().min(1, "Enter the vehicle, e.g. Toyota Aqua").max(120, "Up to 120 characters"),
  vehicle_year: optionalInt,
  vehicle_image: z.union([z.literal(""), z.url()]).transform((v) => v || null),
  buyer_name: z.string().trim().min(1, "Enter the buyer's name").max(80, "Up to 80 characters"),
  buyer_phone: z
    .string()
    .trim()
    .min(6, "Enter the buyer's phone number")
    .max(30, "Up to 30 characters")
    .regex(/^[+\d][\d\s()-]{5,}$/, "Digits only, e.g. 077 123 4567"),
  buyer_email: z.union([z.literal(""), z.email("Enter a valid email or leave it empty")]).transform((v) => v || null),
  language: z.enum(BOOK_LANGS),
  sale_date: z.iso.date("Choose the sale date"),
  licence_expiry: optionalDate,
  insurance_expiry: optionalDate,
  next_service_date: optionalDate,
  next_service_km: optionalInt,
  reminders_enabled: z.boolean(),
});

function fieldErrors(issues: z.core.$ZodIssue[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[issue.path.join(".")] ??= issue.message;
  return errors;
}

function refresh(id?: string) {
  revalidatePath("/admin/service-books");
  if (id) revalidatePath(`/admin/service-books/${id}`);
}

export async function saveServiceBook(id: string | null, _prev: BookFormState, fd: FormData): Promise<BookFormState> {
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "");
  const parsed = bookSchema.safeParse({
    vehicle_id: s("vehicle_id"),
    vehicle_name: s("vehicle_name"),
    vehicle_year: s("vehicle_year"),
    vehicle_image: s("vehicle_image"),
    buyer_name: s("buyer_name"),
    buyer_phone: s("buyer_phone"),
    buyer_email: s("buyer_email"),
    language: s("language"),
    sale_date: s("sale_date"),
    licence_expiry: s("licence_expiry"),
    insurance_expiry: s("insurance_expiry"),
    next_service_date: s("next_service_date"),
    next_service_km: s("next_service_km"),
    reminders_enabled: fd.get("reminders_enabled") === "on",
  });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error.issues) };

  const supabase = await createSessionClient();
  let bookId = id;
  if (id) {
    const { error } = await supabase.from("service_books").update(parsed.data).eq("id", id);
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
  } else {
    const { data, error } = await supabase
      .from("service_books")
      .insert({ ...parsed.data, token: newBookToken() })
      .select("id")
      .single();
    if (error || !data) return { ok: false, message: `Could not save: ${error?.message ?? "unknown error"}` };
    bookId = data.id as string;
  }
  refresh(bookId ?? undefined);
  redirect(`/admin/service-books/${bookId}?saved=${id ? "1" : "new"}`);
}

export async function deleteServiceBook(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("service_books").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  refresh();
  redirect("/admin/service-books?deleted=1");
}

/** New secret link: the old link stops working at once */
export async function regenerateBookLink(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("service_books").update({ token: newBookToken() }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  refresh(id);
  return { ok: true };
}

export async function setBookReminders(id: string, enabled: boolean): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("service_books").update({ reminders_enabled: enabled }).eq("id", id);
  if (error) return { ok: false, message: error.message };
  refresh(id);
  return { ok: true };
}

export async function emailBookLink(id: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("service_books").select(BOOK_COLUMNS).eq("id", id).maybeSingle();
  if (!data) return { ok: false, message: "Service book not found." };
  const book = rowToBook(data as BookRow);
  if (!book.buyerEmail) return { ok: false, message: "This buyer has no email address." };
  const ok = await sendWelcomeEmail(book);
  return ok ? { ok: true, message: `Emailed the link to ${book.buyerEmail}.` } : { ok: false, message: "The email was not sent. Check RESEND_API_KEY and EMAIL_FROM." };
}

/** "Sent on WhatsApp": takes the reminder off the "Reminders due" list */
export async function markReminderSent(bookId: string, kind: string, dueDate: string, sent: boolean): Promise<ActionResult> {
  await requireAdmin();
  const k = z.enum(REMINDER_KINDS).safeParse(kind);
  const d = z.iso.date().safeParse(dueDate);
  if (!k.success || !d.success) return { ok: false, message: "Invalid reminder." };
  const supabase = await createSessionClient();
  const { error } = await supabase
    .from("service_reminders_sent")
    .upsert({ book_id: bookId, kind: k.data, due_date: d.data, whatsapp_sent_at: sent ? new Date().toISOString() : null }, { onConflict: "book_id,kind,due_date" });
  if (error) return { ok: false, message: error.message };
  refresh(bookId);
  return { ok: true };
}

// --- Service records ---------------------------------------------------------

const recordSchema = z.object({
  service_date: z.iso.date("Choose the date"),
  km: optionalInt,
  work_done: z.string().trim().min(1, "Describe the work done").max(1000, "Up to 1000 characters"),
  cost: z
    .string()
    .trim()
    .transform((v) => v.replace(/[,\s]/g, ""))
    .pipe(z.union([z.literal(""), z.coerce.number<string>().min(0, "0 or more").max(100_000_000, "Too large")]))
    .transform((v) => (v === "" ? null : v)),
  garage: z.string().trim().max(100, "Up to 100 characters"),
  next_service_date: optionalDate,
  next_service_km: optionalInt,
});

export async function saveServiceRecord(bookId: string, recordId: string | null, _prev: BookFormState, fd: FormData): Promise<BookFormState> {
  await requireAdmin();
  const s = (k: string) => String(fd.get(k) ?? "");
  const parsed = recordSchema.safeParse({
    service_date: s("service_date"),
    km: s("km"),
    work_done: s("work_done"),
    cost: s("cost"),
    garage: s("garage"),
    next_service_date: s("next_service_date"),
    next_service_km: s("next_service_km"),
  });
  if (!parsed.success) return { ok: false, message: "Please fix the highlighted fields.", errors: fieldErrors(parsed.error.issues) };
  const { next_service_date, next_service_km, ...record } = parsed.data;
  const supabase = await createSessionClient();
  const { error } = recordId
    ? await supabase.from("service_records").update(record).eq("id", recordId).eq("book_id", bookId)
    : await supabase.from("service_records").insert({ ...record, book_id: bookId });
  if (error) return { ok: false, message: `Could not save: ${error.message}` };

  // Optional: move the book's next service on at the same time
  if (next_service_date || next_service_km !== null) {
    const patch: Record<string, unknown> = {};
    if (next_service_date) patch.next_service_date = next_service_date;
    if (next_service_km !== null) patch.next_service_km = next_service_km;
    await supabase.from("service_books").update(patch).eq("id", bookId);
  }
  refresh(bookId);
  return { ok: true, message: recordId ? "Record updated." : "Record added." };
}

export async function deleteServiceRecord(bookId: string, recordId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("service_records").delete().eq("id", recordId).eq("book_id", bookId);
  if (error) return { ok: false, message: error.message };
  refresh(bookId);
  return { ok: true };
}
