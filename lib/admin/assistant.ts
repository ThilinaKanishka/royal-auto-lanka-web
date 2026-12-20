import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import { FEATURE_GROUPS, FEATURE_WORDS } from "@/lib/assistant/synonyms";

export type AdminQuestion = {
  id: number;
  question: string;
  lang: string;
  intent: string | null;
  result: string;
  answered: boolean;
  model: string | null;
  createdAt: string;
  /** what the assistant understood (empty on questions logged before the training migration) */
  modelSlug: string | null;
  generationSlug: string | null;
  understoodBy: string | null;
  confidence: number | null;
  /** the admin's review */
  review: "correct" | "corrected" | null;
  correctIntent: string | null;
  correctModel: string | null;
  correctGeneration: string | null;
};

const BASE_COLUMNS = "id, question, lang, intent, result, answered, model, created_at";
const REVIEW_COLUMNS = "model_slug, generation_slug, understood_by, confidence, review, correct_intent, correct_model, correct_generation";

export type QuestionFilter = "all" | "unanswered" | "unreviewed";

/** Recent questions (newest first), optionally only unanswered or matching a word. */
export async function listQuestions(filter: QuestionFilter, q: string): Promise<{ rows: AdminQuestion[]; total: number; unanswered: number; week: number }> {
  const db = await createSessionClient();
  const term = q.trim().replace(/[%,()]/g, "").slice(0, 60);
  const build = (columns: string) => {
    let query = db.from("assistant_questions").select(columns, { count: "exact" }).order("created_at", { ascending: false }).limit(200);
    if (filter === "unanswered") query = query.eq("answered", false);
    if (filter === "unreviewed") query = query.is("review", null);
    if (term) query = query.ilike("question", `%${term}%`);
    return query;
  };
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [first, unanswered, week] = await Promise.all([
    build(`${BASE_COLUMNS}, ${REVIEW_COLUMNS}`),
    db.from("assistant_questions").select("id", { count: "exact", head: true }).eq("answered", false).gte("created_at", since),
    db.from("assistant_questions").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  // before the training migration is applied: without the review columns
  const list = first.error?.code === "42703" && filter !== "unreviewed" ? await build(BASE_COLUMNS) : first;
  if (list.error) throw new Error(list.error.message);
  type Row = Record<string, unknown> & { id: number; question: string; lang: string; intent: string | null; result: string; answered: boolean; model: string | null; created_at: string };
  return {
    rows: ((list.data ?? []) as unknown as Row[]).map((r) => ({
      id: r.id,
      question: r.question,
      lang: r.lang,
      intent: r.intent,
      result: r.result,
      answered: r.answered,
      model: r.model,
      createdAt: r.created_at,
      modelSlug: (r.model_slug as string) ?? null,
      generationSlug: (r.generation_slug as string) ?? null,
      understoodBy: (r.understood_by as string) ?? null,
      confidence: (r.confidence as number) ?? null,
      review: (r.review as AdminQuestion["review"]) ?? null,
      correctIntent: (r.correct_intent as string) ?? null,
      correctModel: (r.correct_model as string) ?? null,
      correctGeneration: (r.correct_generation as string) ?? null,
    })),
    total: list.count ?? 0,
    unanswered: unanswered.count ?? 0,
    week: week.count ?? 0,
  };
}

export type AdminFaq = { id: string; keywords: string[]; question: Localized; answer: Localized; active: boolean; sortOrder: number };

export async function listFaqs(): Promise<AdminFaq[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("assistant_faqs").select("id, keywords, question, answer, active, sort_order").order("sort_order").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((f) => ({
    id: f.id,
    keywords: f.keywords ?? [],
    question: toLocalized(f.question),
    answer: toLocalized(f.answer),
    active: f.active,
    sortOrder: f.sort_order,
  }));
}

export type AdminSynonym = { id: string; kind: "intent" | "feature" | "model"; target: string; word: string };

export async function listSynonyms(): Promise<AdminSynonym[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("assistant_synonyms").select("id, kind, target, word").order("kind").order("target").order("word").limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminSynonym[];
}

/** Features and models the admin can add words to: [key, label]. */
export async function synonymTargets(): Promise<{ features: [string, string][]; models: [string, string][] }> {
  const db = await createSessionClient();
  const [feats, models, brands] = await Promise.all([
    db.from("car_features").select("key, label").order("key").limit(1000),
    db.from("car_models").select("slug, name, brand_id").order("name").limit(1000),
    db.from("car_brands").select("id, name"),
  ]);
  const features = new Map<string, string>();
  for (const k of Object.keys(FEATURE_GROUPS)) features.set(k, `${k.replace(/_/g, " ")} (group)`);
  for (const k of Object.keys(FEATURE_WORDS)) if (!features.has(k)) features.set(k, k.replace(/_/g, " "));
  for (const f of feats.data ?? []) features.set(f.key, toLocalized(f.label).en || f.key);
  const brandName = new Map((brands.data ?? []).map((b) => [b.id, b.name]));
  return {
    features: [...features.entries()].sort((a, b) => a[1].localeCompare(b[1])),
    models: (models.data ?? []).map((m) => [m.slug, `${brandName.get(m.brand_id) ?? ""} ${m.name}`.trim()] as [string, string]).sort((a, b) => a[1].localeCompare(b[1])),
  };
}

export type Accuracy = { days: number; reviewed: number; correct: number; percent: number | null };

/** Share of reviewed questions the assistant got right ("Mark as correct" vs "Correct this"), by when they were asked. */
export async function reviewAccuracy(): Promise<Accuracy[]> {
  const db = await createSessionClient();
  return Promise.all(
    [7, 30].map(async (days) => {
      const since = new Date(Date.now() - days * 864e5).toISOString();
      const count = (review: string) =>
        db.from("assistant_questions").select("id", { count: "exact", head: true }).eq("review", review).gte("created_at", since);
      const [ok, fixed] = await Promise.all([count("correct"), count("corrected")]);
      const correct = ok.count ?? 0;
      const reviewed = correct + (fixed.count ?? 0);
      return { days, reviewed, correct, percent: reviewed ? Math.round((correct / reviewed) * 1000) / 10 : null };
    }),
  );
}

export type AdminExample = { id: number; question: string; lang: string; intent: string; model: string | null; generation: string | null; source: string; createdAt: string };

/** Training examples: how many of each source, and the latest ones taught in the admin. */
export async function listExamples(): Promise<{ counts: Record<string, number>; total: number; recent: AdminExample[]; missing: boolean }> {
  const db = await createSessionClient();
  const sources = ["seed", "correction", "confirmed", "admin"];
  const [recent, ...counts] = await Promise.all([
    db
      .from("assistant_examples")
      .select("id, question, lang, intent, model, generation, source, created_at")
      .neq("source", "seed")
      .order("created_at", { ascending: false })
      .limit(50),
    ...sources.map((s) => db.from("assistant_examples").select("id", { count: "exact", head: true }).eq("source", s)),
  ]);
  if (recent.error) return { counts: {}, total: 0, recent: [], missing: true };
  const c = Object.fromEntries(sources.map((s, i) => [s, counts[i].count ?? 0]));
  return {
    counts: c,
    total: Object.values(c).reduce((a, b) => a + b, 0),
    recent: (recent.data ?? []).map((e) => ({
      id: e.id,
      question: e.question,
      lang: e.lang,
      intent: e.intent,
      model: e.model,
      generation: e.generation,
      source: e.source,
      createdAt: e.created_at,
    })),
    missing: false,
  };
}
