"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { ASSISTANT_TAG, getAssistantCatalog } from "@/lib/data/assistant";
import { isUuid, zodErrors, type FormState } from "@/lib/admin/forms";
import { EDITABLE_INTENTS, INTENTS } from "@/lib/assistant/synonyms";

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

// ---------------------------------------------------------------------------
// Teach the assistant: review logged questions
// ---------------------------------------------------------------------------

const reviewInput = z.object({
  id: z.number().int().positive(),
  /** "correct": what the assistant understood was right; "corrected": the admin chose the right answer */
  review: z.enum(["correct", "corrected"]),
  intent: z.enum(INTENTS).optional(),
  model: z.string().max(120).regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
  generation: z.string().max(120).regex(/^[a-z0-9-]+$/).optional().or(z.literal("")),
});
export type ReviewInput = z.input<typeof reviewInput>;

/** Answer language → example language: Sinhala or Tamil typed in English letters is "singlish". */
function exampleLang(question: string, lang: string): "en" | "si" | "ta" | "singlish" {
  if (/[\u0D80-\u0DFF]/.test(question)) return "si";
  if (/[\u0B80-\u0BFF]/.test(question)) return "ta";
  return lang === "si" || lang === "ta" ? "singlish" : "en";
}

/**
 * "Mark as correct" or "Correct this": saves the review on the question and
 * adds the question to the training examples with the right intent and
 * vehicle. The classifier is retrained on the next question (cache tag).
 */
export async function reviewQuestion(input: ReviewInput): Promise<FormState> {
  await requireAdmin();
  const parsed = reviewInput.safeParse(input);
  if (!parsed.success) return zodErrors(parsed.error);
  const { id, review } = parsed.data;
  const db = await createSessionClient();
  const { data: q, error } = await db
    .from("assistant_questions")
    .select("id, question, lang, intent, model_slug, generation_slug")
    .eq("id", id)
    .maybeSingle();
  if (error) return fail(error.code === "42703" ? "Run the latest database migration first (assistant training)." : `Could not load the question: ${error.message}`);
  if (!q) return fail("That question was deleted.");

  const intent = review === "correct" ? q.intent : parsed.data.intent;
  const model = (review === "correct" ? q.model_slug : parsed.data.model) || null;
  const generation = (review === "correct" ? q.generation_slug : parsed.data.generation) || null;
  if (!intent || !(INTENTS as readonly string[]).includes(intent))
    return review === "correct" ? fail("The assistant did not understand this question: use “Correct this”.") : fail("Choose what the question asks.");

  // the vehicle must be one the assistant knows
  const catalog = await getAssistantCatalog();
  const m = model ? catalog.models.find((x) => x.slug === model) : null;
  if (model && !m) return fail("Unknown vehicle model.");
  const g = generation && m ? m.generations.find((x) => x.slug === generation) : null;
  if (generation && !g) return fail("That generation is not part of the chosen model.");

  const { error: e1 } = await db
    .from("assistant_questions")
    .update({ review, correct_intent: intent, correct_model: model, correct_generation: g?.slug ?? null, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (e1) return fail(`Could not save the review: ${e1.message}`);

  // One example per question: a new review replaces the earlier one
  await db.from("assistant_examples").delete().eq("question_id", id);
  const { error: e2 } = await db.from("assistant_examples").insert({
    question: q.question,
    lang: exampleLang(q.question, q.lang),
    intent,
    brand: m?.brand ?? null,
    model,
    generation: g?.slug ?? null,
    source: review === "correct" ? "confirmed" : "correction",
    question_id: id,
  });
  // 23505: the same question with the same intent is already an example (nothing to add)
  if (e2 && e2.code !== "23505") return fail(`Saved the review, but could not add the example: ${e2.message}`);

  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: review === "correct" ? "Marked as correct and added to the examples." : "Corrected. The assistant has learned it." };
}

export async function deleteExample(id: number): Promise<FormState> {
  await requireAdmin();
  if (!Number.isInteger(id) || id <= 0) return fail("Unknown example.");
  const db = await createSessionClient();
  const { error } = await db.from("assistant_examples").delete().eq("id", id);
  if (error) return fail(`Could not delete: ${error.message}`);
  updateTag(ASSISTANT_TAG);
  revalidatePath("/admin/assistant");
  return { ok: true, message: "Example deleted. The assistant is retrained without it." };
}
