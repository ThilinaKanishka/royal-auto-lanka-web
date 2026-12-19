"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { ASSISTANT_TAG } from "@/lib/data/assistant";
import { isUuid, zodErrors, type FormState } from "@/lib/admin/forms";
import { EDITABLE_INTENTS } from "@/lib/assistant/synonyms";

const fail = (message: string): FormState => ({ ok: false, message });
const loc = (max: number, required: boolean, label: string) =>
  z.object({
    en: required ? z.string().trim().min(1, `${label} (English) is required`).max(max) : z.string().trim().max(max),
    si: z.string().trim().max(max).default(""),
    ta: z.string().trim().max(max).default(""),
  });

const faqInput = z.object({
  keywords: z
    .array(z.string().trim().min(1).max(60))
    .min(1, "Add at least one keyword")
    .max(40, "Use at most 40 keywords"),
  question: loc(200, false, "Question"),
  answer: loc(2000, true, "Answer"),
  active: z.boolean(),
  sort_order: z.number().int().min(0).max(9999),
});
export type FaqInput = z.input<typeof faqInput>;

export async function saveFaq(id: string | null, input: FaqInput): Promise<FormState> {
  await requireAdmin();
  if (id && !isUuid(id)) return fail("Unknown FAQ.");
  const parsed = faqInput.safeParse(input);
  if (!parsed.success) return zodErrors(parsed.error);
  const row = { ...parsed.data, keywords: [...new Set(parsed.data.keywords.map((k) => k.toLowerCase()))] };
  const db = await createSessionClient();
  const { error } = id ? await db.from("assistant_faqs").update(row).eq("id", id) : await db.from("assistant_faqs").insert(row);
  if (error) return fail(`Could not save: ${error.message}`);
  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Saved." };
}

export async function deleteFaq(id: string): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Unknown FAQ.");
  const db = await createSessionClient();
  const { error } = await db.from("assistant_faqs").delete().eq("id", id);
  if (error) return fail(`Could not delete: ${error.message}`);
  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Deleted." };
}

const synonymInput = z
  .object({
    kind: z.enum(["intent", "feature", "model"]),
    target: z.string().trim().min(1, "Choose what the word means").max(80).regex(/^[a-z0-9]+([_-][a-z0-9]+)*$/),
    word: z.string().trim().min(1, "Enter a word").max(60),
  })
  .refine((s) => s.kind !== "intent" || (EDITABLE_INTENTS as readonly string[]).includes(s.target), { message: "Unknown question type", path: ["target"] });
export type SynonymInput = z.input<typeof synonymInput>;

export async function addSynonym(input: SynonymInput): Promise<FormState> {
  await requireAdmin();
  const parsed = synonymInput.safeParse(input);
  if (!parsed.success) return zodErrors(parsed.error);
  const db = await createSessionClient();
  const { error } = await db.from("assistant_synonyms").insert({ ...parsed.data, word: parsed.data.word.toLowerCase() });
  if (error) return fail(error.code === "23505" ? "That word is already there." : `Could not save: ${error.message}`);
  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Word added. The assistant understands it now." };
}

export async function deleteSynonym(id: string): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Unknown word.");
  const db = await createSessionClient();
  const { error } = await db.from("assistant_synonyms").delete().eq("id", id);
  if (error) return fail(`Could not delete: ${error.message}`);
  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Deleted." };
}

/** Deletes logged questions: the given ids, or everything older than 90 days. */
export async function deleteQuestions(ids: number[] | "old"): Promise<FormState> {
  await requireAdmin();
  const db = await createSessionClient();
  const query = db.from("assistant_questions").delete();
  const { error } =
    ids === "old"
      ? await query.lt("created_at", new Date(Date.now() - 90 * 864e5).toISOString())
      : await query.in("id", ids.filter((n) => Number.isInteger(n) && n > 0).slice(0, 500));
  if (error) return fail(`Could not delete: ${error.message}`);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Deleted." };
}
